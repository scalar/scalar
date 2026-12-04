<script setup lang="ts">
import { ScalarIconBook } from '@scalar/icons'
import { getDocumentationUrl } from '@scalar/workspace-store/helpers/documentation-url'
import {
  getResolvedRef,
  type NodeInput,
} from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { ExternalDocumentationObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed } from 'vue'

const { value, inline = false } = defineProps<{
  value?: NodeInput<ExternalDocumentationObject>
  /** Use the spacing of the surrounding schema row. */
  inline?: boolean
}>()

const documentation = computed<ExternalDocumentationObject | undefined>(() => {
  const resolved = getResolvedRef(value)
  return resolved && typeof resolved.url === 'string' && resolved.url
    ? resolved
    : undefined
})
/** Unsafe URL protocols fall back to a plain-text label. */
const url = computed<string | undefined>(() =>
  getDocumentationUrl(documentation.value?.url, documentation.value),
)
</script>

<template>
  <template v-if="documentation">
    <div
      class="group flex items-center"
      :class="
        inline ? 'max-w-full' : 'narrow:border-r-0 border-r last:border-r-0'
      ">
      <component
        :is="url ? 'a' : 'span'"
        :aria-label="documentation.description || documentation.url"
        class="text-c-1 hover:bg-b-2 flex min-h-7 min-w-7 items-center rounded-lg px-2 py-1 no-underline"
        :class="inline ? 'wrap-anywhere' : 'narrow:border mr-2 group-last:mr-0'"
        :href="url"
        :rel="url ? 'noopener noreferrer' : undefined"
        :target="url ? '_blank' : undefined">
        <ScalarIconBook
          class="size-3 shrink-0 text-current"
          weight="bold" />
        <span
          v-if="documentation.description"
          class="ml-1 empty:hidden">
          {{ documentation.description }}
        </span>
        <span
          v-else
          class="ml-1 empty:hidden">
          {{ documentation.url }}
        </span>
      </component>
    </div>
  </template>
</template>
