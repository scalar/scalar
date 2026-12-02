import type { SchemaObject } from '@/schemas/v3.2/strict/openapi-document'

import { fitsNumericFormat, getNumericExample } from './get-numeric-example'
import { MAX_NUMERIC_ENUM_VALUES, getNumericOneOfConstraints } from './get-numeric-one-of-matcher'
import { type SchemaPrimitiveType, getSchemaValueMatcher, matchesSchemaType } from './schema-value-type'

const bounds = ['minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum'] as const

type NumericSchema = SchemaObject &
  Partial<Record<(typeof bounds)[number] | 'multipleOf', number>> & {
    type?: SchemaPrimitiveType | SchemaPrimitiveType[]
    format?: string
  }

/** Repair overlapping numeric samples, favoring a usable authored default as the fallback. */
export const getNumericOneOfExample = (schema: NumericSchema, selected: NumericSchema, sample: number): number => {
  const constraints = getNumericOneOfConstraints(schema)
  // The selected schema is a resolved display view. The raw members were checked for reference siblings above.
  const matchesSelected = getSchemaValueMatcher(selected, ['$ref'])
  if (!constraints || !matchesSelected) {
    return sample
  }

  const isExclusive = (value: number): boolean =>
    matchesSelected(value) &&
    fitsNumericFormat(value, schema.format) &&
    fitsNumericFormat(value, selected.format) &&
    constraints.matches(value)
  if (isExclusive(sample)) {
    return sample
  }

  const defaultValue = schema.default
  // Keep the author's value if the generated sample also fails oneOf and overlap is the default's only conflict.
  const fallback = (): number =>
    typeof defaultValue === 'number' &&
    fitsNumericFormat(defaultValue, schema.format) &&
    constraints.overlaps(defaultValue) &&
    !constraints.matches(sample)
      ? defaultValue
      : sample

  // A finite set declared by the parent or selected branch contains every possible sample.
  for (const constraint of [schema, selected]) {
    const values = constraint.const !== undefined ? [constraint.const] : constraint.enum
    if (values) {
      return values.find((value): value is number => typeof value === 'number' && isExclusive(value)) ?? fallback()
    }
  }

  const integer = !matchesSchemaType(schema.type, 0.5) || !matchesSchemaType(selected.type, 0.5)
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

  const branches = constraints.branches.flatMap(({ schema: member }) => (typeof member === 'boolean' ? [] : [member]))
  const boundaries = new Set([fitted])
  for (const branch of [schema, ...branches]) {
    for (const key of bounds) {
      const bound = branch[key]
      if (typeof bound === 'number') {
        boundaries.add(bound)
      }
    }
  }

  const sortedBounds = [...boundaries].sort((first, second) => first - second)
  let closest: number | undefined
  const consider = (value: number): void => {
    if ((closest === undefined || Math.abs(value - fitted) < Math.abs(closest - fitted)) && isExclusive(value)) {
      closest = value
    }
  }
  for (const [index, boundary] of sortedBounds.entries()) {
    consider(boundary)
    const next = sortedBounds[index + 1]
    if (next !== undefined) {
      const middle = Number((boundary / 2 + next / 2).toPrecision(15))
      consider(middle)
    }
    const above = getNumericExample(
      {
        ...candidates,
        exclusiveMinimum: Math.max(candidates.exclusiveMinimum, boundary),
      },
      integer,
      schema.multipleOf,
    )
    consider(above)
    const below = getNumericExample(
      {
        ...candidates,
        exclusiveMaximum: Math.min(candidates.exclusiveMaximum, boundary),
      },
      integer,
      schema.multipleOf,
    )
    consider(below)
  }

  if (closest !== undefined) {
    return closest
  }

  if (!integer && candidates.multipleOf === undefined && schema.multipleOf === undefined) {
    for (const branch of branches) {
      if (typeof branch.multipleOf === 'number') {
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
  for (let offset = 1; offset <= MAX_NUMERIC_ENUM_VALUES + 1; offset++) {
    for (const direction of [1, -1]) {
      const value = fitted + direction * offset * step
      if (isExclusive(value)) {
        return value
      }
    }
  }
  return fallback()
}
