<script setup lang="ts">
import { ScalarVirtualText } from '@scalar/components/virtual-text'
import { computed, ref } from 'vue'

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

const { translate } = useLocalization()

const responseBody = computed(() =>
  processResponseBody({
    data,
    headers,
    rawBody,
  }),
)

const preview = ref(true)
const hasJsonPreview = computed(
  () =>
    getMediaTypeConfig(responseBody.value.mimeType.essence)?.preview === 'json',
)
const previewContent = computed(() => prettifyJsoncString(content))
const textContent = computed(() =>
  hasJsonPreview.value && preview.value ? previewContent.value : content,
)
</script>

<template>
  <CollapsibleSection class="!max-h-100% response-body-virtual overflow-x-auto">
    <template #title>
      {{ translate('apiClient.responseBodyVirtual.body') }}
    </template>
    <template
      v-if="responseBody.dataUrl"
      #actions>
      <ResponseBodyDownload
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
      class="focus-visible:ring-c-2 focus-visible:ring-2 focus-visible:ring-inset"
      containerClass="custom-scroll scalar-code-block border rounded-b flex flex-1 max-h-screen"
      contentClass="language-plaintext whitespace-pre font-code text-base"
      :lineHeight="20"
      role="group"
      searchable
      :text="textContent" />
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
