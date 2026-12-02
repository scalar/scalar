import { isObject } from '@scalar/helpers/object/is-object'
import type { OpenAPIV3_1 } from '@scalar/openapi-types'

// Keep inferred schemas small enough to import and render even when saved responses are large.
const MAX_ARRAY_ITEM_SCHEMAS = 32
const MAX_SCHEMA_DEPTH = 32

/**
 * Infers an OpenAPI schema from an example, leaving oversized branches unconstrained.
 */
export const inferSchemaFromExample = (example: unknown): OpenAPIV3_1.SchemaObject => inferSchema(example, 0)

const inferSchema = (example: unknown, depth: number): OpenAPIV3_1.SchemaObject => {
  if (depth >= MAX_SCHEMA_DEPTH) {
    return {}
  }

  if (Array.isArray(example)) {
    const itemSchemas = new Map<string, OpenAPIV3_1.SchemaObject>()
    for (const item of example) {
      const schema = inferSchema(item, depth + 1)
      const key = getSchemaKey(schema)
      if (itemSchemas.has(key)) {
        continue
      }
      if (itemSchemas.size >= MAX_ARRAY_ITEM_SCHEMAS) {
        return { type: 'array', items: {} }
      }
      itemSchemas.set(key, schema)
    }

    const schemas = [...itemSchemas.values()]
    return {
      type: 'array',
      items: schemas.length > 1 ? { anyOf: schemas } : (schemas[0] ?? {}),
    }
  }
  if (example === null) {
    return { type: 'null' }
  }
  if (typeof example === 'object') {
    return {
      type: 'object',
      properties: Object.fromEntries(
        Object.entries(example).map(([key, value]) => [key, inferSchema(value, depth + 1)]),
      ),
    }
  }
  return {
    type: typeof example as OpenAPIV3_1.NonArraySchemaObjectType,
  }
}

/** Keys inferred schemas independently of object property and `anyOf` branch order. */
const getSchemaKey = (value: unknown, keyword?: string): string => {
  if (Array.isArray(value)) {
    const entries = value.map((item) => getSchemaKey(item))
    if (keyword === 'anyOf') {
      entries.sort()
    }
    return `[${entries.join(',')}]`
  }

  if (isObject(value)) {
    const entries = Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${getSchemaKey(value[key], key)}`)
    return `{${entries.join(',')}}`
  }

  return JSON.stringify(value)
}

/**
 * Infers the schema type of a value based on its type.
 * This function determines the OpenAPI schema type of a value
 * by checking its JavaScript type and attempting to parse it
 * as a number or boolean if it's a string.
 */
export function inferSchemaType(value: unknown): OpenAPIV3_1.NonArraySchemaObject {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return { type: Number.isInteger(value) ? 'integer' : 'number' }
  }

  if (typeof value === 'boolean') {
    return { type: 'boolean' }
  }

  if (typeof value === 'string') {
    // `Number('')` is 0, so an empty value would otherwise look like an integer.
    const num = value.trim() === '' ? Number.NaN : Number(value)

    if (Number.isFinite(num)) {
      return { type: Number.isInteger(num) ? 'integer' : 'number' }
    }

    if (value.toLowerCase() === 'true' || value.toLowerCase() === 'false') {
      return { type: 'boolean' }
    }
  }

  return { type: 'string' }
}
