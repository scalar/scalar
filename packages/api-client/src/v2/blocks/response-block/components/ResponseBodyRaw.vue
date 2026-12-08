<script lang="ts" setup>
import {
  ScalarCodeBlock,
  ScalarCodeBlockCopy,
} from '@scalar/components/code-block'
import { ScalarIconButton } from '@scalar/components/icon-button'
import { ScalarIconArrowElbowDownLeft } from '@scalar/icons'
import type { MaybeRefSchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/schema'
import { computed, ref } from 'vue'

import { getJsonPropertyDescriptions } from '@/v2/blocks/response-block/helpers/get-json-property-descriptions'

import { prettifyJsoncString } from '@/v2/blocks/response-block/helpers/prettify-jsonc-string'

const {
  content,
  language,
  prettyPrintJson = false,
  schema,
} = defineProps<{
  content: unknown
  language?: string
  /** Format JSON Preview while preserving the source text in Raw. */
  prettyPrintJson?: boolean
  schema?: MaybeRefSchemaObject
}>()

const isLineWrapping = ref(false)

const displayContent = computed((): string => {
  const text = content == null ? '' : String(content)
  return prettyPrintJson && language === 'json'
    ? prettifyJsoncString(text)
    : text
})

// Render legacy CR-only responses with the same line breaks as CRLF and LF.
const codeContent = computed(() => displayContent.value.replace(/\r\n?/g, '\n'))
const annotations = computed(() =>
  prettyPrintJson && language === 'json' && schema
    ? getJsonPropertyDescriptions(codeContent.value, schema)
    : undefined,
)
</script>

<template>
  <div
    class="group/code-block relative grid min-h-0 min-w-0 overflow-hidden"
    data-testid="response-body-raw">
    <div
      v-if="displayContent"
      class="group-hocus-within/code-block:opacity-100 absolute top-2 right-2 z-10 flex items-center gap-1.5 opacity-0 transition-opacity duration-150">
      <ScalarIconButton
        aria-label="Wrap lines"
        :aria-pressed="isLineWrapping"
        class="bg-b-2 text-c-2 hover:text-c-1 absolute right-18"
        :icon="ScalarIconArrowElbowDownLeft"
        label="Wrap lines"
        size="sm"
        tooltip
        variant="ghost"
        @click="isLineWrapping = !isLineWrapping" />
      <ScalarCodeBlockCopy
        :content="displayContent"
        copyLabel="Copy response body" />
    </div>
    <ScalarCodeBlock
      :annotations
      class="text-base"
      :copy="false"
      foldable
      label="Response body"
      :lang="language"
      lineNumbers
      maxHeight="75dvh"
      :prettyPrintedContent="codeContent"
      :wrap="isLineWrapping" />
  </div>
</template>
