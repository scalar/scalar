import { isObject } from '@scalar/helpers/object/is-object'
import type { OpenAPIV3_1 } from '@scalar/openapi-types'

// Keep inferred schemas small enough to import and render even when saved responses are large.
const MAX_ARRAY_ITEM_SCHEMAS = 32
const MAX_SCHEMA_DEPTH = 32

/**
 * Infers an OpenAPI schema that fits every example, leaving oversized branches unconstrained.
 */
export const inferSchemaFromExample = (...examples: unknown[]): OpenAPIV3_1.SchemaObject =>
  inferItemsSchema(examples, 0)

const inferSchema = (example: unknown, depth: number): OpenAPIV3_1.SchemaObject => {
  if (depth >= MAX_SCHEMA_DEPTH) {
    return {}
  }

  if (Array.isArray(example)) {
    return { type: 'array', items: inferItemsSchema(example, depth + 1) }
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

const inferItemsSchema = (items: unknown[], depth: number): OpenAPIV3_1.SchemaObject => {
  const itemSchemas = new Map<string, OpenAPIV3_1.SchemaObject>()
  for (const item of items) {
    const schema = inferSchema(item, depth)
    const key = getSchemaKey(schema)
    if (itemSchemas.has(key)) {
      continue
    }
    if (itemSchemas.size >= MAX_ARRAY_ITEM_SCHEMAS) {
      return {}
    }
    itemSchemas.set(key, schema)
  }

  const schemas = [...itemSchemas.values()]
  return schemas.length > 1 ? { anyOf: schemas } : (schemas[0] ?? {})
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
