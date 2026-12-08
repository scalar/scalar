<script setup lang="ts">
import { ScalarIconButton } from '@scalar/components/icon-button'
import { ScalarIconCheck } from '@scalar/icons'
import { useToasts } from '@scalar/use-toasts'
import {
  onBeforeUnmount,
  ref,
  useTemplateRef,
  type ComponentPublicInstance,
} from 'vue'

import { useLocalization } from '@/features/localization'
import McpIcon from '@/features/operation-actions/icons/McpIcon.vue'
import { useTooltipWithoutDescription } from '@/hooks/use-tooltip-without-description'

const { url } = defineProps<{
  /** The URL of the MCP server. It is what the button copies. */
  url: string
}>()

const { translate } = useLocalization()
const { toast } = useToasts()

// The tooltip says "Copy MCP URL", which is the name of the button already
useTooltipWithoutDescription(useTemplateRef<ComponentPublicInstance>('button'))

/** Set for a moment after a successful copy, so the button can say so. */
const copied = ref<boolean>(false)

let copiedTimer: ReturnType<typeof setTimeout> | undefined
let isUnmounted = false

const copyUrl = async (): Promise<void> => {
  // Not a promise chain: `navigator.clipboard` is missing on insecure origins, which throws before
  // a `.catch` could attach. A failed copy leaves the button as it was, so it never claims
  // "Copied", and says so the way Copy as Markdown does.
  try {
    await navigator.clipboard.writeText(url)
  } catch {
    if (!isUnmounted) {
      toast(translate('mcp.copyUrlFailed'), 'error')
    }

    return
  }

  // The write is asynchronous, so the operation may have left the page in the meantime.
  if (isUnmounted) {
    return
  }

  copied.value = true
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => {
    copied.value = false
  }, 1000)
}

onBeforeUnmount(() => {
  isUnmounted = true
  clearTimeout(copiedTimer)
})
</script>

<template>
  <span class="inline-flex shrink-0">
    <!--
      The name of the button stays "Copy MCP URL" whatever it just did, so a screen reader never
      finds a button called "Copied" in the row. The tooltip tells the pointer, and the status
      beside the button tells a screen reader, once.

      ScalarIconButton leaves its hidden label out when it has a tooltip, so the name is set here.
    -->
    <ScalarIconButton
      ref="button"
      :aria-label="translate('mcp.copyUrl')"
      class="operation-action hover:bg-b-2 m-0"
      :icon="copied ? ScalarIconCheck : McpIcon"
      :label="copied ? translate('actions.copied') : translate('mcp.copyUrl')"
      size="md"
      tooltip="bottom"
      variant="ghost"
      @click="copyUrl" />
    <span
      aria-live="polite"
      class="sr-only"
      >{{ copied ? translate('actions.copied') : '' }}</span
    >
  </span>
</template>
