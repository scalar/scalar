<script setup lang="ts">
import { ScalarCopy } from '@scalar/components/copy'
import { ScalarVirtualText } from '@scalar/components/virtual-text'
import { computed, ref, watch } from 'vue'

import { getMediaTypeConfig } from '@/v2/blocks/response-block/helpers/media-types'
import { prettifyJsoncString } from '@/v2/blocks/response-block/helpers/prettify-jsonc-string'
import { processResponseBody } from '@/v2/blocks/response-block/helpers/process-response-body'
import { CollapsibleSection } from '@/v2/components/layout'
import { useLocalization } from '@/v2/features/localization'

import ResponseBodyDownload from './ResponseBodyDownload.vue'
import ResponseBodyToggle from './ResponseBodyToggle.vue'

const { content, data, headers, rawBody } = defineProps<{
  content: string
  data: unknown
  headers: { name: string; value: string }[]
  rawBody?: ArrayBuffer
}>()

/** Formatting can allocate an edit for each token boundary. */
const MAX_AUTOMATIC_PREVIEW_LENGTH = 5_000_000

const { translate } = useLocalization()

const responseBody = computed(() =>
  processResponseBody({
    data,
    headers,
    rawBody,
  }),
)

const preview = ref(content.length <= MAX_AUTOMATIC_PREVIEW_LENGTH)
const hasJsonPreview = computed(
  () =>
    getMediaTypeConfig(responseBody.value.mimeType.essence)?.preview === 'json',
)
const previewContent = computed(() => prettifyJsoncString(content))
const textContent = computed(() =>
  hasJsonPreview.value && preview.value ? previewContent.value : content,
)

watch(
  () => content,
  (body) => {
    preview.value = body.length <= MAX_AUTOMATIC_PREVIEW_LENGTH
  },
)

watch(
  () => responseBody.value.dataUrl,
  (url, _, onCleanup) => {
    if (url.startsWith('blob:')) {
      onCleanup(() => URL.revokeObjectURL(url))
    }
  },
  { immediate: true },
)
</script>

<template>
  <CollapsibleSection
    class="!max-h-100% response-body-virtual min-w-0 overflow-x-auto">
    <template #title>
      {{ translate('apiClient.responseBodyVirtual.body') }}
    </template>
    <template #actions>
      <ScalarCopy
        aria-label="Copy response body"
        class="m-0"
        :content
        placement="left" />
      <ResponseBodyDownload
        v-if="responseBody.dataUrl"
        :filename="responseBody.attachmentFilename"
        :href="responseBody.dataUrl"
        :type="responseBody.mimeType?.essence" />
    </template>
    <div
      class="font-code text-xxs flex items-center justify-between gap-2 rounded-t border-x border-t px-2.5 py-1.5">
      <span>{{
        translate('apiClient.responseBodyVirtual.largeBodyHint')
      }}</span>
      <ResponseBodyToggle
        v-if="hasJsonPreview"
        v-model="preview" />
    </div>
    <ScalarVirtualText
      :aria-label="translate('apiClient.responseBodyVirtual.body')"
      class="focus-visible:ring-2 focus-visible:ring-(--scalar-focus-color) focus-visible:ring-inset"
      containerClass="custom-scroll scalar-code-block border rounded-b flex flex-1 max-h-screen"
      contentClass="language-plaintext whitespace-pre font-code text-(length:--scalar-small)"
      :lineHeight="20"
      lineClass="w-max min-w-full px-2.5"
      :maxLineLength="250_000"
      role="group"
      searchable
      :text="textContent"
      :verticalPadding="6" />
  </CollapsibleSection>
</template>

<style>
.response-body-virtual[data-headlessui-state='open'],
.response-body-virtual[data-headlessui-state='open'] .diclosure-panel {
  display: flex;
  flex-direction: column;
  flex-grow: 1;
}
</style>
