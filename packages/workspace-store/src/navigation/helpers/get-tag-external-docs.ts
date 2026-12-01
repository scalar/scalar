import { DOCUMENTATION_BASE_URI, getDocumentationBaseUri } from '@/helpers/documentation-url'
import { getResolvedRef } from '@/helpers/get-resolved-ref'
import type { ExternalDocumentationObject, TagObject } from '@/schemas/v3.2/strict/openapi-document'

/** Navigation is cloned and persisted, so keep documentation as plain display metadata. */
export const getTagExternalDocs = (tag: TagObject): ExternalDocumentationObject | undefined => {
  const documentation = getResolvedRef(tag.externalDocs)
  if (!documentation) {
    return undefined
  }
  const base = getDocumentationBaseUri(documentation)
  return {
    url: documentation.url,
    description: documentation.description,
    ...(base ? { [DOCUMENTATION_BASE_URI]: base } : {}),
  }
}
