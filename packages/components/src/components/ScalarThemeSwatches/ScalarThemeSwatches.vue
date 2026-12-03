<script lang="ts">
/**
 * Scalar Theme Swatches component
 *
 * Displays the light and dark mode swatches for a given theme CSS string
 *
 * @example
 * <ScalarThemeSwatches :css="theme" />
 */
export default {}
</script>
<script setup lang="ts">
import { useBindCx } from '@scalar/use-hooks/useBindCx'

import { THEME_CSS_VARS, useThemePalettes } from './useThemeSwatches'

const { css, baseCss = '' } = defineProps<{
  css: string
  /** The theme CSS this one sits on top of, used for any color `css` leaves out */
  baseCss?: string
}>()

const palettes = useThemePalettes(
  () => css,
  () => baseCss,
)

defineOptions({ inheritAttrs: false })
const { cx } = useBindCx()
</script>
<template>
  <div v-bind="cx('flex overflow-hidden rounded')">
    <div
      v-for="(palette, mode) in palettes"
      :key="mode"
      class="*:size-3"
      :class="mode === 'light' ? 'flex dark:hidden' : 'hidden dark:flex'"
      :style="[
        palette,
        {
          backgroundColor: palette['--scalar-background-1']
            ? 'var(--scalar-background-1)'
            : undefined,
        },
      ]">
      <div
        v-for="variable in THEME_CSS_VARS"
        :key="variable"
        :style="{
          backgroundColor: palette[variable] ? `var(${variable})` : undefined,
        }" />
    </div>
  </div>
</template>
