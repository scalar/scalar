import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { ResponsesObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { type ComputedRef, type Ref, type ShallowRef, computed, ref, shallowRef, watch } from 'vue'

import { getExampleResponseStatusCodes } from '@/features/example-responses/helpers/has-response-content'
import { resolveResponseExampleKey } from '@/features/example-responses/helpers/resolve-response-example-key'

import { resolveMediaType } from './helpers/resolve-media-type'

/** Links the response card to this operation's request while preserving document-wide selections. */
export const useOperationResponseExample = (
  getResponses: () => ResponsesObject | undefined,
  getSelectedExample: () => string | undefined,
  getSelectedMediaTypes: () => Record<string, string>,
  getIsCollapsed?: () => boolean,
): {
  defaultResponseExample: ComputedRef<string | undefined>
  responseExampleSelection: ShallowRef<{ key: string } | undefined>
  resolvedExampleKey: Ref<string>
  hasExplicitRequestExample: ComputedRef<boolean>
  selectRequestExample: (key: string) => void
  selectResponseExample: (selection: { key: string }) => void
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
    return resolveResponseExampleKey(Object.keys(examples), getSelectedExample()) || undefined
  })
  const responseExampleSelection = shallowRef<{ key: string }>()
  const resolvedExampleKey = ref('')
  const explicitRequestExample = ref<string>()
  const hasExplicitRequestExample = computed(
    () => !!explicitRequestExample.value && explicitRequestExample.value === resolvedExampleKey.value,
  )

  const selectRequestExample = (key: string): void => {
    explicitRequestExample.value = key
    responseExampleSelection.value = undefined
  }
  const selectResponseExample = (selection: { key: string }): void => {
    explicitRequestExample.value = undefined
    responseExampleSelection.value = selection
  }

  watch(getSelectedExample, (key) => {
    responseExampleSelection.value = undefined
    if (key !== explicitRequestExample.value) {
      explicitRequestExample.value = undefined
    }
  })
  if (getIsCollapsed) {
    // The response card starts on its first status when the Classic accordion reopens.
    watch(getIsCollapsed, (collapsed) => {
      if (collapsed) {
        responseExampleSelection.value = undefined
      }
    })
  }

  return {
    defaultResponseExample,
    responseExampleSelection,
    resolvedExampleKey,
    hasExplicitRequestExample,
    selectRequestExample,
    selectResponseExample,
  }
}
