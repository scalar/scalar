<script setup lang="ts">
import { computed } from 'vue'

import CopyMarkdownButton from '../../shared/CopyMarkdownButton.vue'
import type { OperationRendererProps } from '../types'

const { document, path, method, isWebhook, compact, inlineError } = defineProps<
  Pick<OperationRendererProps, 'document' | 'path' | 'method' | 'isWebhook'> & {
    /** Shows the icon alone, for the row of actions of the modern layout */
    compact?: boolean
    inlineError?: boolean
  }
>()

/** Capture the selection so pending copies cannot show success on a different page. */
const getMarkdown = computed<() => Promise<string>>(() => {
  const source = document
  const selection = isWebhook
    ? { webhook: { name: path, method } }
    : { operation: { path, method } }
  return async (): Promise<string> => {
    const { createMarkdownFromOpenApi } =
      await import('@scalar/openapi-to-markdown/browser')
    return createMarkdownFromOpenApi(source, selection)
  }
})
</script>

<template>
  <CopyMarkdownButton
    :compact
    :getMarkdown
    :inlineError />
</template>
