<script lang="ts" setup>
import { ScalarCombobox } from '@scalar/components/combobox'
import { ScalarFormInput } from '@scalar/components/form'
import { ScalarListboxCheckbox } from '@scalar/components/listbox'
import { ScalarThemeSwatches } from '@scalar/components/theme-swatches'
import { ScalarIconCaretDown } from '@scalar/icons'
import {
  type CustomTheme,
  isCustomThemeSlug,
  isCustomThemeUrl,
  presets,
  themeIds,
  themeLabels,
} from '@scalar/themes'
import { computed } from 'vue'

type ThemeOption = {
  /** A built-in theme or the slug of a custom theme */
  id: string
  label: string
  /** The theme CSS for the swatches, empty for a custom theme that only has a URL */
  css: string
}

const { flat = false, customThemes = [] } = defineProps<{
  /**
   * The localhost shell's side panel: the chosen theme at full contrast like its other values, and a
   * teleported list, so it opens above the sticky toolbar instead of under it
   */
  flat?: boolean
  /** Themes loaded from a stylesheet URL, listed after the built-in themes */
  customThemes?: readonly CustomTheme[]
}>()

const model = defineModel<string>()

const builtInOptions = themeIds
  .filter((id) => id !== 'none')
  .map((id) => ({ id, label: themeLabels[id], css: presets[id].theme }))

const options = computed<ThemeOption[]>(() => {
  const seen = new Set<string>(themeIds)
  const customOptions: ThemeOption[] = []

  // Match the resolver: built-in names win and only the first usable registration is selectable.
  for (const { slug, name, url } of customThemes) {
    if (!seen.has(slug) && isCustomThemeSlug(slug) && isCustomThemeUrl(url)) {
      seen.add(slug)
      customOptions.push({
        id: slug,
        label: name.trim() ? name : slug,
        css: '',
      })
    }
  }

  return [...builtInOptions, ...customOptions]
})
const selected = computed<ThemeOption>({
  get: () => {
    const theme = model.value ?? 'default'
    return (
      options.value.find((option) => option.id === theme) ?? {
        id: 'default',
        label: themeLabels.default,
        css: presets.default.theme,
      }
    )
  },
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
          v-if="selected.css"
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
        v-if="option.css"
        :css="option.css" />
    </template>
  </ScalarCombobox>
</template>
