import { objectKeys } from '@scalar/helpers/object/object-keys'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type {
  MediaTypeObject,
  ResponseObject,
  ResponsesObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import { isResponseKey } from '../../helpers/is-response-key'
import { normalizeMimeTypeObject } from './normalize-mime-type-object'

/**
 * Checks if a media type object has any displayable content.
 * This includes having a schema, a single example, or multiple examples.
 *
 * Note: We use explicit property checks for `example` because falsy values
 * like `0`, `false`, and `""` are valid JSON examples that should be displayed.
 * We still treat `null` as "no content" since it explicitly indicates absence.
 */
function hasMediaTypeContent(mediaType: MediaTypeObject | undefined): boolean {
  if (!mediaType) {
    return false
  }

  const hasSchema = Boolean(mediaType.schema || mediaType.itemSchema)
  const hasExample = 'example' in mediaType && mediaType.example !== null
  const hasExamples = Boolean(mediaType.examples)

  return hasSchema || hasExample || hasExamples
}

/**
 * Checks if a response object has body content (schema, example, or examples).
 * Looks through common media types in priority order.
 */
export function hasResponseContent(response: ResponseObject | undefined, responseKey?: string): boolean {
  if (responseKey !== undefined) {
    if (!isResponseKey(responseKey)) {
      return false
    }

    return Boolean(response)
  }

  const normalizedContent = normalizeMimeTypeObject(response?.content)
  const keys = objectKeys(normalizedContent ?? {})

  const mediaType =
    normalizedContent?.['application/json'] ??
    normalizedContent?.['application/xml'] ??
    normalizedContent?.['text/plain'] ??
    normalizedContent?.['text/html'] ??
    normalizedContent?.['*/*'] ??
    normalizedContent?.[keys[0] ?? '']

  return hasMediaTypeContent(mediaType)
}

/** Returns the status codes available in the example response tabs. */
export const getExampleResponseStatusCodes = (responses: ResponsesObject | undefined): string[] =>
  Object.keys(responses ?? {})
    .sort()
    .filter((code) => hasResponseContent(getResolvedRef(responses?.[code]), code))
