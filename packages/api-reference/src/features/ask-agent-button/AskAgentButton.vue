<script setup lang="ts">
import { ScalarIconArrowUp, ScalarIconSparkle } from '@scalar/icons'
import { ref } from 'vue'

import { useLocalization } from '@/features/localization'
import { useAgentContext } from '@/hooks/use-agent'

const agentContext = useAgentContext()
const { translate } = useLocalization()

const message = ref('')
const inputRef = ref<HTMLInputElement>()

function handleSubmit() {
  agentContext.value?.openAgent(message.value)
  message.value = ''
}

/**
 * The field only stays expanded while focus is inside it, so pressing its icon, its padding or the
 * send button must not take focus from the input. Safari and Firefox on macOS do not focus a clicked
 * button: focus would fall back to the page and collapse the field before the click could send.
 */
const keepFocusInInput = (event: MouseEvent): void => {
  if (event.target !== inputRef.value) {
    event.preventDefault()
  }
}
</script>
<template>
  <form
    v-if="agentContext?.agentEnabled.value"
    class="agent-button-container"
    @click="inputRef?.focus()"
    @mousedown="keepFocusInInput"
    @submit.prevent="handleSubmit()">
    <!-- The action at rest. It keeps its place in the row while the field is open. -->
    <ScalarIconSparkle
      class="size-3 shrink-0"
      weight="fill" />
    <div class="ask-agent-scalar-input-label">
      {{ translate('agent.askAiAgent') }}
    </div>
    <!-- The field, drawn over the row while focus is inside it -->
    <div class="ask-agent-field">
      <ScalarIconSparkle
        class="ask-agent-field-icon size-3 shrink-0"
        weight="fill" />
      <input
        ref="inputRef"
        v-model="message"
        :aria-label="translate('agent.askAiAgent')"
        class="ask-agent-scalar-input"
        :class="{ 'ask-agent-scalar-input-not-empty': message.length > 0 }"
        :placeholder="translate('agent.askAiAgent')" />
      <button
        :aria-label="translate('agent.send')"
        class="ask-agent-scalar-send"
        type="submit">
        <ScalarIconArrowUp
          class="size-3"
          weight="bold" />
      </button>
    </div>
  </form>
</template>
<style scoped>
/**
 * Container
 *
 * At rest it is one more outlined action beside Copy as Markdown, so it borrows the look of
 * ScalarButton's outlined variant at that button's size.
 */
.agent-button-container {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 4px;

  height: 24px;
  padding: 0 8px;
  border-radius: var(--scalar-radius);

  background: var(--scalar-background-1);
  box-shadow: inset 0 0 0 var(--scalar-border-width) var(--scalar-border-color);

  color: var(--scalar-color-1);
  font-size: var(--scalar-mini);
  white-space: nowrap;
  cursor: pointer;
  z-index: 2;
}
.agent-button-container:hover:not(:focus-within) {
  background: var(--scalar-background-2);
}
/*
 * Expanded, the field is drawn over the row of actions it sits in, so it only stays open while
 * focus is inside it. Focus moving on to another action collapses it and uncovers them. A typed
 * question is kept and comes back with the field.
 *
 * The action at rest stays in the row, hidden, so the row keeps its lines and nothing below it
 * moves. Where the row wraps, it would otherwise get shorter as the field opens and taller as it
 * closes, and a press that closes it (on Test Request, say) would end somewhere else than it began.
 * It positions nothing then, so the field is placed against the row.
 */
.agent-button-container:focus-within {
  position: static;
  visibility: hidden;
}
/* At rest the parts of the field sit in the action, where only the empty input takes room */
.ask-agent-field {
  display: contents;
}
.ask-agent-field-icon {
  display: none;
}
/*
 * The row decides which edge the field opens from (see `.operation-auth` in ModernLayout.vue). It
 * is at least wide enough for a question, and never wider than the reference has room for.
 */
.agent-button-container:focus-within .ask-agent-field {
  position: absolute;
  inset-block-end: 0;
  inset-inline-end: 0;
  z-index: 2;

  display: flex;
  align-items: center;
  gap: 4px;

  width: max(100%, 22rem);
  max-width: calc(100cqw - 48px);
  height: 32px;
  padding: 0 4px 0 10px;
  border-radius: var(--scalar-radius-lg);

  background: var(--scalar-background-1);
  box-shadow: inset 0 0 0 var(--scalar-border-width) var(--scalar-border-color);

  font-size: var(--scalar-small);
  cursor: text;
  visibility: visible;
}
.agent-button-container:focus-within .ask-agent-field-icon {
  display: block;
}
.ask-agent-field:has(.ask-agent-scalar-input:focus-visible) {
  outline-style: solid;
}
/** Input */
.ask-agent-scalar-input {
  width: 0px;
  opacity: 0;
  font-size: 0px;
  border: none;
}
.agent-button-container:focus-within .ask-agent-scalar-input {
  width: 100%;
  font-size: inherit;
  opacity: 1;
  line-height: 20px;
  outline: none;
  padding-inline: 4px;
}
.ask-agent-scalar-input::placeholder {
  color: var(--scalar-color-2);
  font-family: inherit;
}
/** Input label, hidden with the rest of the action while the field is open */
.ask-agent-scalar-input-label {
  color: var(--scalar-color-1);
  font-weight: var(--scalar-semibold);
}
/** Send button */
.ask-agent-scalar-send {
  background: var(--scalar-color-blue);
  color: #fff;
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: var(--scalar-radius);
  outline-offset: 1px;
  /* Hidden by default */
  display: none;
}
.agent-button-container:focus-within:has(.ask-agent-scalar-input-not-empty)
  .ask-agent-scalar-send {
  /** Show while the expanded field holds a question */
  display: flex;
}
.ask-agent-scalar-send:hover {
  background: color-mix(in srgb, var(--scalar-color-blue), transparent 10%);
}
</style>
