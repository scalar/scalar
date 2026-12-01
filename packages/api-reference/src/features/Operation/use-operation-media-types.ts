import { isObjectEqual } from '@scalar/helpers/object/is-object-equal'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { OperationObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { type Ref, ref, watchEffect } from 'vue'

import { resolveMediaType } from './helpers/resolve-media-type'

/** Reconcile the shared selections even when the Classic operation panels are closed. */
export const useOperationMediaTypes = (
  getOperation: () => OperationObject,
): {
  selectedRequestBodyContentType: Ref<string | undefined>
  selectedResponseContentTypes: Ref<Record<string, string>>
} => {
  const selectedRequestBodyContentType = ref<string>()
  const selectedResponseContentTypes = ref<Record<string, string>>({})

  watchEffect(() => {
    const { requestBody, responses } = getOperation()
    selectedRequestBodyContentType.value = resolveMediaType(
      getResolvedRef(requestBody)?.content,
      selectedRequestBodyContentType.value,
    )

    const current = selectedResponseContentTypes.value
    const next = Object.fromEntries(
      Object.entries(responses ?? {}).flatMap(([status, response]): [string, string][] => {
        const type = resolveMediaType(getResolvedRef(response)?.content, current[status])
        return type === undefined ? [] : [[status, type]]
      }),
    )

    if (!isObjectEqual(current, next)) {
      selectedResponseContentTypes.value = next
    }
  })

  return { selectedRequestBodyContentType, selectedResponseContentTypes }
}
