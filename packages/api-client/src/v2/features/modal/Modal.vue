<script lang="ts">
export type ModalProps = {
  /** The workspace store must be initialized and passed in */
  workspaceStore: WorkspaceStore
  /** The document must be initialized and passed in. OpenAPI-only — the modal has no AsyncAPI path. */
  document: ComputedRef<OpenApiDocument | null>
  /** The path must be initialized and passed in */
  path: ComputedRef<string | undefined>
  /** The event bus for handling all events */
  eventBus: WorkspaceEventBus
  /** The method must be initialized and passed in */
  method: ComputedRef<string | undefined>
  /** The example name must be initialized and passed in */
  exampleName: ComputedRef<string | undefined>
  /** Whether the active route resolves from `document.webhooks`. */
  isWebhook: ComputedRef<boolean>
  /** Selected anyOf/oneOf request-body variants keyed by schema path */
  requestBodyCompositionSelection: Ref<Record<string, number>>
  /** Controls the visibility of the modal */
  modalState: ModalState
  /** The sidebar state must be initialized and passed in */
  sidebarState: UseModalSidebarReturn
  /** Api client plugins to include in the modal */
  plugins: ClientPlugin[]
  /** Subset of the configuration options for the modal */
  options: MaybeRefOrGetter<ApiClientOptions>
  /** Optional hook around closing the modal (see `ModalDismissHook` in modal-events.ts) */
  dismiss?: ModalDismissHook
  /** Counts the opens through `open()`, so a close the hook holds never undoes one */
  openRequests?: Ref<number>
}

/**
 * Scalar Api Client Modal
 *
 * This component is used to render the API Client Modal
 */
export default {}
</script>

<script setup lang="ts">
import type { ScalarListboxOption } from '@scalar/components/listbox'
import type { ModalState } from '@scalar/components/modal'
import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import type { ClientPlugin } from '@scalar/oas-utils/helpers'
import { useDocumentRoot } from '@scalar/use-hooks/useDocumentRoot'
import { ScalarToasts } from '@scalar/use-toasts'
import type { WorkspaceStore } from '@scalar/workspace-store/client'
import { type WorkspaceEventBus } from '@scalar/workspace-store/events'
import { getActiveEnvironment } from '@scalar/workspace-store/request-example'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import {
  computed,
  onBeforeUnmount,
  ref,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

import ModalClientContainer from '@/v2/components/modals/ModalClientContainer.vue'
import { Sidebar, SidebarToggle } from '@/v2/components/sidebar'
import { provideLocalization } from '@/v2/features/localization'
import { type UseModalSidebarReturn } from '@/v2/features/modal/hooks/use-modal-sidebar'
import {
  initializeModalEvents,
  type ModalDismissHook,
} from '@/v2/features/modal/modal-events'
import Operation from '@/v2/features/operation/Operation.vue'
import { useGlobalHotKeys } from '@/v2/hooks/use-global-hot-keys'
import type { ApiClientOptions, ApiClientOptionsRef } from '@/v2/types/options'

const {
  dismiss,
  document,
  eventBus,
  method,
  modalState,
  openRequests,
  options,
  path,
  plugins,
  requestBodyCompositionSelection,
  sidebarState,
  workspaceStore,
} = defineProps<
  Omit<ModalProps, 'options'> & { options: ApiClientOptionsRef }
>()

const { translate, locale, direction } = provideLocalization(
  () => options.value.localization,
)

const documentRoot = useDocumentRoot()
/** The dialog's dark variant cannot see the host page's class across a shadow boundary. */
const darkBackdrop = computed<boolean>(
  () =>
    isShadowRoot(documentRoot) &&
    workspaceStore.workspace['x-scalar-color-mode'] === 'dark',
)

const activeWorkspace: ScalarListboxOption = {
  label: 'default',
  id: 'default',
}

/** Controls the visibility of the sidebar. */
const isSidebarOpen = ref(false)

/** Initialize modal events */
initializeModalEvents({
  getConfiguredSecuritySchemes: () =>
    options.value.authentication?.securitySchemes,
  eventBus,
  isSidebarOpen,
  requestBodyCompositionSelection,
  sidebarState,
  modalState,
  openRequests,
  store: workspaceStore,
  // The hook is told which request it closes on, read at the moment the modal is asked to close
  dismiss:
    dismiss &&
    ((close): void =>
      dismiss(close, { method: method.value, path: path.value })),
})

/** Register global hotkeys for the app, passing the workspace event bus and layout state */
useGlobalHotKeys(eventBus, 'modal', () => !modalState.open)

/** Preserve the keyboard event for subscribers that distinguish Escape from other dismissals. */
const handleDismiss = (event?: KeyboardEvent): void => {
  eventBus.emit('ui:close:client-modal', event ? { event } : undefined, {
    skipUnpackProxy: true,
  })
}

/** Clean up on close */
const cleanUp = () => {
  eventBus.emit('operation:cancel:request')
}

watch(
  () => modalState.open,
  (open) => {
    if (!open) {
      cleanUp()
    }
  },
)

onBeforeUnmount(() => cleanUp())

/** Default sidebar width in pixels. */
const DEFAULT_SIDEBAR_WIDTH = 288

/** Width of the sidebar, with fallback to default. */
const sidebarWidth = computed(
  () =>
    workspaceStore?.workspace?.['x-scalar-sidebar-width'] ??
    DEFAULT_SIDEBAR_WIDTH,
)

/** Handler for sidebar width changes. */
const handleSidebarWidthUpdate = (width: number) =>
  workspaceStore?.update('x-scalar-sidebar-width', width)

/**
 * Merged environment variables from workspace and document levels.
 * Variables from both sources are combined, with document variables
 * taking precedence in case of naming conflicts.
 */
const environment = computed(
  () => getActiveEnvironment(workspaceStore, document.value).environment,
)

defineExpose({
  sidebarWidth,
  environment,
})
</script>

<template>
  <ModalClientContainer
    :class="{ 'backdrop:bg-backdrop-dark': darkBackdrop }"
    :dir="direction"
    :lang="locale"
    :modalState
    @dismiss="handleDismiss">
    <!-- Toasts -->
    <ScalarToasts />

    <!-- If we have a document, path and method, render the operation -->
    <main
      v-if="document.value && path?.value && method?.value"
      class="relative flex h-full min-h-0 w-full flex-1">
      <!--
        The toggle keeps its place inside the panel while the header row is wide
        enough for the address bar to centre itself clear of it. Below `lg` the
        bar fills the row and its method chip reaches the panel edge, so the
        toggle moves onto the backdrop and mirrors the close button in the
        opposite corner, leaving the whole row to the bar.
      -->
      <SidebarToggle
        v-model="isSidebarOpen"
        class="absolute top-2 left-4 z-10 max-lg:fixed max-lg:top-2 max-lg:left-2"
        variant="overlay" />
      <Sidebar
        v-show="isSidebarOpen"
        v-model:sidebarWidth="sidebarWidth"
        :activeWorkspace="activeWorkspace"
        class="h-full max-md:absolute! max-md:z-5 max-md:w-full!"
        :documents="[document.value]"
        :eventBus
        :isDroppable="() => false"
        layout="modal"
        :sidebarState="sidebarState.state"
        :workspaces="[]"
        @selectItem="sidebarState.handleSelectItem"
        @update:sidebarWidth="handleSidebarWidthUpdate" />
      <Operation
        :activeWorkspace="activeWorkspace"
        class="flex-1"
        :document="document.value"
        :documentSlug="document.value['x-scalar-navigation']?.name ?? ''"
        :environment
        :eventBus
        :exampleName="exampleName?.value"
        :isActive="modalState.open"
        :isWebhook="isWebhook.value"
        layout="modal"
        :method="method?.value"
        :options
        :path="path?.value"
        :plugins
        :requestBodyCompositionSelection="requestBodyCompositionSelection.value"
        :workspaceStore />
    </main>
    <!-- Empty state -->
    <div
      v-else
      class="flex h-full w-full items-center justify-center">
      <span class="text-c-3">{{
        translate('apiClient.modal.noDocumentSelected')
      }}</span>
    </div>
  </ModalClientContainer>
</template>
