<script setup lang="ts">
import type { AnyApiReferenceConfiguration } from '@scalar/types/api-reference'
import { DOCUMENT_ROOT_SYMBOL } from '@scalar/use-hooks/useDocumentRoot'
import { provide, useShadowRoot } from 'vue'

import ApiReference, { ISOLATED_COLOR_MODE_SYMBOL } from './ApiReference.vue'

const { configuration } = defineProps<{
  /** The same configuration object accepted by the Vue and standalone integrations. */
  configuration?: AnyApiReferenceConfiguration
}>()
const root = useShadowRoot()
if (root) {
  provide(DOCUMENT_ROOT_SYMBOL, root)
  provide(ISOLATED_COLOR_MODE_SYMBOL, true)
}
</script>

<template>
  <ApiReference :configuration="configuration" />
</template>
