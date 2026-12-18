<script setup lang="ts">
import type { ClientOptionGroup } from '@scalar/blocks/code-example'
import type { SchemaRenderingProps } from '@scalar/blocks/schema'
import { isDisplaySchemaObject } from '@scalar/blocks/schema/helpers'
import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import type { ApiReferenceConfigurationRaw } from '@scalar/types/api-reference'
import type { WorkspaceStore } from '@scalar/workspace-store/client'
import type { AuthStore } from '@scalar/workspace-store/entities/auth'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { getResolvedPathItem } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import type { MergedSecuritySchemes } from '@scalar/workspace-store/request-example'
import type {
  TraversedEntry,
  TraversedModels,
  TraversedOperation,
  TraversedSchema,
  TraversedTag,
  TraversedWebhook,
} from '@scalar/workspace-store/schemas/navigation'
import type {
  OpenApiDocument,
  PathItemObject,
  SchemaObject,
  ServerObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed } from 'vue'

import Model from '@/components/Content/Models/Model.vue'
import ModelTag from '@/components/Content/Models/ModelTag.vue'
import { Tag } from '@/components/Content/Tags'
import Lazy from '@/components/Lazy/Lazy.vue'
import { SectionContainer } from '@/components/Section'
import { Operation } from '@/features/Operation'
import { SpecificationExtension } from '@/features/specification-extension'

const {
  specificationExtension = SpecificationExtension,
  level = 0,
  clientDocument,
  clientOptions,
  document,
  authStore,
  entries,
  options,
  insideTagContainer = false,
} = defineProps<
  {
    /** The auth store */
    authStore: AuthStore
    /** The level of depth */
    level?: number
    /**
     * Whether these entries render inside a parent tag's section container.
     *
     * Nested tags can be arbitrarily deep, and each tag renders its own padded
     * section container. Nesting them would accumulate horizontal padding, so a
     * child tag drops its own padding to keep every section flush left.
     */
    insideTagContainer?: boolean
    /** Client state holds server selections and edits made in Try It. */
    clientDocument?: OpenApiDocument
    /** Traversed entries to render */
    entries: TraversedEntry[]
    /** The document object */
    document: OpenApiDocument
    /** The http client options for the dropdown */
    clientOptions: ClientOptionGroup[]
    /** The subset of the configuration object required for the operation component */
    options: Pick<
      ApiReferenceConfigurationRaw,
      | 'baseServerURL'
      | 'servers'
      | 'expandAllParameters'
      | 'expandAllResponses'
      | 'hideOpenInAiLinks'
      | 'hideTestRequestButton'
      | 'layout'
      | 'orderRequiredPropertiesFirst'
      | 'orderSchemaPropertiesBy'
      | 'expandAllSchemaProperties'
      | 'schemaKeyboardNav'
      | 'hideModelNames'
      | 'showExtensions'
      | 'mcp'
      | 'maxVisibleRequestBodyProperties'
      | 'showOperationId'
      | 'multipartNaming'
      | 'hideModels'
      | 'modelsSectionLabel'
    >
    /** Currently selected server for the document */
    selectedServer: ServerObject | null
    /** The merged security schemes for the document and the authentication configuration */
    securitySchemes: MergedSecuritySchemes
    /** Currently selected http client for the document */
    selectedClient: WorkspaceStore['workspace']['x-scalar-default-client']
    /** Currently selected example key, shared across operations for in-sync example pickers */
    selectedExample: WorkspaceStore['workspace']['x-scalar-default-example']
    /** Used to determine if an entry is collapsed */
    expandedItems: Record<string, boolean>
    /** The event bus for the handling all events. */
    eventBus: WorkspaceEventBus
    navigationHref?: (id: string) => string
    /**
     * Makes the prompt Open in hands the apps for each operation and webhook, for a host that
     * publishes a page of its own for them (see `openInPrompt` on the operation).
     */
    openInPrompt?: (
      entry: TraversedOperation | TraversedWebhook,
    ) => string | undefined
  } & SchemaRenderingProps
>()

/**
 * Type guards for different entry types
 */
/**
 * A legacy `x-tagGroups` wrapper. These are not real tags and render without a header of their
 * own (flattened in the modern layout). OpenAPI 3.2 nested-tag sections are real tags that carry
 * `isGroup` but not `isTagGroup`, so they are intentionally excluded here and render through
 * {@link isTag} with their summary heading.
 */
const isTagGroup = (
  entry: TraversedEntry,
): entry is TraversedTag & { isGroup: true } =>
  entry['type'] === 'tag' && entry.isGroup === true && entry.isTagGroup === true

const isTag = (
  entry: TraversedEntry,
): entry is TraversedTag & { isGroup: false } =>
  entry['type'] === 'tag' && !isTagGroup(entry) && entry.id !== 'models'

const isOperation = (entry: TraversedEntry): entry is TraversedOperation =>
  entry['type'] === 'operation'

const isWebhook = (entry: TraversedEntry): entry is TraversedWebhook =>
  entry['type'] === 'webhook'

const isEndpoint = (
  entry: TraversedEntry,
): entry is TraversedOperation | TraversedWebhook =>
  isOperation(entry) || isWebhook(entry)

/**
 * Description entries (the introduction and its headings) are rendered by the introduction above
 * the content, so there is nothing to render for them here. Wrapping them in a lazy placeholder
 * would only reserve empty space above the first tag until the lazy bus reaches it, which shifts
 * the page once it collapses (#11513).
 */
const renderedEntries = computed(() =>
  entries.filter((entry) => entry['type'] !== 'text'),
)

const isLastEndpointBeforeSection = (index: number): boolean => {
  const entry = renderedEntries.value[index]
  const next = renderedEntries.value[index + 1]

  if (options.layout !== 'classic' || level !== 0 || !entry || !next) {
    return false
  }

  return isEndpoint(entry) && !isEndpoint(next)
}

/** Models are special form of tag entry */
const isModelsTag = (entry: TraversedEntry): entry is TraversedModels =>
  entry['type'] === 'models'

const isModel = (entry: TraversedEntry): entry is TraversedSchema =>
  entry['type'] === 'model'

/**
 * Resolves a model entry to the schema the Model component renders.
 *
 * A model may point at a named `$ref` wrapper whose item type is bound through a sibling `$defs`
 * (a named `Paginated<User>`). We keep that wrapper intact rather than resolving it away, so the
 * dynamic binding survives and the shared Schema renderer can bind the item type for display — see
 * #9883.
 */
const modelSchemas = computed<Record<string, SchemaObject | undefined>>(() =>
  Object.fromEntries(
    Object.entries(document.components?.schemas ?? {}).map(([name, schema]) => [
      name,
      isDisplaySchemaObject(schema) ? schema : undefined,
    ]),
  ),
)

function getPathValue(
  entry: TraversedOperation | TraversedWebhook,
): PathItemObject | undefined {
  return getResolvedPathItem(
    isWebhook(entry)
      ? getOwnEntry(document.webhooks, entry.name)
      : getOwnEntry(document.paths, entry.path),
  )
}
</script>

<template>
  <!-- The key must be joined with the layout to force a re-render when the layout changes -->
  <!-- Without this we get a timing issue where the lazy bus is reset and the element is not rendered -->
  <Lazy
    v-for="(entry, index) in renderedEntries"
    :id="entry.id"
    :key="`${entry.id}-${options.layout}`"
    :class="{ 'mb-12': isLastEndpointBeforeSection(index) }"
    :expanded="!!expandedItems[entry.id]">
    <!-- Operation or Webhook -->
    <SectionContainer
      v-if="isEndpoint(entry)"
      :class="{ 'pt-12!': options.layout === 'classic' && level === 0 }"
      :omit="level !== 0">
      <Operation
        :id="entry.id"
        :authStore
        :clientOptions
        :document
        :eventBus
        :expansion="expansion"
        :isCollapsed="!expandedItems[entry.id]"
        :isWebhook="isWebhook(entry)"
        :method="entry.method"
        :openInPrompt="openInPrompt?.(entry)"
        :options="options"
        :path="isWebhook(entry) ? entry.name : entry.path"
        :pathValue="getPathValue(entry)"
        :scrollTargetId="scrollTargetId"
        :securitySchemes="securitySchemes"
        :selectedClient="selectedClient"
        :selectedExample="selectedExample"
        :server="selectedServer"
        :serverPathValue="
          isOperation(entry)
            ? getOwnEntry(clientDocument?.paths, entry.path)
            : undefined
        "
        :specificationExtension="specificationExtension" />
    </SectionContainer>

    <!-- Webhook Group, Tag or Tag Group (only in classic layout) -->
    <Tag
      v-else-if="
        isTag(entry) || (isTagGroup(entry) && options.layout === 'classic')
      "
      :eventBus
      :isCollapsed="!expandedItems[entry.id]"
      :layout="options.layout"
      :moreThanOneTag="entries.filter(isTag).length > 1"
      :navigationHref
      :nested="insideTagContainer"
      :tag="entry">
      <template v-if="'children' in entry && entry.children?.length">
        <TraversedEntry
          :authStore
          :clientDocument
          :clientOptions
          :document
          :entries="entry.children"
          :eventBus
          :expandedItems
          :expansion="expansion"
          :insideTagContainer="true"
          :level="level + 1"
          :navigationHref
          :openInPrompt
          :options
          :scrollTargetId="scrollTargetId"
          :securitySchemes
          :selectedClient
          :selectedExample
          :selectedServer
          :specificationExtension="specificationExtension">
        </TraversedEntry>
      </template>
    </Tag>

    <!-- Display tag group entries for modern layout (flattened) -->
    <!--
      The wrapping element carries the tag group id so it remains a scroll
      target. Modern layout flattens groups and renders no header of their own,
      so without this anchor, selecting a tag group (from search or the sidebar)
      would have nothing to scroll to.
    -->
    <div
      v-else-if="isTagGroup(entry)"
      :id="entry.id">
      <TraversedEntry
        :authStore
        :clientDocument
        :clientOptions
        :document
        :entries="entry.children || []"
        :eventBus
        :expandedItems
        :expansion="expansion"
        :insideTagContainer="insideTagContainer"
        :level="level + 1"
        :navigationHref
        :openInPrompt
        :options
        :scrollTargetId="scrollTargetId"
        :securitySchemes
        :selectedClient
        :selectedExample
        :selectedServer
        :specificationExtension="specificationExtension">
      </TraversedEntry>
    </div>

    <!-- Models -->
    <ModelTag
      v-else-if="isModelsTag(entry) && document.components?.schemas"
      :id="entry.id"
      :eventBus
      :isCollapsed="!expandedItems[entry.id]"
      :layout="options.layout"
      :modelsSectionLabel="options.modelsSectionLabel">
      <TraversedEntry
        :authStore
        :clientDocument
        :clientOptions
        :document
        :entries="entry.children || []"
        :eventBus
        :expandedItems="expandedItems"
        :expansion="expansion"
        :level="level + 1"
        :navigationHref
        :openInPrompt
        :options
        :scrollTargetId="scrollTargetId"
        :securitySchemes
        :selectedClient
        :selectedExample
        :selectedServer
        :specificationExtension="specificationExtension">
      </TraversedEntry>
    </ModelTag>

    <Model
      v-else-if="isModel(entry) && modelSchemas[entry.name]"
      :id="entry.id"
      :document
      :eventBus
      :expansion="expansion"
      :isCollapsed="!expandedItems[entry.id]"
      :name="entry.name"
      :options
      :schema="modelSchemas[entry.name]"
      :scrollTargetId="scrollTargetId"
      :specificationExtension="specificationExtension">
    </Model>
  </Lazy>
</template>
