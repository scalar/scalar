<script setup lang="ts">
import { ScalarButton } from '@scalar/components/button'
import { ScalarCombobox } from '@scalar/components/combobox'
import { ScalarIconButton } from '@scalar/components/icon-button'
import { ScalarIconCaretDown, ScalarIconCheck } from '@scalar/icons'

import { useLocalization } from '@/v2/features/localization'

import type {
  RequestBodyTypeField,
  RequestBodyTypeOption,
} from '../helpers/request-body-types'

const { field, inline, label } = defineProps<{
  field: RequestBodyTypeField
  inline?: boolean
  label: string
}>()

const emit = defineEmits<{
  select: [option: RequestBodyTypeOption]
}>()

const { translate } = useLocalization()

const filterOptions = (
  query: string,
  options: RequestBodyTypeOption[],
): RequestBodyTypeOption[] => {
  const normalize = (text: string): string =>
    text
      .toLowerCase()
      .trim()
      .replace(/[\s_-]+/g, ' ')
  const term = normalize(query)
  return options.filter(
    ({ id, label: name }) =>
      normalize(id).includes(term) || normalize(name).includes(term),
  )
}
</script>

<template>
  <ScalarCombobox
    class="w-[min(390px,calc(100dvw-32px))] [&_input[role=combobox]]:pr-18"
    :filterFn="filterOptions"
    :inputLabel="translate('apiClient.requestBody.searchTypes')"
    :modelValue="field.selected"
    :noResults="translate('apiClient.requestBody.noMatchingTypes')"
    :options="field.options"
    :placeholder="translate('apiClient.requestBody.searchTypes')"
    teleport
    @update:modelValue="(option) => option && emit('select', option)">
    <ScalarIconButton
      v-if="inline"
      class="text-c-2 hocus:text-c-1 ml-0.5 inline-grid size-4 align-middle"
      :icon="ScalarIconCaretDown"
      :label="`${translate('apiClient.requestBody.selectType')} · ${label}`"
      size="xxs"
      tabindex="-1"
      :title="`${translate('apiClient.requestBody.selectType')} · ${label}`" />
    <ScalarButton
      v-else
      class="h-7 min-w-0 gap-1.5 px-1.5"
      :data-request-body-type="field.key"
      size="sm"
      variant="ghost">
      <span class="text-c-2 max-w-[20ch] shrink-0 truncate font-normal">{{
        label
      }}</span>
      <span class="truncate">
        {{
          field.selected?.label ?? translate('apiClient.requestBody.selectType')
        }}
      </span>
      <ScalarIconCaretDown class="text-c-2 size-3 shrink-0" />
    </ScalarButton>
    <template #option="{ option, selected }">
      <span
        class="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,45%)_auto] items-center gap-2">
        <span
          class="min-w-0 truncate"
          :class="{ 'col-span-2': option.label === option.id }">
          {{ option.label }}
        </span>
        <code
          v-if="option.label !== option.id"
          class="text-c-2 font-code col-start-2 min-w-0 truncate text-xs">
          {{ option.id }}
        </code>
        <ScalarIconCheck
          :class="['text-c-2 col-start-3 size-3', { invisible: !selected }]" />
      </span>
    </template>
    <template #search-end>
      <span class="text-c-2 max-w-14 truncate text-xs">
        {{
          translate('apiClient.requestBody.typeCount', {
            count: field.options.length,
          })
        }}
      </span>
    </template>
  </ScalarCombobox>
</template>
