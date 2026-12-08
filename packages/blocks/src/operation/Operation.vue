<script setup lang="ts">
import { ScalarTeleportRoot } from '@scalar/components/teleport'
import { useClipboard } from '@scalar/use-hooks/useClipboard'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { getResolvedPathItem } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { EXTERNAL_EXAMPLES } from '@scalar/workspace-store/helpers/use-external-examples'
import {
  mergeSecurity,
  prepareServerSelection,
} from '@scalar/workspace-store/request-example'
import { useMutationObserver, useTimeoutFn } from '@vueuse/core'
import { computed, onScopeDispose, provide, ref, useId } from 'vue'

import { generateClientOptions } from '../code-example/helpers/generate-client-options'
import { useSchemaExpansion } from '../schema/expansion'
import { getOperationPath } from '../shared/get-operation-path'
import { subscribeSelections } from '../shared/subscribe-selections'
import { provideDocumentOutline } from '../shared/use-document-outline'
import OperationRenderer from './OperationRenderer.vue'
import { REQUEST_BAR_THEME } from './request-bar-context'
import type { OperationProps, OperationRendererProps } from './types'

const {
  store,
  path,
  method,
  id,
  headingLevel,
  // An absent Boolean prop would otherwise force light mode.
  darkMode = undefined,
  onTestRequest,
} = defineProps<OperationProps>()

const generatedId = useId()
const operationId = computed(() => id ?? `operation-${generatedId}`)
type OperationContext = NonNullable<ReturnType<typeof getOperationPath>> &
  Pick<OperationProps, 'store' | 'path' | 'method'>

const context = computed<OperationContext | undefined>((previous) => {
  const activeDocument = store.workspace.activeDocument
  const current = getOperationPath(activeDocument, path, method)
  if (current) {
    return { ...current, store, path, method }
  }

  // Keep the operation paired with its source document on a document switch.
  if (
    previous &&
    previous.document !== activeDocument &&
    previous.store === store &&
    previous.path === path &&
    previous.method === method
  ) {
    return previous
  }

  return undefined
})
const server = computed(() => {
  const document = context.value?.document
  return document
    ? prepareServerSelection(document, {
        documentUrl: document['x-scalar-original-source-url'],
      })
    : null
})
const securitySchemes = computed(() => {
  const document = context.value?.document
  return mergeSecurity(
    getResolvedRef(document?.components)?.securitySchemes,
    undefined,
    store.auth,
    document?.['x-scalar-navigation']?.name ?? '',
  )
})
const options = computed<OperationRendererProps['options']>(() => ({
  layout: 'modern',
  hideModels: true,
  expandAllParameters: true,
  expandAllResponses: false,
  expandAllSchemaProperties: false,
  maxVisibleRequestBodyProperties: 12,
  orderRequiredPropertiesFirst: true,
  orderSchemaPropertiesBy: 'alpha',
  schemaKeyboardNav: false,
  showOperationId: false,
  hideTestRequestButton: !onTestRequest,
}))

const clientOptions = generateClientOptions()
const eventBus = createWorkspaceEventBus()
const anchorCopyStatus = ref('')
const { start: clearAnchorCopyStatus } = useTimeoutFn(
  () => (anchorCopyStatus.value = ''),
  3000,
  { immediate: false },
)
const { copyToClipboard } = useClipboard({
  notify: (message) => {
    anchorCopyStatus.value = message
    clearAnchorCopyStatus()
  },
})
const expansion = useSchemaExpansion(ref(''))

if (headingLevel !== undefined) {
  provideDocumentOutline('operation', headingLevel)
}
provide(EXTERNAL_EXAMPLES, () => store.externalExamples())

/**
 * The request bar picks a readable color for its method from the palette it sits on, so it needs
 * to hear when the color mode changes. Without `darkMode` the block takes its mode from the classes
 * of the host page, which a theme toggle changes, so we listen for those too.
 */
const hostClassChanges = ref(0)
useMutationObserver(
  () =>
    typeof document === 'undefined'
      ? []
      : [document.documentElement, document.body],
  () => hostClassChanges.value++,
  { attributeFilter: ['class'] },
)
provide(
  REQUEST_BAR_THEME,
  computed(() => [String(darkMode), String(hostClassChanges.value)]),
)

const subscriptions = [
  subscribeSelections(eventBus, () => store),
  eventBus.on('ui:open:client-modal', (request) => {
    if (request && onTestRequest) {
      onTestRequest({
        method,
        path,
        exampleName: request.exampleName,
        requestBodyCompositionSelection:
          request.requestBodyCompositionSelection,
      })
    }
  }),
  eventBus.on('copy-url:nav-item', ({ id: targetId }) => {
    const url = new URL(window.location.href)
    url.hash = targetId
    anchorCopyStatus.value = ''
    void copyToClipboard(url.href)
  }),
]
onScopeDispose(() => subscriptions.forEach((unsubscribe) => unsubscribe()))
</script>

<template>
  <div
    v-if="context"
    class="scalar-app references-container operation-container"
    :class="{
      'light-mode': darkMode === false,
      'dark-mode': darkMode === true,
    }">
    <ScalarTeleportRoot>
      <OperationRenderer
        :id="operationId"
        :key="
          JSON.stringify([
            context.document['x-scalar-navigation']?.name,
            path,
            method,
          ])
        "
        :anchorCopyStatus
        :authStore="store.auth"
        :clientOptions
        :document="context.document"
        embedded
        :eventBus
        :expansion
        :isWebhook="false"
        :method
        :options
        :path
        :pathValue="getResolvedPathItem(context.pathValue)"
        :securitySchemes
        :selectedClient="store.workspace['x-scalar-default-client']"
        :selectedExample="store.workspace['x-scalar-default-example']"
        :server
        :serverPathValue="context.pathValue" />
    </ScalarTeleportRoot>
  </div>
</template>

<style scoped>
.operation-container {
  container: references-container / inline-size;
  --refs-viewport-height: 100dvh;
  --refs-viewport-offset: 0px;

  background-color: var(--scalar-background-1);
  color: var(--scalar-color-1);
  font-family: var(--scalar-font);
}
</style>
