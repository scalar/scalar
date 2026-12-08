import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { OperationObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { type Ref, type WritableComputedRef, computed, ref, watch } from 'vue'

import { resolveMediaType } from './helpers/resolve-media-type'

/** Share explicit media type choices and clear removed choices while Classic panels are closed. */
export const useOperationMediaTypes = (
  getOperation: () => OperationObject,
): {
  selectedRequestBodyContentType: WritableComputedRef<string | undefined>
  selectedResponseContentTypes: Ref<Record<string, string>>
} => {
  const requestBodyContent = computed(() => getResolvedRef(getOperation().requestBody)?.content)
  const requestBodyChoice = ref<string>()
  const selectedResponseContentTypes = ref<Record<string, string>>({})

  const selectedRequestBodyContentType = computed<string | undefined>({
    get: () => resolveMediaType(requestBodyContent.value, requestBodyChoice.value),
    set: (type) => {
      requestBodyChoice.value = type
    },
  })

  watch(
    () => Object.keys(requestBodyContent.value ?? {}),
    (types) => {
      if (requestBodyChoice.value !== undefined && !types.includes(requestBodyChoice.value)) {
        requestBodyChoice.value = undefined
      }
    },
  )

  watch(
    () =>
      new Map(
        Object.entries(getOperation().responses ?? {}).map(([status, response]) => [
          status,
          Object.keys(getResolvedRef(response)?.content ?? {}),
        ]),
      ),
    (typesByStatus) => {
      for (const [status, type] of Object.entries(selectedResponseContentTypes.value)) {
        if (!typesByStatus.get(status)?.includes(type)) {
          delete selectedResponseContentTypes.value[status]
        }
      }
    },
  )

  return { selectedRequestBodyContentType, selectedResponseContentTypes }
}
