import { decodeUriFragment } from '@scalar/helpers/json/decode-uri-fragment'
import { parseDecodedJsonPointer } from '@scalar/helpers/json/parse-decoded-json-pointer'
import { REGEX } from '@scalar/helpers/regex/regex-helpers'

/**
 * Gets the final reference segment for display, including external references.
 * Use getSchemaRefName when the name must link to a local model.
 *
 * @example SchemaName from #/components/schemas/SchemaName
 */
export const getRefName = (ref: string): string | null => {
  const fragmentStart = ref.indexOf('#')
  if (fragmentStart !== -1) {
    const segments = parseDecodedJsonPointer(decodeUriFragment(ref.slice(fragmentStart + 1)))
    if (segments?.length) {
      return segments.at(-1) || null
    }
  }

  return ref.match(REGEX.REF_NAME)?.[1] ?? null
}

/**
 * Gets the models-section key for a `$ref`, but only when the ref actually
 * targets `#/components/schemas/`.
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
export const getSchemaRefName = (ref: string): string | null => {
  if (!ref.startsWith('#')) {
    return null
  }

  const segments = parseDecodedJsonPointer(decodeUriFragment(ref.slice(1)))
  if (segments?.length === 3 && segments[0] === 'components' && segments[1] === 'schemas') {
    return segments[2] || null
  }

  return null
}
