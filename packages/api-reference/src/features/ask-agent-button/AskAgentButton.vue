<script setup lang="ts">
import { useTooltip } from '@scalar/components/tooltip'
import { truncate } from '@scalar/helpers/string/truncate'
import { ScalarIconArrowUp, ScalarIconSparkle } from '@scalar/icons'
import { getPathItemOperationKey } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { computed, ref, useTemplateRef } from 'vue'

import { useLocalization } from '@/features/localization'
import { useAgentContext } from '@/hooks/use-agent'

const { isWebhook, method, path } = defineProps<{
  isWebhook?: boolean
  method: string
  path: string
}>()

const agentContext = useAgentContext()
const { translate } = useLocalization()

const message = ref('')
const inputRef = ref<HTMLInputElement>()
const formRef = useTemplateRef<HTMLFormElement>('form')

/** Keep exceptionally long paths and webhook names from crowding the question. */
const MAX_OPERATION_PATH_LENGTH = 1024

const handleSubmit = (): void => {
  const question = message.value.trim()
  if (!question) {
    return
  }

  const httpMethod =
    getPathItemOperationKey(method) === method ? method.toUpperCase() : method
  const context = translate(
    isWebhook ? 'agent.webhookContext' : 'agent.operationContext',
    { method: httpMethod, path: truncate(path, MAX_OPERATION_PATH_LENGTH) },
  )
  agentContext.value?.openAgent(`${context}\n\n${question}`)
  message.value = ''
}

/**
 * The field only stays expanded while focus is inside it, so pressing its icon, its padding or the
 * send button must not take focus from the input. Safari and Firefox on macOS do not focus a clicked
 * button: focus would fall back to the page and collapse the field before the click could send.
 */
const keepFocusInInput = (event: MouseEvent): void => {
  /*
   * A press in the input is left to the browser. At rest the input lies over the icon, though, and
   * only a primary press there is meant to open the field, not the one that asks for a context menu.
   */
  const isInInput = event.target === inputRef.value
  /*
   * Open is what the stylesheet says it is: focus anywhere in the form, Send included. Unlike
   * `document.activeElement`, which is the host inside a shadow root, the form can tell there too.
   */
  const isInOpenField = formRef.value?.matches(':focus-within') ?? false

  if (!isInInput || (event.button !== 0 && !isInOpenField)) {
    event.preventDefault()
  }
}

/**
 * At rest the action is an icon, so the pointer gets its name in a tooltip. The keyboard never
 * needs it: focus lands in the field, which opens and shows the same words as its placeholder.
 *
 * The tooltip belongs to the whole action, not to the icon: at rest the input lies over the icon
 * (see the stylesheet), so the pointer is on the input, which only the form contains. The form
 * cannot take focus, so the tooltip never opens for focus.
 */
useTooltip({
  content: computed(() => translate('agent.askAiAgent')),
  offset: 0,
  placement: 'bottom',
  targetRef: formRef,
})

/**
 * The open field is part of the form as well, so a pointer coming back onto it would count as one
 * on the action and bring the tooltip up under the field, which already says what it is for. This
 * runs in the capture phase, before the tooltip hears of the pointer, and keeps it from hearing.
 */
const ignorePointerOnOpenField = (event: MouseEvent): void => {
  if (formRef.value?.matches(':focus-within')) {
    event.stopImmediatePropagation()
  }
}

/**
 * The field opens under the pointer that pressed the icon, so the pointer never leaves the action as
 * far as the tooltip can tell, and it would stay up over the field or still turn up after its delay.
 * Opening the field tells it the pointer is gone.
 */
const dismissTooltip = (): void => {
  formRef.value?.dispatchEvent(new MouseEvent('mouseleave'))
}
</script>
<template>
  <form
    v-if="agentContext?.agentEnabled.value"
    ref="form"
    class="agent-button-container"
    @click="inputRef?.focus()"
    @focusin="dismissTooltip"
    @mousedown="keepFocusInInput"
    @mouseenter.capture="ignorePointerOnOpenField"
    @submit.prevent="handleSubmit()">
    <!-- The action at rest. It keeps its place in the row while the field is open. -->
    <span class="ask-agent-rest">
      <ScalarIconSparkle class="size-4 shrink-0" />
    </span>
    <!-- The field, drawn over the row while focus is inside it -->
    <div class="ask-agent-field">
      <ScalarIconSparkle class="ask-agent-field-icon size-4 shrink-0" />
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
          class="size-3.5"
          weight="bold" />
      </button>
    </div>
  </form>
</template>
<style scoped>
/**
 * Container
 *
 * At rest it is one more icon in the row of actions of an operation, so it borrows the look of the
 * ghost ScalarIconButtons there: their size, and the small corner they are given in the row.
 */
.agent-button-container {
  position: relative;
  display: flex;
  flex-shrink: 0;

  width: 32px;
  height: 32px;
  /* What `rounded` resolves to, so the corner matches the buttons beside it in every theme */
  border-radius: var(--scalar-radius-md);

  color: var(--scalar-color-2);
  cursor: pointer;
  z-index: 2;
}
.agent-button-container:hover:not(:focus-within) {
  background: var(--scalar-background-2);
  color: var(--scalar-color-1);
}
/* The icon at rest, in the middle of the action */
.ask-agent-rest {
  display: grid;
  flex: 1;
  place-items: center;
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
/* At rest the parts of the field sit in the action, where only the input is shown, and unseen */
.ask-agent-field {
  display: contents;
}
.ask-agent-field-icon {
  display: none;
}
/*
 * The field takes the whole row: as wide as the request example under it and as tall as a line of
 * the row, which is the request bar beside it, so it is drawn like that bar (see
 * OperationRequestBar.vue in @scalar/blocks). The row says how tall its lines are, and which of them
 * holds the actions on a row that wraps (see `.operation-auth` in ModernLayout.vue, also in
 * @scalar/blocks). On its own it takes the last line.
 */
.agent-button-container:focus-within .ask-agent-field {
  position: absolute;
  inset-block: var(--operation-actions-field-inset, auto 0);
  inset-inline: 0;
  z-index: 2;

  display: flex;
  align-items: center;
  gap: 6px;

  height: var(--operation-actions-line, 32px);
  padding-inline: 12px 3px;
  border-radius: var(--scalar-radius-lg);

  background: color-mix(
    in srgb,
    var(--scalar-background-1),
    var(--scalar-background-2)
  );
  box-shadow: inset 0 0 0 var(--scalar-border-width) var(--scalar-border-color);

  color: var(--scalar-color-1);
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
/*
 * At rest the input lies over the whole action, unseen, so the one control that carries the name of
 * the action has its box. A screen reader explored by touch (VoiceOver on iOS, TalkBack) only finds
 * what is under the finger, and found nothing on the icon while the input had no width. A press on
 * the icon lands in the input as well, which opens the field.
 *
 * Only at rest: open, the field is the box that is placed, and an input laid over all of it would
 * cover its icon and its send button.
 */
.agent-button-container:not(:focus-within) .ask-agent-scalar-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}
.agent-button-container:focus-within .ask-agent-scalar-input {
  width: 100%;
  min-width: 0;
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
/** Send button, the size and the corner of Test in the request bar */
.ask-agent-scalar-send {
  background: var(--scalar-color-blue);
  color: #fff;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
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
