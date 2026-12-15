<script setup lang="ts">
import { ScalarButton } from '@scalar/components/button'
import { ScalarCombobox } from '@scalar/components/combobox'
import { ScalarIconCaretDown, ScalarIconCheck } from '@scalar/icons'

import { useLocalization } from '@/v2/features/localization'

import type {
  RequestBodyTypeField,
  RequestBodyTypeOption,
} from '../helpers/request-body-types'

const { field, label } = defineProps<{
  field: RequestBodyTypeField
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
    :filterFn="filterOptions"
    :inputLabel="translate('apiClient.requestBody.searchTypes')"
    :modelValue="field.selected"
    :noResults="translate('apiClient.requestBody.noMatchingTypes')"
    :options="field.options"
    :placeholder="translate('apiClient.requestBody.searchTypes')"
    teleport
    @update:modelValue="(option) => option && emit('select', option)">
    <ScalarButton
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
      <span class="flex min-w-0 flex-1 items-center gap-2">
        <span class="min-w-0 truncate">{{ option.label }}</span>
        <code
          v-if="option.label !== option.id"
          class="text-c-2 font-code ml-auto min-w-0 truncate text-xs">
          {{ option.id }}
        </code>
        <ScalarIconCheck
          :class="[
            'text-c-2 ml-auto size-3 shrink-0',
            { invisible: !selected },
          ]" />
      </span>
    </template>
    <template #search-end>
      <span class="request-body-type-count text-c-2 max-w-14 truncate text-xs">
        {{
          translate('apiClient.requestBody.typeCount', {
            count: field.options.length,
          })
        }}
      </span>
    </template>
  </ScalarCombobox>
</template>

<style>
/* The combo is teleported out of the editor. Leave room for schema titles and discriminator values. */
[id^='headlessui-popover-panel']:has(.request-body-type-count) {
  width: min(390px, calc(100dvw - 32px));
}

[id^='headlessui-popover-panel']:has(.request-body-type-count)
  input[role='combobox'] {
  padding-right: 4.5rem;
}
</style>
