import type { TraversedEntry } from '@scalar/workspace-store/schemas/navigation'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { type ComputedRef, type InjectionKey, type Ref, computed } from 'vue'

type ModelNavigation = {
  document?: OpenApiDocument
  ids: ReadonlyMap<string, string>
}

/** Lets an API Reference share the same model lookup for URLs and click handling. */
export const MODEL_NAVIGATION: InjectionKey<Readonly<Ref<ModelNavigation>>> = Symbol('model-navigation')

/** Indexes model names throughout the navigation tree, including models grouped under tags. */
export const buildModelsIndex = (entries: TraversedEntry[]): ReadonlyMap<string, string> => {
  const index = new Map<string, string>()

  const collect = (items: TraversedEntry[]): void => {
    for (const item of items) {
      // Keep the first entry when the same model is listed under several tags.
      if (item.type === 'model' && !index.has(item.name)) {
        index.set(item.name, item.id)
      }

      if ('children' in item && item.children?.length) {
        collect(item.children)
      }
    }
  }

  collect(entries)
  return index
}

const indexesByDocument = new WeakMap<OpenApiDocument, ComputedRef<ReadonlyMap<string, string>>>()

/** Reuses the index across schema rows rendered by a host that supplies its own URLs. */
export const getDocumentModelsIndex = (document: OpenApiDocument): ReadonlyMap<string, string> => {
  const cached = indexesByDocument.get(document)
  if (cached) {
    return cached.value
  }

  const index = computed(() => buildModelsIndex(document['x-scalar-navigation']?.children ?? []))
  indexesByDocument.set(document, index)
  return index.value
}
