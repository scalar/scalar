<script setup lang="ts">
import { OperationRenderer } from '@scalar/blocks/operation/reference'
import type { SchemaRenderingProps } from '@scalar/blocks/schema'

import AskAgentButton from '@/features/ask-agent-button/AskAgentButton.vue'
import { SpecificationExtension } from '@/features/specification-extension'

import ClassicLayout from './layouts/ClassicLayout.vue'
import type { OperationProps } from './types'

const {
  isCollapsed,
  specificationExtension = SpecificationExtension,
  ...props
} = defineProps<OperationProps & SchemaRenderingProps>()

defineSlots<{
  /** Replaces the default copy control without replacing the security badge. */
  actions?: () => unknown
}>()
</script>

<template>
  <OperationRenderer
    v-bind="props"
    :specificationExtension>
    <template
      v-if="props.options.layout === 'classic'"
      #layout="layoutProps">
      <ClassicLayout
        v-bind="layoutProps"
        :isCollapsed>
        <template
          v-if="$slots.actions"
          #actions>
          <slot name="actions" />
        </template>
      </ClassicLayout>
    </template>
    <template #askAgent>
      <AskAgentButton class="h-auto!" />
    </template>
    <template
      v-if="$slots.actions"
      #actions>
      <slot name="actions" />
    </template>
  </OperationRenderer>
</template>
