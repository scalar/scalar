<script setup lang="ts">
import { ScalarTeleportRoot } from '@scalar/components/teleport'
import { useClipboard } from '@scalar/use-hooks/useClipboard'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { getResolvedPathItem } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { EXTERNAL_EXAMPLES } from '@scalar/workspace-store/helpers/use-external-examples'
import { generateClientMutators } from '@scalar/workspace-store/mutators'
import {
  mergeSecurity,
  prepareServerSelection,
} from '@scalar/workspace-store/request-example'
import { computed, onScopeDispose, provide, ref, useId } from 'vue'

import { generateClientOptions } from '../code-example/helpers/generate-client-options'
import { useSchemaExpansion } from '../schema/expansion'
import { provideDocumentOutline } from '../shared/use-document-outline'
import { getOperationPath } from './helpers/get-operation-path'
import OperationRenderer from './OperationRenderer.vue'
import type { OperationProps, OperationRendererProps } from './types'

const {
  store,
  path,
  method,
  id,
  headingLevel,
  darkMode = undefined,
  onTestRequest,
} = defineProps<OperationProps>()

const generatedId = useId()
const operationId = computed(() => id ?? `operation-${generatedId}`)
const context = computed(() =>
  getOperationPath(store.workspace.activeDocument, path, method),
)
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
const { copyToClipboard } = useClipboard()
const scrollTargetId = ref('')
const expansion = useSchemaExpansion(scrollTargetId)

if (headingLevel !== undefined) {
  provideDocumentOutline('operation', headingLevel)
}
provide(EXTERNAL_EXAMPLES, () => store.externalExamples())

const subscriptions = [
  eventBus.on('workspace:update:selected-client', (selection) =>
    generateClientMutators(store)
      .workspace()
      .workspace.updateSelectedClient(selection),
  ),
  eventBus.on('workspace:update:selected-example', (selection) =>
    generateClientMutators(store)
      .workspace()
      .workspace.updateSelectedExample(selection),
  ),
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
