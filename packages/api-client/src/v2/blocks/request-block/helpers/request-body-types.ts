import { unescapeJsonPointerSegment } from '@scalar/helpers/json/unescape-json-pointer-segment'
import { isObject } from '@scalar/helpers/object/is-object'
import { snapshotSchema } from '@scalar/workspace-store/helpers/snapshot-schema'
import { getExampleFromSchema } from '@scalar/workspace-store/request-example'
import { resolve } from '@scalar/workspace-store/resolve'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { MaybeRefSchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/schema'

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
        const options = members.flatMap((member, index) => {
          const variant = resolve.schema(member)
          if (!variant || !('$ref' in member) || typeof member.$ref !== 'string') {
            return []
          }
          const reference = member.$ref
          const component = reference.startsWith(componentPrefix)
            ? unescapeJsonPointerSegment(reference.slice(componentPrefix.length))
            : undefined
          const mapping = discriminator.mapping ?? {}
          const values = Object.entries(mapping).flatMap(([tag, target]) =>
            target === reference || target === component ? [tag] : [],
          )

          if (!values.length && component !== undefined && !Object.hasOwn(mapping, component)) {
            values.push(component)
          }
          return values.map((id) => ({ id, label: variant.title || id, index }))
        })
        const selected = options.find(({ id }) => id === readProperty(current, discriminator.propertyName))
        // An optional object can be initialized with a type even if it is absent from the draft.
        if (canSelect && new Set(options.map(({ index }) => index)).size > 1) {
          const key = JSON.stringify(path)
          if (!fields.has(key)) {
            fields.set(key, {
              key,
              path,
              name: path.reduce<string>(
                (name, part) => (typeof part === 'number' ? `${name}[${part}]` : name ? `${name}.${part}` : part),
                '',
              ),
              propertyName: discriminator.propertyName,
              keyword,
              schema: resolved,
              options,
              selected,
              value: current,
            })
          }
        }
        if (selected) {
          visit(members[selected.index], current, path, ancestors, false)
        }
      }

      for (const member of resolved.allOf ?? []) {
        // A choice embedded in an intersection cannot replace the enclosing value on its own.
        // Its object properties still contribute any nested pickers.
        visit(member, current, path, ancestors, false)
      }
      if (isObject(current) && 'properties' in resolved) {
        for (const [key, child] of Object.entries(resolved.properties ?? {})) {
          visit(child, readProperty(current, key), [...path, key], new Set())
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
  value: unknown,
  path: RequestBodyTypeField['path'],
  replacement: Record<string, unknown>,
): unknown => {
  if (!path.length) {
    return replacement
  }
  const [key, ...rest] = path
  if (typeof key === 'number' && Array.isArray(value)) {
    return value.map((item, index) => (index === key ? replaceRequestBodyType(item, rest, replacement) : item))
  }
  if (typeof key === 'string' && isObject(value)) {
    return { ...value, [key]: replaceRequestBodyType(readProperty(value, key), rest, replacement) }
  }
  return value
}
