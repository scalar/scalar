import { isObject } from '@scalar/helpers/object/is-object'

import { getResolvedRef } from '@/helpers/get-resolved-ref'
import type { SchemaObject } from '@/schemas/v3.2/strict/openapi-document'

import { type AllOfCollectionOptions, createAllOfCollector } from './collect-example-all-of'
import { type SchemaPrimitiveType, getSchemaValueMatcher } from './schema-value-type'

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

const isScalarType = (type: unknown): type is Exclude<SchemaPrimitiveType, 'object' | 'array'> =>
  type === 'string' || type === 'number' || type === 'integer' || type === 'boolean' || type === 'null'

/** Match supported exclusions without compiling arbitrary subschemas in the example generator. */
export const getScalarExampleNegation = (
  schema: SchemaObject,
  matchesNumericOneOf: boolean,
): ((value: unknown) => boolean) | undefined => {
  const negated = resolveConstraint(schema.not)
  if (
    !negated ||
    !hasOnlyKeywords(negated, ['type', 'const', 'enum']) ||
    (!matchesNumericOneOf && !hasOnlyKeywords(schema, ['$schema', 'type', 'enum', 'not'])) ||
    !schema.enum?.every(isScalar)
  ) {
    return undefined
  }
  const { type, const: forbiddenValue, enum: forbiddenValues } = negated
  if (
    (forbiddenValue === undefined && !Array.isArray(forbiddenValues)) ||
    (forbiddenValue !== undefined && !isScalar(forbiddenValue)) ||
    (forbiddenValues !== undefined && (!Array.isArray(forbiddenValues) || !forbiddenValues.every(isScalar))) ||
    (type !== undefined && !isScalarType(type))
  ) {
    return undefined
  }

  return getSchemaValueMatcher(negated)
}

const MAX_COMPOSITION_MEMBERS = 128
const MAX_OMISSION_ATTEMPTS = 256

type ObjectExampleNegation = {
  forbidden: string[][]
  required: Set<string>
  minProperties: number
  describesObject: boolean
}

let objectExampleNegationCache = new WeakMap<SchemaObject, ObjectExampleNegation | undefined>()

/** Resolved constraints are shared only within one generation walk. */
export const resetObjectExampleNegationCache = (): void => {
  objectExampleNegationCache = new WeakMap()
}

const collectObjectExampleNegation = (
  schema: SchemaObject,
  options: AllOfCollectionOptions | undefined,
): ObjectExampleNegation | undefined => {
  const branches: SchemaObject[] = []
  const collect = createAllOfCollector(options, {
    maxSchemas: MAX_COMPOSITION_MEMBERS,
    resolvedRoot: true,
    // Preserve which optional field is omitted first when several choices satisfy the same schema.
    reverseMembers: true,
  })
  if (!collect(schema, branches)) {
    return undefined
  }

  const required = new Set<string>()
  const forbidden: string[][] = []
  let minProperties = 0
  let describesObject = false
  for (const branch of branches) {
    // These constraints can make a deletion change which object schemas apply.
    if (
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
    describesObject ||=
      ('type' in branch && branch.type === 'object') || ('properties' in branch && isObject(branch.properties))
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
  }

  return forbidden.length > 0 ? { forbidden, required, minProperties, describesObject } : undefined
}

const getObjectExampleNegation = (
  schema: SchemaObject,
  options: AllOfCollectionOptions | undefined,
): ObjectExampleNegation | undefined => {
  if (schema.not === undefined && !schema.allOf?.length) {
    return undefined
  }
  if (objectExampleNegationCache.has(schema)) {
    return objectExampleNegationCache.get(schema)
  }
  const constraints = collectObjectExampleNegation(schema, options)
  objectExampleNegationCache.set(schema, constraints)
  return constraints
}

/** Use the object composition walker for array items whose examples need a presence check after merging. */
export const hasObjectExampleNegation = (schema: SchemaObject, options: AllOfCollectionOptions | undefined): boolean =>
  getObjectExampleNegation(schema, options)?.describesObject === true

/** Only deletions whose effect can be determined from the assembled object are attempted. */
export const applyObjectExampleNegation = (
  schema: SchemaObject,
  value: Record<string, unknown>,
  options: AllOfCollectionOptions | undefined,
): Record<string, unknown> | undefined => {
  const constraints = getObjectExampleNegation(schema, options)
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
  const findOmissions = (): 'found' | 'infeasible' | 'exhausted' => {
    const group = matched.find((names) => !names.some((name) => omitted.has(name)))
    if (!group) {
      return 'found'
    }
    if (omitted.size >= budget) {
      return 'infeasible'
    }
    for (const name of group) {
      if (attempts-- <= 0) {
        return 'exhausted'
      }
      omitted.add(name)
      const result = findOmissions()
      if (result !== 'infeasible') {
        return result
      }
      omitted.delete(name)
    }
    return 'infeasible'
  }

  switch (findOmissions()) {
    case 'found':
      return Object.fromEntries(entries.filter(([name]) => !omitted.has(name)))
    case 'infeasible':
      return undefined
    case 'exhausted':
      // An unfinished search does not show that the example must be omitted.
      return value
  }
}
