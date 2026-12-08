<script lang="ts" setup>
import type { ClientPlugin } from '@scalar/oas-utils/helpers'
import type { MaybeRefSchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/schema'
import { computed, ref } from 'vue'

import type { ResponseBodyState } from '@/v2/blocks/operation-block/helpers/send-request'
import { getMediaTypeConfig } from '@/v2/blocks/response-block/helpers/media-types'
import { processResponseBody } from '@/v2/blocks/response-block/helpers/process-response-body'
import { resolveResponseBodyHandler } from '@/v2/blocks/response-block/helpers/resolve-response-body-handler'
import { CollapsibleSection } from '@/v2/components/layout'
import { useLocalization } from '@/v2/features/localization'

import ResponseBodyDownload from './ResponseBodyDownload.vue'
import ResponseBodyInfo from './ResponseBodyInfo.vue'
import ResponseBodyPreview from './ResponseBodyPreview.vue'
import ResponseBodyRaw from './ResponseBodyRaw.vue'
import ResponseBodyToggle from './ResponseBodyToggle.vue'

const {
  bodyState,
  data,
  headers,
  plugins = [],
  previewSchema,
  rawBody,
} = defineProps<{
  title: string
  layout: 'client' | 'reference'
  bodyState?: ResponseBodyState
  data: unknown
  headers: { name: string; value: string }[]
  plugins?: ClientPlugin[]
  previewSchema?: MaybeRefSchemaObject
  rawBody?: ArrayBuffer
}>()

const { translate } = useLocalization()

/** Preview / Raw toggle */
const toggle = ref(true)

const responseBody = computed(() =>
  processResponseBody({
    data,
    headers,
    rawBody,
  }),
)

const showDownload = computed<boolean>(() => {
  if (bodyState === 'unavailable') {
    return false
  }

  const isEmptyAttachment =
    bodyState === 'empty' && responseBody.value.isAttachment
  return Boolean(
    (data || rawBody?.byteLength || isEmptyAttachment) &&
    responseBody.value.dataUrl,
  )
})

const mimeEssence = computed(() => responseBody.value.mimeType.essence)

const mediaConfig = computed(() => getMediaTypeConfig(mimeEssence.value))

const pluginHandler = computed(() =>
  resolveResponseBodyHandler(mimeEssence.value, plugins),
)

const hasRaw = computed(
  () =>
    !!pluginHandler.value?.rawComponent ||
    !!pluginHandler.value?.decode ||
    !!mediaConfig.value?.raw,
)

const hasPreview = computed(
  () => !!pluginHandler.value?.previewComponent || !!mediaConfig.value?.preview,
)

const showToggle = computed(() => hasRaw.value && hasPreview.value)

const showPreview = computed(() => toggle.value || !showToggle.value)
const showRaw = computed(() => !toggle.value || !showToggle.value)

const rawLanguage = computed(
  () => pluginHandler.value?.language ?? mediaConfig.value?.language,
)
</script>
<template>
  <CollapsibleSection
    class="max-h-content overflow-y-hidden"
    :isStatic="layout === 'reference'">
    <template #title>{{ title }}</template>
    <template
      v-if="showDownload"
      #actions>
      <ResponseBodyDownload
        :filename="responseBody.attachmentFilename"
        :href="responseBody.dataUrl"
        :type="responseBody.mimeType?.essence" />
    </template>
    <div
      v-if="data"
      class="bg-b-1 flex max-h-[calc(100%-32px)] flex-col overflow-hidden">
      <div
        class="box-content flex min-h-8 items-center justify-between border-y px-3">
        <span class="text-xxs font-code leading-5">
          {{ mimeEssence }}
        </span>
        <ResponseBodyToggle
          v-if="showToggle"
          v-model="toggle" />
      </div>

      <!-- Plugin custom preview component -->
      <component
        :is="pluginHandler.previewComponent"
        v-if="pluginHandler?.previewComponent && hasPreview && showPreview"
        :key="`plugin-preview-${responseBody.dataUrl}`"
        :content="data"
        :contentType="mimeEssence"
        :dataUrl="responseBody.dataUrl" />
      <!-- Default preview renderer (JSON, image, video, HTML object, …) -->
      <ResponseBodyPreview
        v-else-if="mediaConfig?.preview && showPreview"
        :key="`preview-${responseBody.dataUrl}`"
        :alpha="mediaConfig.alpha"
        :content="data"
        :mode="mediaConfig.preview"
        :schema="previewSchema"
        :src="responseBody.dataUrl"
        :type="mimeEssence" />

      <!-- Plugin custom raw component -->
      <component
        :is="pluginHandler.rawComponent"
        v-if="pluginHandler?.rawComponent && hasRaw && showRaw"
        :key="`plugin-raw-${responseBody.dataUrl}`"
        :content="data"
        :contentType="mimeEssence" />
      <!-- Default raw: exact decoded body (no JSON pretty-print) -->
      <ResponseBodyRaw
        v-else-if="hasRaw && showRaw && !pluginHandler?.rawComponent"
        :key="`raw-${responseBody.dataUrl}`"
        :content="data"
        :language="rawLanguage" />

      <ResponseBodyInfo v-if="!hasRaw && !hasPreview">
        {{ translate('apiClient.responseBody.binaryFile') }}
      </ResponseBodyInfo>
    </div>
  </CollapsibleSection>
</template>
<style scoped>
.scalar-code-block :deep(.hljs *) {
  font-size: var(--scalar-small);
}
</style>
