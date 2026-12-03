<script setup lang="ts">
import { ScalarIconGavel } from '@scalar/icons'
import type { AsyncApiLicenseObject } from '@scalar/types/asyncapi/3.1'
import { getDocumentationUrl } from '@scalar/workspace-store/helpers/documentation-url'
import type { LicenseObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed } from 'vue'

const { value } = defineProps<{
  value?: LicenseObject | AsyncApiLicenseObject
}>()

/**
 * The license URL comes from the OpenAPI document, which is untrusted input, so a protocol like
 * `javascript:` would execute script on click. Fall back to the plain text label in that case.
 */
const url = computed(() => getDocumentationUrl(value?.url, value))
const label = computed(
  () =>
    value?.name ||
    (value && 'identifier' in value && value.identifier) ||
    url.value,
)
</script>

<template>
  <div
    class="group narrow:border-r-0 narrow:first:ml-0 flex h-fit items-center border-r first:ml-auto last:border-r-0">
    <a
      v-if="url"
      :aria-label="label"
      class="text-c-1 hover:bg-b-2 narrow:border mr-2 flex min-h-7 min-w-7 items-center rounded-lg px-2 py-1 no-underline group-last:mr-0"
      :href="url"
      rel="noopener noreferrer"
      target="_blank">
      <ScalarIconGavel
        class="size-3 text-current"
        weight="bold" />
      <span class="ml-1 empty:hidden">{{ label }}</span>
    </a>
    <template v-else>
      <ScalarIconGavel
        class="size-3 text-current"
        weight="bold" />
      <span class="mr-2 ml-1 group-last:mr-0 empty:hidden">{{
        value?.name
      }}</span>
    </template>
  </div>
</template>
