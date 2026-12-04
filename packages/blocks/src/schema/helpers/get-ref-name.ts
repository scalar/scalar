import { decodeUriFragment } from '@scalar/helpers/json/decode-uri-fragment'
import { parseDecodedJsonPointer } from '@scalar/helpers/json/parse-decoded-json-pointer'
import { REGEX } from '@scalar/helpers/regex/regex-helpers'

export const COMPONENT_SCHEMAS_REF_PREFIX = '#/components/schemas/'

/** Decode a reference fragment and read its JSON Pointer segments. */
export const getRefPointer = (ref: string): string[] | undefined => {
  const fragmentStart = ref.indexOf('#')
  return fragmentStart === -1 ? undefined : parseDecodedJsonPointer(decodeUriFragment(ref.slice(fragmentStart + 1)))
}

/** Read the final reference segment as written in the original reference. */
export const getRawRefName = (ref: string): string | null => ref.match(REGEX.REF_NAME)?.[1] ?? null

/** Read the display name from a reference with an already parsed pointer. */
export const getRefNameFromPointer = (ref: string, pointer: string[] | undefined): string | null => {
  if (pointer?.length) {
    return pointer.at(-1) || null
  }
  return getRawRefName(ref)
}

/**
 * Gets the final reference segment for display, including external references.
 *
 * @example
 * getRefName('#/components/schemas/Result%601') // 'Result`1'
 */
export const getRefName = (ref: string): string | null => getRefNameFromPointer(ref, getRefPointer(ref))

/** Read the model key from a direct components.schemas pointer. */
export const getSchemaNameFromPointer = (pointer: string[] | undefined): string | null => {
  if (pointer?.length === 3 && pointer[0] === 'components' && pointer[1] === 'schemas') {
    return pointer[2] || null
  }
  return null
}

/**
 * Gets the models-section key for a direct `#/components/schemas/` reference.
 * The key is percent-decoded and JSON Pointer escapes `~0` and `~1` are unescaped.
 *
 * The models index used for navigation is built exclusively from
 * `components.schemas`, so a ref into any other bucket (`parameters`,
 * `responses`, ...) or an external file (`./other.yaml#/Foo`) has no navigable
 * target. Returning `null` for those keeps the name visible as plain text while
 * avoiding a dead link.
 *
 * @example
 * getSchemaRefName('#/components/schemas/Planet') // 'Planet'
 * getSchemaRefName('#/components/parameters/Planet') // null
 * getSchemaRefName('./planets.yaml#/Planet') // null
 */
export const getSchemaRefName = (ref: string): string | null =>
  ref.startsWith(COMPONENT_SCHEMAS_REF_PREFIX) ? getSchemaNameFromPointer(getRefPointer(ref)) : null
