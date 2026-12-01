import { isObjectEqual } from '@scalar/helpers/object/is-object-equal'

import { isNumericMultiple } from './get-numeric-example'

/** JSON Schema instance types used when generating examples. */
export type SchemaPrimitiveType = 'string' | 'number' | 'boolean' | 'object' | 'array' | 'null' | 'integer'

const isValueOfType = (value: unknown, targetType: SchemaPrimitiveType): boolean => {
  switch (targetType) {
    case 'string':
      return typeof value === 'string'
    case 'number':
      return typeof value === 'number' && !Number.isNaN(value)
    case 'integer':
      return typeof value === 'number' && Number.isInteger(value)
    case 'boolean':
      return typeof value === 'boolean'
    case 'object':
      return typeof value === 'object' && value !== null && !Array.isArray(value)
    case 'array':
      return Array.isArray(value)
    case 'null':
      return value === null
    default:
      return false
  }
}

/** An absent or empty type in a raw schema leaves the candidate unconstrained. */
export const matchesSchemaType = (
  type: SchemaPrimitiveType | readonly SchemaPrimitiveType[] | null | undefined,
  value: unknown,
): boolean => {
  if (!type) {
    return true
  }
  const types = typeof type === 'string' ? [type] : type
  return types.some((entry) => isValueOfType(value, entry))
}

const numericBounds = ['minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum'] as const
const lengthBounds = ['minLength', 'maxLength'] as const
const metadata = new Set([
  '__scalar_',
  '$global',
  '$status',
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
  'example',
  'default',
  'format',
  'xml',
  'externalDocs',
])
const supported = new Set([...metadata, 'type', 'const', 'enum', ...numericBounds, ...lengthBounds, 'multipleOf'])

const isSchemaType = (type: unknown): type is SchemaPrimitiveType =>
  type === 'string' ||
  type === 'number' ||
  type === 'integer' ||
  type === 'boolean' ||
  type === 'null' ||
  type === 'object' ||
  type === 'array'

const getFiniteNumber = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined

/** Compile the direct assertions used by enum intersection, negation, and numeric oneOf selection. */
export const getSchemaValueMatcher = (
  schema: Record<string, unknown>,
  handledKeywords: readonly string[] = [],
): ((value: unknown) => boolean) | undefined => {
  const { type, const: constant, enum: allowed } = schema
  if (
    Object.keys(schema).some((key) => !supported.has(key) && !handledKeywords.includes(key) && !key.startsWith('x-')) ||
    (type != null && !isSchemaType(type) && !(Array.isArray(type) && type.every(isSchemaType))) ||
    (allowed !== undefined && !Array.isArray(allowed)) ||
    [...numericBounds, ...lengthBounds, 'multipleOf'].some(
      (key) => schema[key] !== undefined && getFiniteNumber(schema[key]) === undefined,
    )
  ) {
    return undefined
  }

  const minimum = getFiniteNumber(schema.minimum) ?? Number.NEGATIVE_INFINITY
  const maximum = getFiniteNumber(schema.maximum) ?? Number.POSITIVE_INFINITY
  const exclusiveMinimum = getFiniteNumber(schema.exclusiveMinimum) ?? Number.NEGATIVE_INFINITY
  const exclusiveMaximum = getFiniteNumber(schema.exclusiveMaximum) ?? Number.POSITIVE_INFINITY
  const multipleOf = getFiniteNumber(schema.multipleOf)
  const minLength = getFiniteNumber(schema.minLength)
  const maxLength = getFiniteNumber(schema.maxLength)
  const exact = Array.isArray(allowed) ? new Set<unknown>(allowed) : undefined
  const structured: unknown[] = Array.isArray(allowed)
    ? allowed.filter((value) => value !== null && typeof value === 'object')
    : []

  return (value) => {
    if (
      !matchesSchemaType(type, value) ||
      (constant !== undefined && !isSchemaValueEqual(constant, value)) ||
      (exact && !exact.has(value) && !structured.some((candidate) => isSchemaValueEqual(candidate, value)))
    ) {
      return false
    }
    if (typeof value === 'number') {
      return (
        Number.isFinite(value) &&
        value >= minimum &&
        value <= maximum &&
        value > exclusiveMinimum &&
        value < exclusiveMaximum &&
        (multipleOf === undefined || isNumericMultiple(value, multipleOf))
      )
    }
    if (typeof value === 'string' && (minLength !== undefined || maxLength !== undefined)) {
      const length = Array.from(value).length
      return length >= (minLength ?? 0) && length <= (maxLength ?? Number.POSITIVE_INFINITY)
    }
    return true
  }
}

/** Structured enum members use JSON equality. */
export const isSchemaValueEqual = (left: unknown, right: unknown): boolean =>
  left === right || isObjectEqual(left, right)
