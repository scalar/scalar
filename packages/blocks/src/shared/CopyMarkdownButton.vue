<script setup lang="ts">
import { ScalarButton } from '@scalar/components/button'
import { ScalarIconButton } from '@scalar/components/icon-button'
import {
  ScalarIconCheck,
  ScalarIconCircleNotch,
  ScalarIconCopy,
} from '@scalar/icons'
import type { ScalarIconComponent, ScalarIconProps } from '@scalar/icons/types'
import { useToasts } from '@scalar/use-toasts'
import { useTimeoutFn } from '@vueuse/core'
import {
  computed,
  h,
  onScopeDispose,
  ref,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
  type FunctionalComponent,
} from 'vue'

import { useActionLocalization } from './action-localization'
import { useTooltipWithoutDescription } from './use-tooltip-without-description'

const {
  getMarkdown,
  compact = false,
  inlineError = false,
} = defineProps<{
  /** Generate the selected page on demand, preserving the clipboard user gesture. */
  getMarkdown: () => Promise<string>
  /**
   * Shows the icon alone, for a row of actions: the label moves to a tooltip
   * and stays the accessible name.
   */
  compact?: boolean
  /** Show clipboard failures beside the button when the host has no toaster. */
  inlineError?: boolean
}>()

const { translate } = useActionLocalization()
const { toast } = useToasts()

// The tooltip of the icon says "Copy as Markdown", which is the name of the button already
useTooltipWithoutDescription(
  useTemplateRef<ComponentPublicInstance>('iconButton'),
)

/**
 * The icon of a copy that is taking a moment. Of the spinners in the icon set, a
 * ring with a gap is the closest to the one the Test button shows while the
 * client downloads (ScalarLoading): one thin ring with round ends, turning at the
 * same pace of 0.7s a turn. A visitor who asks for less motion gets the ring
 * standing still. Both buttons take an icon component and no class for it, so
 * the turning comes with the component.
 */
const ScalarIconPreparing: FunctionalComponent<ScalarIconProps> = ({
  label,
  weight,
}) =>
  h(ScalarIconCircleNotch, {
    class: 'motion-safe:animate-[spin_0.7s_linear_infinite]',
    label,
    weight,
  })
ScalarIconPreparing.props = ['label', 'weight']

const failed = ref(false)
const copied = ref<boolean>(false)
const copying = ref<boolean>(false)
/** Whether a copy has taken long enough to say that the Markdown is on its way */
const preparing = ref<boolean>(false)
const active = ref<boolean>(true)
const icon = computed<ScalarIconComponent>(() => {
  if (copied.value) {
    return ScalarIconCheck
  }
  return preparing.value ? ScalarIconPreparing : ScalarIconCopy
})
const label = computed<string>(() => {
  if (copied.value) {
    return translate('actions.copied')
  }
  return preparing.value
    ? translate('actions.preparingMarkdown')
    : translate('actions.copyAsMarkdown')
})
/** What the status beside the icon announces: news only, never the name of the button again */
const announcement = computed<string>(() =>
  copied.value || preparing.value ? label.value : '',
)
onScopeDispose(() => (active.value = false))
// useTimeoutFn clears both timers when the component unmounts
const { start, stop } = useTimeoutFn(() => (copied.value = false), 1000, {
  immediate: false,
})
// The wait shows only once a copy takes a moment, so a fast copy goes straight
// from the copy icon to the check without a spinner flashing in between.
const { start: startPreparing, stop: stopPreparingDelay } = useTimeoutFn(
  () => (preparing.value = true),
  150,
  { immediate: false },
)

/** Ends the wait, whether it is showing yet or not */
const stopPreparing = (): void => {
  stopPreparingDelay()
  preparing.value = false
}

/**
 * Counts copies, so a copy that a newer one or another page took over neither writes nor reports.
 * A host can keep the button on the page while the reader moves on, so the copy of the page they
 * left may still be on its way.
 */
let latestCopy = 0

watch(
  () => getMarkdown,
  () => {
    // Another page: the copy still running for the page the button left must not hold this one up
    latestCopy += 1
    copying.value = false
    stop()
    stopPreparing()
    copied.value = false
    failed.value = false
  },
)

const copyMarkdown = async (): Promise<void> => {
  if (copying.value) {
    return
  }
  latestCopy += 1
  const copy = latestCopy
  const source = getMarkdown
  const isCurrent = (): boolean =>
    active.value && copy === latestCopy && getMarkdown === source
  copying.value = true
  copied.value = false
  failed.value = false
  startPreparing()

  try {
    const clipboard = navigator.clipboard
    if (!clipboard) {
      throw new Error('Clipboard is unavailable')
    }

    // A copy that was taken over fails here, before it writes, so the Markdown of a page the reader
    // left can never land on the clipboard over what they copied since
    const markdown = source().then((text) => {
      if (!isCurrent()) {
        throw new Error('The copy was taken over')
      }
      return text
    })
    // Safari requires the clipboard write to start during the click, before conversion finishes.
    if (typeof ClipboardItem !== 'undefined' && clipboard.write) {
      const blob = markdown.then(
        (text) => new Blob([text], { type: 'text/plain' }),
      )
      // A denied write may never consume the promise passed to ClipboardItem.
      void blob.catch(() => undefined)
      await clipboard.write([new ClipboardItem({ 'text/plain': blob })])
    } else {
      await clipboard.writeText(await markdown)
    }

    if (isCurrent()) {
      copied.value = true
      start()
    }
  } catch {
    if (isCurrent()) {
      if (inlineError) {
        failed.value = true
      } else {
        toast(translate('actions.copyMarkdownFailed'), 'error')
      }
    }
  } finally {
    // A copy that was taken over leaves the button and its wait to the copy that took over
    if (isCurrent()) {
      copying.value = false
      stopPreparing()
    }
  }
}
</script>

<template>
  <!--
    The icon alone. Its name stays "Copy as Markdown" whatever it is doing or just
    did, so a screen reader does not find a button called "Preparing Markdown…" or
    "Copied" in the row. The tooltip says so for the pointer, and the status beside
    the button for a screen reader.
  -->
  <span
    v-if="compact"
    class="inline-flex shrink-0">
    <ScalarIconButton
      ref="iconButton"
      :aria-disabled="copying || undefined"
      :aria-label="translate('actions.copyAsMarkdown')"
      class="hocus:bg-b-2 m-0 rounded"
      :icon
      :label
      size="md"
      tooltip="bottom"
      variant="ghost"
      @click.stop="copyMarkdown" />
    <span
      aria-live="polite"
      class="sr-only"
      >{{ announcement }}</span
    >
  </span>
  <ScalarButton
    v-else
    :aria-disabled="copying || undefined"
    class="h-6 shrink-0 px-2"
    :icon
    size="sm"
    variant="outlined"
    @click.stop="copyMarkdown">
    <span aria-live="polite">{{ label }}</span>
  </ScalarButton>
  <span
    v-if="inlineError"
    class="text-c-danger text-sm"
    :class="{ 'sr-only': !failed }"
    role="status">
    {{ failed ? translate('actions.copyMarkdownFailed') : '' }}
  </span>
</template>
