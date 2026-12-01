import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { isObject } from '@scalar/helpers/object/is-object'
import { sanitizeUrl } from '@scalar/helpers/url/is-safe-url'
import { makeUrlAbsolute } from '@scalar/helpers/url/make-url-absolute'
import { getRaw } from '@scalar/json-magic/magic-proxy'

/** Snapshot metadata carrying the base of a documentation link across bundling and rendering. */
export const DOCUMENTATION_BASE_URI = '__scalar_documentation_base_uri'

/** Reads the link's base from a workspace node or its serialized display metadata. */
export const getDocumentationBaseUri = (node: object | undefined): string | undefined => {
  const raw = getRaw(node)
  const base = isObject(raw) ? getOwnEntry(raw, DOCUMENTATION_BASE_URI) : undefined
  return typeof base === 'string' ? base : undefined
}

/** Resolves a documentation link for rendering while leaving its authored value intact. */
export const getDocumentationUrl = (url: string | undefined, node: object | undefined): string | undefined => {
  const safeUrl = sanitizeUrl(url)
  const base = getDocumentationBaseUri(node)
  return safeUrl && base ? sanitizeUrl(makeUrlAbsolute(safeUrl, { baseUrl: base })) : safeUrl
}
