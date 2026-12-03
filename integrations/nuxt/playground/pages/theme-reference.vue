<script setup lang="ts">
import type { ApiReferencePlugin } from '@scalar/types/api-reference'

const acmeTheme: ApiReferencePlugin = () => ({
  name: 'acme-theme',
  extensions: [],
  themes: [
    {
      slug: 'acme',
      name: 'Acme',
      theme: '.light-mode { --scalar-color-accent: #0f766e; }',
    },
  ],
})
</script>

<template>
  <ScalarApiReference
    :configuration="{
      url: '/spec-a.json',
      theme: 'acme',
      forceDarkModeState: 'light',
      plugins: [acmeTheme],
      devtools: false,
    }" />
</template>
