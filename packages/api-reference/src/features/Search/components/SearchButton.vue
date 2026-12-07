<script setup lang="ts">
import { ScalarIconButton } from '@scalar/components/icon-button'
import { useModal } from '@scalar/components/modal'
import { ScalarSidebarSearchButton } from '@scalar/components/sidebar'
import { ScalarTeleport } from '@scalar/components/teleport'
import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { isMacOS } from '@scalar/helpers/general/is-mac-os'
import { ScalarIconMagnifyingGlass } from '@scalar/icons'
import {
  DEFAULT_MODELS_SECTION_LABEL,
  type ModelsSectionLabel,
} from '@scalar/types/api-reference'
import type { AsyncApiDocument } from '@scalar/types/asyncapi/3.1'
import { useDocumentRoot } from '@scalar/use-hooks/useDocumentRoot'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { defaultWindow } from '@vueuse/core'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { useLocalization } from '@/features/localization'

import SearchModal from './SearchModal.vue'

const {
  searchHotKey = 'k',
  modelsSectionLabel = DEFAULT_MODELS_SECTION_LABEL,
  teleportModal = false,
} = defineProps<{
  forceIcon?: boolean
  searchHotKey?: string
  // Retain this public prop for compatibility; navigation already filters hidden models.
  // eslint-disable-next-line vue/no-unused-properties
  hideModels?: boolean
  modelsSectionLabel?: ModelsSectionLabel
  document?: OpenApiDocument | AsyncApiDocument
  eventBus: WorkspaceEventBus
  /**
   * Renders the search modal outside the button's parent.
   *
   * The native dialog does not render inside an ancestor with `display: none`, even when it is
   * open. Set this when the button sits in a container that can be hidden, such as the mobile
   * header, so the search hotkey still shows the modal.
   */
  teleportModal?: boolean
}>()

const button =
  ref<
    InstanceType<typeof ScalarSidebarSearchButton | typeof ScalarIconButton>
  >()
const modalState = useModal()
const { translate } = useLocalization()
const documentRoot = useDocumentRoot()

/**
 * Whether the user is on macOS, used to show the correct shortcut symbol.
 *
 * This must default to `false` so the server-rendered markup and the first
 * client render agree. Detecting the platform relies on `navigator`, which is
 * unavailable during SSR, so we resolve it after mount to avoid a hydration
 * mismatch.
 */
const isMac = ref(false)
onMounted(() => {
  isMac.value = isMacOS()
})

/**
 * Whether this button should answer the search hotkey.
 *
 * The API reference can render several search buttons at once, for example the desktop sidebar
 * (hidden below the `lg` breakpoint) and the mobile menu's copy of it. Every button listens on
 * `window`, so a button that is not rendered must not respond. Otherwise its modal opens inside a
 * `display: none` ancestor, where nobody can see it, while it still makes the page inert.
 *
 * A teleported modal is visible even when its button is hidden, so it may always respond. An open
 * modal may always close.
 */
const shouldHandleHotKey = (): boolean => {
  if (teleportModal || modalState.open) {
    return true
  }

  const element: unknown = button.value?.$el
  if (!(element instanceof Element)) {
    return true
  }

  // Assume the button is visible where the browser cannot tell us otherwise
  return element.checkVisibility?.() !== false
}

const handleHotKey = (event: Event): void => {
  if (
    event instanceof KeyboardEvent &&
    (isMacOS() ? event.metaKey : event.ctrlKey) &&
    event.key === searchHotKey &&
    shouldHandleHotKey()
  ) {
    event.preventDefault()
    event.stopPropagation()

    if (modalState.open) {
      modalState.hide()
    } else {
      modalState.show()
    }
  }
}

watch(
  () => modalState.open,
  async (next, prev) => {
    // Return focus to the button when the modal is closed
    if (!next && prev) {
      await nextTick()
      button.value?.$el.focus()
    }
  },
)

// Keep the shortcut inside the embed so the host page can use the same key combination.
const keyboardTarget = isShadowRoot(documentRoot) ? documentRoot : defaultWindow
onMounted(() => keyboardTarget?.addEventListener('keydown', handleHotKey))
onBeforeUnmount(() =>
  keyboardTarget?.removeEventListener('keydown', handleHotKey),
)

function handleClick() {
  modalState.show()
}
</script>
<template>
  <ScalarIconButton
    v-if="forceIcon"
    ref="button"
    :icon="ScalarIconMagnifyingGlass"
    :label="translate('search.label')"
    @click="handleClick" />
  <ScalarSidebarSearchButton
    v-else
    ref="button"
    class="w-full"
    :class="$attrs.class"
    :shortcutLabel="translate('search.keyboardShortcut')"
    @click="handleClick">
    <span class="sr-only">{{ translate('search.open') }}</span>
    <span
      aria-hidden="true"
      class="sidebar-search-placeholder">
      {{ translate('search.label') }}
    </span>
    <template #shortcut>
      <template v-if="isMac">
        <span class="sr-only">{{ translate('search.command') }}</span>
        <span aria-hidden="true">⌘</span>
      </template>
      <template v-else>
        <span class="sr-only">{{ translate('search.control') }}</span>
        <span aria-hidden="true">⌃</span>
      </template>
      {{ searchHotKey }}
    </template>
  </ScalarSidebarSearchButton>

  <ScalarTeleport v-if="teleportModal">
    <SearchModal
      :document
      :eventBus="eventBus"
      :modalState="modalState"
      :modelsSectionLabel="modelsSectionLabel" />
  </ScalarTeleport>
  <SearchModal
    v-else
    :document
    :eventBus="eventBus"
    :modalState="modalState"
    :modelsSectionLabel="modelsSectionLabel" />
</template>
