<script setup lang="ts">
import type { SchemaRenderingProps } from '../../schema'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type {
  OpenApiDocument,
  OperationObject,
  ResponseObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed } from 'vue'

import SectionHeaderTag from '../../shared/SectionHeaderTag.vue'
import { useDocumentOutline } from '../../shared/use-document-outline'
import { useLocalization } from '../localization'
import type { OperationRendererProps } from '../types'

import ParameterListItem from './ParameterListItem.vue'

const { responses } = defineProps<
  {
    responses: OperationObject['responses']
    breadcrumb?: string[]
    collapsableItems?: boolean
    eventBus: WorkspaceEventBus | null
    navigationHref?: (id: string) => string
    nativeResponseLinkNavigation?: boolean
    /** The document the operation belongs to, used to resolve schema references for display */
    document?: OpenApiDocument
    options: Pick<
      OperationRendererProps['options'],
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
        :nativeResponseLinkNavigation
        :navigationHref
        :options
        :parameter="response"
        :scrollTargetId="scrollTargetId"
        :selectedContentType="selectedContentTypes[status]"
        :specificationExtension="specificationExtension"
        @update:selectedContentType="
          (type) =>
            (selectedContentTypes = { ...selectedContentTypes, [status]: type })
        " />
    </ul>
  </div>
</template>
