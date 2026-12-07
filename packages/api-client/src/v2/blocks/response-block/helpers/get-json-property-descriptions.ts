import type { CodeAnnotation } from '@scalar/components/code-block'
import { escapeJsonPointer } from '@scalar/helpers/json/escape-json-pointer'
import { isObject } from '@scalar/helpers/object/is-object'
import {
  type NodeInput,
  getResolvedRef,
  mergeSiblingReferences,
} from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { MaybeRefSchemaObject, SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/schema'
import { type Node, type ParseError, findNodeAtLocation, parseTree } from 'jsonc-parser'

/** Only use union descriptions when the response's discriminator identifies a branch. */
const getAlternative = (schema: SchemaObject, node: Node): MaybeRefSchemaObject | undefined => {
  const discriminator = schema.discriminator
  if (!discriminator || node.type !== 'object') {
    return undefined
  }
  const tag: unknown = findNodeAtLocation(node, [discriminator.propertyName])?.value
  const mapping =
    typeof tag === 'string'
      ? Object.hasOwn(discriminator.mapping ?? {}, tag)
        ? discriminator.mapping?.[tag]
        : tag
      : undefined
  if (mapping === undefined) {
    return undefined
  }
  const component = `#/components/schemas/${escapeJsonPointer(mapping)}`
  return (schema.oneOf ?? schema.anyOf)?.find(
    (item) => isObject(item) && '$ref' in item && (item.$ref === mapping || item.$ref === component),
  )
}

const getApplicableSchemas = (inputs: readonly MaybeRefSchemaObject[], node: Node): SchemaObject[] => {
  const seen = new Set<MaybeRefSchemaObject>()
  const result: SchemaObject[] = []
  const pending = [...inputs]
  for (const input of pending) {
    if (seen.has(input) || !isObject(input)) {
      continue
    }
    seen.add(input)
    const schema = getResolvedRef(input as NodeInput<SchemaObject>, mergeSiblingReferences)
    if (!isObject(schema)) {
      continue
    }
    result.push(schema)
    const alternative = getAlternative(schema, node)
    pending.push(...(schema.allOf ?? []))
    if (alternative) {
      pending.push(alternative)
    }
  }
  return result
}

/** Match documented descriptions against actual JSON properties and keep offsets in the displayed text. */
export const getJsonPropertyDescriptions = (code: string, schema: MaybeRefSchemaObject): CodeAnnotation[] => {
  const errors: ParseError[] = []
  const annotations: CodeAnnotation[] = []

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
