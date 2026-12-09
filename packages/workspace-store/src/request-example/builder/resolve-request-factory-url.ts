import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { replaceEnvVariables, replacePathVariables } from '@scalar/helpers/regex/replace-variables'
import { type Result, err, ok } from '@scalar/helpers/types/result'
import { safeRun } from '@scalar/helpers/types/safe-run'
import { isRelativePath } from '@scalar/helpers/url/is-relative-path'
import { mergeSearchParams, mergeUrls } from '@scalar/helpers/url/merge-urls'

import {
  assertReservedPathUrl,
  encodePathParameter,
  hasPathDotSegment,
  serializePathParameter,
} from '@/helpers/encode-path-parameter'
import { serializeQuerystringParameter } from '@/helpers/querystring-parameter'
import type { RequestFactory } from '@/request-example/builder/request-factory'

import { serializeFormQueryArray } from './header/serialize-parameter'
import { applyAllowReservedToUrl } from './helpers/apply-allow-reserved-to-url'
import { resolveServerUrlWithBase } from './helpers/resolve-server-url'

/**
 * Discriminated error code when the merged request URL is not a complete absolute target
 * (for example no OpenAPI server, or unresolved `{{environment}}` segments left in the merged URL).
 */
export const MISSING_REQUEST_SERVER_BASE = 'MISSING_REQUEST_SERVER_BASE' as const

/**
 * Discriminated error code when the merged URL cannot be encoded or parsed (invalid path params, malformed URL).
 */
export const INVALID_REQUEST_FACTORY_URL = 'INVALID_REQUEST_FACTORY_URL' as const

export type ResolveRequestFactoryUrlError = typeof MISSING_REQUEST_SERVER_BASE | typeof INVALID_REQUEST_FACTORY_URL

export type ResolveRequestFactoryUrlResult = Result<string, ResolveRequestFactoryUrlError>

const INCOMPLETE_MERGED_URL_MESSAGE =
  'No server URL is configured for this request. Add a servers entry to your OpenAPI document (or set a server in the client) before sending.'

/**
 * Resolves the request URL string from a {@link RequestFactory} using the same
 * rules as {@link buildRequest} (path variables, query, security query params),
 * without proxy rewriting.
 */
export const resolveRequestFactoryUrl = (
  request: RequestFactory,
  options: {
    envVariables: Record<string, string> | ((value: string) => string | null)
    securityQueryParams: URLSearchParams
    /**
     * When true, skips incomplete-URL validation (embedded modal, copy URL, tests).
     * @default false
     */
    allowMissingRequestServerBase?: boolean
  },
): ResolveRequestFactoryUrlResult => {
  const variables = options.envVariables

  const pathVariablesEncoded = safeRun(() =>
    Object.fromEntries(
      Object.entries(request.path.variables).map(([key, value]) => {
        const replace = (text: string): string => replaceEnvVariables(text, variables)
        if (request.path.serializedParameters?.has(key)) {
          return [key, replace(value)]
        }
        const reserved = getOwnEntry(request.path.reservedParameters, key)
        const serialization = reserved ?? getOwnEntry(request.path.styledParameters, key)
        const encoded = serialization
          ? serializePathParameter(
              key,
              {
                ...serialization,
                value: value === serialization.originalValue ? serialization.value : value,
              },
              replace,
              reserved !== undefined,
            )
          : encodePathParameter(replace(value))
        return [key, encoded]
      }),
    ),
  )
  if (!pathVariablesEncoded.ok) {
    return err(INVALID_REQUEST_FACTORY_URL, 'The request URL contains invalid characters in path parameters.')
  }
  const pathVariables = pathVariablesEncoded.data

  const context = request.serverUrlContext
  const baseUrl = resolveServerUrlWithBase(
    replaceEnvVariables(request.baseUrl, variables),
    context?.template === request.baseUrl ? context.base : undefined,
  )
  const rawPath = replaceEnvVariables(request.path.raw, variables)
  const path = replacePathVariables(rawPath, pathVariables)
  const mergedUrl = mergeUrls(baseUrl, path, undefined, { appendPath: true })

  if (!options.allowMissingRequestServerBase && isRelativePath(mergedUrl)) {
    return err(MISSING_REQUEST_SERVER_BASE, INCOMPLETE_MERGED_URL_MESSAGE)
  }

  const styled = request.path.styledParameters
  if (styled && Object.values(styled).some(({ style }) => style === 'label')) {
    // Mark label expansions before splitting the path, since template names may
    // themselves contain URI separators. Literal segments must keep normal URL semantics.
    const markedPath = replacePathVariables(
      rawPath,
      Object.fromEntries(
        Object.entries(pathVariables).map(([name, value]) => [
          name,
          getOwnEntry(styled, name)?.style === 'label' && !request.path.serializedParameters?.has(name)
            ? `x${value}`
            : value,
        ]),
      ),
    )
    if (hasPathDotSegment(path, markedPath)) {
      return err(
        INVALID_REQUEST_FACTORY_URL,
        'A label-style path parameter produces a dot segment that browsers remove. Enter a value that keeps the segment from becoming "." or "..".',
      )
    }
  }

  // When rendered inside an iframe with srcdoc, the browser reports
  // window.location.origin as the string "null" instead of a real origin.
  // Fall back to localhost so relative URLs can still be resolved.
  const origin = globalThis.window?.location?.origin
  const urlBase = origin && origin !== 'null' ? origin : 'http://localhost:3000'
  // Fallback for modal layout without a base server url (it should use the current origin)
  const urlParsed = safeRun(() => {
    if (request.path.reservedParameters && Object.keys(request.path.reservedParameters).length) {
      assertReservedPathUrl(mergedUrl)
    }
    return new URL(mergedUrl, urlBase)
  })
  if (!urlParsed.ok) {
    return err(
      INVALID_REQUEST_FACTORY_URL,
      'The request URL could not be parsed. Check the server URL and path for invalid characters.',
    )
  }
  const url = urlParsed.data

  const operationQueryParams = new URLSearchParams()
  const queryOccurrences = new Map<string, { serialized: (string | undefined)[]; next: number }>()
  const reservedQueryKeys = new Set<string>()
  for (const [key, value] of request.query.entries()) {
    const resolvedKey = replaceEnvVariables(key, variables)
    const items = request.formQueryArrays?.get(key)
    // An onBeforeRequest edit replaces this value and takes precedence over its original schema.
    const resolvedItems =
      items && items.join(',') === value ? items.map((item) => replaceEnvVariables(item, variables)) : undefined
    operationQueryParams.append(
      resolvedKey,
      resolvedItems ? resolvedItems.join(',') : replaceEnvVariables(value, variables),
    )
    if (options.securityQueryParams.has(resolvedKey)) {
      continue
    }
    const allowReserved = request.allowedReservedQueryParameters?.has(key) ?? false
    if (allowReserved) {
      reservedQueryKeys.add(resolvedKey)
    }
    if (request.formQueryArrays?.size) {
      // Distinct parameter names can resolve to the same key. Keep their wire values in merge order.
      const occurrences = queryOccurrences.get(resolvedKey) ?? { serialized: [], next: 0 }
      occurrences.serialized.push(
        resolvedItems ? serializeFormQueryArray(resolvedKey, resolvedItems, allowReserved) : undefined,
      )
      queryOccurrences.set(resolvedKey, occurrences)
    }
  }

  const securityQueryParams = new URLSearchParams()
  for (const [key, value] of options.securityQueryParams.entries()) {
    securityQueryParams.append(key, value)
  }

  // Whole-query and serialized examples already contain wire text. Keep them out of reserved expansion.
  const wholeQuery = request.querystring ? serializeQuerystringParameter(request.querystring, variables) : ''
  const baseQuery = request.querystring ? new URLSearchParams() : url.searchParams
  const mergedQuery = mergeSearchParams(baseQuery, operationQueryParams, securityQueryParams)
  const expandedQuery = applyAllowReservedToUrl(`?${mergedQuery}`, reservedQueryKeys).slice(1)
  const queryParts = expandedQuery.split('&')
  if (queryOccurrences.size) {
    Array.from(mergedQuery.keys()).forEach((key, index) => {
      const occurrences = queryOccurrences.get(key)
      if (occurrences) {
        const serialized = occurrences.serialized[occurrences.next]
        occurrences.next += 1
        queryParts[index] = serialized ?? queryParts[index] ?? ''
      }
    })
  }
  const serializedQuery = request.serializedQuery?.map((value) => replaceEnvVariables(value, variables)).join('&')
  url.search = [wholeQuery, queryParts.join('&'), serializedQuery].filter(Boolean).join('&')

  return ok(url.toString())
}
