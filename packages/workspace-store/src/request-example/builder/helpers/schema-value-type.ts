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
