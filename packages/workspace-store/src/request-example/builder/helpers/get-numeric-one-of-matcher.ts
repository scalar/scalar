import { isObject } from '@scalar/helpers/object/is-object'

import { followReferenceChain } from '@/helpers/get-resolved-ref'
import type { SchemaObject } from '@/schemas/v3.2/strict/openapi-document'

import { getSchemaValueMatcher } from './schema-value-type'

const MAX_BRANCHES = 32
/** Bound the number of enum values considered during numeric example generation. */
export const MAX_NUMERIC_ENUM_VALUES = 64
const referenceKeys = new Set(['$ref', '$ref-value', '$status', '$global', '__scalar_'])

type NumericOneOfBranch = {
  schema: Record<string, unknown> | boolean
  matches: (value: unknown) => boolean
}

const hasBoundedEnum = (values: unknown): boolean => !Array.isArray(values) || values.length <= MAX_NUMERIC_ENUM_VALUES

/** Compile a numeric oneOf using the direct assertions shared with allOf and not. */
export const getNumericOneOfConstraints = (
  schema: SchemaObject,
  handledKeywords: readonly string[] = [],
):
  | {
      branches: NumericOneOfBranch[]
      matches: (value: unknown) => boolean
      overlaps: (value: number) => boolean
    }
  | undefined => {
  const { oneOf } = schema
  if (!oneOf?.length || oneOf.length > MAX_BRANCHES || !hasBoundedEnum(schema.enum)) {
    return undefined
  }
  // The resolved root can retain its original reference for display.
  const matchesRoot = getSchemaValueMatcher(schema, ['oneOf', '$ref', ...handledKeywords])
  if (!matchesRoot) {
    return undefined
  }

  const branches: NumericOneOfBranch[] = []
  for (const branch of oneOf) {
    let hasReferenceSiblings = false
    const { value: member } = followReferenceChain(branch, (reference) => {
      hasReferenceSiblings ||= Object.keys(reference).some((key) => !referenceKeys.has(key))
    })
    if (hasReferenceSiblings) {
      return undefined
    }
    if (typeof member === 'boolean') {
      branches.push({ schema: member, matches: () => member })
      continue
    }
    if (!isObject(member) || !hasBoundedEnum(member.enum)) {
      return undefined
    }
    const matches = getSchemaValueMatcher(member)
    if (!matches) {
      return undefined
    }
    branches.push({ schema: member, matches })
  }

  const countMatches = (value: unknown): 0 | 1 | 2 => {
    if (typeof value !== 'number' || !matchesRoot(value)) {
      return 0
    }
    let matches: 0 | 1 = 0
    for (const branch of branches) {
      if (branch.matches(value)) {
        if (matches === 1) {
          return 2
        }
        matches = 1
      }
    }
    return matches
  }

  return {
    branches,
    matches: (value) => countMatches(value) === 1,
    overlaps: (value) => countMatches(value) === 2,
  }
}

/** Filter numeric enum values while the caller independently applies supported negation. */
export const getNumericEnumOneOfMatcher = (schema: SchemaObject): ((value: unknown) => boolean) | undefined =>
  schema.enum?.length &&
  schema.enum.length <= MAX_NUMERIC_ENUM_VALUES &&
  schema.enum.every((value) => typeof value === 'number')
    ? getNumericOneOfConstraints(schema, ['not'])?.matches
    : undefined
