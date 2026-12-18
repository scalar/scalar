<script lang="ts">
import { useColorMode } from '@scalar/use-hooks/useColorMode'
import { computed } from 'vue'

import ScalarColorModeToggleButton from './ScalarColorModeToggleButton.vue'
import ScalarColorModeToggleIcon from './ScalarColorModeToggleIcon.vue'

/**
 * Scalar Color Mode Toggle component
 *
 * A toggle that toggles between light and dark mode
 * using the {@link useColorMode} hook.
 *
 * @example
 *   <ScalarColorModeToggle />
 */
export default {}
</script>
<script lang="ts" setup>
const { variant = 'switch' } = defineProps<{
  /**
   * The style of the toggle.
   * @default 'switch'
   */
  variant?: 'switch' | 'icon'
}>()

const { isDarkMode, toggleColorMode, darkLightMode, isColorModeLocked } =
  useColorMode()

const ariaLabel = computed<string>(() =>
  isDarkMode.value ? 'Set light mode' : 'Set dark mode',
)
</script>
<template>
  <ScalarColorModeToggleButton
    v-if="variant === 'switch'"
    v-model="isDarkMode"
    :aria-label="ariaLabel"
    :disabled="isColorModeLocked || undefined" />
  <ScalarColorModeToggleIcon
    v-else
    :aria-label="ariaLabel"
    :disabled="isColorModeLocked || undefined"
    :mode="darkLightMode"
    @click="toggleColorMode" />
</template>
