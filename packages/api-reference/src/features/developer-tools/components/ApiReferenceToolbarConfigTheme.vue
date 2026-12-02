<script lang="ts" setup>
import { ScalarCombobox } from '@scalar/components/combobox'
import { ScalarFormInput } from '@scalar/components/form'
import { ScalarListboxCheckbox } from '@scalar/components/listbox'
import { ScalarThemeSwatches } from '@scalar/components/theme-swatches'
import { ScalarIconCaretDown } from '@scalar/icons'
import {
  isReservedThemeSlug,
  presets,
  themeIds,
  themeLabels,
} from '@scalar/themes'
import { computed } from 'vue'

import { usePluginManager } from '@/plugins/hooks/usePluginManager'

type ThemeOption = {
  /** A built-in theme id or the slug of a registered theme */
  id: string
  label: string
  css: string
}

const { flat = false } = defineProps<{
  /**
   * The localhost shell's side panel: the chosen theme at full contrast like its other values, and a
   * teleported list, so it opens above the sticky toolbar instead of under it
   */
  flat?: boolean
}>()

const model = defineModel<string>()

/** Themes from plugins come first: they are the ones this site chose to offer */
const registeredOptions = usePluginManager()
  .getThemes()
  .filter(({ slug }) => !isReservedThemeSlug(slug))
  .map(({ slug, name, theme }) => ({
    id: slug,
    label: name || slug,
    css: theme,
  }))

const options = computed<ThemeOption[]>(() => [
  ...registeredOptions,
  ...themeIds
    .filter((id) => id !== 'none')
    .map((id) => ({
      id,
      label: themeLabels[id],
      css: presets[id].theme,
    })),
])
const selected = computed<ThemeOption>({
  // `none` and unknown themes render the default theme, so show that rather than the first option
  get: () =>
    options.value.find((o) => o.id === (model.value || 'default')) ??
    (options.value.find((o) => o.id === 'default') as ThemeOption),
  set: (option) => (model.value = option.id),
})
</script>
<template>
  <ScalarCombobox
    v-model="selected"
    :options
    resize
    :teleport="flat || undefined">
    <template #default="{ open }">
      <ScalarFormInput>
        <div
          class="min-w-0 flex-1 truncate text-left"
          :class="{ 'text-c-1': flat }">
          {{ selected.label }}
        </div>
        <ScalarThemeSwatches
          :baseCss="presets.default.theme"
          class="mr-2"
          :css="selected.css" />
        <ScalarIconCaretDown
          class="size-3.5 transition-transform"
          :class="{ 'rotate-180': open }" />
      </ScalarFormInput>
    </template>
    <template #option="{ selected: isSelected, option }">
      <ScalarListboxCheckbox :selected="isSelected" />
      <span class="text-c-1 inline-block min-w-0 flex-1 truncate">
        {{ option.label }}
      </span>
      <ScalarThemeSwatches
        :baseCss="presets.default.theme"
        :css="option.css" />
    </template>
  </ScalarCombobox>
</template>
