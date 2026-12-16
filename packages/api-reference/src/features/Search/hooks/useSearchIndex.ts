import { DEFAULT_MODELS_SECTION_LABEL, type ModelsSectionLabel } from '@scalar/types/api-reference'
import type { AsyncApiDocument } from '@scalar/types/asyncapi/3.1'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { FuseResult } from 'fuse.js'
import { type ComputedRef, type MaybeRefOrGetter, computed, ref, toValue } from 'vue'

import { createFuseInstance } from '../helpers/create-fuse-instance'
import { type CreateSearchIndexOptions, createSearchIndex } from '../helpers/create-search-index'
import type { FuseData } from '../types'
import { useChunkedSearchIndex } from './use-chunked-search-index'

const MAX_SEARCH_RESULTS = 25

/**
 * Creates the search index from an OpenAPI or AsyncAPI document.
 */
export function useSearchIndex(
  document: MaybeRefOrGetter<OpenApiDocument | AsyncApiDocument | undefined>,
  modelsSectionLabel: MaybeRefOrGetter<ModelsSectionLabel | undefined> = DEFAULT_MODELS_SECTION_LABEL,
  labels: MaybeRefOrGetter<{
    heading: string
    tagGroup: string
    webhook: string
    webhooks: string
    introduction: string
  }> = {
    heading: 'Heading',
    tagGroup: 'Tag Group',
    webhook: 'Webhook',
    webhooks: 'Webhooks',
    introduction: 'Introduction',
  },
  enabled: MaybeRefOrGetter<boolean> = true,
  options: { chunkIndex?: boolean } = {},
): {
  results: ComputedRef<FuseResult<FuseData>[]>
  query: ReturnType<typeof ref<string>>
  pending: ComputedRef<boolean>
} {
  const getOptions = (): CreateSearchIndexOptions => ({
    labels: toValue(labels),
    modelsSectionLabel: toValue(modelsSectionLabel) ?? DEFAULT_MODELS_SECTION_LABEL,
  })
  const inputs = computed(() => ({ document: toValue(document), options: getOptions() }))
  const chunkedIndex = options.chunkIndex
    ? useChunkedSearchIndex(() => (toValue(enabled) ? inputs.value : undefined))
    : undefined
  const searchIndex = chunkedIndex ?? computed(() => createSearchIndex(inputs.value.document, inputs.value.options))
  const pending = computed(() => chunkedIndex !== undefined && toValue(enabled) && searchIndex.value === undefined)

  /** When the document changes we replace the search index */
  const fuse = computed(() => {
    const instance = createFuseInstance()
    instance.setCollection(searchIndex.value ?? [])
    return instance
  })

  const query = ref<string>('')

  const results = computed(() => {
    // The modal watches results even while closed. Leave the index lazy until it opens.
    if (!toValue(enabled) || pending.value) {
      return []
    }

    if (query.value.length !== 0) {
      return fuse.value.search(query.value, {
        limit: MAX_SEARCH_RESULTS,
      })
    }

    // Show a few entries as a placeholder
    return (searchIndex.value ?? []).slice(0, MAX_SEARCH_RESULTS).map(
      (item: FuseData, index: number) =>
        ({
          item,
          refIndex: index,
        }) satisfies FuseResult<FuseData>,
    )
  })

  return {
    results,
    query,
    pending,
  }
}
