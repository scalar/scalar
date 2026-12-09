<script setup lang="ts">
import { ScalarLoading, useLoadingState } from '@scalar/components/loading'
import { ScalarIconPlay } from '@scalar/icons'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { computed, toValue, useTemplateRef } from 'vue'

import { ScreenReader } from '../../shared'
import { useClientLauncher } from '../client-launcher'
import { useLocalization } from '../localization'

const {
  id,
  method,
  path,
  eventBus,
  exampleName,
  requestBodyCompositionSelection,
  short,
} = defineProps<{
  id: string
  method: string
  path: string
  eventBus: WorkspaceEventBus
  /**
   * The request example to open. A getter is only read when the button is pressed, so a layout
   * can hand over an example that changes without rendering anything again.
   */
  exampleName?: string | (() => string | undefined)
  /** The request body variants to open, or a getter that is only read when the button is pressed */
  requestBodyCompositionSelection?:
    Record<string, number> | (() => Record<string, number> | undefined)
  /**
   * Shows the one-word label, for a button that sits right beside the request it tests. Its
   * accessible name stays the full one.
   */
  short?: boolean
}>()
const { translate } = useLocalization()

const launcher = useClientLauncher()
const button = useTemplateRef<HTMLButtonElement>('button')

/**
 * The API client is downloaded the first time it is asked for. The button that asked shows the
 * wait itself, where the visitor is already looking, and every other button stays as it is.
 */
const isLoading = computed<boolean>(
  () =>
    launcher?.status.value === 'loading' &&
    // The element is only known once the first render is on the page, and a download that no
    // button asked for has no origin either. Two nulls are not a match.
    button.value !== null &&
    launcher.origin.value === button.value,
)

/**
 * What assistive technology reads after the visible label: the request the button tests. The short
 * label is for the eye only, so the full one leads here instead.
 *
 * It is put together here, not in the template, where the space between the two would be the
 * last thing inside an element and the compiler would drop it.
 */
const requestName = computed<string>(() => {
  const request = `(${method} ${path})`

  return short ? `${translate('operation.testRequest')} ${request}` : request
})

/**
 * The one word shows only when the full label holds it, because a visitor who speaks to the
 * browser says what the button shows, and that has to be part of its name. The two labels are
 * translated apart, so a configuration that changes only `operation.testRequest` would otherwise
 * show a word its name does not contain. Such a button shows the full label instead, as it did
 * before the one word existed.
 */
const shortLabel = computed<string>(() => {
  const full = translate('operation.testRequest')
  const word = translate('operation.test')

  return full.toLocaleLowerCase().includes(word.toLocaleLowerCase())
    ? word
    : full
})

/** The shared spinner draws from a loading state, which here only ever says "loading" */
const loader = useLoadingState()
loader.start()

/** Route via ID and optionally with example name */
const handleClick = () => {
  const example = toValue(exampleName)
  const selection = toValue(requestBodyCompositionSelection)
  // Include exampleName in payload if provided
  const payload = {
    id,
    ...(example && { exampleName: example }),
    ...(selection &&
      Object.keys(selection).length > 0 && {
        requestBodyCompositionSelection: selection,
      }),
  }

  if (launcher) {
    launcher.open(payload, button.value)
    return
  }

  eventBus.emit('ui:open:client-modal', payload)
}
</script>
<template>
  <!-- Render the Test Request Button -->
  <button
    ref="button"
    :aria-busy="isLoading || undefined"
    class="show-api-client-button"
    :class="{ 'show-api-client-button--short': short }"
    :method="method"
    type="button"
    @click.stop="handleClick">
    <!-- Icon and label are one box, which travels as one when the client opens out of the button -->
    <span class="show-api-client-button-content">
      <!-- One box for both icons, so the label does not move when the spinner takes over -->
      <span
        aria-hidden="true"
        class="show-api-client-button-icon"
        :class="{ 'show-api-client-button-icon--loading': isLoading }">
        <ScalarIconPlay
          class="show-api-client-button-play size-3"
          weight="fill" />
        <ScalarLoading
          v-if="isLoading"
          class="show-api-client-button-loader"
          :loader
          size="lg" />
      </span>
      <!-- The short label is for the eye only: the name below already holds it -->
      <span
        v-if="short"
        aria-hidden="true"
        >{{ shortLabel }}</span
      >
      <span v-else>{{ translate('operation.testRequest') }}</span>
    </span>
    <ScreenReader>{{ requestName }}</ScreenReader>
  </button>
</template>
<style scoped>
.show-api-client-button {
  appearance: none;
  border: none;
  padding: 1px 6px;
  white-space: nowrap;
  border-radius: var(--scalar-radius);
  display: flex;
  justify-content: center;
  align-items: center;
  font-weight: var(--scalar-semibold);
  font-size: var(--scalar-small);
  line-height: 22px;
  color: var(--scalar-background-2);
  font-family: var(--scalar-font);
  background: var(--scalar-button-1);
  position: relative;
  cursor: pointer;
  box-sizing: border-box;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1);

  outline-offset: 2px;
}
.show-api-client-button span,
.show-api-client-button svg {
  fill: currentColor;
  color: var(--scalar-button-1-color);
  z-index: 1;
}
.show-api-client-button:hover {
  background: var(--scalar-button-1-hover);
}
/*
 * The short button is the send button of the request bar: as tall as the bar's controls, and
 * lettered and rounded like Send in the client. That corner is the bar's less the room around the
 * button, so the two curves stay concentric (see OperationRequestBar.vue).
 */
.show-api-client-button--short {
  min-width: 0;
  min-height: var(--operation-request-bar-control, 26px);
  padding-block: 2px;
  white-space: normal;
  overflow-wrap: anywhere;
  padding-inline: 8px 10px;
  border-radius: var(--scalar-radius);
  /* The bar leaves 3px around the button, and the ring keeps inside its border, as on Ask AI */
  outline-offset: 1px;

  font-size: var(--scalar-font-size-6);
  font-weight: var(--scalar-bold);
  line-height: 16px;
}
.show-api-client-button-content {
  display: flex;
  align-items: center;
}
.show-api-client-button--short .show-api-client-button-content {
  min-width: 0;
}
.show-api-client-button-icon {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 12px;
  height: 12px;
  margin-inline-end: 4px;
}
/* Drawn over the play icon, on its center */
.show-api-client-button-loader {
  position: absolute;
}
/*
 * The spinner takes a moment to fade in (see ScalarLoading), and the play icon leaves on the same
 * beat. A download that is over at once changes nothing on the button.
 */
.show-api-client-button-icon--loading .show-api-client-button-play {
  animation: show-api-client-button-play-out 0.4s both;
}
@keyframes show-api-client-button-play-out {
  0%,
  70% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}
</style>
