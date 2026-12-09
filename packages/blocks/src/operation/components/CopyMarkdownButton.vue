<script setup lang="ts">
import { computed } from 'vue'

import CopyMarkdownButton from '../../shared/CopyMarkdownButton.vue'
import type { OperationRendererProps } from '../types'

const { document, path, method, isWebhook, getMarkdown, compact, inlineError } =
  defineProps<
    Pick<
      OperationRendererProps,
      'document' | 'path' | 'method' | 'isWebhook' | 'getMarkdown'
    > & {
      /** Shows the icon alone, for the row of actions of the modern layout */
      compact?: boolean
      inlineError?: boolean
    }
  >()

/** Capture the selection so pending copies cannot show success on a different page. */
const generatedMarkdown = computed<() => Promise<string>>(() => {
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

/**
 * A host that publishes its own Markdown hands it in, and the button copies that instead. We wrap
 * it once per selection, because the button starts over whenever it gets a new function: that way
 * it also starts over when the operation changes, as it does with the Markdown made from the
 * document, even when the host keeps one function for every operation.
 */
const markdownSource = computed<() => Promise<string>>(() => {
  if (!getMarkdown) {
    return generatedMarkdown.value
  }
  const source = getMarkdown
  // Read the selection, so another operation gets a function of its own
  void [document, path, method, isWebhook]
  return () => source()
})
</script>

<template>
  <CopyMarkdownButton
    :compact
    :getMarkdown="markdownSource"
    :inlineError />
</template>
