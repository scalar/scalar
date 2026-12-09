import { isDefined } from '@scalar/helpers/array/is-defined'
import { getCookieSerializationError } from '@scalar/helpers/http/get-cookie-serialization-error'
import { isObject } from '@scalar/helpers/object/is-object'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import {
  type XScalarCookie,
  xScalarCookieSchema,
} from '@scalar/workspace-store/schemas/extensions/general/x-scalar-cookies'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import type { ParameterObject, ReferenceType } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import {
  type PathParameterSerialization,
  type ReservedPathParameter,
  includesUndefinedPathPrefix,
} from '@/helpers/encode-path-parameter'
import { getParameterExample } from '@/helpers/get-parameter-example'
import { deSerializeParameter } from '@/request-example/builder/header/de-serialize-parameter'

import { filterDisabledProperties } from './filter-disabled-properties'
import { isParamDisabled } from './is-param-disabled'
import {
  serializeContentValue,
  serializeCookieStyle,
  serializeDeepObjectStyle,
  serializeFormStyle,
  serializeFormStyleForCookies,
  serializePipeDelimitedStyle,
  serializeSimpleStyle,
  serializeSpaceDelimitedStyle,
} from './serialize-parameter'

/** Helper to get explode value with default */
const getExplode = (param: ParameterObject, defaultValue: boolean): boolean =>
  'explode' in param && param.explode !== undefined ? param.explode : defaultValue

/**
 * Converts the parameters into a set of headers, cookies and url params while
 * replacing environment variables and extracting example values. Also builds up a record of the path
 * parameters which can then be used to replace variables in the path.
 * Also handles both content based and schema based parameters.
 *
 * @param parameters - Unfiltered parameters
 * @param exampleName - The key of the current example
 * @returns A set of headers, cookies and url params
 */
export const buildRequestParameters = (
  /** All parameters */
  parameters: ReferenceType<ParameterObject>[] = [],
  /** The key of the current example */
  exampleName: string = 'default',
  /** The OpenAPI version declared before workspace normalization. */
  openapiVersion?: string,
): {
  cookies: XScalarCookie[]
  /** Invalid active cookie parameters that prevent sending this request. */
  cookieErrors?: string[]
  headers: Record<string, string>
  pathVariables: Record<string, string>
  reservedPathParameters?: Record<string, ReservedPathParameter>
  styledPathParameters?: Record<string, PathParameterSerialization>
  allowReservedQueryParameters: Set<string>
  urlParams: URLSearchParams
  /** Original items for form query arrays whose comma separators must survive URL encoding. */
  formQueryArrays?: Map<string, string[]>
  serializedQuery?: string[]
  serializedPathParameters?: Set<string>
} => {
  const result: ReturnType<typeof buildRequestParameters> = {
    cookies: [],
    headers: {},
    pathVariables: {},
    allowReservedQueryParameters: new Set<string>(),
    urlParams: new URLSearchParams(),
  }

  // Early return for empty parameters
  if (parameters.length === 0) {
    return result
  }

  // Second pass: process all parameters
  for (const referencedParam of parameters) {
    const param = getResolvedRef(referencedParam)
    if (!param) {
      continue
    }
    const selected = getParameterExample(param, exampleName, openapiVersion)
    const { example, value } = selected

    // Skip disabled examples
    const propertyStates =
      param.in === 'query' && !selected.serialized && !selected.mediaSerialized
        ? example?.['x-scalar-disabled-properties']
        : undefined
    if (!example || (!propertyStates && isParamDisabled(param, example))) {
      continue
    }

    /** Parameter-level wire text already contains its name, delimiters, and encoding. */
    if (selected.serialized) {
      const wireValue = String(value)
      switch (param.in) {
        case 'query':
          ;(result.serializedQuery ??= []).push(wireValue)
          break
        case 'path':
          result.pathVariables[param.name] = wireValue
          ;(result.serializedPathParameters ??= new Set()).add(param.name)
          break
        case 'header':
          result.headers[param.name] = wireValue
          break
        case 'cookie':
          result.headers.Cookie = [result.headers.Cookie, wireValue].filter(Boolean).join('; ')
          break
      }
      continue
    }

    if (selected.mediaSerialized) {
      const text = String(value)
      switch (param.in) {
        case 'query':
          result.urlParams.set(param.name, text)
          break
        case 'header':
          result.headers[param.name] = text
          break
        case 'path':
          result.pathVariables[param.name] = text
          break
        case 'cookie':
          result.cookies.push(
            coerceValue(xScalarCookieSchema, {
              name: encodeURIComponent(param.name),
              value: encodeURIComponent(text),
              path: '/',
            }),
          )
          break
      }
      continue
    }
    /** De-serialize the example value if it is a string and matches the schema type */
    const fullValue = deSerializeParameter(value, param)
    const deSerializedValue = propertyStates
      ? filterDisabledProperties(fullValue, propertyStates, isParamDisabled(param, example))
      : fullValue
    if (propertyStates && deSerializedValue === undefined) {
      continue
    }
    const paramName = param.name

    // Handle by parameter location
    switch (param.in) {
      case 'header': {
        // Filter out Content-Type header when it is multipart/form-data
        // The browser will automatically set this header with the proper boundary
        const lowerParamName = paramName.toLowerCase()
        if (lowerParamName === 'content-type' && deSerializedValue === 'multipart/form-data') {
          break
        }

        /** Headers only support simple style according to OpenAPI 3.1.1 */
        const serialized = serializeSimpleStyle(deSerializedValue, getExplode(param, false))

        // Remove undefined/null headers
        if (!isDefined(serialized)) {
          break
        }

        /** Headers can only be strings so we can cast numbers etc */
        const serializedString = String(serialized)

        // If the header already exists, append with comma
        if (result.headers[paramName]) {
          result.headers[paramName] = `${result.headers[paramName]},${serializedString}`
        } else {
          result.headers[paramName] = serializedString
        }
        break
      }

      case 'path': {
        const style = 'style' in param ? (param.style ?? 'simple') : 'simple'
        const explode = getExplode(param, false)
        const originalValue = String(serializeSimpleStyle(deSerializedValue, explode))
        result.pathVariables[paramName] = originalValue

        const serialization = { value: deSerializedValue, originalValue, style, explode }
        if (openapiVersion?.startsWith('3.2.') && 'schema' in param && param.allowReserved === true) {
          ;(result.reservedPathParameters ??= {})[paramName] = serialization
        } else if (style === 'matrix' || style === 'label') {
          ;(result.styledPathParameters ??= {})[paramName] = {
            ...serialization,
            includeUndefinedPrefix: includesUndefinedPathPrefix(openapiVersion),
          }
        }
        break
      }

      case 'query': {
        processQueryParameter(param, paramName, deSerializedValue, result)
        break
      }

      case 'cookie': {
        const [major, minor] = (openapiVersion ?? '').split('.')
        const error =
          major === '3' && minor === '2' && !('content' in param)
            ? getCookieSerializationError(param, deSerializedValue)
            : undefined
        if (error) {
          ;(result.cookieErrors ??= []).push(error)
          break
        }
        if ('style' in param && param.style === 'cookie') {
          result.cookies.push(
            ...serializeCookieStyle(paramName, deSerializedValue, getExplode(param, true)).map((cookie) =>
              coerceValue(xScalarCookieSchema, { ...cookie, path: '/' }),
            ),
          )
          break
        }
        processCookieParameter(paramName, deSerializedValue, getExplode(param, true), result.cookies)
        break
      }
    }
  }

  return result
}

/** Ensure we only apply the correcet style to the correct types */
const getStyle = (param: ParameterObject, replacedValue: unknown): string => {
  if (!('style' in param) || !param.style) {
    return 'form'
  }

  // DeepObject can only apply to objects
  if (param.style === 'deepObject') {
    if (isObject(replacedValue)) {
      return 'deepObject'
    }
    return 'form'
  }

  return param.style
}

/** Whether the parameter allows reserved characters (from param or schema). */
const isAllowReserved = (param: ParameterObject): boolean => {
  if ('allowReserved' in param && param.allowReserved !== undefined) {
    return param.allowReserved
  }
  if ('schema' in param && param.schema && typeof param.schema === 'object' && 'allowReserved' in param.schema) {
    return (param.schema as { allowReserved?: boolean }).allowReserved === true
  }
  return false
}

/** When allowReserved is true, add keys to the set so reserved chars stay unescaped in the URL. */
const trackReservedKeys = (
  allowReservedQueryParameters: Set<string>,
  allowReserved: boolean,
  ...keys: string[]
): void => {
  if (allowReserved) {
    for (const key of keys) {
      allowReservedQueryParameters.add(key)
    }
  }
}

/**
 * Helper function to process query parameters.
 * Extracted to reduce complexity in main function.
 */
const processQueryParameter = (
  param: ParameterObject,
  paramName: string,
  replacedValue: unknown,
  result: ReturnType<typeof buildRequestParameters>,
): void => {
  const { urlParams, allowReservedQueryParameters } = result
  /** If the parameter should be exploded, defaults to true for form style */
  const explodeParam = 'explode' in param && param.explode !== undefined ? param.explode : true
  /** Whether the parameter allows reserved characters (from param or schema). */
  const allowReserved = isAllowReserved(param)

  /** Style of the parameter, defaults to form */
  const style = getStyle(param, replacedValue)

  // Content type parameters should be serialized according to the parameter's own content type
  if ('content' in param && param.content) {
    // We grab the first for now but eventually we should support selecting the content type per parameter
    const paramContentType = Object.keys(param.content)[0] ?? 'application/json'
    const serializedValue = serializeContentValue(replacedValue, paramContentType)
    urlParams.set(paramName, serializedValue)
    trackReservedKeys(allowReservedQueryParameters, allowReserved, paramName)
    return
  }

  // Handle deepObject style
  if (style === 'deepObject' && explodeParam) {
    const entries = serializeDeepObjectStyle(paramName, replacedValue)
    for (const entry of entries) {
      urlParams.append(entry.key, entry.value)
      trackReservedKeys(allowReservedQueryParameters, allowReserved, entry.key)
    }
    return
  }

  // Handle spaceDelimited style
  if (style === 'spaceDelimited') {
    const serialized = serializeSpaceDelimitedStyle(replacedValue)
    const existingValue = urlParams.get(paramName)
    urlParams.set(paramName, existingValue ? `${existingValue} ${serialized}` : serialized)
    trackReservedKeys(allowReservedQueryParameters, allowReserved, paramName)
    return
  }

  // Handle pipeDelimited style
  if (style === 'pipeDelimited') {
    const serialized = serializePipeDelimitedStyle(replacedValue)
    const existingValue = urlParams.get(paramName)
    urlParams.set(paramName, existingValue ? `${existingValue}|${serialized}` : serialized)
    trackReservedKeys(allowReservedQueryParameters, allowReserved, paramName)
    return
  }

  // The public query stays editable as name/value pairs. Keep the original
  // items alongside it so URL construction can delimit them after encoding.
  if (!explodeParam && Array.isArray(replacedValue)) {
    const items = replacedValue.map((value) => String(value ?? ''))
    ;(result.formQueryArrays ??= new Map()).set(paramName, items)
  }

  // Handle form style (default)
  const serialized = serializeFormStyle(replacedValue, explodeParam)

  // If serialized is an array of key-value pairs (exploded object or array)
  if (Array.isArray(serialized)) {
    for (const entry of serialized) {
      // If key is empty, use paramName (for arrays)
      const key = entry.key || paramName
      urlParams.append(key, String(entry.value))
      trackReservedKeys(allowReservedQueryParameters, allowReserved, key)
    }
  } else {
    // Otherwise, convert to string for URLSearchParams
    urlParams.append(paramName, String(serialized))
    trackReservedKeys(allowReservedQueryParameters, allowReserved, paramName)
  }
}

/**
 * Helper function to process cookie parameters.
 * Extracted to reduce complexity in main function.
 */
const processCookieParameter = (
  paramName: string,
  replacedValue: unknown,
  explode: boolean,
  cookies: XScalarCookie[],
): void => {
  // Cookies only support form style according to OpenAPI 3.1.1
  const serialized = serializeFormStyleForCookies(replacedValue, explode)

  // If serialized is an array of key-value pairs (exploded object or array)
  if (Array.isArray(serialized)) {
    for (const entry of serialized) {
      const key = entry.key || paramName
      cookies.push(
        coerceValue(xScalarCookieSchema, {
          name: key,
          value: String(entry.value),
          path: '/',
        }),
      )
    }
  } else {
    // Otherwise, convert to string for cookie value
    cookies.push(
      coerceValue(xScalarCookieSchema, {
        name: paramName,
        value: String(serialized),
        path: '/',
      }),
    )
  }
}
