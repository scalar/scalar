<script setup lang="ts">
import { ScalarErrorBoundary } from '@scalar/components/error-boundary'
import { computed } from 'vue'

import { usePluginManager, type PluginActionViewName } from '@/plugins'

const { viewName, context } = defineProps<{
  viewName: PluginActionViewName
  /**
   * What the action is about: `document`, `entry`, the resolved `operation` or `channel`, `eventBus`
   * and `options`. Spread onto every component, before its own `props`.
   */
  context: Record<string, unknown>
}>()

const { getActionComponents } = usePluginManager()
const components = computed(() => getActionComponents(viewName))
</script>

<template>
  <ScalarErrorBoundary
    v-for="(item, index) in components"
    :key="index">
    <!-- Custom renderer (e.g. React) -->
    <component
      :is="item.renderer"
      v-if="item.renderer"
      v-bind="{ ...context, ...item.props, component: item.component }" />
    <!-- Vue component -->
    <component
      :is="item.component"
      v-else
      v-bind="{ ...context, ...item.props }" />
  </ScalarErrorBoundary>
</template>
