<script setup lang="ts">
const { href } = defineProps<{ href?: string }>()
</script>

<template>
  <component
    :is="href ? 'a' : 'button'"
    class="text-c-2 hover:text-c-1 underline"
    :class="{ 'rounded focus-visible:outline': href }"
    :href
    :type="href ? undefined : 'button'">
    <slot />
  </component>
</template>
