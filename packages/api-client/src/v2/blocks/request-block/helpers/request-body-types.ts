import { unescapeJsonPointerSegment } from '@scalar/helpers/json/unescape-json-pointer-segment'
import { isObject } from '@scalar/helpers/object/is-object'
import { snapshotSchema } from '@scalar/workspace-store/helpers/snapshot-schema'
import { getExampleFromSchema } from '@scalar/workspace-store/request-example'
import { resolve } from '@scalar/workspace-store/resolve'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { MaybeRefSchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/schema'
import { applyEdits, modify } from 'jsonc-parser'

/** One discriminator value and the position of its schema in the request body's union. */
export type RequestBodyTypeOption = { id: string; label: string; index: number }

/** A discriminated object at a specific location in the current request body. */
export type RequestBodyTypeField = {
  key: string
  path: (string | number)[]
  name: string
  propertyName: string
  keyword: 'oneOf' | 'anyOf'
  schema: SchemaObject
  options: RequestBodyTypeOption[]
  selected?: RequestBodyTypeOption
  value: unknown
}

const readProperty = (object: unknown, key: string): unknown =>
  isObject(object) && Object.hasOwn(object, key) ? object[key] : undefined

const componentPrefix = '#/components/schemas/'

const getComponentName = (reference: string): string | undefined =>
  reference.startsWith(componentPrefix)
    ? unescapeJsonPointerSegment(reference.slice(componentPrefix.length))
    : undefined

const getFieldName = (path: RequestBodyTypeField['path']): string =>
  path.reduce<string>((name, part) => {
    if (typeof part === 'number') {
      return `${name}[${part}]`
    }
    return name ? `${name}.${part}` : part
  }, '')

/** Find pickers in the body and in the active alternatives of its nested values. */
export const getRequestBodyTypeFields = (schema: SchemaObject | undefined, value: unknown): RequestBodyTypeField[] => {
  const fields = new Map<string, RequestBodyTypeField>()
  const visit = (
    input: MaybeRefSchemaObject | boolean | undefined,
    current: unknown,
    path: (string | number)[],
    ancestors: Set<MaybeRefSchemaObject>,
    canSelect = true,
  ): void => {
    const resolved = resolve.schema(input)
    if (!resolved || !input || typeof input === 'boolean' || ancestors.has(input)) {
      return
    }

    ancestors.add(input)
    try {
      const keyword = resolved.oneOf ? 'oneOf' : 'anyOf'
      const members = resolved[keyword]
      const discriminator = resolved.discriminator
      if (members && discriminator) {
        const mapping = discriminator.mapping ?? {}
        const options = members.flatMap((member, index) => {
          const variant = resolve.schema(member)
          if (!variant || !('$ref' in member) || typeof member.$ref !== 'string') {
            return []
          }
          const reference = member.$ref
          const component = getComponentName(reference)
          const values = Object.entries(mapping).flatMap(([tag, target]) =>
            target === reference || target === component ? [tag] : [],
          )

          if (!values.length && component !== undefined && !Object.hasOwn(mapping, component)) {
            values.push(component)
          }
          return values.map((id) => ({ id, label: variant.title || id, index }))
        })
        const tag = readProperty(current, discriminator.propertyName)
        const findMember = (target: string): number =>
          members.findIndex(
            (member) =>
              '$ref' in member &&
              typeof member.$ref === 'string' &&
              (member.$ref === target || getComponentName(member.$ref) === target),
          )
        // Explicit mappings take precedence, even when the target is unresolved.
        const index = typeof tag === 'string' ? findMember(Object.hasOwn(mapping, tag) ? mapping[tag]! : tag) : -1
        const defaultIndex =
          discriminator.defaultMapping !== undefined && !(typeof tag === 'string' && Object.hasOwn(mapping, tag))
            ? findMember(discriminator.defaultMapping)
            : -1
        const selectedIndex = index >= 0 ? index : defaultIndex
        const selected =
          options.find(({ id }) => id === tag) ?? options.find((option) => option.index === selectedIndex)
        // An optional object can be initialized with a type even if it is absent from the draft.
        if (canSelect && new Set(options.map(({ index }) => index)).size > 1) {
          const key = JSON.stringify(path)
          if (!fields.has(key)) {
            fields.set(key, {
              key,
              path,
              name: getFieldName(path),
              propertyName: discriminator.propertyName,
              keyword,
              schema: resolved,
              options,
              selected,
              value: current,
            })
          }
        }
        if (selectedIndex >= 0) {
          visit(members[selectedIndex], current, path, ancestors, false)
        }
      }

      const transparentWrapper =
        resolved.allOf?.length === 1 &&
        Object.keys(resolved).every((key) => ['allOf', 'title', 'description', '$ref', '__scalar_'].includes(key))
      for (const member of resolved.allOf ?? []) {
        // A choice in an intersection cannot generate the entire value without its siblings.
        visit(member, current, path, ancestors, canSelect && transparentWrapper)
      }
      if (isObject(current)) {
        const properties = 'properties' in resolved ? (resolved.properties ?? {}) : {}
        for (const [key, child] of Object.entries(properties)) {
          visit(child, readProperty(current, key), [...path, key], new Set())
        }
        const additional = 'additionalProperties' in resolved ? resolved.additionalProperties : undefined
        if (additional && typeof additional === 'object') {
          for (const [key, entry] of Object.entries(current)) {
            if (!Object.hasOwn(properties, key)) {
              visit(additional, entry, [...path, key], new Set())
            }
          }
        }
      }
      if (Array.isArray(current) && ('items' in resolved || 'prefixItems' in resolved)) {
        const items = 'items' in resolved ? resolved.items : undefined
        const prefix = 'prefixItems' in resolved ? resolved.prefixItems : undefined
        current.forEach((item, index) => visit(prefix?.[index] ?? items, item, [...path, index], new Set()))
      }
    } finally {
      ancestors.delete(input)
    }
  }

  visit(schema, value, [], new Set())
  return [...fields.values()]
}

/** Generate the object at the selected field, retaining its surrounding schema constraints. */
export const getRequestBodyTypeExample = (
  field: RequestBodyTypeField,
  option: RequestBodyTypeOption,
  openapiVersion?: string,
  jsonSchemaDialect?: string,
): Record<string, unknown> | undefined => {
  const example = getExampleFromSchema(snapshotSchema(field.schema), {
    mode: 'write',
    openapiVersion,
    jsonSchemaDialect,
    compositionSelection: { [field.keyword]: option.index },
  })
  if (!isObject(example)) {
    return undefined
  }

  // Keep the generator's omission of a read-only or optional discriminator. When a tag is
  // present, use the selected mapping key instead of the default alias for this branch.
  return Object.hasOwn(example, field.propertyName) ? { ...example, [field.propertyName]: option.id } : example
}

/** Replace the selected object without mutating the draft or touching sibling fields. */
export const replaceRequestBodyType = (
  text: string,
  path: RequestBodyTypeField['path'],
  replacement: Record<string, unknown>,
): string => {
  if (!path.length) {
    return JSON.stringify(replacement, null, 2)
  }
  // Patch the JSON text so values outside the selected object keep their original precision.
  const edits = modify(text, path, replacement, {
    isArrayInsertion: false,
    formattingOptions: { insertSpaces: true, tabSize: 2 },
  })
  return applyEdits(text, edits)
}
