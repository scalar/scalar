import { type ModalState, useModal } from '@scalar/components/modal'
import { apiReferenceConfigurationSchema } from '@scalar/schemas/api-reference'
import type { ApiReferenceConfigurationRaw } from '@scalar/types/api-reference'
import { useToasts } from '@scalar/use-toasts'
import { coerce } from '@scalar/validation'
import { type WorkspaceStore, createWorkspaceStore } from '@scalar/workspace-store/client'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { isAsyncApiDocument, isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import type { UIDataTypes, UIMessage } from 'ai'
import { n } from 'neverpanic'
import { type ComputedRef, type InjectionKey, type Ref, computed, inject, reactive, ref, shallowRef, watch } from 'vue'

import { type Api, createApi, createAuthorizationHeaders } from '@/api'
import { URLS } from '@/consts/urls'
import { createError } from '@/entities'
import { MAX_PROMPT_SIZE } from '@/entities/prompt/constants'
import type { ApiMetadata } from '@/entities/registry/document'
import type {
  ASK_FOR_AUTHENTICATION_TOOL_NAME,
  AskForAuthenticationInput,
} from '@/entities/tools/ask-for-authentication'
import {
  EXECUTE_CLIENT_SIDE_REQUEST_TOOL_NAME,
  type ExecuteClientSideRequestToolInput,
  type ExecuteClientSideRequestToolOutput,
} from '@/entities/tools/execute-request'
import type {
  GetOpenAPISpecsSummaryToolOutput,
  SUMMARIZE_OPENAPI_SPECS_TOOL_NAME,
} from '@/entities/tools/get-openapi-specs-summary'
import type {
  SEARCH_OPENAPI_OPERATIONS_TOOL_NAME,
  SearchOpenAPIOperationsToolInput,
  SearchOpenAPIOperationsToolOutput,
} from '@/entities/tools/search-openapi-operations'
import { useTermsAndConditions } from '@/hooks/use-term-and-conditions'
import { useUploadConsent } from '@/hooks/use-upload-consent'
import { type UploadTmpDocumentState, removeTmpDocFromLocalStorage } from '@/hooks/use-upload-tmp-document'
import { persistencePlugin } from '@/plugins/persistance'
import { loadDocument } from '@/registry/add-documents-to-store'
import { createDocumentName } from '@/registry/create-document-name'
import type { ChatMode, SelectedDocument, SubmittedQuestion } from '@/types'

import { Chat, DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls } from './ai-sdk'

export type RegistryDocument = {
  namespace: string
  slug: string
}

export type Tools = {
  [SEARCH_OPENAPI_OPERATIONS_TOOL_NAME]: {
    input: SearchOpenAPIOperationsToolInput
    output: SearchOpenAPIOperationsToolOutput
  }
  [EXECUTE_CLIENT_SIDE_REQUEST_TOOL_NAME]: {
    input: ExecuteClientSideRequestToolInput
    output: ExecuteClientSideRequestToolOutput
  }
  [SUMMARIZE_OPENAPI_SPECS_TOOL_NAME]: {
    input: object
    output: GetOpenAPISpecsSummaryToolOutput
  }
  [ASK_FOR_AUTHENTICATION_TOOL_NAME]: {
    input: AskForAuthenticationInput
    output: unknown
  }
}

export const STATE_SYMBOL: InjectionKey<State> = Symbol('STATE_SYMBOL')

const { toast } = useToasts()

type State = {
  pendingRequestIds: Ref<Set<string>>
  prompt: Ref<string>
  submittedQuestion: Ref<SubmittedQuestion | undefined>
  agentKeyDocumentsReady: Ref<boolean>
  canUseAgentKey: () => boolean
  canAutoSend: ComputedRef<boolean>
  submitDisabled: ComputedRef<boolean>
  hasPendingDocuments: ComputedRef<boolean>
  chat: Chat<UIMessage<unknown, UIDataTypes, Tools>>
  workspaceStore: WorkspaceStore
  loading: ComputedRef<boolean>
  settingsModal: ModalState
  eventBus: WorkspaceEventBus
  proxyUrl: ComputedRef<string>
  proxyUrlRaw: Ref<string | undefined>
  config: ComputedRef<ApiReferenceConfigurationRaw>
  registryUrl: string
  dashboardUrl: string
  baseUrl: string
  platformProxyUrl: string
  isLoggedIn?: Ref<boolean>
  registryDocuments: Ref<ApiMetadata[]>
  pendingDocuments: Record<string, boolean>
  mode: ChatMode
  terms: { accepted: Ref<boolean>; accept: () => void }
  uploadConsent: ReturnType<typeof useUploadConsent>
  addDocument: (document: { namespace: string; slug: string; removable?: boolean; tmp?: boolean }) => Promise<void>
  addDocumentAsync: (document: { namespace: string; slug: string; removable?: boolean }) => Promise<void>
  removeDocument: (document: { namespace: string; slug: string }) => void
  getAccessToken?: () => string
  getAgentKey?: () => string
  api: Api
  uploadState: Ref<UploadTmpDocumentState | undefined>
  uploadedTmpDocumentUrl: Ref<string | undefined>
  curatedDocuments: Ref<ApiMetadata[]>
  getActiveDocumentJson?: () => string
  hideAddApi?: boolean
}

function createChat({
  registryDocuments,
  workspaceStore,
  baseUrl,
  getAccessToken,
  getAgentKey,
  getActiveDocumentSelection,
}: {
  registryDocuments: Ref<ApiMetadata[]>
  workspaceStore: WorkspaceStore
  baseUrl: string
  getAccessToken?: () => string
  getAgentKey?: () => string
  getActiveDocumentSelection?: () => SelectedDocument | undefined
}) {
  const chat = new Chat<UIMessage<unknown, UIDataTypes, Tools>>({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    transport: new DefaultChatTransport({
      api: `${baseUrl}/vector/openapi/chat`,
      headers: () => createAuthorizationHeaders({ getAccessToken, getAgentKey }),
      body: () => ({
        registryDocuments: registryDocuments.value,
        selectedDocument: getActiveDocumentSelection?.(),
      }),
    }),
    onToolCall({ toolCall }): void {
      if (toolCall.dynamic) {
        return
      }

      if (
        (toolCall.toolName === EXECUTE_CLIENT_SIDE_REQUEST_TOOL_NAME ||
          toolCall.toolName === 'ask-for-authentication') &&
        !isOpenApiDocument(workspaceStore.workspace.documents[toolCall.input.documentName])
      ) {
        // Tool callbacks run inside the stream queue; enqueue the result without waiting on that queue.
        void chat.addToolOutput({
          tool: toolCall.toolName,
          toolCallId: toolCall.toolCallId,
          state: 'output-error',
          errorText: isAsyncApiDocument(workspaceStore.workspace.documents[toolCall.input.documentName])
            ? 'Live AsyncAPI messaging and authentication are not supported in Ask AI. Ask for an explanation or code example instead.'
            : 'Requests and authentication require an OpenAPI document. This document format is not supported in Ask AI.',
        })
        return
      }
    },
  })

  return chat
}

export function createState({
  initialRegistryDocuments,
  registryUrl,
  dashboardUrl,
  platformProxyUrl,
  baseUrl,
  mode,
  isLoggedIn,
  getAccessToken,
  getAgentKey,
  getActiveDocumentJson,
  getActiveDocumentSelection,
  prefilledMessageRef,
  submittedQuestionRef,
  hideAddApi,
}: {
  initialRegistryDocuments: { namespace: string; slug: string }[]
  registryUrl: string
  dashboardUrl: string
  platformProxyUrl: string
  baseUrl: string
  mode: ChatMode
  isLoggedIn?: Ref<boolean>
  getAccessToken?: () => string
  getAgentKey?: () => string
  getActiveDocumentJson?: () => string
  getActiveDocumentSelection?: () => SelectedDocument | undefined
  prefilledMessageRef?: Ref<string>
  submittedQuestionRef?: Readonly<Ref<SubmittedQuestion | undefined>>
  hideAddApi?: boolean
}): State {
  const prompt = ref<State['prompt']['value']>(prefilledMessageRef?.value ?? '')
  const submittedQuestion = shallowRef<SubmittedQuestion>()
  const canUseAgentKey = (): boolean => mode === 'full' && !!getAgentKey?.()
  const agentKeyDocumentsReady = ref(!canUseAgentKey())
  const registryDocuments = ref<ApiMetadata[]>([])
  const pendingDocuments = reactive<Record<string, boolean>>({})
  const curatedDocuments = ref<ApiMetadata[]>([])
  const proxyUrlRaw = ref<State['proxyUrlRaw']['value']>(URLS.DEFAULT_PROXY_URL)
  const proxyUrl = computed(() => proxyUrlRaw.value?.trim() || URLS.DEFAULT_PROXY_URL)
  const uploadState = ref<UploadTmpDocumentState>()
  const uploadedTmpDocumentUrl = ref<string>()
  const terms = useTermsAndConditions()
  const uploadConsent = useUploadConsent()

  const eventBus = createWorkspaceEventBus()
  const workspaceStore = createWorkspaceStore({
    plugins: [
      persistencePlugin({
        persistAuth: true,
      }),
    ],
  })

  const config = computed(() =>
    coerce(apiReferenceConfigurationSchema, {
      proxyUrl: proxyUrl.value,
      persistAuth: true,
    }),
  )

  const chat = createChat({
    registryDocuments,
    workspaceStore,
    baseUrl,
    getAccessToken,
    getAgentKey,
    getActiveDocumentSelection,
  })

  const api = createApi({
    baseUrl,
    getAccessToken,
    getAgentKey,
  })

  const loading = computed(
    () =>
      chat.status === 'submitted' ||
      (chat.status === 'streaming' && !chat.lastMessage?.parts.some((part) => part.type === 'text')),
  )

  const hasPendingDocuments = computed(() => Object.values(pendingDocuments).some(Boolean))

  const hasPendingClientTools = computed(() =>
    chat.messages.some((message) =>
      message.parts.some(
        (part) => part.type.startsWith('tool-') && 'state' in part && part.state === 'input-available',
      ),
    ),
  )

  const submitDisabled = computed(() => {
    const promptLength = prompt.value.trim().length
    const needsTerms = mode === 'preview' && !getActiveDocumentJson && !terms.accepted.value
    const status = uploadState.value?.type
    const uploadBlocksSubmission = status !== undefined && status !== 'done' && status !== 'cancelled'

    return (
      promptLength === 0 ||
      promptLength > MAX_PROMPT_SIZE ||
      hasPendingClientTools.value ||
      needsTerms ||
      uploadBlocksSubmission ||
      hasPendingDocuments.value
    )
  })

  const canAutoSend = computed(() => {
    // Only send a queued question once its API description is available for chat.
    const waitingForUploadedDocument = getActiveDocumentJson && !uploadedTmpDocumentUrl.value

    return (
      !!submittedQuestion.value &&
      !submitDisabled.value &&
      agentKeyDocumentsReady.value &&
      chat.status !== 'submitted' &&
      chat.status !== 'streaming' &&
      !waitingForUploadedDocument
    )
  })

  watch(
    () => chat.status,
    () => {
      if (chat.status === 'streaming' && !submittedQuestion.value) {
        prompt.value = ''
      }
    },
  )

  if (prefilledMessageRef) {
    watch(prefilledMessageRef, (val) => {
      if (val && !submittedQuestion.value) {
        prompt.value = val
      }
    })
  }

  if (submittedQuestionRef) {
    watch(
      submittedQuestionRef,
      (question) => {
        const previous = submittedQuestion.value
        submittedQuestion.value = question
        if (question) {
          prompt.value = question.text
        } else if (previous?.text === prompt.value) {
          prompt.value = ''
        }
      },
      { immediate: true, flush: 'sync' },
    )
  }

  const settingsModal = useModal()

  async function addDocument({
    namespace,
    slug,
    removable = true,
    tmp = false,
  }: {
    namespace: string
    slug: string
    removable?: boolean
    tmp?: boolean
  }) {
    const matchingDoc = registryDocuments.value.find((doc) => doc.namespace === namespace && doc.slug === slug)

    if (matchingDoc) {
      return
    }

    const identifier = `@${namespace}/${slug}`

    pendingDocuments[identifier] = true

    const loadDocumentResult = await loadDocument({
      namespace,
      slug,
      workspaceStore,
      registryUrl,
      registryDocuments,
      config: config.value,
      getAccessToken,
      api,
      removable,
    })

    pendingDocuments[identifier] = false

    if (!loadDocumentResult.success) {
      /**
       * If we are unable to load a document, we just remove it
       * from tmp local storage, do not warn the user.
       */
      if (tmp) {
        removeTmpDocFromLocalStorage()
        throw loadDocumentResult.error
      }

      console.warn('[AGENT]: Unable to load document', loadDocumentResult.error)
      toast(`Unable to load the document @${namespace}/${slug}`, 'warn')
      throw loadDocumentResult.error
    }
  }

  /**
   * Waits for document to be available in embeddings
   * and adds to the list
   */
  async function addDocumentAsync({
    namespace,
    slug,
    removable = true,
  }: {
    namespace: string
    slug: string
    removable?: boolean
  }) {
    const matchingDoc = registryDocuments.value.find((doc) => doc.namespace === namespace && doc.slug === slug)

    if (matchingDoc) {
      return
    }

    const identifier = `@${namespace}/${slug}`

    pendingDocuments[identifier] = true

    const embeddingStatusResponse = await n.fromUnsafe(
      () =>
        fetch(`${baseUrl}/vector/registry/embeddings/${namespace}/${slug}`, {
          method: 'GET',
        }),
      (originalError) => createError('FAILED_TO_GET_EMBEDDING_STATUS', originalError),
    )

    if (embeddingStatusResponse.success && embeddingStatusResponse.data.ok) {
      const loadDocumentResult = await loadDocument({
        namespace,
        slug,
        workspaceStore,
        registryUrl,
        registryDocuments,
        config: config.value,
        getAccessToken,
        api,
        removable,
      })

      if (!loadDocumentResult.success) {
        console.warn('[AGENT]: Unable to load document', loadDocumentResult.error)
        toast(`Unable to load the document @${namespace}/${slug}`, 'warn')
      }
    } else {
      console.warn('[AGENT]: Document could not be embedded')
      toast(`Unable to embed the document @${namespace}/${slug}`, 'warn')
    }

    pendingDocuments[identifier] = false
  }

  function removeDocument({ namespace, slug }: { namespace: string; slug: string }) {
    registryDocuments.value = registryDocuments.value.filter(
      (doc) => !(doc.namespace === namespace && doc.slug === slug),
    )

    workspaceStore.deleteDocument(createDocumentName(namespace, slug))
  }

  initialRegistryDocuments.forEach(({ namespace, slug }) => addDocument({ namespace, slug, removable: false }))

  return {
    pendingRequestIds: ref(new Set<string>()),
    prompt,
    submittedQuestion,
    agentKeyDocumentsReady,
    canUseAgentKey,
    canAutoSend,
    submitDisabled,
    hasPendingDocuments,
    chat,
    workspaceStore,
    eventBus,
    loading,
    settingsModal,
    config,
    registryUrl,
    dashboardUrl,
    platformProxyUrl,
    baseUrl,
    registryDocuments,
    pendingDocuments,
    proxyUrl,
    proxyUrlRaw,
    mode,
    terms,
    uploadConsent,
    isLoggedIn,
    addDocument,
    addDocumentAsync,
    removeDocument,
    getAccessToken,
    getAgentKey,
    api,
    uploadState,
    uploadedTmpDocumentUrl,
    curatedDocuments,
    getActiveDocumentJson,
    hideAddApi,
  }
}

export function useState() {
  const state = inject(STATE_SYMBOL)

  if (!state) {
    throw new Error('No state provided.')
  }

  return state
}
