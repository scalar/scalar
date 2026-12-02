import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { ResponsesObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { type ComputedRef, type ShallowRef, computed, shallowRef, watch } from 'vue'

import { getExampleResponseStatusCodes } from '@/features/example-responses/helpers/has-response-content'

import { resolveMediaType } from './helpers/resolve-media-type'

/** Links the response card to this operation's request while preserving document-wide selections. */
export const useOperationResponseExample = (
  getResponses: () => ResponsesObject | undefined,
  getSelectedExample: () => string | undefined,
  getSelectedMediaTypes: () => Record<string, string>,
): {
  defaultResponseExample: ComputedRef<string | undefined>
  responseExampleSelection: ShallowRef<{ key: string } | undefined>
} => {
  const defaultResponseExample = computed(() => {
    const responses = getResponses()
    const status = getExampleResponseStatusCodes(responses)[0]
    if (!status) {
      return undefined
    }

    const content = getResolvedRef(responses?.[status])?.content
    const mediaType = resolveMediaType(content, getSelectedMediaTypes()[status])
    const examples = content?.[mediaType ?? '']?.examples ?? {}
    const preferred = getSelectedExample()
    return preferred && Object.hasOwn(examples, preferred) ? preferred : Object.keys(examples)[0]
  })
  const responseExampleSelection = shallowRef<{ key: string }>()

  watch(getSelectedExample, () => {
    responseExampleSelection.value = undefined
  })

  return { defaultResponseExample, responseExampleSelection }
}
