<script setup lang="ts">
import { provide, type Ref } from 'vue'

import Chat from '@/Chat.vue'
import { createState, STATE_SYMBOL, type RegistryDocument } from '@/state/state'
import {
  type ChatMode,
  type SelectedDocument,
  type SubmittedQuestion,
} from '@/types'

const {
  dashboardUrl,
  platformProxyUrl,
  registryDocuments,
  registryUrl,
  baseUrl,
  mode = 'full',
  getAccessToken,
  getAgentKey,
  getActiveDocumentJson,
  getActiveDocumentSelection,
  isLoggedIn,
  prefilledMessage,
  submittedQuestion,
  hideAddApi,
  visible = true,
} = defineProps<{
  registryDocuments: RegistryDocument[]
  registryUrl: string
  dashboardUrl: string
  platformProxyUrl: string
  baseUrl: string
  mode?: ChatMode
  getAccessToken?: () => string
  getAgentKey?: () => string
  getActiveDocumentJson?: () => string
  /** Scopes outgoing requests without adding context to conversation messages. */
  getActiveDocumentSelection?: () => SelectedDocument | undefined
  isLoggedIn?: Ref<boolean>
  /** Seeds a draft while there is no submitted question pending. */
  prefilledMessage?: Ref<string>
  /** Takes precedence over `prefilledMessage` and sends once the chat and its API context are ready. */
  submittedQuestion?: Readonly<Ref<SubmittedQuestion | undefined>>
  hideAddApi?: boolean
  /** Whether the chat is visible and can present upload confirmation. */
  visible?: boolean
}>()

defineEmits<{
  (e: 'uploadApi'): void
}>()

const state = createState({
  getActiveDocumentJson,
  getActiveDocumentSelection,
  initialRegistryDocuments: registryDocuments,
  prefilledMessageRef: prefilledMessage,
  submittedQuestionRef: submittedQuestion,
  platformProxyUrl,
  registryUrl,
  baseUrl,
  mode,
  getAccessToken,
  getAgentKey,
  isLoggedIn,
  dashboardUrl,
  hideAddApi,
})

provide(STATE_SYMBOL, state)

export type ChatExposed = {
  addDocumentAsync: typeof state.addDocumentAsync
}

defineExpose<ChatExposed>({
  addDocumentAsync: state.addDocumentAsync,
})
</script>

<template>
  <Chat
    :visible
    @uploadApi="$emit('uploadApi')" />
</template>

<style scoped></style>
