import { formatTokenPrefix } from '@scalar/helpers/http/format-token-prefix'
import { isHttpMethod } from '@scalar/helpers/http/is-http-method'
import { X_SCALAR_DATE, X_SCALAR_DNT, X_SCALAR_REFERER, X_SCALAR_USER_AGENT } from '@scalar/helpers/http/scalar-headers'
import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { replaceEnvVariables } from '@scalar/helpers/regex/replace-variables'
import { type Result, err, ok } from '@scalar/helpers/types/result'
import { safeRun } from '@scalar/helpers/types/safe-run'
import { redirectToProxy, shouldUseProxy } from '@scalar/helpers/url/redirect-to-proxy'
import { encode as encodeBase64 } from 'js-base64'

import { encodeMultipartBody } from '@/request-example/builder/body/encode-multipart-body'
import { buildRequestCookieHeader } from '@/request-example/builder/header/build-request-cookie-header'
import type { RequestFactory } from '@/request-example/builder/request-factory'
import {
  type ResolveRequestFactoryUrlError,
  resolveRequestFactoryUrl,
} from '@/request-example/builder/resolve-request-factory-url'
import type { BuildRequestSecurityResult } from '@/request-example/builder/security/build-request-security'
import { contextFunctions, isContextFunctionName } from '@/request-example/functions'
import type { XScalarCookie } from '@/schemas/extensions/general/x-scalar-cookies'

/**
 * The payload to build a request, useful when bypassing limitations of the browser Request object
 */
export type RequestPayload = [string, RequestInit]

type ForbiddenHeaderRewrite = {
  header: string
  scalarHeader: string
}

const FORBIDDEN_HEADERS: ForbiddenHeaderRewrite[] = [
  { header: 'date', scalarHeader: X_SCALAR_DATE },
  { header: 'dnt', scalarHeader: X_SCALAR_DNT },
  { header: 'referer', scalarHeader: X_SCALAR_REFERER },
  { header: 'user-agent', scalarHeader: X_SCALAR_USER_AGENT },
]

const formatSecurityValue = (
  security: BuildRequestSecurityResult,
  replace: (value: string) => string | null,
): string => {
  const substitutedValue = replaceEnvVariables(security.value, replace)
  if (security.format === 'basic') {
    return `Basic ${encodeBase64(substitutedValue)}`
  }

  if (security.format === 'bearer') {
    // Normalize pasted tokens after resolving variables, which may also contain surrounding whitespace.
    return `Bearer ${substitutedValue.trim()}`
  }

  return formatTokenPrefix(substitutedValue, security.tokenPrefix)
}

/** Request variables are interpolated unless the caller explicitly disables it. */
export const isRequestVariableInterpolationEnabled = (options?: { interpolateRequestVariables?: boolean }): boolean =>
  options?.interpolateRequestVariables !== false

const createEnvReplaceFn = (
  envVariables: Record<string, string>,
  interpolateRequestVariables: boolean,
): ((value: string) => string | null) => {
  return (value: string): string | null => {
    if (!interpolateRequestVariables) {
      return null
    }
    if (isContextFunctionName(value)) {
      return contextFunctions[value].fn() ?? null
    }
    return getOwnEntry(envVariables, value) ?? null
  }
}

/**
 * Resolved request URL string (path vars, operation query, **security query**
 * params, env substitution, reserved-query rules) without proxy rewriting —
 * aligned with {@link buildRequest} before `redirectToProxy`.
 *
 * By default allows incomplete merged URLs (same as permissive copy / preview); pass
 * `allowMissingRequestServerBase: false` to enforce a complete absolute URL.
 */
export const resolveExecutableRequestUrl = (
  request: RequestFactory,
  envVariables: Record<string, string>,
  resolveOptions?: Pick<BuildRequestOptions, 'allowMissingRequestServerBase' | 'interpolateRequestVariables'>,
): string => {
  const replace = createEnvReplaceFn(envVariables, isRequestVariableInterpolationEnabled(resolveOptions))

  const securityQueryParams = new URLSearchParams()
  if (!request.options?.disableSecurity) {
    request.security.forEach((security) => {
      if (security.in !== 'query') {
        return
      }
      const name = replaceEnvVariables(security.name, replace)
      securityQueryParams.append(name, formatSecurityValue(security, replace))
    })
  }

  const requestUrl = resolveRequestFactoryUrl(request, {
    envVariables: replace,
    securityQueryParams,
    allowMissingRequestServerBase: resolveOptions?.allowMissingRequestServerBase ?? true,
  })

  if (!requestUrl.ok) {
    throw new Error(requestUrl.message ?? requestUrl.error)
  }

  return requestUrl.data
}

/**
 * Built request response
 *
 * We no longer return a Request object, but a tuple of [url, init] that maps directly to the fetch() argument list so
 * we can do things that the browser doesn't allow like GET + body
 * */
export type BuildRequestData = {
  /** Create a new request payload object with the replaced values ready to be sent to the server */
  requestPayload: RequestPayload
  /** The abort controller */
  controller: AbortController
  /** The flag indicating if the request is being proxied */
  isUsingProxy: boolean
}

/** Catch-all code when an unexpected synchronous error escapes a helper during request construction. */
export const BUILD_REQUEST_FAILED = 'BUILD_REQUEST_FAILED' as const

export type BuildRequestFailureCode = ResolveRequestFactoryUrlError | typeof BUILD_REQUEST_FAILED

export type BuildRequestResult = Result<BuildRequestData, BuildRequestFailureCode>

type BuildRequestOptions = {
  envVariables: Record<string, string>
  /** Preserve double-brace placeholders when false, including built-in dynamic variables. */
  interpolateRequestVariables?: boolean
  /** Allows an empty resolved server base for the embedded client and reference callbacks. */
  allowMissingRequestServerBase?: boolean
  /** Local origins supplied by the embedding application. */
  trustedLocalOrigins?: readonly string[]
}

export const buildRequest = (request: RequestFactory, options: BuildRequestOptions): BuildRequestResult => {
  if (request.cookieErrors?.length) {
    return err(BUILD_REQUEST_FAILED, request.cookieErrors[0])
  }
  const guarded = safeRun(() => buildRequestInner(request, options))
  if (!guarded.ok) {
    return err(BUILD_REQUEST_FAILED, guarded.error)
  }
  return guarded.data
}

const buildRequestInner = (request: RequestFactory, options: BuildRequestOptions): BuildRequestResult => {
  /** Replace the value with the environment variable or context function */
  const replace = createEnvReplaceFn(options.envVariables, isRequestVariableInterpolationEnabled(options))

  /** Create a new abort controller */
  const controller = new AbortController()

  /** Create a new headers object with the replaced values */
  const headers = (() => {
    const headers = new Headers()

    request.headers.forEach((value, key) => {
      headers.set(replaceEnvVariables(key, replace), replaceEnvVariables(value, replace))
    })

    return headers
  })()

  /** Create a new body object with the replaced values */
  const body: BodyInit | null = (() => {
    if (request.body?.mode === 'multipart') {
      const encoded = encodeMultipartBody(request.body.value, request.body.contentType, (value) =>
        replaceEnvVariables(value, replace),
      )
      headers.set('content-type', encoded.type)
      return encoded
    }

    if (request.body?.mode === 'raw') {
      if (typeof request.body.value === 'string') {
        return replaceEnvVariables(request.body.value, replace)
      }
      return request.body.value
    }

    if (request.body?.mode === 'formdata') {
      const parts = request.body.value.map((item) => ({
        ...item,
        key: replaceEnvVariables(item.key, replace),
      }))
      const resolvedParts = parts.map((item) =>
        item.type === 'text' ? { ...item, value: replaceEnvVariables(item.value, replace) } : item,
      )
      if (request.body.value.some((item) => item.type === 'text' && item.contentType)) {
        const encoded = encodeMultipartBody(resolvedParts)
        headers.set('content-type', encoded.type)
        return encoded
      }
      const form = new FormData()
      resolvedParts.forEach((item) => form.append(item.key, item.value))
      return form
    }

    if (request.body?.mode === 'urlencoded') {
      return new URLSearchParams(
        request.body.value.map((item) => [
          replaceEnvVariables(item.key, replace),
          replaceEnvVariables(item.value, replace),
        ]),
      )
    }

    return null
  })()

  const securityQueryParams = new URLSearchParams()
  const securityCookies: XScalarCookie[] = []

  /** Build the request security unless the consumer opted out via disableSecurity  */
  if (!request.options?.disableSecurity) {
    request.security.forEach((security) => {
      const name = replaceEnvVariables(security.name, replace)

      // Format the security value based on its authentication scheme.
      // - For 'basic': prefix with 'Basic' and base64-encode the value (username:password).
      // - For 'bearer': prefix with 'Bearer'.
      // - Otherwise: apply any configured API-key prefix to the substituted credential.
      const securityValue = formatSecurityValue(security, replace)

      if (security.in === 'header') {
        // Set the header (use replaced header name so {{ env }} placeholders work)
        headers.append(name, securityValue)
        return
      }

      if (security.in === 'query') {
        securityQueryParams.append(name, securityValue)
        return
      }

      if (security.in === 'cookie') {
        securityCookies.push({
          name: name,
          value: securityValue,
          isDisabled: false,
        })
      }
    })
  }

  /** Resolve the request URL with the replaced values */
  const requestUrlResult = resolveRequestFactoryUrl(request, {
    envVariables: replace,
    securityQueryParams: securityQueryParams,
    allowMissingRequestServerBase: options.allowMissingRequestServerBase,
  })
  if (!requestUrlResult.ok) {
    return err(requestUrlResult.error, requestUrlResult.message)
  }
  const requestUrl = requestUrlResult.data

  /** Check if the request should be proxied */
  const isUsingProxy = shouldUseProxy(request.proxyUrl, requestUrl, options.trustedLocalOrigins)

  /** Create a new cookies array with the replaced values */
  const cookies: XScalarCookie[] = [...request.cookies, ...securityCookies].map((c) => ({
    ...c,
    name: replaceEnvVariables(c.name, replace),
    value: replaceEnvVariables(c.value, replace),
  }))

  /** Build the request cookie header */
  const cookieHeader = buildRequestCookieHeader({
    cookies,
    originalCookieHeader: headers.get('cookie'),
    url: requestUrl,
    useCustomCookieHeader: (isUsingProxy || request.options?.isElectron) ?? false,
  })

  /** Add the cookie header to the headers */
  if (cookieHeader) {
    headers.set(cookieHeader.name, cookieHeader.value)
  }

  /**
   * Browsers strip some forbidden headers from outgoing requests.
   * For a small, explicit allowlist we mirror those values to `X-Scalar-*`
   * so proxy/Electron can apply them server-side.
   */
  if (isUsingProxy || request.options?.isElectron) {
    FORBIDDEN_HEADERS.forEach(({ header, scalarHeader }) => {
      const headerValue = headers.get(header)
      if (headerValue) {
        headers.set(scalarHeader, headerValue)
        headers.delete(header)
      }
    })
  }

  const finalUrl = isUsingProxy
    ? redirectToProxy(request.proxyUrl, requestUrl, options.trustedLocalOrigins)
    : requestUrl

  return ok({
    requestPayload: [
      finalUrl,
      {
        /**
         * Ensure that all methods are uppercased (though only needed for patch)
         *
         * @see https://github.com/whatwg/fetch/issues/50
         */
        method: isHttpMethod(request.method) ? request.method.toUpperCase() : request.method,
        headers,
        body,
        cache: request.cache,
        signal: controller.signal,
      },
    ],
    controller,
    isUsingProxy,
  })
}
