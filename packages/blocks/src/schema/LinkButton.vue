<script setup lang="ts">
const { href } = defineProps<{ href?: string }>()
</script>

<template>
  <component
    :is="href ? 'a' : 'button'"
    class="text-c-2 hocus:text-c-1 rounded underline focus-visible:outline"
    :href
    :type="href ? undefined : 'button'">
    <slot />
  </component>
</template>
