<script setup lang="ts">
import { ScalarButton } from '@scalar/components/button'
import { ScalarIconButton } from '@scalar/components/icon-button'
import { ScalarIconCheck, ScalarIconCopy } from '@scalar/icons'
import { useToasts } from '@scalar/use-toasts'
import { useTimeoutFn } from '@vueuse/core'
import {
  computed,
  onScopeDispose,
  ref,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
} from 'vue'

import { useLocalization } from '@/features/localization'
import { useTooltipWithoutDescription } from '@/hooks/use-tooltip-without-description'

const { getMarkdown, compact = false } = defineProps<{
  /** Generate the selected page on demand, preserving the clipboard user gesture. */
  getMarkdown: () => Promise<string>
  /**
   * Shows the icon alone, for a row of actions: the label moves to a tooltip
   * and stays the accessible name.
   */
  compact?: boolean
}>()

const { translate } = useLocalization()
const { toast } = useToasts()

// The tooltip of the icon says "Copy as Markdown", which is the name of the button already
useTooltipWithoutDescription(
  useTemplateRef<ComponentPublicInstance>('iconButton'),
)

const copied = ref<boolean>(false)
const copying = ref<boolean>(false)
const active = ref<boolean>(true)
const icon = computed<typeof ScalarIconCheck>(() =>
  copied.value ? ScalarIconCheck : ScalarIconCopy,
)
const label = computed<string>(() =>
  copied.value
    ? translate('actions.copied')
    : translate('actions.copyAsMarkdown'),
)
onScopeDispose(() => (active.value = false))
const { start, stop } = useTimeoutFn(() => (copied.value = false), 1000, {
  immediate: false,
})

watch(
  () => getMarkdown,
  () => {
    stop()
    copied.value = false
  },
)

const copyMarkdown = async (): Promise<void> => {
  if (copying.value) {
    return
  }
  copying.value = true
  copied.value = false

  try {
    if (!navigator.clipboard) {
      throw new Error('Clipboard is unavailable')
    }
    const source = getMarkdown
    const markdown = source()

    // Safari requires the clipboard write to start during the click, before conversion finishes.
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      const blob = markdown.then(
        (text) => new Blob([text], { type: 'text/plain' }),
      )
      // A denied write may never consume the promise passed to ClipboardItem.
      void blob.catch(() => undefined)
      await navigator.clipboard.write([
        new ClipboardItem({ 'text/plain': blob }),
      ])
    } else {
      await navigator.clipboard.writeText(await markdown)
    }

    if (active.value && getMarkdown === source) {
      copied.value = true
      start()
    }
  } catch {
    if (active.value) {
      toast(translate('actions.copyMarkdownFailed'), 'error')
    }
  } finally {
    copying.value = false
  }
}
</script>

<template>
  <!--
    The icon alone. Its name stays "Copy as Markdown" whatever it just did, so a
    screen reader does not find a button called "Copied" in the row. The tooltip
    says so for the pointer, and the status beside the button for a screen reader.
  -->
  <span
    v-if="compact"
    class="inline-flex shrink-0">
    <ScalarIconButton
      ref="iconButton"
      :aria-label="translate('actions.copyAsMarkdown')"
      class="hover:bg-b-2 m-0"
      :disabled="copying"
      :icon
      :label
      size="md"
      tooltip="bottom"
      variant="ghost"
      @click.stop="copyMarkdown" />
    <span
      aria-live="polite"
      class="sr-only"
      >{{ copied ? translate('actions.copied') : '' }}</span
    >
  </span>
  <ScalarButton
    v-else
    class="h-6 shrink-0 px-2"
    :disabled="copying"
    :icon
    size="sm"
    variant="outlined"
    @click.stop="copyMarkdown">
    <span aria-live="polite">{{ label }}</span>
  </ScalarButton>
</template>
