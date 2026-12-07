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
  const range = openapiVersion?.startsWith('2.') ? undefined : responses[`${Math.floor(status / 100)}XX`]
  const response = getResolvedRef(responses[status] ?? range ?? responses.default)
  const actual = parseMimeType(contentType)
  const mediaRanges = ['*/*', `${actual.type}/*`, actual.essence]
  const candidates = Object.entries(response?.content ?? {}).flatMap(([key, mediaType]) => {
    const declared = parseMimeType(key)
    const specificity = mediaRanges.lastIndexOf(declared.essence)
    const matchesParameters = [...declared.parameters].every(([name, value]) => {
      const received = actual.parameters.get(name)
      return name === 'charset' ? received?.toLowerCase() === value.toLowerCase() : received === value
    })
    return specificity >= 0 && matchesParameters
      ? [{ mediaType, specificity, parameters: declared.parameters.size }]
      : []
  })
  candidates.sort((a, b) => b.specificity - a.specificity || b.parameters - a.parameters)
  return getResolvedRef(candidates[0]?.mediaType)?.schema
}
