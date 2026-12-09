import { isVersionLessThan } from '@scalar/helpers/general/compare-versions'
import { getCookieSerializationError } from '@scalar/helpers/http/get-cookie-serialization-error'
import { replacePathVariables } from '@scalar/helpers/regex/replace-variables'
import {
  assertReservedPathUrl,
  hasPathDotSegment,
  includesUndefinedPathPrefix,
  serializePathParameter,
  serializeReservedPathParameter,
} from '@scalar/workspace-store/helpers/encode-path-parameter'
import { getParameterExample } from '@scalar/workspace-store/helpers/get-parameter-example'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import {
  getQuerystringParameter,
  serializeQuerystringParameter,
} from '@scalar/workspace-store/helpers/querystring-parameter'
import {
  deSerializeParameter,
  encodeReservedQueryValue,
  filterDisabledProperties,
  getExampleFromSchema,
  isParamDisabled,
  serializeContentValue,
  serializeCookieStyle,
  serializeDeepObjectStyle,
  serializeFormQueryArray,
  serializeFormStyle,
  serializeFormStyleForCookies,
  serializePipeDelimitedStyle,
  serializeSimpleStyle,
  serializeSpaceDelimitedStyle,
} from '@scalar/workspace-store/request-example'
import type { OperationObject, ParameterObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { Request as HarRequest } from 'har-format'

/** An invalid cookie declaration that authors can repair before generating a sample. */
export class CookieSerializationError extends Error {}

type ProcessedParameters = {
  /** Named serialized examples already embedded in the URL. */
  hasSerializedQuery?: boolean
  url: string
  headers: HarRequest['headers']
  queryString: HarRequest['queryString']
  cookies: HarRequest['cookies']
  /** Whether serialized cookie-style values require a complete Cookie header. */
  hasCookieStyleEntries: boolean
}

/** Ensures we don't have any references in the parameters */
const deReferenceParams = (params: OperationObject['parameters']): ParameterObject[] =>
  (params ?? []).map((param) => getResolvedRef(param)).filter((param) => param !== undefined)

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

/**
 * Get the style and explode values for a parameter according to OpenAPI 3.1.1 specification.
 * Handles defaults and validation for parameter location restrictions.
 */
const getParameterStyleAndExplode = (param: ParameterObject): { style: string; explode: boolean } => {
  // Headers only support 'simple' style
  if (param.in === 'header') {
    const explode = 'explode' in param && param.explode !== undefined ? param.explode : false
    return { style: 'simple', explode }
  }

  // Cookies default to form for compatibility and also support cookie style.
  if (param.in === 'cookie') {
    const explode = 'explode' in param && param.explode !== undefined ? param.explode : true
    return { style: 'style' in param && param.style === 'cookie' ? 'cookie' : 'form', explode }
  }

  const defaultStyle = {
    path: 'simple',
    query: 'form',
    querystring: 'form',
    header: 'simple',
    cookie: 'form',
  }[param.in]

  // Use provided style or default based on location
  const style = 'style' in param && param.style ? param.style : defaultStyle

  // Determine explode value: use provided value or default based on style
  const explode = 'explode' in param && param.explode !== undefined ? param.explode : style === 'form'

  return { style, explode }
}

/**
 * Extract the value for a parameter from example data or schema.
 * Prioritizes example data over schema examples.
 * Returns null if the parameter is disabled so we can skip it.
 */
const getParameterValue = (
  param: ParameterObject,
  example: string | undefined,
  defaultDisabled: boolean,
  openapiVersion?: string,
  jsonSchemaDialect?: string,
): unknown => {
  // Try to get value from example first
  const selected = getParameterExample(param, example, openapiVersion)
  const exampleValue = selected.example

  const propertyStates =
    param.in === 'query' && !selected.serialized && !selected.mediaSerialized
      ? exampleValue?.['x-scalar-disabled-properties']
      : undefined
  if (propertyStates) {
    return filterDisabledProperties(
      deSerializeParameter(selected.value, param),
      propertyStates,
      isParamDisabled(param, exampleValue, defaultDisabled),
    )
  }

  // If the parameter is disabled, return undefined so we can skip it.
  if (isParamDisabled(param, exampleValue, defaultDisabled)) {
    return undefined
  }

  // If the example value is set, return it.
  if (selected.value !== undefined) {
    return deSerializeParameter(selected.value, param)
  }

  // Fall back to schema example if available
  if (!('schema' in param) || !param.schema) {
    return undefined
  }

  const options = {
    openapiVersion,
    jsonSchemaDialect,
    ...(param.in === 'path'
      ? {
          emptyString: `{${param.name}}`,
          preserveStringFallback: true,
          ignoreSchemaConst: openapiVersion !== undefined && isVersionLessThan(openapiVersion, '3.1.0'),
        }
      : {}),
  }
  const schema = getResolvedRef(param.schema)
  return schema ? getExampleFromSchema(schema, options) : undefined
}

/** Merge named form arrays into server query entries without decoding their item delimiters. */
const mergeFormQueryArrays = (serverQuery: string, arrays: Map<string, string[]>): string[] => {
  const replaced = new Set<string>()
  const parts = serverQuery ? serverQuery.split('&') : []
  const merged = parts.flatMap((part) => {
    const name = new URLSearchParams(part).keys().next().value
    const values = name === undefined ? undefined : arrays.get(name)
    if (!values || name === undefined) {
      return [part]
    }
    if (replaced.has(name)) {
      return []
    }
    replaced.add(name)
    return values
  })
  for (const [name, values] of arrays) {
    if (!replaced.has(name)) {
      merged.push(...values)
    }
  }
  return merged
}

/**
 * Process OpenAPI parameters and return the updated properties.
 * Handles path, query, and header parameters with various styles and explode options.
 *
 * @see https://spec.openapis.org/oas/latest.html#style-values
 */
export const processParameters = ({
  harRequest,
  parameters,
  example,
  defaultDisabled,
  openapiVersion,
  jsonSchemaDialect,
}: {
  harRequest: HarRequest
  parameters: OperationObject['parameters']
  /** The name of the example to use */
  example?: string | undefined
  /** Whether to disable parameters by default. */
  defaultDisabled: boolean
  /** Originating API description version. */
  openapiVersion?: string
  jsonSchemaDialect?: string
}): ProcessedParameters => {
  // Create copies of the arrays to avoid modifying the input
  const newHeaders = [...harRequest.headers]
  const newQueryString = [...harRequest.queryString]
  const newCookies = [...harRequest.cookies]
  const cookieStyleEntries: HarRequest['cookies'] = []
  let newUrl = harRequest.url
  let markedPathUrl = harRequest.url
  let hasStyledLabel = false
  let hasReservedPathParameter = false
  const serializedQuery: string[] = []
  const formQueryArrays = new Map<string, string[]>()
  let hasWholeQuery = false
  const serializedCookies: string[] = []

  const substitutePathParameter = (name: string, value: string, markLabel = false): void => {
    newUrl = replacePathVariables(newUrl, { [name]: value })
    // Mark only label substitutions so literal dot segments keep their usual URL semantics.
    markedPathUrl = replacePathVariables(markedPathUrl, { [name]: markLabel ? `x${value}` : value })
    hasStyledLabel ||= markLabel
  }

  const appendQueryParameter = (name: string, value: string, param: ParameterObject): void => {
    if (isAllowReserved(param)) {
      // HTTP clients cannot infer reserved expansion from a HAR name/value pair.
      serializedQuery.push(`${encodeURIComponent(name)}=${encodeReservedQueryValue(value)}`)
    } else {
      newQueryString.push({ name, value })
    }
  }

  // Filter out references
  const deReferencedParams = deReferenceParams(parameters)

  for (const param of deReferencedParams) {
    if (!param.in || !param.name) {
      continue
    }

    if (param.in === 'querystring') {
      const querystring = getQuerystringParameter(param, example, {
        defaultDisabled,
        openapiVersion,
        jsonSchemaDialect,
      })
      if (querystring) {
        hasWholeQuery = true
        const hashIndex = newUrl.indexOf('#')
        const hash = hashIndex === -1 ? '' : newUrl.slice(hashIndex)
        const base = (hashIndex === -1 ? newUrl : newUrl.slice(0, hashIndex)).split('?')[0]
        const query = serializeQuerystringParameter(querystring)
        newUrl = `${base}${query ? `?${query}` : ''}${hash}`
      }
      continue
    }

    const selected = getParameterExample(param, example, openapiVersion)
    if (selected.serialized && !isParamDisabled(param, selected.example, defaultDisabled)) {
      const wireValue = String(selected.value)
      switch (param.in) {
        case 'path':
          substitutePathParameter(param.name, wireValue)
          break
        case 'query':
          serializedQuery.push(wireValue)
          break
        case 'header':
          newHeaders.push({ name: param.name, value: wireValue })
          break
        case 'cookie':
          serializedCookies.push(wireValue)
          break
      }
      continue
    }
    if (selected.mediaSerialized && !isParamDisabled(param, selected.example, defaultDisabled)) {
      const text = String(selected.value)
      switch (param.in) {
        case 'query':
          appendQueryParameter(param.name, text, param)
          break
        case 'header':
          newHeaders.push({ name: param.name, value: text })
          break
        case 'path':
          substitutePathParameter(param.name, encodeURIComponent(text))
          break
        case 'cookie':
          newCookies.push({ name: param.name, value: text })
          break
      }
      continue
    }
    const { style, explode } = getParameterStyleAndExplode(param)
    const isStyledPath = param.in === 'path' && (style === 'matrix' || style === 'label')
    // Like Test Request, leave the template visible when no example supplies a styled path value.
    const paramValue = isStyledPath
      ? deSerializeParameter(selected.value, param)
      : getParameterValue(param, example, defaultDisabled, openapiVersion, jsonSchemaDialect)
    if (
      isStyledPath
        ? !selected.example || isParamDisabled(param, selected.example, defaultDisabled)
        : paramValue === undefined
    ) {
      continue
    }

    switch (param.in) {
      case 'path': {
        const allowReserved = openapiVersion?.startsWith('3.2.') && 'schema' in param && param.allowReserved === true
        hasReservedPathParameter ||= Boolean(allowReserved)

        if (isStyledPath) {
          const value = serializePathParameter(
            param.name,
            {
              value: paramValue,
              style,
              explode,
              includeUndefinedPrefix: includesUndefinedPathPrefix(openapiVersion),
            },
            undefined,
            allowReserved,
          )
          // Support older samples that include a URI template operator in the path.
          const operator = style === 'matrix' ? ';' : '.'
          const name = newUrl.includes(`{${param.name}}`) ? param.name : `${operator}${param.name}`
          substitutePathParameter(name, value, style === 'label' && !allowReserved)
        } else if (allowReserved) {
          substitutePathParameter(
            param.name,
            serializeReservedPathParameter(param.name, { value: paramValue, style, explode }),
          )
        } else {
          const value = style === 'simple' ? serializeSimpleStyle(paramValue, explode) : paramValue
          substitutePathParameter(param.name, String(value))
        }
        break
      }

      case 'query': {
        // Content type parameters should be serialized according to the parameter's own content type
        if ('content' in param && param.content) {
          // We grab the first for now but eventually we should support selecting the content type per parameter
          const paramContentType = Object.keys(param.content)[0] ?? 'application/json'
          const serializedValue = serializeContentValue(paramValue, paramContentType)
          appendQueryParameter(param.name, serializedValue, param)
          break
        }

        // Handle query parameters
        switch (style) {
          case 'form': {
            if (!explode && Array.isArray(paramValue)) {
              const arrays = formQueryArrays.get(param.name) ?? []
              arrays.push(serializeFormQueryArray(param.name, paramValue, isAllowReserved(param)))
              formQueryArrays.set(param.name, arrays)
              break
            }
            const serialized = serializeFormStyle(paramValue, explode)

            // If serialized is an array of key-value pairs (exploded object or array)
            if (Array.isArray(serialized)) {
              for (const entry of serialized) {
                const key = entry.key || param.name
                appendQueryParameter(key, String(entry.value), param)
              }
            }
            // Otherwise, convert to string
            else {
              appendQueryParameter(param.name, String(serialized), param)
            }
            break
          }
          case 'spaceDelimited': {
            const serialized = serializeSpaceDelimitedStyle(paramValue)
            appendQueryParameter(param.name, serialized, param)
            break
          }
          case 'pipeDelimited': {
            const serialized = serializePipeDelimitedStyle(paramValue)
            appendQueryParameter(param.name, serialized, param)
            break
          }
          case 'deepObject': {
            // OAS marks deepObject-on-array and deepObject+explode:false as undefined.
            // Mirror process-body: fall back to form/explode:true for arrays and always
            // invoke the serializer for objects so authors get useful output instead of
            // a silently-dropped parameter.
            if (Array.isArray(paramValue)) {
              const serialized = serializeFormStyle(paramValue, true)
              if (Array.isArray(serialized)) {
                for (const entry of serialized) {
                  const key = entry.key || param.name
                  appendQueryParameter(key, String(entry.value), param)
                }
              } else {
                appendQueryParameter(param.name, String(serialized), param)
              }
            } else {
              const entries = serializeDeepObjectStyle(param.name, paramValue)
              for (const entry of entries) {
                appendQueryParameter(entry.key, entry.value, param)
              }
            }
            break
          }

          // Default to form style
          default:
            appendQueryParameter(param.name, String(paramValue), param)
        }
        break
      }

      // Headers only support 'simple' style according to OpenAPI 3.1.1
      // For arrays, simple style always produces comma-separated values regardless of explode
      // The explode parameter only affects object serialization
      case 'header': {
        const serialized = serializeSimpleStyle(paramValue, explode)
        newHeaders.push({ name: param.name, value: String(serialized) })
        break
      }

      // Keep cookie style separate so snippet generators cannot percent-encode it.
      case 'cookie': {
        const [major, minor] = (openapiVersion ?? '').split('.')
        const error =
          major === '3' && minor === '2' && !('content' in param)
            ? getCookieSerializationError(param, paramValue)
            : undefined
        if (error) {
          throw new CookieSerializationError(error)
        }
        if (style === 'cookie') {
          cookieStyleEntries.push(...serializeCookieStyle(param.name, paramValue, explode))
          break
        }
        const serialized = serializeFormStyleForCookies(paramValue, explode)

        // If serialized is an array of key-value pairs (exploded object or array)
        if (Array.isArray(serialized)) {
          for (const entry of serialized) {
            const key = entry.key || param.name
            const value = entry.value === null ? 'null' : String(entry.value)
            newCookies.push({ name: key, value })
          }
        }
        // Otherwise, convert to string
        else {
          const value = serialized === null ? 'null' : String(serialized)
          newCookies.push({ name: param.name, value })
        }
        break
      }
    }
  }

  // HAR cookie entries are encoded by snippet generators. Use a complete header
  // when cookie style is present, preserving legacy encoding for other cookies.
  if (cookieStyleEntries.length || serializedCookies.length) {
    const cookieValue = [
      ...newCookies.map((cookie) => `${encodeURIComponent(cookie.name)}=${encodeURIComponent(cookie.value)}`),
      ...cookieStyleEntries.map((cookie) => `${cookie.name}=${cookie.value}`),
      ...serializedCookies,
    ].join('; ')
    const existing = newHeaders.find((header) => header.name.toLowerCase() === 'cookie')
    if (existing) {
      newHeaders.splice(newHeaders.indexOf(existing), 1, {
        ...existing,
        value: existing.value ? `${existing.value}; ${cookieValue}` : cookieValue,
      })
    } else {
      newHeaders.push({ name: 'Cookie', value: cookieValue })
    }
  }

  const hasSerializedQuery = serializedQuery.length > 0 || formQueryArrays.size > 0
  if (hasSerializedQuery) {
    const hashIndex = newUrl.indexOf('#')
    const hash = hashIndex < 0 ? '' : newUrl.slice(hashIndex)
    const base = hashIndex < 0 ? newUrl : newUrl.slice(0, hashIndex)
    const queryIndex = base.indexOf('?')
    const path = queryIndex < 0 ? base : base.slice(0, queryIndex)
    const existing = queryIndex < 0 ? '' : base.slice(queryIndex + 1)
    // An authored whole query can intentionally contain the same keys as named parameters.
    const queryParts =
      formQueryArrays.size && !hasWholeQuery
        ? mergeFormQueryArrays(existing, formQueryArrays)
        : [existing, ...Array.from(formQueryArrays.values()).flat()].filter(Boolean)
    newUrl = `${path}?${[...queryParts, ...serializedQuery].join('&')}${hash}`
  }

  if (hasReservedPathParameter) {
    assertReservedPathUrl(newUrl)
  }
  if (hasStyledLabel && hasPathDotSegment(newUrl, markedPathUrl)) {
    throw new URIError('A label-style path parameter produces a dot segment that browsers remove.')
  }

  return {
    url: newUrl,
    headers: newHeaders,
    queryString: newQueryString,
    cookies: cookieStyleEntries.length || serializedCookies.length ? [] : newCookies,
    hasCookieStyleEntries: cookieStyleEntries.length > 0 || serializedCookies.length > 0,
    ...(hasSerializedQuery ? { hasSerializedQuery: true } : {}),
  }
}
