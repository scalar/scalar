import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { ResponsesObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { type ShallowRef, shallowRef, watch } from 'vue'

import { getExampleResponseStatusCodes } from '@/features/example-responses/helpers/has-response-content'

import { resolveMediaType } from './helpers/resolve-media-type'

/** Links the response card to this operation's request while preserving document-wide selections. */
export const useOperationResponseExample = (
  responses: ResponsesObject | undefined,
  getSelectedExample: () => string | undefined,
): ShallowRef<{ key: string } | undefined> => {
  const initialStatus = getExampleResponseStatusCodes(responses)[0]
  const content = getResolvedRef(responses?.[initialStatus ?? ''])?.content
  const mediaType = resolveMediaType(content, undefined)
  const key = Object.keys(content?.[mediaType ?? '']?.examples ?? {})[0]
  const selection = shallowRef(getSelectedExample() || !key ? undefined : { key })

  watch(getSelectedExample, () => {
    selection.value = undefined
  })

  return selection
}
