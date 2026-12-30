<script setup lang="ts">
import {
  Schema,
  SchemaHeading,
  type SchemaRenderingProps,
} from '@scalar/blocks/schema'
import { ScalarErrorBoundary } from '@scalar/components/error-boundary'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import type {
  OpenApiDocument,
  SchemaObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed } from 'vue'
import { resolve } from '@scalar/workspace-store/resolve'

import { CompactSection, SectionHeaderTag } from '@/components/Section'
import { useDocumentOutline } from '@/features/document-outline'

const { schema, options, document, name } = defineProps<
  {
    id: string
    name: string
    schema: SchemaObject
    isCollapsed: boolean
    eventBus: WorkspaceEventBus
    /** The document the model belongs to, used to resolve schema references for display */
    document?: OpenApiDocument
    options: {
      orderRequiredPropertiesFirst: boolean | undefined
      orderSchemaPropertiesBy: 'alpha' | 'preserve' | undefined
      hideModelNames?: boolean
      showExtensions?: string[]
      hideModels: boolean | undefined
      expandAllSchemaProperties: boolean | undefined
    }
  } & SchemaRenderingProps
>()

const displaySchema = computed(() => resolve.schema(schema))

const { level: headingLevel } = useDocumentOutline('model')
</script>
<template>
  <CompactSection
    :id="id"
    :key="name"
    :label="name"
    :modelValue="!isCollapsed"
    @copyAnchorUrl="() => eventBus?.emit('copy-url:nav-item', { id })"
    @update:modelValue="
      (value) => eventBus?.emit('toggle:nav-item', { id, open: value })
    ">
    <template #heading>
      <SectionHeaderTag :level="headingLevel">
        <SchemaHeading
          :name="displaySchema?.title ?? name"
          :value="displaySchema" />
      </SectionHeaderTag>
    </template>
    <ScalarErrorBoundary>
      <Schema
        :breadcrumb="[id]"
        :eventBus
        :expansion="expansion"
        :hideModelNames="options.hideModels"
        hideHeading
        :level="1"
        noncollapsible
        :options="{ ...options, document }"
        :schema="schema"
        :scrollTargetId="scrollTargetId"
        :specificationExtension="specificationExtension" />
    </ScalarErrorBoundary>
  </CompactSection>
</template>
