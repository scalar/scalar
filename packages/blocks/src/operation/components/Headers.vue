<script lang="ts" setup>
import type { SchemaRenderingProps } from '../../schema'
import { toNodeKey, useSchemaExpansion } from '../../schema/expansion'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type {
  HeaderObject,
  OpenApiDocument,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed, toRef, useId } from 'vue'

import { useLocalization } from '../localization'

import Header from './Header.vue'
import ResponseDetailsGroup from './ResponseDetailsGroup.vue'

const {
  scrollTargetId = '',
  expansion: expansionProp,
  headers,
  breadcrumb,
  schemaKeyboardNav,
  expandAllSchemaProperties,
} = defineProps<
  {
    headers: Record<string, HeaderObject>
    breadcrumb?: string[]
    eventBus: WorkspaceEventBus | null
    /** The document the headers belong to, used to resolve schema references for display */
    document?: OpenApiDocument
    orderRequiredPropertiesFirst: boolean | undefined
    orderSchemaPropertiesBy: 'alpha' | 'preserve' | undefined
    expandAllSchemaProperties: boolean | undefined
    /** Whether arrow-key navigation is enabled */
    schemaKeyboardNav?: boolean | undefined
    /** Selected extensions to display on response headers. */
    showExtensions?: string[]
    /** Whether the models section is hidden, so model names render as plain text instead of links */
    hideModels: boolean | undefined
    /** Show structural types in schema labels */
    hideModelNames?: boolean
  } & SchemaRenderingProps
>()
const { translate } = useLocalization()

const resolvedHeaders = computed(() =>
  Object.fromEntries(
    Object.entries(headers).flatMap(
      ([name, header]): [string, HeaderObject][] => {
        const resolved = getResolvedRef(header)
        return resolved ? [[name, resolved]] : []
      },
    ),
  ),
)

/**
 * Headers are a child group keyed into the expansion store like any other
 * node, so expand-all and deep links reach them.
 */
const expansion =
  expansionProp ?? useSchemaExpansion(toRef(() => scrollTargetId))
const anonymousKey = useId()
/** The public anchor path of the headers, unchanged so shared links resolve. */
const headersBreadcrumb = computed(() =>
  breadcrumb ? [...breadcrumb, 'headers'] : undefined,
)

/**
 * The `~` marker matches other structural segments (`~items`, `~anonymous-`);
 * without it the group collides with a body property named `headers`. The
 * anchor path goes to the store separately so deep links still open the group.
 */
const nodeKey = computed(
  (): string =>
    (breadcrumb ? toNodeKey([...breadcrumb, '~headers']) : '') ||
    `~anonymous-${anonymousKey}`,
)

const isOpen = computed((): boolean =>
  expansion.isExpanded(nodeKey.value, {
    defaultOpen: !!expandAllSchemaProperties,
    anchorPath: toNodeKey(headersBreadcrumb.value),
  }),
)

const countLabel = computed(() =>
  translate('schema.headerCount', {
    count: String(Object.keys(resolvedHeaders.value).length),
  }),
)
</script>
<template>
  <ResponseDetailsGroup
    class="headers-tree-group"
    :countLabel="countLabel"
    :label="translate('operation.headers')"
    :open="isOpen"
    :schemaKeyboardNav="schemaKeyboardNav"
    @update:open="expansion.setExpanded(nodeKey, $event)">
    <!-- `Header` renders a `SchemaProperty`, whose root is an `li`, so the
         rows need a list to belong to: an `li` outside one is exposed as a
         plain generic and the group loses the "1 of 2" the schema rows get.
         The explicit role is the same guard Schema.vue needs — the theme
         reset strips `list-style`, which makes Safari and VoiceOver drop
         list semantics. -->
    <ul role="list">
      <template
        v-for="(header, key) in resolvedHeaders"
        :key="key">
        <Header
          :breadcrumb="headersBreadcrumb"
          :document="document"
          :eventBus="eventBus"
          :expandAllSchemaProperties="expandAllSchemaProperties"
          :expansion="expansion"
          :header="header"
          :hideModelNames="hideModelNames"
          :hideModels="hideModels"
          :name="key"
          :orderRequiredPropertiesFirst="orderRequiredPropertiesFirst"
          :orderSchemaPropertiesBy="orderSchemaPropertiesBy"
          :schemaKeyboardNav="schemaKeyboardNav"
          :scrollTargetId="scrollTargetId"
          :showExtensions="showExtensions"
          :specificationExtension="specificationExtension" />
      </template>
    </ul>
  </ResponseDetailsGroup>
</template>
