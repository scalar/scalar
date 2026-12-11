<script setup lang="ts">
import { ScalarIcon } from '@scalar/components/icon'
import type { ApiReferenceConfiguration } from '@scalar/types/api-reference'
import { computed } from 'vue'

const { integration } = defineProps<{
  integration: string | null
}>()

/** Framework logos available in ScalarIcon. */
const availableIntegrationIcons = [
  'Adonisjs',
  'Astro',
  'Dotnet',
  'Elysiajs',
  'Express',
  'Fastapi',
  'Fastify',
  'Go',
  'Hono',
  'Laravel',
  'Litestar',
  'Nestjs',
  'Nextjs',
  'Nitro',
  'Nuxt',
  'Platformatic',
  'React',
  'Rust',
  'Svelte',
] satisfies Capitalize<
  Exclude<ApiReferenceConfiguration['_integration'], null | undefined | 'html'>
>[]

const integrationIcon = computed(() => {
  const name = integration?.toLocaleLowerCase()

  return (
    availableIntegrationIcons.find((logo) => logo.toLowerCase() === name) ??
    'Openapi'
  )
})
</script>

<template>
  <ScalarIcon
    class="h-full w-full rounded-lg"
    :logo="integrationIcon" />
</template>
