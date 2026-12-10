import { isObject, isObjectLike } from '@scalar/helpers/object/is-object'

/** Standard enum values and the extensions used to annotate them for display. */
type EnumSchema = {
  enum?: readonly unknown[]
  'x-enum-varnames'?: unknown
  'x-enumNames'?: unknown
  'x-enumDescriptions'?: unknown
  'x-enum-descriptions'?: unknown
}

/** Enum values and display annotations after reading their OpenAPI extension aliases. */
export type EnumDisplay = {
  enum?: readonly unknown[]
  names?: unknown
  descriptions?: unknown
}

/** Read enum metadata, preferring the first spelling when both aliases appear on one schema. */
export const readEnum = (schema?: EnumSchema): EnumDisplay => ({
  enum: Array.isArray(schema?.enum) ? schema.enum : undefined,
  names: schema?.['x-enum-varnames'] ?? schema?.['x-enumNames'],
  descriptions: schema?.['x-enumDescriptions'] ?? schema?.['x-enum-descriptions'],
})

/** One enum value with the label used for keyed descriptions. */
export type EnumEntry = {
  value: unknown
  label: string
  structured: boolean
  name?: string
  description?: string
}

/** Match names and descriptions to enum values before a renderer formats them. */
export const getEnumEntries = (
  { enum: values, names, descriptions }: EnumDisplay = {},
  limit?: number,
): EnumEntry[] => {
  if (!values?.length) {
    return []
  }
  return (limit === undefined ? values : values.slice(0, limit)).map((value, index) => {
    const json = isObjectLike(value) ? JSON.stringify(value) : undefined
    const label = json ?? String(value)
    const name: unknown = Array.isArray(names) ? names[index] : undefined
    let description: unknown
    if (Array.isArray(descriptions)) {
      description = descriptions[index]
    } else if (isObject(descriptions) && Object.hasOwn(descriptions, label)) {
      description = descriptions[label]
    }
    return {
      value,
      label,
      structured: json !== undefined,
      name: typeof name === 'string' ? name : undefined,
      description: typeof description === 'string' && description ? description : undefined,
    }
  })
}
