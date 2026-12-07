import { escapeJsonPointer } from '@scalar/helpers/json/escape-json-pointer'
import { isObject } from '@scalar/helpers/object/is-object'
import { followReferenceChain } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { MaybeRefSchemaObject, SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/schema'
import { type Node, type ParseError, findNodeAtLocation, parseTree } from 'jsonc-parser'

type JsonPropertyDescription = { offset: number; text: string }

/** Only use union descriptions when the response's discriminator identifies a branch. */
const getAlternative = (schema: SchemaObject, node: Node): MaybeRefSchemaObject | undefined => {
  const discriminator = schema.discriminator
  if (!discriminator || node.type !== 'object') {
    return undefined
  }
  const tag: unknown = findNodeAtLocation(node, [discriminator.propertyName])?.value
  if (typeof tag !== 'string') {
    return undefined
  }
  const mapped = Object.hasOwn(discriminator.mapping ?? {}, tag) ? discriminator.mapping?.[tag] : undefined
  const variants = schema.oneOf ?? schema.anyOf
  const findReference = (reference: string): MaybeRefSchemaObject | undefined =>
    variants?.find((item) => isObject(item) && '$ref' in item && item.$ref === reference)
  const component = findReference(`#/components/schemas/${escapeJsonPointer(mapped ?? tag)}`)
  return component ?? (mapped === undefined ? undefined : findReference(mapped))
}

const getApplicableSchemas = (inputs: readonly MaybeRefSchemaObject[], node: Node): SchemaObject[] => {
  const seen = new Set<unknown>()
  const result: SchemaObject[] = []
  const pending = [...inputs]
  const add = (input: unknown): void => {
    if (!isObject(input) || seen.has(input)) {
      return
    }
    seen.add(input)
    const schema = input as SchemaObject
    result.push(schema)
    const alternative = getAlternative(schema, node)
    pending.push(...(schema.allOf ?? []))
    if (alternative) {
      pending.push(alternative)
    }
  }
  for (const input of pending) {
    if (isObject(input) && '$ref' in input) {
      // Schema siblings and referenced properties can both describe the same response.
      add(followReferenceChain(input, add).value)
    } else {
      add(input)
    }
  }
  return result
}

/** Match documented descriptions against actual JSON properties and keep offsets in the displayed text. */
export const getJsonPropertyDescriptions = (code: string, schema: MaybeRefSchemaObject): JsonPropertyDescription[] => {
  const errors: ParseError[] = []
  const annotations: JsonPropertyDescription[] = []

  /** Each descent consumes a level of JSON, even when the schema itself is recursive. */
  const visit = (node: Node, schemas: SchemaObject[], depth: number): void => {
    if (!schemas.length || depth > 100) {
      return
    }
    if (node.type === 'array') {
      node.children?.forEach((item, index) => {
        const itemSchemas = schemas.flatMap((entry) => {
          const schema =
            ('prefixItems' in entry ? entry.prefixItems?.[index] : undefined) ??
            ('items' in entry ? entry.items : undefined)
          return isObject(schema) ? [schema] : []
        })
        visit(item, getApplicableSchemas(itemSchemas, item), depth + 1)
      })
      return
    }
    if (node.type !== 'object') {
      return
    }
    for (const property of node.children ?? []) {
      const [key, value] = property.children ?? []
      const name: unknown = key?.value
      if (!key || !value || typeof name !== 'string') {
        continue
      }
      const propertySchemas = schemas.flatMap((entry) => {
        const properties = 'properties' in entry ? entry.properties : undefined
        return properties && Object.hasOwn(properties, name) ? [properties[name]!] : []
      })
      const applicable = getApplicableSchemas(propertySchemas, value)
      // Conflicting descriptions from composed schemas can mislead readers.
      const descriptions = new Set(applicable.map(({ description }) => description?.trim()).filter(Boolean))
      const text = descriptions.size === 1 ? descriptions.values().next().value : undefined
      if (text) {
        annotations.push({ offset: key.offset, text })
      }
      visit(value, applicable, depth + 1)
    }
  }

  try {
    const root = parseTree(code, errors)
    if (root && errors.length === 0) {
      visit(root, getApplicableSchemas([schema], root), 0)
    }
    return annotations
  } catch {
    // Parsing unusually deep JSON can exceed the parser's stack. Preview still shows the response.
    return []
  }
}
