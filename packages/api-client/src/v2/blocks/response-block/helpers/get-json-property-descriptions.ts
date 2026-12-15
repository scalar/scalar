import { escapeJsonPointer } from '@scalar/helpers/json/escape-json-pointer'
import { isObject } from '@scalar/helpers/object/is-object'
import { isDynamicRef } from '@scalar/workspace-store/helpers/dynamic-ref'
import {
  followReferenceChain,
  getResolvedRef,
  mergeSchemaReferenceChain,
} from '@scalar/workspace-store/helpers/get-resolved-ref'
import { DYNAMIC_REF_VALUE } from '@scalar/workspace-store/resolve'
import type { MaybeRefSchemaObject, SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/schema'
import { type Node, type ParseError, findNodeAtLocation, parseTree } from 'jsonc-parser'

type JsonPropertyDescription = { offset: number; text: string }

/** The workspace store binds dynamic references in the scope of the current response schema. */
const getDynamicTarget = (schema: unknown): unknown =>
  isDynamicRef(schema) ? Reflect.get(schema, DYNAMIC_REF_VALUE) : undefined

/** Visit both reference targets and the siblings that apply alongside them. */
const visitSchemaReferences = (input: unknown, visit: (entry: unknown, dynamicTarget: unknown) => void): void => {
  const targets = new Set([input])
  const visitReference = (entry: unknown): void => {
    const dynamicTarget = getDynamicTarget(entry)
    visit(entry, dynamicTarget)
    if (dynamicTarget !== undefined) {
      targets.add(dynamicTarget)
    }
  }
  for (const target of targets) {
    visitReference(followReferenceChain(target, visitReference).value)
  }
}

/** Unknown types can still match, so they cannot be used to rule out a branch. */
const canMatchNodeType = (input: unknown, node: Node): boolean => {
  const matches = (entry: unknown): boolean => {
    if (!isObject(entry) || entry.type === undefined) {
      return entry !== false
    }
    const types = Array.isArray(entry.type) ? entry.type : [entry.type]
    return (
      types.includes(node.type) || (node.type === 'number' && Number.isInteger(node.value) && types.includes('integer'))
    )
  }
  let matchesReferences = true
  visitSchemaReferences(input, (entry) => {
    matchesReferences &&= matches(entry)
  })
  return matchesReferences
}

/** Select a discriminator branch, or a single possible branch by type when there is no discriminator. */
const getAlternative = (
  variants: MaybeRefSchemaObject[],
  discriminator: SchemaObject['discriminator'],
  node: Node,
): MaybeRefSchemaObject | undefined => {
  if (!discriminator) {
    const candidates = variants.filter((variant) => canMatchNodeType(variant, node))
    return candidates.length === 1 ? candidates[0] : undefined
  }
  if (node.type !== 'object') {
    return undefined
  }
  const tag: unknown = findNodeAtLocation(node, [discriminator.propertyName])?.value
  if (typeof tag !== 'string') {
    return undefined
  }
  const mapped = Object.hasOwn(discriminator.mapping ?? {}, tag) ? discriminator.mapping?.[tag] : undefined
  const findReference = (reference: string): MaybeRefSchemaObject | undefined =>
    variants.find((item) => isObject(item) && '$ref' in item && item.$ref === reference)
  const component = findReference(`#/components/schemas/${escapeJsonPointer(mapped ?? tag)}`)
  return component ?? (mapped === undefined ? undefined : findReference(mapped))
}

const getComposedSchemas = (schema: SchemaObject, node: Node): MaybeRefSchemaObject[] => {
  const members = [...(schema.allOf ?? [])]
  for (const variants of [schema.oneOf, schema.anyOf]) {
    if (variants) {
      const alternative = getAlternative(variants, schema.discriminator, node)
      if (alternative) {
        members.push(alternative)
      }
    }
  }
  return members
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
    pending.push(...getComposedSchemas(schema, node))
  }
  for (const input of pending) {
    // Schema siblings and referenced properties can both describe the same response.
    visitSchemaReferences(input, add)
  }
  return result
}

const getReferenceDescription = (input: unknown): string | undefined => {
  const display = getResolvedRef<unknown, unknown>(input, mergeSchemaReferenceChain)
  return isObject(display) && typeof display.description === 'string' ? display.description.trim() : undefined
}

/** Prefer a schema's own description, then its references, then its composed schemas. */
const getPropertyDescription = (inputs: MaybeRefSchemaObject[], node: Node): string | undefined => {
  const pending = [...inputs]
  const seen = new Set<MaybeRefSchemaObject>()
  const descriptions = new Set<string>()
  for (const input of pending) {
    if (seen.has(input)) {
      continue
    }
    seen.add(input)
    let description = getReferenceDescription(input)
    if (!description) {
      const fallbackSchemas: SchemaObject[] = []
      visitSchemaReferences(input, (entry, dynamicTarget) => {
        if (!description && isObject(entry)) {
          if (dynamicTarget !== undefined) {
            description = getReferenceDescription(dynamicTarget)
          }
          fallbackSchemas.push(entry as SchemaObject)
        }
      })
      if (!description) {
        for (const schema of fallbackSchemas) {
          pending.push(...getComposedSchemas(schema, node))
        }
        continue
      }
    }
    descriptions.add(description)
    if (descriptions.size > 1) {
      return undefined
    }
  }
  return descriptions.values().next().value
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
        if (properties && Object.hasOwn(properties, name)) {
          return [properties[name]!]
        }
        // If patterns are declared, the name might be covered by one of them instead.
        if ('patternProperties' in entry && Object.keys(entry.patternProperties ?? {}).length) {
          return []
        }
        const additional = 'additionalProperties' in entry ? entry.additionalProperties : undefined
        return isObject(additional) ? [additional] : []
      })
      const text = getPropertyDescription(propertySchemas, value)
      if (text) {
        annotations.push({ offset: key.offset, text })
      }
      visit(value, getApplicableSchemas(propertySchemas, value), depth + 1)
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
