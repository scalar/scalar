import { isObject } from '@scalar/helpers/object/is-object'

import { getResolvedRef } from '@/helpers/get-resolved-ref'
import type { SchemaObject } from '@/schemas/v3.2/strict/openapi-document'

const annotationKeywords = new Set([
  '__scalar_',
  '$global',
  '$status',
  'title',
  'description',
  'deprecated',
  'readOnly',
  'writeOnly',
  'example',
  'examples',
  'default',
  'externalDocs',
  'xml',
])

const hasOnlyKeywords = (schema: object, keywords: string[]): boolean =>
  Object.keys(schema).every((key) => keywords.includes(key) || annotationKeywords.has(key) || key.startsWith('x-'))

/** Sibling assertions on a reference need their own evaluation. */
const resolveConstraint = (schema: unknown): Record<string, unknown> | undefined => {
  if (isObject(schema) && '$ref' in schema && !hasOnlyKeywords(schema, ['$ref', '$ref-value'])) {
    return undefined
  }
  const resolved = getResolvedRef(schema)
  return isObject(resolved) && !('$ref' in resolved) ? resolved : undefined
}

const isScalar = (value: unknown): value is string | number | boolean | null =>
  value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'

/** Find a generated enum value outside a negated scalar const or enum. */
export const getNegatedEnumExample = (
  schema: SchemaObject,
  values: unknown[],
  allowsType: (value: unknown) => boolean,
): unknown => {
  const negated = resolveConstraint(schema.not)
  if (
    !isObject(negated) ||
    !hasOnlyKeywords(negated, ['type', 'const', 'enum']) ||
    !hasOnlyKeywords(schema, ['$schema', 'type', 'enum', 'not']) ||
    !values.every(isScalar)
  ) {
    return values[0]
  }
  const { type, const: forbiddenValue, enum: forbiddenValues } = negated
  if (
    (forbiddenValue === undefined && !Array.isArray(forbiddenValues)) ||
    (forbiddenValue !== undefined && !isScalar(forbiddenValue)) ||
    (forbiddenValues !== undefined && (!Array.isArray(forbiddenValues) || !forbiddenValues.every(isScalar))) ||
    (type !== undefined &&
      (typeof type !== 'string' || !['string', 'number', 'integer', 'boolean', 'null'].includes(type)))
  ) {
    return values[0]
  }

  return values.find((value) => {
    if (!allowsType(value)) {
      return false
    }
    const matchesType =
      type === undefined ||
      (value === null ? type === 'null' : type === typeof value || (type === 'integer' && Number.isInteger(value)))
    return (
      !matchesType ||
      (forbiddenValue !== undefined && value !== forbiddenValue) ||
      (Array.isArray(forbiddenValues) && !forbiddenValues.includes(value))
    )
  })
}

/** Only deletions whose effect can be determined from the assembled object are attempted. */
export const applyObjectExampleNegation = (
  schema: SchemaObject,
  value: Record<string, unknown>,
): Record<string, unknown> | undefined => {
  if (schema.not === undefined && !schema.allOf?.length) {
    return value
  }

  const pending: Record<string, unknown>[] = [schema]
  const seen = new Set<Record<string, unknown>>()
  const required = new Set<string>()
  const forbidden: string[][] = []
  let minProperties = 0
  while (pending.length > 0) {
    const branch = pending.pop()!
    if (seen.has(branch)) {
      continue
    }
    const members: unknown[] = Array.isArray(branch.allOf) ? branch.allOf : []
    // These constraints can make a deletion change which object schemas apply.
    if (
      seen.size + pending.length + members.length >= 128 ||
      [
        'anyOf',
        'oneOf',
        'if',
        'dependentSchemas',
        'dependentRequired',
        'dependencies',
        '$dynamicRef',
        'discriminator',
        'example',
        'examples',
        'default',
        'enum',
        'const',
      ].some((key) => key in branch)
    ) {
      return value
    }
    seen.add(branch)
    if ('required' in branch && Array.isArray(branch.required)) {
      for (const name of branch.required) {
        if (typeof name === 'string') {
          required.add(name)
        }
      }
    }
    if ('minProperties' in branch && typeof branch.minProperties === 'number') {
      minProperties = Math.max(minProperties, branch.minProperties)
    }
    if (branch.not !== undefined) {
      const negated = resolveConstraint(branch.not)
      if (
        !isObject(negated) ||
        !hasOnlyKeywords(negated, ['type', 'required']) ||
        (negated.type !== undefined && negated.type !== 'object') ||
        !Array.isArray(negated.required) ||
        !negated.required.every((name): name is string => typeof name === 'string')
      ) {
        return value
      }
      forbidden.push(negated.required)
    }
    for (const member of members) {
      const resolved = resolveConstraint(member)
      if (!resolved) {
        return value
      }
      pending.push(resolved)
    }
  }

  const matched = forbidden.filter((names) => names.every((name) => Object.hasOwn(value, name)))
  if (matched.length === 0) {
    return value
  }

  // Every forbidden group must lose at least one key. Prefer a key shared by
  // several groups so that the generated value keeps as many properties as possible.
  const optional = new Map<string, number>()
  for (const names of matched) {
    for (const name of names) {
      if (!required.has(name)) {
        optional.set(name, (optional.get(name) ?? 0) + 1)
      }
    }
  }
  const omitted = new Set<string>()
  for (const names of matched) {
    if (names.some((name) => omitted.has(name))) {
      continue
    }
    const name = names.reduce<string | undefined>((best, candidate) => {
      const count = optional.get(candidate)
      return count !== undefined && (best === undefined || count > (optional.get(best) ?? 0)) ? candidate : best
    }, undefined)
    if (name === undefined) {
      return undefined
    }
    omitted.add(name)
  }
  const entries = Object.entries(value).filter(([name]) => !omitted.has(name))
  return entries.length >= minProperties ? Object.fromEntries(entries) : undefined
}
