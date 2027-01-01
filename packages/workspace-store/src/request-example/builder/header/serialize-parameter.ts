import { isObjectLike } from '@scalar/helpers/object/is-object'
import type { ParameterObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

/**
 * Shared parameter serialization utilities for OpenAPI style values.
 * Used by both build-request-parameters and process-parameters.
 *
 * @see https://spec.openapis.org/oas/v3.1.1.html#style-values
 */

/**
 * Serializes a value based on the content type for content-based parameters.
 * Content-based parameters do not use style serialization and instead follow
 * their content type specification (e.g., application/json should be JSON.stringified).
 *
 * @param value - The value to serialize
 * @param contentType - The content type to use for serialization
 * @returns The serialized value as a string
 */
export const serializeContentValue = (value: unknown, contentType: string): string => {
  // If already a string, return as is
  if (typeof value === 'string') {
    return value
  }

  // Handle JSON content types
  if (contentType.includes('json') || (isObjectLike(value) && !Array.isArray(value))) {
    return JSON.stringify(value)
  }

  // Default: convert to string
  return String(value)
}

/**
 * Turns the object or array of a content-based parameter into the text of its content type.
 * Styles only apply to schema-based parameters, so call this before a style serializer splits the value.
 * Other values and schema-based parameters are returned unchanged.
 */
export const serializeStructuredContent = (param: ParameterObject, value: unknown): unknown => {
  if (!('content' in param && param.content && isObjectLike(value))) {
    return value
  }

  const contentType = Object.keys(param.content)[0] ?? 'application/json'
  const text = serializeContentValue(value, contentType)

  // Browsers reject header and cookie text outside Latin-1. JSON can carry it as escapes.
  return param.in !== 'path' && contentType.includes('json')
    ? text.replace(/[\u007f-\uffff]/g, (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`)
    : text
}

/**
 * Serializes a value according to OpenAPI simple style.
 * Used for path and header parameters.
 *
 * Simple style with explode: false
 * - Primitive: blue
 * - Array: blue,black,brown
 * - Object: R,100,G,200,B,150
 *
 * Simple style with explode: true
 * - Primitive: blue
 * - Array: blue,black,brown
 * - Object: R=100,G=200,B=150
 */
export const serializeSimpleStyle = (value: unknown, explode: boolean): unknown => {
  // Handle arrays
  if (Array.isArray(value)) {
    return value.join(',')
  }

  // Handle objects
  if (isObjectLike(value)) {
    const entries = Object.entries(value)

    if (explode) {
      // Simple explode object: R=100,G=200,B=150
      return entries.map(([k, v]) => `${k}=${v}`).join(',')
    }

    // Simple no explode object: R,100,G,200,B,150
    return entries.map(([k, v]) => `${k},${v}`).join(',')
  }

  // Handle primitives - return as-is to preserve type
  return value
}

/**
 * Serializes a value according to OpenAPI form style.
 * Used for query and cookie parameters.
 *
 * Form style with explode: true (default for query)
 * - Primitive: color=blue
 * - Array: color=blue&color=black&color=brown (multiple entries)
 * - Object: R=100&G=200&B=150 (multiple entries)
 *
 * Form style with explode: false
 * - Primitive: color=blue
 * - Array: color=blue,black,brown
 * - Object: color=R,100,G,200,B,150
 */
export const serializeFormStyle = (
  value: unknown,
  explode: boolean,
): unknown | Array<{ key: string; value: unknown }> => {
  // Handle arrays with explode
  if (Array.isArray(value) && explode) {
    return value.map((v) => ({ key: '', value: v }))
  }

  // Handle arrays without explode
  if (Array.isArray(value)) {
    return value.join(',')
  }

  // Handle objects with explode
  if (isObjectLike(value) && explode) {
    return Object.entries(value).map(([k, v]) => ({
      key: k,
      value: v,
    }))
  }

  // Handle objects without explode
  if (isObjectLike(value)) {
    return Object.entries(value)
      .map(([k, v]) => `${k},${v}`)
      .join(',')
  }

  // Handle primitives - return as-is to preserve type
  return value
}

/**
 * Serializes a value according to OpenAPI form style for cookies.
 * This is similar to serializeFormStyle but handles nested objects recursively
 * and treats null values specially for cookie serialization.
 *
 * Form style with explode: true (default for cookies)
 * - Primitive: color=blue
 * - Array: color=blue&color=black&color=brown (multiple entries)
 * - Object: R=100&G=200&B=150 (multiple entries)
 *
 * Form style with explode: false
 * - Primitive: color=blue
 * - Array: color=blue,black,brown (null becomes "null")
 * - Object: color=R,100,G,200,B,150 (recursively flattened)
 */
export const serializeFormStyleForCookies = (
  value: unknown,
  explode: boolean,
): unknown | Array<{ key: string; value: unknown }> => {
  // Handle arrays with explode
  if (Array.isArray(value) && explode) {
    return value.map((v) => ({ key: '', value: v }))
  }

  // Handle arrays without explode - convert null to "null" string
  if (Array.isArray(value)) {
    return value.map((v) => (v === null ? 'null' : String(v))).join(',')
  }

  // Handle objects with explode
  if (isObjectLike(value) && explode) {
    return Object.entries(value).map(([k, v]) => ({
      key: k,
      value: v,
    }))
  }

  // Handle objects without explode - recursively flatten nested objects
  if (isObjectLike(value)) {
    const flattenObject = (obj: Record<string, unknown>): string[] => {
      const result: string[] = []

      for (const [key, val] of Object.entries(obj)) {
        // Recursively flatten nested objects
        if (isObjectLike(val) && !Array.isArray(val)) {
          result.push(key, ...flattenObject(val))
        }
        // Handle primitive values
        else {
          result.push(key, val === null ? 'null' : String(val))
        }
      }

      return result
    }

    return flattenObject(value).join(',')
  }

  // Handle primitives - return as-is to preserve type
  return value
}

/**
 * Serializes a value according to OpenAPI spaceDelimited style.
 * Only valid for query parameters with array or object values.
 *
 * SpaceDelimited array: blue black brown
 * SpaceDelimited object: R 100 G 200 B 150
 */
export const serializeSpaceDelimitedStyle = (value: unknown): string => {
  // Handle arrays
  if (Array.isArray(value)) {
    return value.join(' ')
  }

  // Handle objects
  if (isObjectLike(value)) {
    return Object.entries(value)
      .map(([k, v]) => `${k} ${v}`)
      .join(' ')
  }

  // Handle primitives (shouldn't happen for spaceDelimited)
  return String(value)
}

/**
 * Serializes a value according to OpenAPI pipeDelimited style.
 * Only valid for query parameters with array or object values.
 *
 * PipeDelimited array: blue|black|brown
 * PipeDelimited object: R|100|G|200|B|150
 */
export const serializePipeDelimitedStyle = (value: unknown): string => {
  // Handle arrays
  if (Array.isArray(value)) {
    return value.join('|')
  }

  // Handle objects
  if (isObjectLike(value)) {
    return Object.entries(value).flat().join('|')
  }

  // Handle primitives (shouldn't happen for pipeDelimited)
  return String(value)
}

/**
 * Serializes a value according to OpenAPI deepObject style.
 * Only valid for query parameters with explode: true.
 *
 * DeepObject: color[R]=100&color[G]=200&color[B]=150
 * Nested: user[name][first]=Alex&user[name][last]=Smith&user[role]=admin
 * Arrays: filter[ids][]=1&filter[ids][]=2 (the common trailing-bracket convention)
 */
export const serializeDeepObjectStyle = (paramName: string, value: unknown): Array<{ key: string; value: string }> => {
  const result: Array<{ key: string; value: string }> = []

  /**
   * Appends a single value at the given key, recursing into nested objects and arrays.
   *
   * Array values use the de-facto `key[]` convention (qs, PHP, Rails) so that each item becomes
   * its own query entry instead of collapsing into a comma-joined string. The OpenAPI spec leaves
   * deepObject-on-array undefined, but this matches what most servers expect.
   */
  const append = (fullKey: string, val: unknown): void => {
    if (Array.isArray(val)) {
      for (const item of val) {
        append(`${fullKey}[]`, item)
      }
    } else if (isObjectLike(val)) {
      flatten(val, fullKey)
    } else {
      result.push({ key: fullKey, value: String(val) })
    }
  }

  /**
   * Recursively flattens nested objects into deepObject notation.
   */
  const flatten = (obj: Record<string, unknown>, prefix: string): void => {
    for (const [key, val] of Object.entries(obj)) {
      append(`${prefix}[${key}]`, val)
    }
  }

  if (isObjectLike(value) && !Array.isArray(value)) {
    flatten(value, paramName)
  }

  return result
}

// Request rebuilding and snippet rendering can serialize the same parameter repeatedly.
const warnedCookieParameterNames = new Set<string>()

/**
 * Serializes OpenAPI 3.2 cookie style without escaping names or values.
 * Cookie arrays and objects always expand into separate entries: explode: false
 * is invalid because comma-separated cookie values violate RFC6265.
 * Invalid declarations warn once per parameter name and retain the expanded fallback.
 * Header builders join these entries with a semicolon and a single space.
 */
export const serializeCookieStyle = (
  name: string,
  value: unknown,
  explode = true,
): Array<{ name: string; value: string }> => {
  if (!explode && !warnedCookieParameterNames.has(name)) {
    warnedCookieParameterNames.add(name)
    console.warn(
      `Cookie parameter "${name}" uses invalid explode: false with style: cookie; serializing with explode: true.`,
    )
  }
  if (Array.isArray(value)) {
    return value.map((item) => ({ name, value: String(item) }))
  }
  if (isObjectLike(value)) {
    return Object.entries(value).map(([key, item]) => ({ name: key, value: String(item) }))
  }
  return [{ name, value: String(value) }]
}
