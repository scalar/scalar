<script setup lang="ts">
import { ScalarButton } from '@scalar/components/button'
import { ScalarIconCheck, ScalarIconCopy } from '@scalar/icons'
import { useToasts } from '@scalar/use-toasts'
import { useTimeoutFn } from '@vueuse/core'
import { computed, onScopeDispose, ref, watch } from 'vue'

import { useActionLocalization } from './action-localization'

const { getMarkdown, inlineError = false } = defineProps<{
  /** Generate the selected page on demand, preserving the clipboard user gesture. */
  getMarkdown: () => Promise<string>
  /** Show clipboard failures beside the button when the host has no toaster. */
  inlineError?: boolean
}>()

const { translate } = useActionLocalization()
const { toast } = useToasts()
const failed = ref(false)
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
    failed.value = false
  },
)

const copyMarkdown = async (): Promise<void> => {
  if (copying.value) {
    return
  }
  copying.value = true
  copied.value = false
  failed.value = false
  const source = getMarkdown
  const isCurrent = (): boolean => active.value && getMarkdown === source

  try {
    const clipboard = navigator.clipboard
    if (!clipboard) {
      throw new Error('Clipboard is unavailable')
    }

    const markdown = source()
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
    copying.value = false
  }
}
</script>

<template>
  <ScalarButton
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
