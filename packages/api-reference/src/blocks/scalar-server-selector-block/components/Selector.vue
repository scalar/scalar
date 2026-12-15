<script setup lang="ts">
import { ScalarButton } from '@scalar/components/button'
import { ScalarListbox } from '@scalar/components/listbox'
import { ScalarIconCaretDown } from '@scalar/icons'
import {
  getServerSelectionIndex,
  getServerSelectionKeys,
  resolveServerUrl,
  resolveServerUrlTemplate,
} from '@scalar/workspace-store/request-example'
import type { ServerObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed, useTemplateRef } from 'vue'

import { useLocalization } from '@/features/localization'
import { useHorizontalOverflow } from '@/hooks/use-horizontal-overflow'

const { target, servers, selectedServer } = defineProps<{
  /** The selected server URL */
  selectedServer: ServerObject | null
  /** Available servers */
  servers: ServerObject[]
  /** The id of the target to use for the popover (e.g. address bar) */
  target: string
}>()

const emit = defineEmits<{
  /** Emitted when the selected server changes */
  (e: 'update:modelValue', value: string): void
}>()

const { translate } = useLocalization()

const serverOptions = computed(() =>
  getServerSelectionKeys(servers).map((id, index) => {
    const server = servers[index]!
    return {
      id,
      // Prefer the server name (OpenAPI 3.2) as a friendly label, falling back to the URL
      label:
        server.name ||
        (id === server.url ? server.url : resolveServerUrl(server)),
    }
  }),
)

const serverUrlWithoutTrailingSlash = computed(() =>
  selectedServer
    ? resolveServerUrlTemplate(selectedServer).replace(/\/$/, '')
    : '',
)

const serverScroller = useTemplateRef<HTMLElement>('serverScroller')
const serverOverflows = useHorizontalOverflow(
  serverScroller,
  () => serverUrlWithoutTrailingSlash.value,
)

const selectedServerOption = computed(
  () => serverOptions.value[getServerSelectionIndex(servers, selectedServer)],
)

const serverTriggerLabel = computed(() => {
  const url = serverUrlWithoutTrailingSlash.value
  if (
    !selectedServer ||
    !selectedServerOption.value ||
    selectedServerOption.value.id === selectedServer.url
  ) {
    return url
  }
  return selectedServer.name
    ? `${selectedServer.name} — ${url}`
    : resolveServerUrl(selectedServer).replace(/\/$/, '')
})

// For testing
defineExpose({
  servers,
  serverUrlWithoutTrailingSlash,
  serverOptions,
  selectedServer,
})
</script>
<template>
  <ScalarListbox
    v-if="serverOptions.length > 1"
    ref="elem"
    class="group"
    :modelValue="selectedServerOption"
    :options="serverOptions"
    placement="bottom-start"
    resize
    :target="target"
    @update:modelValue="(e) => emit('update:modelValue', e.id)">
    <ScalarButton
      class="bg-b-1 text-c-1 h-auto w-full justify-start gap-1.5 overflow-x-auto rounded-t-none !rounded-b-xl px-3 py-1.5 text-base/5.25 font-normal whitespace-nowrap -outline-offset-1"
      variant="ghost">
      <span class="sr-only">{{ translate('server.label') }}:</span>
      <span class="overflow-x-auto">
        {{ serverTriggerLabel || translate('server.select') }}
      </span>
      <ScalarIconCaretDown
        class="text-c-2 ui-open:rotate-180 mt-0.25 size-3 transition-transform duration-100"
        weight="bold" />
    </ScalarButton>
  </ScalarListbox>
  <div
    v-else
    class="text-c-1 flex h-auto w-full items-center gap-0.75 !rounded-b-xl px-3 py-1.5 text-base leading-[20px] whitespace-nowrap">
    <span class="sr-only">{{ translate('server.label') }}:</span>
    <span
      ref="serverScroller"
      :aria-label="serverOverflows ? translate('server.label') : undefined"
      class="min-w-0 overflow-x-auto focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-(--scalar-focus-color)"
      :role="serverOverflows ? 'group' : undefined"
      :tabindex="serverOverflows ? 0 : undefined">
      {{ serverUrlWithoutTrailingSlash }}
    </span>
  </div>
</template>
