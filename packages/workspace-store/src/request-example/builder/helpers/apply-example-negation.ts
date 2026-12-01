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

/** Match supported exclusions without compiling arbitrary subschemas in the example generator. */
export const getScalarExampleNegation = (
  schema: SchemaObject,
  isValueOfType: (value: unknown, type: unknown) => boolean,
): ((value: unknown) => boolean) | undefined => {
  const negated = resolveConstraint(schema.not)
  if (
    !negated ||
    !hasOnlyKeywords(negated, ['type', 'const', 'enum']) ||
    !hasOnlyKeywords(schema, ['$schema', 'type', 'enum', 'not']) ||
    !schema.enum?.every(isScalar)
  ) {
    return undefined
  }
  const { type, const: forbiddenValue, enum: forbiddenValues } = negated
  if (
    (forbiddenValue === undefined && !Array.isArray(forbiddenValues)) ||
    (forbiddenValue !== undefined && !isScalar(forbiddenValue)) ||
    (forbiddenValues !== undefined && (!Array.isArray(forbiddenValues) || !forbiddenValues.every(isScalar))) ||
    (type !== undefined &&
      (typeof type !== 'string' || !['string', 'number', 'integer', 'boolean', 'null'].includes(type)))
  ) {
    return undefined
  }

  const forbidden = Array.isArray(forbiddenValues) ? new Set<unknown>(forbiddenValues) : undefined
  return (value) =>
    (type === undefined || isValueOfType(value, type)) &&
    (forbiddenValue === undefined || value === forbiddenValue) &&
    (forbidden === undefined || forbidden.has(value))
}

const MAX_COMPOSITION_MEMBERS = 128
const MAX_OMISSION_ATTEMPTS = 256

const getObjectExampleNegation = (
  schema: SchemaObject,
): { forbidden: string[][]; required: Set<string>; minProperties: number; describesObject: boolean } | undefined => {
  if (schema.not === undefined && !schema.allOf?.length) {
    return undefined
  }

  const pending: Record<string, unknown>[] = [schema]
  const seen = new Set<Record<string, unknown>>()
  const required = new Set<string>()
  const forbidden: string[][] = []
  let minProperties = 0
  let describesObject = false
  while (pending.length > 0) {
    const branch = pending.pop()!
    if (seen.has(branch)) {
      continue
    }
    const members: unknown[] = Array.isArray(branch.allOf) ? branch.allOf : []
    // These constraints can make a deletion change which object schemas apply.
    if (
      seen.size + pending.length + members.length >= MAX_COMPOSITION_MEMBERS ||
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
      return undefined
    }
    seen.add(branch)
    describesObject ||= branch.type === 'object' || isObject(branch.properties)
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
        !negated ||
        !hasOnlyKeywords(negated, ['type', 'required']) ||
        (negated.type !== undefined && negated.type !== 'object') ||
        !Array.isArray(negated.required) ||
        !negated.required.every((name): name is string => typeof name === 'string')
      ) {
        return undefined
      }
      forbidden.push(negated.required)
    }
    for (const member of members) {
      const resolved = resolveConstraint(member)
      if (!resolved) {
        return undefined
      }
      pending.push(resolved)
    }
  }

  return forbidden.length > 0 ? { forbidden, required, minProperties, describesObject } : undefined
}

/** Use the object composition walker for array items whose examples need a presence check after merging. */
export const hasObjectExampleNegation = (schema: SchemaObject): boolean =>
  getObjectExampleNegation(schema)?.describesObject === true

/** Only deletions whose effect can be determined from the assembled object are attempted. */
export const applyObjectExampleNegation = (
  schema: SchemaObject,
  value: Record<string, unknown>,
): Record<string, unknown> | undefined => {
  const constraints = getObjectExampleNegation(schema)
  if (!constraints) {
    return value
  }

  const { forbidden, required, minProperties } = constraints
  const matched = forbidden
    .filter((names) => names.every((name) => Object.hasOwn(value, name)))
    .map((names) => names.filter((name) => !required.has(name)))
    .sort((left, right) => left.length - right.length)
  if (matched.length === 0) {
    return value
  }

  const entries = Object.entries(value)
  const budget = entries.length - minProperties
  const omitted = new Set<string>()
  let attempts = MAX_OMISSION_ATTEMPTS
  // Try another optional key if the current choice consumes too much of the
  // budget. The attempt limit bounds work for large combinations of exclusions.
  const findOmissions = (): boolean => {
    const group = matched.find((names) => !names.some((name) => omitted.has(name)))
    if (!group) {
      return true
    }
    if (omitted.size >= budget) {
      return false
    }
    for (const name of group) {
      if (attempts-- <= 0) {
        break
      }
      omitted.add(name)
      if (findOmissions()) {
        return true
      }
      omitted.delete(name)
    }
    return false
  }

  return findOmissions() ? Object.fromEntries(entries.filter(([name]) => !omitted.has(name))) : undefined
}
