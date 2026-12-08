<script setup lang="ts">
import { OperationRenderer } from '@scalar/blocks/operation/reference'
import type { SchemaRenderingProps } from '@scalar/blocks/schema'
import { computed } from 'vue'

import AskAgentButton from '@/features/ask-agent-button/AskAgentButton.vue'
import CopyMcpUrlButton from '@/features/operation-actions/CopyMcpUrlButton.vue'
import OpenInButton from '@/features/operation-actions/OpenInButton.vue'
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

/**
 * The URL of the MCP server from the configuration, which the row of actions
 * offers to copy. `mcp.disabled` turns the whole integration off.
 */
const mcpUrl = computed<string | undefined>(() =>
  props.options.mcp?.disabled ? undefined : props.options.mcp?.url || undefined,
)

/**
 * Open in has nothing to offer for a document without a source and a
 * reference without an MCP server, which is every operation of a document
 * that was passed in inline. It is not created for those.
 */
const hasOpenIn = computed<boolean>(
  () => !!mcpUrl.value || !!props.document['x-scalar-original-source-url'],
)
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
    <template
      v-if="hasOpenIn"
      #openIn>
      <OpenInButton
        :document="props.document"
        :isWebhook="props.isWebhook"
        :mcp="props.options.mcp"
        :method="props.method"
        :path="props.path" />
    </template>
    <!-- Ask AI opens across the whole row, see AskAgentButton.vue -->
    <template #askAgent>
      <AskAgentButton />
    </template>
    <template
      v-if="mcpUrl"
      #copyMcpUrl>
      <CopyMcpUrlButton :url="mcpUrl" />
    </template>
    <template
      v-if="$slots.actions"
      #actions>
      <slot name="actions" />
    </template>
  </OperationRenderer>
</template>
