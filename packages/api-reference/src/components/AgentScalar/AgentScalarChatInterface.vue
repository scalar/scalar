<script setup lang="ts">
import {
  Chat,
  type SelectedDocument,
  type SubmittedQuestion,
} from '@scalar/agent-chat'
import type {
  ApiReferenceConfigurationWithSource,
  ExternalUrls,
} from '@scalar/types/api-reference'
import type { WorkspaceStore } from '@scalar/workspace-store/client'
import {
  isAsyncApiDocument,
  isOpenApiDocument,
} from '@scalar/workspace-store/schemas/type-guards'
import { computed, shallowRef, watch, type Ref } from 'vue'

const {
  agentScalarConfiguration,
  externalUrls,
  workspaceStore,
  submittedQuestion,
  visible = true,
} = defineProps<{
  agentScalarConfiguration?: ApiReferenceConfigurationWithSource['agent']
  externalUrls: ExternalUrls
  workspaceStore: WorkspaceStore
  visible?: boolean
  submittedQuestion?: Readonly<Ref<SubmittedQuestion | undefined>>
}>()
/** Only built-in API descriptions are supported by Ask AI. */
const supportedDocument = computed(() => {
  const document = workspaceStore.workspace.activeDocument
  return isOpenApiDocument(document) || isAsyncApiDocument(document)
    ? document
    : undefined
})

/** A source change must not reuse the previous document's conversation or agent key. */
const documentJson = computed(() =>
  supportedDocument.value
    ? (workspaceStore.exportActiveDocument('json') ?? '')
    : '',
)
/** Include the selected source even when an agent key grants access to several APIs. */
const selectedDocument = computed<SelectedDocument | undefined>(() => {
  const document = supportedDocument.value
  const source = workspaceStore.workspace['x-scalar-active-document']
  if (!document || !source) {
    return undefined
  }
  const format = isAsyncApiDocument(document) ? 'AsyncAPI' : 'OpenAPI'
  return {
    source,
    title: document.info.title,
    format,
    version: document.info.version,
  }
})
const sessionKey = computed(() =>
  JSON.stringify([
    workspaceStore.workspace['x-scalar-active-document'],
    documentJson.value,
    agentScalarConfiguration?.key,
  ]),
)
const session = { submittedQuestion: shallowRef(submittedQuestion?.value) }
watch(
  () => submittedQuestion?.value,
  (question) => {
    session.submittedQuestion.value = question
  },
  { flush: 'sync' },
)
watch(
  sessionKey,
  () => {
    session.submittedQuestion.value = undefined
  },
  { flush: 'sync' },
)
</script>

<template>
  <Chat
    v-if="supportedDocument"
    :key="sessionKey"
    :baseUrl="externalUrls.apiBaseUrl"
    :dashboardUrl="externalUrls.dashboardUrl"
    :getActiveDocumentJson="
      agentScalarConfiguration?.key ? undefined : () => documentJson
    "
    :getActiveDocumentSelection="() => selectedDocument"
    :getAgentKey="
      agentScalarConfiguration?.key
        ? () => agentScalarConfiguration?.key ?? ''
        : undefined
    "
    :hideAddApi="agentScalarConfiguration?.hideAddApi"
    :mode="agentScalarConfiguration?.key ? 'full' : 'preview'"
    :platformProxyUrl="externalUrls.proxyUrl"
    :registryDocuments="[]"
    :registryUrl="externalUrls.registryUrl"
    :submittedQuestion="session.submittedQuestion"
    :visible />
</template>
