import { resolve } from '@/resolve'
import type { SchemaObject } from '@/schemas/v3.2/strict/openapi-document'

import { fitsNumericFormat, getNumericExample, isNumericMultiple } from './get-numeric-example'

const bounds = ['minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum'] as const
const maxBranches = 32
const maxEnumValues = 64
const supportedKeywords = new Set([
  ...bounds,
  '__scalar_',
  '$status',
  '$global',
  'type',
  'const',
  'enum',
  'multipleOf',
  'format',
  '$ref',
  '$id',
  '$schema',
  '$anchor',
  '$comment',
  '$defs',
  'definitions',
  'title',
  'description',
  'deprecated',
  'readOnly',
  'writeOnly',
  'examples',
  'default',
  'example',
  'xml',
  'externalDocs',
])

type NumericSchema = Partial<Record<(typeof bounds)[number], number>> & {
  type?: string | string[]
  const?: unknown
  enum?: unknown[]
  multipleOf?: number
  format?: string
}

const isNumericSchema = (schema: SchemaObject | undefined, holder = false): schema is SchemaObject & NumericSchema =>
  !!schema &&
  Object.keys(schema).every(
    (key) => supportedKeywords.has(key) || key.startsWith('x-') || (holder && key === 'oneOf'),
  ) &&
  bounds.every((key) => !(key in schema) || typeof (schema as NumericSchema)[key] === 'number') &&
  (!('multipleOf' in schema) || (typeof schema.multipleOf === 'number' && Number.isFinite(schema.multipleOf))) &&
  (!schema.enum || schema.enum.length <= maxEnumValues)

const getNumericBranches = (schema: SchemaObject): (SchemaObject & NumericSchema)[] | undefined => {
  if (!schema.oneOf?.length || schema.oneOf.length > maxBranches) {
    return undefined
  }

  const branches = schema.oneOf.map((branch) => resolve.schema(branch))
  return branches.every((branch) => isNumericSchema(branch)) ? branches : undefined
}

const supportsType = (schema: NumericSchema, type: 'number' | 'integer'): boolean =>
  schema.type === undefined || (Array.isArray(schema.type) ? schema.type.includes(type) : schema.type === type)

const matches = (schema: NumericSchema, value: number): boolean =>
  Number.isFinite(value) &&
  (supportsType(schema, 'number') || (Number.isInteger(value) && supportsType(schema, 'integer'))) &&
  (schema.const === undefined || schema.const === value) &&
  (schema.enum === undefined || schema.enum.includes(value)) &&
  value >= (schema.minimum ?? Number.NEGATIVE_INFINITY) &&
  value <= (schema.maximum ?? Number.POSITIVE_INFINITY) &&
  value > (schema.exclusiveMinimum ?? Number.NEGATIVE_INFINITY) &&
  value < (schema.exclusiveMaximum ?? Number.POSITIVE_INFINITY) &&
  (schema.multipleOf === undefined || isNumericMultiple(value, schema.multipleOf))

const matchesOneOf = (branches: NumericSchema[], value: number): boolean => {
  let matchesBranch = false
  for (const branch of branches) {
    if (matches(branch, value)) {
      if (matchesBranch) {
        return false
      }
      matchesBranch = true
    }
  }
  return matchesBranch
}

/** Check declared numeric values against the supported direct assertions before using them as examples. */
export const getNumericOneOfMatcher = (schema: SchemaObject): ((value: number) => boolean) | undefined => {
  const branches = schema.oneOf && isNumericSchema(schema, true) ? getNumericBranches(schema) : undefined
  return branches ? (value) => matches(schema, value) && matchesOneOf(branches, value) : undefined
}

/**
 * Repair a numeric sample when its selected branch overlaps another branch. Search around each
 * boundary with the numeric sampler so integer steps, strict bounds, and precision still apply.
 * Working outside this subset would require evaluating other JSON Schema applicators.
 */
export const getNumericOneOfExample = (
  schema: SchemaObject,
  selected: SchemaObject,
  sample: number,
): number | undefined => {
  if (!isNumericSchema(schema, true) || !isNumericSchema(selected)) {
    return sample
  }
  const branches = getNumericBranches(schema)
  if (!branches) {
    return sample
  }

  const isExclusive = (value: number): boolean =>
    matches(schema, value) &&
    matches(selected, value) &&
    fitsNumericFormat(value, schema.format) &&
    fitsNumericFormat(value, selected.format) &&
    matchesOneOf(branches, value)
  if (isExclusive(sample)) {
    return sample
  }

  // A finite set declared by the parent or selected branch contains every possible sample.
  for (const constraint of [schema, selected]) {
    const values = constraint.const !== undefined ? [constraint.const] : constraint.enum
    if (values) {
      return values.find((value): value is number => typeof value === 'number' && isExclusive(value))
    }
  }

  const integer = !supportsType(schema, 'number') || !supportsType(selected, 'number')
  const candidates = {
    minimum: Math.max(schema.minimum ?? Number.NEGATIVE_INFINITY, selected.minimum ?? Number.NEGATIVE_INFINITY),
    maximum: Math.min(schema.maximum ?? Number.POSITIVE_INFINITY, selected.maximum ?? Number.POSITIVE_INFINITY),
    exclusiveMinimum: Math.max(
      schema.exclusiveMinimum ?? Number.NEGATIVE_INFINITY,
      selected.exclusiveMinimum ?? Number.NEGATIVE_INFINITY,
    ),
    exclusiveMaximum: Math.min(
      schema.exclusiveMaximum ?? Number.POSITIVE_INFINITY,
      selected.exclusiveMaximum ?? Number.POSITIVE_INFINITY,
    ),
    format: selected.format ?? schema.format,
    multipleOf: selected.multipleOf,
  }
  const fitted = getNumericExample(candidates, integer, schema.multipleOf)
  if (isExclusive(fitted)) {
    return fitted
  }

  const boundaries = new Set([fitted])
  for (const branch of [schema, ...branches]) {
    for (const key of bounds) {
      const bound = branch[key]
      if (bound !== undefined) {
        boundaries.add(bound)
      }
    }
  }

  const sortedBounds = [...boundaries].sort((first, second) => first - second)
  for (const [index, boundary] of sortedBounds.entries()) {
    if (isExclusive(boundary)) {
      return boundary
    }
    const next = sortedBounds[index + 1]
    if (next !== undefined) {
      const middle = Number((boundary / 2 + next / 2).toPrecision(15))
      if (isExclusive(middle)) {
        return middle
      }
    }
    const above = getNumericExample(
      {
        ...candidates,
        exclusiveMinimum: Math.max(candidates.exclusiveMinimum, boundary),
      },
      integer,
      schema.multipleOf,
    )
    if (isExclusive(above)) {
      return above
    }
    const below = getNumericExample(
      {
        ...candidates,
        exclusiveMaximum: Math.min(candidates.exclusiveMaximum, boundary),
      },
      integer,
      schema.multipleOf,
    )
    if (isExclusive(below)) {
      return below
    }
  }

  if (!integer && candidates.multipleOf === undefined && schema.multipleOf === undefined) {
    for (const branch of branches) {
      if (branch.multipleOf !== undefined) {
        const halfStep = branch.multipleOf / 2
        for (const value of [fitted + halfStep, fitted - halfStep]) {
          if (isExclusive(value)) {
            return value
          }
        }
      }
    }
  }

  // A sibling can overlap through a type or a finite set with no bounds.
  const step = candidates.multipleOf ?? schema.multipleOf ?? (integer ? 1 : 0.5)
  for (let offset = 1; offset <= maxEnumValues + 1; offset++) {
    for (const direction of [1, -1]) {
      const value = fitted + direction * offset * step
      if (isExclusive(value)) {
        return value
      }
    }
  }
  return undefined
}
