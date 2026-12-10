import type { SubmittedQuestion } from '@scalar/agent-chat'
import { isLocalUrl } from '@scalar/helpers/url/is-local-url'
import type { ComputedRef, Ref } from 'vue'
import { type InjectionKey, computed, inject, ref, shallowRef, watch } from 'vue'

type UseAgentOptions = {
  /** The source that owns the pending question, even before the drawer mounts. */
  activeSource: () => string | undefined
  /** Optional. When provided, controls whether the agent UI is enabled (e.g. from doc config). Defaults to isLocalUrl. */
  agentEnabled?: ComputedRef<boolean>
}

type UseAgentReturn = {
  showAgent: Ref<boolean>
  agentEnabled: ComputedRef<boolean>
  /** The question submitted from an operation. Cleared on close. */
  submittedQuestion: Ref<SubmittedQuestion | undefined>
  openAgent: (message?: string) => void
  closeAgent: () => void
  toggleAgent: () => void
}

export const AGENT_CONTEXT_SYMBOL: InjectionKey<UseAgentReturn> = Symbol()

/**
 * Module-level ref so useAgentContext() can resolve context even when inject fails
 * (e.g. async component boundary or mount order). Set when ApiReference calls useAgent().
 */
const agentStateRef: Ref<UseAgentReturn | null> = ref(null)

/**
 * Hook for agent visibility and enabled state.
 * Call from the API Reference root (e.g. ApiReference.vue) with options to create the state, then provide it so descendants can inject it.
 *
 * Returns:
 * - showAgent: whether the agent panel is visible
 * - agentEnabled: whether the agent is enabled
 * - openAgent, closeAgent, toggleAgent: imperative controls
 */
export function useAgent(options: UseAgentOptions): UseAgentReturn {
  const showAgent = ref(false)
  const submittedQuestion = shallowRef<SubmittedQuestion>()

  const agentEnabled = options.agentEnabled ?? computed(() => isLocalUrl(window.location.href))

  watch(
    options.activeSource,
    () => {
      submittedQuestion.value = undefined
    },
    { flush: 'sync' },
  )

  const openAgent = (message?: string): void => {
    const text = message?.trim()
    submittedQuestion.value = text ? { text } : undefined
    showAgent.value = true
  }

  const closeAgent = () => {
    showAgent.value = false
    submittedQuestion.value = undefined
  }

  const toggleAgent = () => {
    showAgent.value = !showAgent.value
    if (!showAgent.value) {
      submittedQuestion.value = undefined
    }
  }

  const state: UseAgentReturn = {
    showAgent,
    agentEnabled,
    submittedQuestion,
    openAgent,
    closeAgent,
    toggleAgent,
  }
  agentStateRef.value = state
  return state
}

/**
 * Inject the agent context provided by ApiReference.
 * Falls back to module-level state when inject is undefined (e.g. async boundary or mount order).
 * Use in descendant components (e.g. AskAgentButton) to open the agent or check if it is enabled.
 *
 * Returns a computed ref; use v-if="agentContext?.agentEnabled" so the button only renders when context exists and agent is enabled.
 */
export function useAgentContext(): ComputedRef<UseAgentReturn | undefined> {
  const injected = inject(AGENT_CONTEXT_SYMBOL, undefined)
  return computed((): UseAgentReturn | undefined => injected ?? agentStateRef.value ?? undefined)
}
