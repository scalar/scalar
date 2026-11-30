import { decodeUriFragment } from '@scalar/helpers/json/decode-uri-fragment'
import { parseDecodedJsonPointer } from '@scalar/helpers/json/parse-decoded-json-pointer'

/**
 * Resolves a reference into literal property names for object traversal.
 * Only URI fragments are decoded; schema locations already contain literal keys.
 */
export const resolveRefSegments = (
  ref: string,
  currentContext: string,
  schemas: Map<string, string[]>,
): string[] | undefined => {
  const [baseUrl, fragment] = ref.split('#', 2)
  const root = baseUrl ? schemas.get(baseUrl) : []

  if (root === undefined) {
    return undefined
  }

  if (!fragment) {
    return baseUrl ? root : undefined
  }

  const decoded = decodeUriFragment(fragment)
  const pointer = parseDecodedJsonPointer(decoded)
  if (pointer) {
    return [...root, ...pointer]
  }

  return schemas.get(`${baseUrl || currentContext}#${decoded}`)
}
