<script setup lang="ts">
import type { AnyApiReferenceConfiguration } from '@scalar/types/api-reference'
import { DOCUMENT_ROOT_SYMBOL } from '@scalar/use-hooks/useDocumentRoot'
import { provide, useShadowRoot } from 'vue'

import ApiReference from './ApiReference.vue'

const { configuration } = defineProps<{
  /** The same configuration object accepted by the Vue and standalone integrations. */
  configuration?: AnyApiReferenceConfiguration
}>()

// A custom element passes every host attribute down as a prop. Keep them on the host element,
// so a `style` or `class` from the page does not apply a second time inside the shadow root.
defineOptions({ inheritAttrs: false })

const root = useShadowRoot()
if (root) {
  provide(DOCUMENT_ROOT_SYMBOL, root)
}
</script>

<template>
  <!--
    The element mounts as soon as it connects, which can be before the page assigns a configuration.
    Waiting keeps the setup that runs once (the initial URL, color mode and plugins) on the real one.
  -->
  <ApiReference
    v-if="configuration"
    :configuration="configuration" />
</template>
