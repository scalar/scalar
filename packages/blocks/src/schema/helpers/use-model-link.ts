import { isPlainLeftClick } from '@scalar/helpers/dom/is-plain-left-click'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { type ComputedRef, computed, inject } from 'vue'

import { NAVIGATION_URLS } from '../../operation/navigation-urls'
import { type ModelLinkOptions, isModelLinkable } from './is-model-linkable'
import { MODEL_NAVIGATION, getDocumentModelsIndex } from './model-navigation'

/** Finds the host URL for a visible model and preserves the existing in-page navigation action. */
export const useModelLink = (
  getSchemaKey: () => string | null | undefined,
  getOptions: () => ModelLinkOptions | undefined,
  getEventBus: () => WorkspaceEventBus | null,
): {
  href: ComputedRef<string | undefined>
  canScroll: ComputedRef<boolean>
  navigate: (event: MouseEvent) => void
} => {
  const navigationUrls = inject(NAVIGATION_URLS, undefined)
  const modelNavigation = inject(MODEL_NAVIGATION, undefined)

  const schemaKey = computed(() => {
    const key = getSchemaKey()
    return key && isModelLinkable(key, { document: getOptions()?.document }) ? key : undefined
  })

  const canScroll = computed(() => Boolean(schemaKey.value && getEventBus() && !getOptions()?.hideModels))
  const href = computed(() => {
    const key = schemaKey.value
    const urls = navigationUrls?.value
    if (!key || !urls?.size) {
      return undefined
    }

    const document = getOptions()?.document
    const host = modelNavigation?.value
    const ids = !document || document === host?.document ? host?.ids : getDocumentModelsIndex(document)
    const id = ids?.get(key)
    return id ? urls.get(id) || undefined : undefined
  })

  const navigate = (event: MouseEvent): void => {
    const name = schemaKey.value
    const eventBus = getEventBus()
    if (!eventBus || !name || !canScroll.value) {
      return
    }

    if (href.value) {
      if (event.defaultPrevented || !isPlainLeftClick(event)) {
        return
      }
      event.preventDefault()
    }
    eventBus.emit('scroll-to:model-by-name', { name })
  }

  return { href, canScroll, navigate }
}
