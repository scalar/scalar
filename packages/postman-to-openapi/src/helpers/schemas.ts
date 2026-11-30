import { isObjectEqual } from '@scalar/helpers/object/is-object-equal'
import type { OpenAPIV3_1 } from '@scalar/openapi-types'

/**
 * Infers the schema of an OpenAPI object based on an example value.
 * This function recursively analyzes the structure of the example value
 * and returns a corresponding OpenAPI schema object.
 */
export function inferSchemaFromExample(example: unknown): OpenAPIV3_1.SchemaObject {
  if (Array.isArray(example)) {
    const itemSchemas: OpenAPIV3_1.SchemaObject[] = []
    for (const item of example) {
      const schema = inferSchemaFromExample(item)
      if (!itemSchemas.some((itemSchema) => isObjectEqual(itemSchema, schema))) {
        itemSchemas.push(schema)
      }
    }

    return {
      type: 'array',
      items: itemSchemas.length > 1 ? { anyOf: itemSchemas } : (itemSchemas[0] ?? {}),
    }
  }
  if (example === null) {
    return { type: 'null' }
  }
  if (typeof example === 'object') {
    return {
      type: 'object',
      properties: Object.fromEntries(
        Object.entries(example).map(([key, value]) => [key, inferSchemaFromExample(value)]),
      ),
    }
  }
  return {
    type: typeof example as OpenAPIV3_1.NonArraySchemaObjectType,
  }
}

/**
 * Infers the schema type of a value based on its type.
 * This function determines the OpenAPI schema type of a value
 * by checking its JavaScript type and attempting to parse it
 * as a number or boolean if it's a string.
 */
export function inferSchemaType(value: any): OpenAPIV3_1.NonArraySchemaObject {
  if (typeof value === 'number') {
    return { type: Number.isInteger(value) ? 'integer' : 'number' }
  }

  if (typeof value === 'boolean') {
    return { type: 'boolean' }
  }

  if (typeof value === 'string') {
    const num = Number(value)

    if (!isNaN(num)) {
      return { type: Number.isInteger(num) ? 'integer' : 'number' }
    }

    if (value.toLowerCase() === 'true' || value.toLowerCase() === 'false') {
      return { type: 'boolean' }
    }
  }

  return { type: 'string' }
}
