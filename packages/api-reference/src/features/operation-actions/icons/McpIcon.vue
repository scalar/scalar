<script setup lang="ts">
import type { ScalarIconProps } from '@scalar/icons/types'

/**
 * The Model Context Protocol mark.
 *
 * It takes the props of a `@scalar/icons` component so that it can be handed to `ScalarIconButton`,
 * which passes them to whatever icon it renders. The mark has a single weight, so `weight` is
 * accepted and left unused rather than ending up as an attribute on the `<svg>`.
 */
const { label } = defineProps<ScalarIconProps>()
</script>

<template>
  <svg
    :aria-hidden="label ? undefined : 'true'"
    :aria-label="label"
    fill="none"
    height="1em"
    :role="label ? 'img' : undefined"
    viewBox="0 0 156 173"
    width="1em"
    xmlns="http://www.w3.org/2000/svg">
    <path
      d="m6 80.912 67.882-67.883c9.373-9.372 24.569-9.372 33.941 0s9.373 24.569 0 33.942L56.558 98.236"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-width="12" />
    <path
      d="m57.265 97.529 50.558-50.558c9.373-9.373 24.569-9.373 33.942 0l.353.353c9.373 9.373 9.373 24.569 0 33.941L80.725 142.66a8 8 0 0 0 0 11.313l12.606 12.607"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-width="12" />
    <path
      d="M90.853 30 40.648 80.205c-9.372 9.372-9.372 24.568 0 33.941 9.373 9.372 24.569 9.372 33.941 0l50.205-50.205"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-width="12" />
  </svg>
</template>
