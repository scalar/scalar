import { makeUrlAbsolute } from '@scalar/helpers/url/make-url-absolute'
import { isHttpUrl } from '@scalar/json-magic/helpers/is-http-url'
import { getDocumentationBaseUri } from '@scalar/workspace-store/helpers/documentation-url'
import type {
  ExternalDocumentationObject,
  OpenApiDocument,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { Paragraph } from 'mdast'

import { link, paragraph } from './markdown-nodes'

/** An external docs link, resolved against the document source when the URL is relative. */
export const renderExternalDocs = (
  document: OpenApiDocument,
  externalDocs: ExternalDocumentationObject | undefined,
): Paragraph[] => {
  if (!externalDocs?.url) {
    return []
  }
  const { url, description: label } = externalDocs
  const openapiVersion = document['x-original-oas-version'] ?? document.openapi
  // The workspace annotates documentation links for OpenAPI 3.1 and 3.2.
  const sourceUrl = document['x-scalar-original-source-url']
  const baseUrl =
    getDocumentationBaseUri(externalDocs) ??
    (openapiVersion.startsWith('3.0.') && sourceUrl && isHttpUrl(sourceUrl) ? sourceUrl : undefined)
  const destination = baseUrl ? makeUrlAbsolute(url, { baseUrl }) : url
  return [paragraph(link(destination, label?.trim() || url))]
}
