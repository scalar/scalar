import { isObject } from '@scalar/helpers/object/is-object'

import { getResolvedRef } from '@/helpers/get-resolved-ref'
import type { SchemaObject } from '@/schemas/v3.2/strict/openapi-document'

import { getSchemaValueMatcher } from './schema-value-type'

const MAX_BRANCHES = 32
const MAX_ENUM_VALUES = 64
const referenceKeys = new Set(['$ref', '$ref-value', '$status', '$global', '__scalar_'])

/** Filter numeric enum values when the oneOf branches can be evaluated independently. */
export const getNumericEnumOneOfMatcher = (schema: SchemaObject): ((value: unknown) => boolean) | undefined => {
  const { oneOf, enum: values } = schema
  if (
    !oneOf?.length ||
    oneOf.length > MAX_BRANCHES ||
    !values?.length ||
    values.length > MAX_ENUM_VALUES ||
    !values.every((value) => typeof value === 'number')
  ) {
    return undefined
  }

  // The caller evaluates not independently. Other unsupported root assertions still opt out.
  const matchesRoot = getSchemaValueMatcher(schema, ['oneOf', 'not'])
  if (!matchesRoot) {
    return undefined
  }
  const branches = oneOf.map((branch) => {
    if (isObject(branch) && '$ref' in branch && Object.keys(branch).some((key) => !referenceKeys.has(key))) {
      return undefined
    }
    const member = getResolvedRef(branch)
    if (typeof member === 'boolean') {
      return () => member
    }
    if (!isObject(member) || (Array.isArray(member.enum) && member.enum.length > MAX_ENUM_VALUES)) {
      return undefined
    }
    return getSchemaValueMatcher(member)
  })
  if (!branches.every((match) => match !== undefined)) {
    return undefined
  }

  return (value) => {
    if (typeof value !== 'number' || !matchesRoot(value)) {
      return false
    }
    let matched = false
    for (const match of branches) {
      if (match(value)) {
        if (matched) {
          return false
        }
        matched = true
      }
    }
    return matched
  }
}
