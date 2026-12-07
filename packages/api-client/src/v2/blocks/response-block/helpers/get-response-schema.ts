import { parseMimeType } from '@scalar/helpers/http/mime-type'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { MediaTypeObject, ResponsesObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

/** Find the documented schema for the status and Content-Type the server returned. */
export const getResponseSchema = (
  responses: ResponsesObject,
  status: number,
  contentType: string | undefined,
  openapiVersion?: string,
): MediaTypeObject['schema'] => {
  if (!contentType) {
    return undefined
  }
  const range = `${Math.floor(status / 100)}XX`
  // Upgraded 2.0 descriptions can retain invalid range keys. Only 3.x supports ranges.
  const rangeKey = openapiVersion?.startsWith('2.')
    ? undefined
    : Object.keys(responses).find((key) => key.toUpperCase() === range)
  const response = getResolvedRef(
    responses[status] ?? (rangeKey ? responses[rangeKey] : undefined) ?? responses.default,
  )
  const actual = parseMimeType(contentType)
  const mediaRanges = ['*/*', `${actual.type}/*`, actual.essence]
  const candidates = Object.entries(response?.content ?? {}).flatMap(([key, mediaType]) => {
    const declared = parseMimeType(key)
    const specificity = mediaRanges.lastIndexOf(declared.essence)
    if (specificity < 0) {
      return []
    }
    let matches = 0
    for (const [name, value] of declared.parameters) {
      const received = actual.parameters.get(name)
      if (received === undefined) {
        continue
      }
      if (name === 'charset' ? received.toLowerCase() !== value.toLowerCase() : received !== value) {
        return []
      }
      matches++
    }
    return [{ mediaType, specificity, matches, missing: declared.parameters.size - matches }]
  })
  candidates.sort((a, b) => b.specificity - a.specificity || b.matches - a.matches || a.missing - b.missing)
  return getResolvedRef(candidates[0]?.mediaType)?.schema
}
