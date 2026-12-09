<script setup lang="ts">
import { Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/vue'
import {
  SchemaGlyphPuck,
  SchemaProperty,
  SchemaRailPanel,
  type SchemaRenderingProps,
} from '../../schema'
import {
  getModelNameFromRef,
  getSchemaType,
  hasComplexArrayItems,
  optimizeValueForDisplay,
  resolveDisplaySchema,
  type SchemaModelName,
} from '../../schema/helpers'
import {
  ScalarMarkdown,
  ScalarMarkdownSummary,
} from '@scalar/components/markdown'
import { ScalarWrappingText } from '@scalar/components/wrapping-text'
import type {
  ApiReferenceEvents,
  WorkspaceEventBus,
} from '@scalar/workspace-store/events'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { getXBadges } from '@scalar/workspace-store/schemas/extensions/get-x-badges'
import type {
  LinkObject,
  OpenApiDocument,
  ParameterObject,
  ResponseObject,
  SchemaObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { useResizeObserver } from '@vueuse/core'
import { computed, inject, ref, useTemplateRef, watch } from 'vue'

import { useLocalization } from '../localization'
import { resolveMediaType } from '../helpers/resolve-media-type'
import type { OperationRendererProps } from '../types'
import { isOnSchemaTargetPath } from '../../schema/helpers/is-on-schema-target-path'
import { RESPONSE_PROPERTY_TARGET } from '../helpers/response-property-target'

import ContentTypeSelect from './ContentTypeSelect.vue'
import Headers from './Headers.vue'
import ResponseLinks from './ResponseLinks.vue'
import { applySchemaExamples } from './helpers/apply-schema-examples'
import { getParameterExamples } from './helpers/get-parameter-examples'
import { getResponseDescriptionPreview } from './helpers/get-response-description-preview'

const {
  name,
  parameter,
  options,
  collapsableItems,
  scrollTargetId = '',
  childParameters,
  breadcrumb,
  document,
  eventBus,
} = defineProps<
  {
    parameter: ParameterObject | ResponseObject
    name: string
    breadcrumb?: string[]
    eventBus: WorkspaceEventBus | null
    collapsableItems?: boolean
    /** Flattened fields of a deep-object query parameter. */
    childParameters?: ParameterObject[]
    /** Preserve the parameter detail setting inside a collapsed group. */
    collapsableChildItems?: boolean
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

const mediaTypeSelection = defineModel<string>('selectedContentType', {
  default: '',
})

defineSlots<{
  /** Additional metadata displayed alongside the schema details. */
  default?: () => unknown
}>()

const { translate } = useLocalization()
const responsePropertyTarget = inject(RESPONSE_PROPERTY_TARGET, undefined)

const isResponse = computed<boolean>(() => !('in' in parameter))

/** Compact parameter rows also hide scalar details, unlike response rows. */
const isCompactParameter = computed<boolean>(
  () => Boolean(collapsableItems) && !isResponse.value,
)

/** Whether a compact parameter's Markdown summary is clipped. */
const truncated = ref(false)

const responsePreview = computed(() =>
  collapsableItems && isResponse.value && parameter.description
    ? getResponseDescriptionPreview(parameter.description)
    : undefined,
)
const responsePreviewElement =
  useTemplateRef<HTMLSpanElement>('response-preview')
const responsePreviewOverflows = ref(false)
const disclosureOpen = ref(false)

const measureResponsePreview = (): void => {
  const element = responsePreviewElement.value
  responsePreviewOverflows.value =
    !!element && element.scrollWidth > element.clientWidth
}

useResizeObserver(responsePreviewElement, measureResponsePreview)
// Recheck on open in case font metrics changed without resizing the preview.
watch(
  [responsePreview, responsePreviewElement, disclosureOpen],
  measureResponsePreview,
  {
    flush: 'post',
  },
)

const showFullDescription = computed<boolean>(() =>
  isResponse.value
    ? !!responsePreview.value?.hasFormatting || responsePreviewOverflows.value
    : true,
)

/** Responses and params may both have a schema */
const schema = computed<SchemaObject | null>(() =>
  'schema' in parameter && parameter.schema
    ? (resolveDisplaySchema(parameter.schema) ?? null)
    : null,
)

/** Response and params may both have content */
const content = computed(() => {
  if (!('content' in parameter) || !parameter.content) {
    return null
  }
  const keys = Object.keys(parameter.content)
  if (keys.length === 0) {
    return null
  }
  return parameter.content
})

const hasResponseContentPicker = computed<boolean>(
  () => isResponse.value && Object.keys(content.value ?? {}).length > 1,
)

/** Reserve space for the readout as well as the selector when a preview can be clipped. */
const hasResponseContentColumn = computed<boolean>(
  () =>
    hasResponseContentPicker.value ||
    Boolean(isResponse.value && collapsableItems && content.value),
)

const selectedContentType = computed<string>({
  get: () => resolveMediaType(content.value, mediaTypeSelection.value) ?? '',
  set: (type) => {
    mediaTypeSelection.value = type
  },
})

/** Response headers */
const headers = computed<ResponseObject['headers'] | null>(() =>
  'headers' in parameter && parameter.headers ? parameter.headers : null,
)

const responseLinks = computed<[string, LinkObject][]>(() => {
  if (!('links' in parameter) || !parameter.links) {
    return []
  }
  return Object.entries(parameter.links).flatMap(([linkName, reference]) => {
    const link = getResolvedRef(reference)
    if (!link || '$ref' in link) {
      return []
    }
    const description =
      '$ref' in reference && !document?.openapi.startsWith('3.0.')
        ? (reference.description ?? link.description)
        : link.description
    return [[linkName, { ...link, description }]]
  })
})

/** Raw schema (possibly with $ref) for the selected content type or param. */
const baseSchema = computed(() => {
  if (content.value) {
    return (
      content.value[selectedContentType.value]?.schema ??
      content.value[selectedContentType.value]?.itemSchema
    )
  }
  return 'schema' in parameter && parameter.schema ? parameter.schema : null
})

/** Preserve the display label and navigation key before resolving the schema. */
const schemaModel = computed<SchemaModelName | null>(() => {
  const raw = baseSchema.value
  return raw && '$ref' in raw ? getModelNameFromRef(raw, document) : null
})

/** Computed value from the combined schema param and content param */
const value = computed(() => {
  const base = baseSchema.value
  const resolvedBase = content.value ? resolveDisplaySchema(base) : schema.value

  const deprecated =
    'deprecated' in parameter ? parameter.deprecated : schema.value?.deprecated

  /** Explicit parameter/media examples override examples of the same schema value. */
  const examples = getParameterExamples({
    parameter,
    content: content.value?.[selectedContentType.value],
  })

  if (!examples.length) {
    return { ...resolvedBase, deprecated } as SchemaObject
  }

  // Response media examples describe the payload as a whole. Each variant can have its own examples.
  return 'in' in parameter
    ? { ...applySchemaExamples(resolvedBase, examples), deprecated }
    : ({
        ...resolvedBase,
        example: undefined,
        examples,
        deprecated,
      } as SchemaObject)
})

/** Composition keywords that render their members as nested rows. */
const COMPOSITION_KEYWORDS = ['allOf', 'oneOf', 'anyOf', 'not'] as const

/**
 * Whether a resolved schema renders nested child rows — object members,
 * complex array items, or composition members. Scalar detail (format,
 * default, enum, examples) is information, not children.
 *
 * Must agree with what `SchemaProperty` renders: a mismatch either leaves a
 * subtree permanently expanded (children, no control) or draws a control
 * over an empty panel. Only the top-level schema is inspected — whether
 * children exist, not how deep they go, decides collapsibility — so there is no
 * `$ref` walk to recurse into and no cycle to guard against.
 */
const hasChildElements = (input: unknown): boolean => {
  if (!input || typeof input !== 'object') {
    return false
  }

  /* Judge the value the renderer draws: `optimizeValueForDisplay` erases
     single-member compositions and null unions, so the raw schema can report
     children for a composition that never renders one. */
  const schemaObject = (optimizeValueForDisplay(input as SchemaObject) ??
    input) as SchemaObject & Record<string, unknown>

  /* Mirror SchemaProperty's two-step gate: it opens an object block only when
     `properties` or `additionalProperties` is PRESENT (so
     `additionalProperties: false` still opens it), then renders whichever of
     properties / patternProperties / additionalProperties is TRUTHY. Testing
     only one step gets this wrong in both directions. */
  const rendersObjectBlock =
    'properties' in schemaObject || 'additionalProperties' in schemaObject

  if (
    rendersObjectBlock &&
    (schemaObject.properties ||
      schemaObject.patternProperties ||
      schemaObject.additionalProperties)
  ) {
    return true
  }

  if (
    COMPOSITION_KEYWORDS.some((keyword) => {
      const members = schemaObject[keyword]
      return Array.isArray(members) ? members.length > 0 : Boolean(members)
    })
  ) {
    return true
  }

  /* Arrays defer to the predicate SchemaProperty uses: `items: {$ref: …}`
     counts as complex there before the ref resolves, so a hand-rolled walk
     disagrees and leaves a ref-to-scalar items subtree permanently expanded. */
  if (hasComplexArrayItems(schemaObject)) {
    return true
  }

  return false
}

/**
 * Whether this item renders as a collapsible disclosure.
 *
 * Response controls only hide child elements: media content, headers, links,
 * or a schema with nested rows — never scalar detail, so a scalar-only
 * item renders statically. Compact parameters opt in to hiding scalar details.
 * Only compact parameter summaries report truncation here. Response preview
 * overflow determines whether to show the full description inside the panel.
 */
const shouldCollapse = computed<boolean>(() =>
  Boolean(
    (isCompactParameter.value &&
      Boolean(parameter.description || schema.value)) ||
    content.value ||
    headers.value ||
    responseLinks.value.length ||
    hasChildElements(value.value) ||
    truncated.value,
  ),
)

/**
 * A collapsable-list item with nothing to collapse renders like a
 * non-collapsable one — no trigger, a static panel, and the schema showing
 * its own name and description.
 */
const isStaticTreeItem = computed<boolean>(
  (): boolean => Boolean(collapsableItems) && !shouldCollapse.value,
)

/**
 * A collapsible row's panel becomes a railed panel with the DisclosurePanel
 * as its root, so the disclosure wiring is untouched. Non-collapsable and
 * static items keep the plain DisclosurePanel.
 */
const isRailedPanel = computed<boolean>(
  (): boolean => Boolean(collapsableItems) && shouldCollapse.value,
)

/**
 * The breadcrumb passed to the schema. Collapsible items (responses) render their
 * schema without a name to avoid a duplicate heading, so we push the item name
 * (e.g. the status code) onto the breadcrumb here to keep property anchors unique.
 */
const schemaBreadcrumb = computed<string[] | undefined>(() =>
  collapsableItems && !isStaticTreeItem.value && breadcrumb && name
    ? [...breadcrumb, name]
    : breadcrumb,
)

/**
 * Qualify response details by status code so each response keeps its own
 * expansion state even though all status rows share the same parent breadcrumb.
 */
const responseBreadcrumb = computed<string[] | undefined>(() =>
  breadcrumb && name ? [...breadcrumb, name] : breadcrumb,
)

const responseAnchorId = computed<string | undefined>(() =>
  hasResponseContentPicker.value
    ? responseBreadcrumb.value?.join('.')
    : undefined,
)

/** Carry the picker choice in copied body links while keeping the DOM breadcrumb stable. */
const schemaEventBus = computed<WorkspaceEventBus | null>(() => {
  const parentBus = eventBus
  const responseId = responseAnchorId.value
  const operationId = breadcrumb?.[0]
  if (!parentBus || !operationId || !responseId) {
    return parentBus
  }

  return {
    ...parentBus,
    emit: (...[event, payload, emitOptions]) => {
      if (
        event === 'copy-url:nav-item' &&
        payload &&
        typeof payload === 'object' &&
        'id' in payload &&
        typeof payload.id === 'string' &&
        payload.id.startsWith(`${responseId}.`)
      ) {
        parentBus.emit(
          event,
          {
            ...payload,
            responseProperty: {
              operationId,
              mediaType: selectedContentType.value,
            },
          },
          emitOptions,
        )
        return
      }
      parentBus.emit<keyof ApiReferenceEvents>(event, payload, emitOptions)
    },
  }
})

const targetResponseMediaType = computed<string | undefined>(() => {
  const responseId = responseAnchorId.value
  const target = responsePropertyTarget?.value
  if (
    !target ||
    target.operationId !== breadcrumb?.[0] ||
    !isOnSchemaTargetPath(responseId, scrollTargetId)
  ) {
    return undefined
  }

  return Object.hasOwn(content.value ?? {}, target.mediaType)
    ? target.mediaType
    : undefined
})

watch(
  targetResponseMediaType,
  (mediaType) => {
    if (mediaType) {
      selectedContentType.value = mediaType
    }
  },
  { immediate: true },
)

/**
 * Whether a deep link points at a property inside this collapsed item. When it
 * does, the disclosure opens on mount so a fresh navigation can render the target
 * and scroll it into view (mirrors how collapsible schema disclosures behave).
 */
const isOnTargetPath = computed<boolean>(
  () =>
    ((!responsePropertyTarget?.value ||
      responsePropertyTarget.value.operationId === breadcrumb?.[0]) &&
      isOnSchemaTargetPath(
        schemaBreadcrumb.value?.join('.'),
        scrollTargetId,
      )) ||
    Boolean(
      breadcrumb &&
      childParameters &&
      scrollTargetId.startsWith(`${[...breadcrumb, name].join('.')}[`),
    ),
)

/** Headless UI reads defaultOpen on mount, so later navigation may have to remount a disclosure. */
const disclosureNavigationKey = ref<number>(0)

/** Read Headless UI's slot state after rendering, including rail and keyboard closes. */
const trackDisclosureOpen = (open: boolean): void => {
  disclosureOpen.value = open
}
watch(
  [isOnTargetPath, targetResponseMediaType],
  ([onTargetPath, mediaType]) => {
    if (
      (childParameters || mediaType) &&
      onTargetPath &&
      !disclosureOpen.value
    ) {
      disclosureNavigationKey.value++
    }
  },
)

/**
 * The anchor id for a collapsible item's own row. The schema renders without
 * a name (to avoid a duplicate heading), and the name is what makes
 * `SchemaProperty` mount the `WithBreadcrumb` anchor — so the trigger carries
 * the id deep links point at. The copy-link button cannot move here with it:
 * a button may not contain another button.
 */
const triggerAnchorId = computed<string | undefined>(() =>
  collapsableItems && !isStaticTreeItem.value
    ? schemaBreadcrumb.value?.join('.')
    : undefined,
)
</script>
<template>
  <li
    :id="isCompactParameter ? triggerAnchorId : undefined"
    class="parameter-item group/parameter-item parameter-item--tree border-t-0!"
    :class="[
      hasResponseContentColumn
        ? 'grid grid-cols-[minmax(0,1fr)_fit-content(50%)] gap-x-1.5'
        : 'flex flex-col',
      { 'scroll-mt-24': isCompactParameter },
    ]">
    <!-- No separators between rows (the row zeroes its own top border); the
         section heading carries the one rule instead (see ParameterList /
         OperationResponses). -->
    <Disclosure
      :key="disclosureNavigationKey"
      v-slot="{ open, close }"
      :defaultOpen="isOnTargetPath">
      <!-- Ring the disclosure itself so keyboard focus stays visible.
           Give the picker a separate column so the summary can shrink. -->
      <component
        :is="shouldCollapse ? DisclosureButton : 'div'"
        v-if="collapsableItems && !isStaticTreeItem"
        :id="isCompactParameter ? undefined : triggerAnchorId"
        :ref="() => trackDisclosureOpen(open)"
        class="parameter-item-trigger group/trigger group/tree-control scroll-mt-24 focus-visible:rounded-(--scalar-radius) focus-visible:outline-(length:--scalar-border-width) focus-visible:outline-offset-2 focus-visible:outline-(--scalar-focus-color)"
        :class="{
          'parameter-item-trigger-open': open && !isResponse,
          'col-start-1 row-start-1 min-w-0': hasResponseContentColumn,
        }">
        <div class="parameter-item-name min-w-0">
          <!-- The puck is the depth-0 gutter glyph, so a response row reads as
               part of the schema tree below it. Anchored to the first line so
               it holds when the name wraps. -->
          <SchemaGlyphPuck
            v-if="shouldCollapse"
            anchor="line"
            class="parameter-item-glyph"
            :open="open" />
          <div>
            <ScalarWrappingText
              preset="property"
              :text="name" />
          </div>
        </div>
        <template v-if="isCompactParameter">
          <span class="text-c-2 text-xs">{{ getSchemaType(value) }}</span>
          <div
            v-if="'required' in parameter && parameter.required"
            class="text-c-danger text-xs">
            {{ translate('schema.required') }}
          </div>
        </template>
        <span
          v-if="responsePreview?.text"
          ref="response-preview"
          class="parameter-item-description-summary min-w-0 flex-1 truncate">
          {{ responsePreview.text }}
        </span>
        <ScalarMarkdownSummary
          v-else-if="!open && isCompactParameter && parameter.description"
          v-model:truncated="truncated"
          class="parameter-item-description-summary min-w-0 flex-1"
          controlled
          :value="parameter.description" />
        <div
          v-else
          class="flex-1" />
      </component>
      <!-- Only a collapsed row hides its picker until hover or focus. With
           expandAllResponses the row is not collapsible and its schema is
           already showing, so the picker stays visible. The
           `parameter-item-content-type` class is a stable, documented hook so
           custom CSS can keep the picker visible. -->
      <div
        v-if="shouldCollapse && content"
        class="parameter-item-content-type flex items-center text-base"
        :class="[
          hasResponseContentColumn
            ? 'col-start-2 row-start-1 min-w-0 self-center justify-self-end'
            : 'absolute top-[calc(10px+0.5lh)] right-0 z-0 -translate-y-1/2',
          {
            'mt-2.5 mb-1': hasResponseContentColumn && !collapsableItems,
            'opacity-0 group-focus-within/parameter-item:opacity-100 group-hover/parameter-item:opacity-100':
              collapsableItems && !open,
          },
        ]">
        <div
          v-if="!hasResponseContentColumn"
          class="from-b-1 absolute inset-y-0 -left-6 -z-1 w-8 bg-linear-to-l from-40% to-transparent" />
        <ContentTypeSelect
          v-model="selectedContentType"
          :class="{ 'max-w-full min-w-0': hasResponseContentColumn }"
          :content="content"
          :truncateLabel="hasResponseContentColumn" />
      </div>
      <!-- Railed when collapsible: clicking the rail closes the row. The rail
           props only exist on SchemaRailPanel, so they bind only when it
           renders. The panel indents one gutter (restated here because the
           scoped `.parameter-item-container` padding reset outranks
           SchemaRailPanel's own utility) and the schema rows inside outdent
           by the same gutter, landing their pucks on the rail. See the
           indentation model in SchemaProperty.vue. No trailing-pad drop here:
           in this flat container every item is its container's only row, so
           the pad must stay or the next title crowds this item's
           description. -->
      <component
        :is="isRailedPanel ? SchemaRailPanel : DisclosurePanel"
        v-bind="
          isRailedPanel
            ? {
                as: DisclosurePanel,
                depth: 1,
                closeOnRail: true,
                onClose: close,
              }
            : {}
        "
        class="parameter-item-container parameter-item-container-markdown"
        :class="{
          'parameter-item-container--tree mt-1.5 mb-0.5 ps-[var(--schema-gutter,16px)]!':
            isRailedPanel,
          'parameter-item-container--static-tree': isStaticTreeItem,
          'col-span-full row-start-2 min-w-0': hasResponseContentColumn,
        }"
        :static="!collapsableItems || isStaticTreeItem">
        <!-- The railed panel's own top margin already supplies the 6px gap to
             the title, so the description's default margin is zeroed. -->
        <ScalarMarkdown
          v-if="
            collapsableItems &&
            !isStaticTreeItem &&
            parameter.description &&
            showFullDescription
          "
          class="parameter-item-description"
          :class="{ 'mt-0!': isRailedPanel }"
          :value="parameter.description" />

        <p
          v-if="
            content?.[selectedContentType]?.itemSchema &&
            !content?.[selectedContentType]?.schema
          "
          class="text-c-2 text-sm">
          {{ translate('common.streamItem') }}
        </p>
        <!-- Schema -->
        <SchemaProperty
          is="div"
          v-if="!childParameters"
          :badges="getXBadges(baseSchema)"
          :breadcrumb="schemaBreadcrumb"
          compact
          :description="
            collapsableItems && !isStaticTreeItem ? '' : parameter.description
          "
          :eventBus="schemaEventBus"
          :expansion="expansion"
          :extensionSource="'in' in parameter ? parameter : undefined"
          :hideWriteOnly="true"
          :model="schemaModel"
          :name="collapsableItems && !isStaticTreeItem ? '' : name"
          :noncollapsible="true"
          :options="{
            hideWriteOnly: true,
            orderRequiredPropertiesFirst: options.orderRequiredPropertiesFirst,
            orderSchemaPropertiesBy: options.orderSchemaPropertiesBy,
            expandAllSchemaProperties: options.expandAllSchemaProperties,
            schemaKeyboardNav: options.schemaKeyboardNav,
            showExtensions: options.showExtensions,
            hideModels: options.hideModels,
            hideModelNames: options.hideModelNames,
            document,
          }"
          :required="'required' in parameter && parameter.required"
          :schema="value"
          :scrollTargetId="scrollTargetId"
          :specificationExtension="specificationExtension" />

        <SchemaProperty
          is="div"
          v-if="
            content?.[selectedContentType]?.schema &&
            content?.[selectedContentType]?.itemSchema
          "
          compact
          :eventBus="eventBus"
          :expansion="expansion"
          :name="translate('common.streamItem')"
          :noncollapsible="true"
          :options="{ ...options, hideWriteOnly: true, document }"
          :schema="
            resolveDisplaySchema(content[selectedContentType]?.itemSchema)
          "
          :scrollTargetId="scrollTargetId"
          :specificationExtension="specificationExtension" />

        <!-- Keep the original breadcrumbs so existing links to flattened fields still work. -->
        <ul
          v-if="childParameters"
          class="list-none p-0"
          role="list">
          <ParameterListItem
            v-for="child in childParameters"
            :key="child.name"
            :breadcrumb="breadcrumb"
            :collapsableItems="collapsableChildItems"
            :document="document"
            :eventBus="eventBus"
            :expansion="expansion"
            :name="child.name"
            :options="options"
            :parameter="child"
            :scrollTargetId="scrollTargetId"
            :specificationExtension="specificationExtension" />
        </ul>

        <slot />

        <!-- Headers: the body reads first, directly under the status row, and
             Headers follows — opening Headers then appends its list at the
             end instead of pushing the body's description away from the
             title. The breadcrumb is status-qualified, or every response's
             header group would toggle as one. -->
        <Headers
          v-if="headers"
          :breadcrumb="responseBreadcrumb"
          :document="document"
          :eventBus="eventBus"
          :expandAllSchemaProperties="options.expandAllSchemaProperties"
          :expansion="expansion"
          :headers="headers"
          :hideModelNames="options.hideModelNames"
          :hideModels="options.hideModels"
          :orderRequiredPropertiesFirst="options.orderRequiredPropertiesFirst"
          :orderSchemaPropertiesBy="options.orderSchemaPropertiesBy"
          :schemaKeyboardNav="options.schemaKeyboardNav"
          :scrollTargetId="scrollTargetId"
          :showExtensions="options.showExtensions"
          :specificationExtension="specificationExtension" />
        <ResponseLinks
          v-if="responseLinks.length"
          :breadcrumb="responseBreadcrumb"
          :document
          :eventBus
          :expandAllSchemaProperties="options.expandAllSchemaProperties"
          :expansion="expansion"
          :links="responseLinks"
          :schemaKeyboardNav="options.schemaKeyboardNav" />
      </component>
    </Disclosure>
  </li>
</template>

<style scoped>
.parameter-item {
  position: relative;
  border-top: var(--scalar-border-width) solid var(--scalar-border-color);
}

.parameter-item-container {
  padding: 0;
}

.parameter-item-name {
  position: relative;
  font-weight: var(--scalar-bold);
  font-size: var(--scalar-font-size-4);
  font-family: var(--scalar-font-code);
  color: var(--scalar-color-1);
  overflow-wrap: break-word;
}

.parameter-item-description,
.parameter-item-description-summary {
  font-size: var(--scalar-mini);
  color: var(--scalar-color-2);
}

.parameter-item-description-summary.parameter-item-description-summary > * {
  --markdown-line-height: var(--scalar-line-height-5);
}

/* Match font size of markdown for property-detail-value since first child within accordian is displayed as if it were in the markdown section */
.parameter-item-trigger
  ~ .parameter-item-container
  :deep(.property--level-0 > .property-heading .property-detail-value) {
  font-size: var(--scalar-micro);
}

.parameter-item-description {
  margin-top: 6px;
  font-size: var(--scalar-small);
  color: var(--scalar-color-2);
  line-height: 1.4;
}

.parameter-item-description :deep(p) {
  margin-top: 4px;
  font-size: var(--scalar-small);
  color: var(--scalar-color-2);
}

.parameter-item-trigger {
  display: flex;
  align-items: baseline;
  line-height: var(--scalar-line-height-5);
  gap: 6px;
  flex-wrap: wrap;
  padding: 10px 0;
}

.parameter-item-trigger-open {
  padding-bottom: 0;
}
</style>
