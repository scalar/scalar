import { unpackProxyShallow } from '@/helpers/unpack-proxy'
import { resolve } from '@/resolve'
import type { MaybeRefSchemaObject, SchemaObject } from '@/schemas/v3.2/strict/schema'

/** Generation settings that affect whether a composed member applies. */
export type AllOfCollectionOptions = {
  mode?: 'read' | 'write'
  originalOpenapiVersion?: string
  openapiVersion?: string
}

/** Collect conjunctive schemas while sharing the traversal budget across nested projections. */
export type AllOfCollector = (input: unknown, schemas: SchemaObject[], depth?: number) => boolean

const MAX_DEPTH = 20

/** Use the declared OpenAPI version when deciding whether assertions beside a reference apply. */
export const createAllOfCollector = (
  options: AllOfCollectionOptions | undefined,
  { maxSchemas = 256, resolvedRoot = false, reverseMembers = false } = {},
): AllOfCollector => {
  let remaining = maxSchemas
  const active = new Set<object>()
  const excluded = options?.mode && ({ read: 'writeOnly', write: 'readOnly' } as const)[options.mode]
  const version = options?.originalOpenapiVersion ?? options?.openapiVersion
  const ignoreRefSiblings = /^(?:2\.0|3\.0)(?:\.|$)/.test(version ?? '')

  const collect: AllOfCollector = (input, schemas, depth = 0) => {
    if (--remaining < 0 || depth > MAX_DEPTH) {
      return false
    }
    if (input === true) {
      return true
    }
    if (!input || typeof input !== 'object') {
      return false
    }
    const identity = unpackProxyShallow(input)
    if (active.has(identity)) {
      return false
    }
    const schema = resolve.schema(input as MaybeRefSchemaObject)
    if (!schema) {
      return false
    }
    if (excluded && schema[excluded]) {
      return true
    }

    active.add(identity)
    try {
      if ('$ref' in input && !(depth === 0 && resolvedRoot)) {
        // A display view spreads siblings over the target. Validation in 3.1+ applies both.
        const {
          $ref: _ref,
          '$ref-value': target,
          $global: _global,
          $status: _status,
          ...siblings
        } = input as Record<string, unknown>
        const hasSiblings = !ignoreRefSiblings && Object.keys(siblings).length > 0
        if (!target || (hasSiblings && !collect(siblings, schemas, depth + 1))) {
          return false
        }
        return collect(target, schemas, depth + 1)
      }
      schemas.push(schema)
      const members = schema.allOf
      if (!members) {
        return true
      }
      if (members.length > remaining) {
        return false
      }
      return (reverseMembers ? [...members].reverse() : members).every((member) => collect(member, schemas, depth + 1))
    } finally {
      active.delete(identity)
    }
  }

  return collect
}
