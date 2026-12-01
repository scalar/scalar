<script setup lang="ts">
import type { SchemaRenderingProps } from '@scalar/blocks/schema'
import { isObjectEqual } from '@scalar/helpers/object/is-object-equal'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type {
  OpenApiDocument,
  OperationObject,
  ResponseObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed, watchEffect } from 'vue'

import { SectionHeaderTag } from '@/components/Section'
import { useDocumentOutline } from '@/features/document-outline'
import { useLocalization } from '@/features/localization'
import { resolveMediaType } from '@/features/Operation/helpers/resolve-media-type'
import type { OperationProps } from '@/features/Operation/Operation.vue'

import ParameterListItem from './ParameterListItem.vue'

const { responses } = defineProps<
  {
    responses: OperationObject['responses']
    breadcrumb?: string[]
    collapsableItems?: boolean
    eventBus: WorkspaceEventBus | null
    /** The document the operation belongs to, used to resolve schema references for display */
    document?: OpenApiDocument
    options: Pick<
      OperationProps['options'],
      | 'hideModels'
      | 'orderRequiredPropertiesFirst'
      | 'orderSchemaPropertiesBy'
      | 'expandAllSchemaProperties'
      | 'schemaKeyboardNav'
      | 'showExtensions'
      | 'hideModelNames'
    >
  } & SchemaRenderingProps
>()

/** The response rows and example panel share one selection keyed by status code. */
const selectedContentTypes = defineModel<Record<string, string>>(
  'selectedContentTypes',
  {
    default: () => ({}),
  },
)
const { translate } = useLocalization()

const resolvedResponses = computed(() =>
  Object.fromEntries(
    Object.entries(responses ?? {}).flatMap(
      ([status, response]): [string, ResponseObject][] => {
        const resolved = getResolvedRef(response)
        return resolved ? [[status, resolved]] : []
      },
    ),
  ),
)

// Store the fallback for a removed type so it cannot return as the selection after a later update.
watchEffect(() => {
  const current = selectedContentTypes.value
  const next = Object.fromEntries(
    Object.entries(resolvedResponses.value).flatMap(
      ([status, response]): [string, string][] => {
        const type = resolveMediaType(response.content, current[status])
        return type === undefined ? [] : [[status, type]]
      },
    ),
  )

  if (!isObjectEqual(current, next)) {
    selectedContentTypes.value = next
  }
})

const selectContentType = (status: string, type: string | undefined): void => {
  if (type !== undefined) {
    selectedContentTypes.value = {
      ...selectedContentTypes.value,
      [status]: type,
    }
  }
}

const { level: headingLevel } = useDocumentOutline('operationSection')
</script>
<template>
  <div
    v-if="Object.keys(resolvedResponses).length"
    class="mt-6">
    <!-- The heading carries the rule; the row below brings its own 10px
         trigger padding, so a bottom margin would double the gap -->
    <SectionHeaderTag
      class="text-c-1 responses-title--tree mt-3 mb-0 block! leading-[1.45] font-medium"
      :level="headingLevel"
      rule>
      {{ translate('operation.responses') }}
    </SectionHeaderTag>
    <ul
      :aria-label="translate('operation.responses')"
      class="responses-list--tree mb-3 list-none p-0 text-sm"
      role="list">
      <ParameterListItem
        v-for="(response, status) in resolvedResponses"
        :key="status"
        :breadcrumb="breadcrumb ? [...breadcrumb, 'responses'] : undefined"
        :collapsableItems
        :document
        :eventBus
        :expansion="expansion"
        :name="status"
        :options
        :parameter="response"
        :scrollTargetId="scrollTargetId"
        :selectedContentType="selectedContentTypes[status]"
        :specificationExtension="specificationExtension"
        @update:selectedContentType="
          (type) => selectContentType(status, type)
        " />
    </ul>
  </div>
</template>
