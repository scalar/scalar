<script lang="ts" setup>
import {
  ScalarListbox,
  type ScalarListboxOption,
} from '@scalar/components/listbox'
import { isDefined } from '@scalar/helpers/array/is-defined'
import { ScalarIconCaretUpDown } from '@scalar/icons'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { resolve } from '@scalar/workspace-store/resolve'
import type {
  DiscriminatorObject,
  SchemaObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed, inject, ref, watch } from 'vue'

import {
  schemaDiscriminator,
  type DiscriminatorMetadata,
  type DiscriminatorSchema,
} from './discriminator-metadata'
import { getDiscriminatorValues } from './helpers/get-discriminator-values'
import { getSchemaVariantAnchorKeys } from './helpers/get-schema-variant-anchor-keys'
import {
  matchesSchemaField,
  SCHEMA_FIELD_TARGET,
} from './helpers/schema-field-link'
import { getSchemaType } from './helpers/get-schema-type'
import { hasSchemaConstraints } from './helpers/has-schema-constraints'
import { partitionAllOfCompositions } from './helpers/partition-all-of-compositions'
import { type CompositionKeyword } from './helpers/schema-composition'
import { getCycleKey } from './helpers/schema-cycle'
import { getModelNameWithArray } from './helpers/schema-name'
import { useLocalization } from './localization'
import {
  REQUEST_BODY_COMPOSITION_INDEX_SYMBOL,
  type RequestBodyCompositionSelection,
} from './request-body-composition-index'
import Schema from './Schema.vue'
import SchemaGlyphPuck from './SchemaGlyphPuck.vue'
import SchemaRailPanel from './SchemaRailPanel.vue'
import type { SchemaOptions, SchemaRenderingProps } from './types'

const props = withDefaults(
  defineProps<
    {
      /** The composition keyword (oneOf, anyOf, allOf) */
      composition: CompositionKeyword
      /** Optional discriminator object for polymorphic schemas */
      discriminator?: DiscriminatorObject
      /** Optional name for the schema */
      name?: string
      /** The schema value containing the composition */
      schema: SchemaObject
      /** Nesting level for proper indentation */
      level: number
      /** Real nesting depth (see SchemaProperty) */
      depth?: number
      /** Whether to use compact layout */
      compact?: boolean
      /** Whether to hide the heading */
      hideHeading?: boolean
      /** Hide model names in type display */
      hideModelNames?: boolean
      /** Breadcrumb for navigation */
      breadcrumb?: string[]
      /** Event bus emitting actions */
      eventBus: WorkspaceEventBus | null
      /** Move the options into  single prop so they are easy to pass around */
      options: SchemaOptions
      /** When "requestBody", sync selected index with the example snippet */
      schemaContext?: string
      /** Internal path used to sync nested request body compositions with the code sample */
      compositionPath?: string[]
    } & SchemaRenderingProps
  >(),
  {
    depth: 0,
    compact: false,
    hideHeading: false,
  },
)
const { translate } = useLocalization()

/**
 * Split an `allOf` into an ordered list of segments (object chunks + choice
 * pickers) so multiple mutually-exclusive selections each render their own
 * picker, in the position they were declared, instead of all but the first
 * being dropped and the rest bubbling to the end.
 */
const allOfSegments = computed(() =>
  props.composition === 'allOf'
    ? partitionAllOfCompositions(props.schema).segments
    : [],
)

/** The current composition */
const composition = computed(() =>
  [props.schema[props.composition]]
    .flat()
    .map((schema) => ({ value: resolve.schema(schema), original: schema }))
    .filter((it) => isDefined(it.value)),
)

/**
 * Generate listbox options for the composition selector.
 * Each option represents a schema in the composition with a human-readable label.
 * Prefers schema title/name (including array item models, e.g. `Model[]`) over
 * structural type when present.
 */
const listboxOptions = computed((): ScalarListboxOption[] =>
  composition.value.map((schema, index: number) => {
    const resolved = resolve.schema(schema.original!)
    const label =
      (getModelNameWithArray(resolved)?.label ?? getSchemaType(resolved)) ||
      translate('schema.schema')
    const mapping = (props.schema.discriminator ?? props.discriminator)?.mapping
    const mappedValues = getDiscriminatorValues(resolved.$ref, mapping)
    // Multiple inherited schemas can share a value that a mapping can only store once.
    const inheritedValue = (resolved.discriminator as DiscriminatorMetadata)?.[
      schemaDiscriminator
    ]?.value
    const values = mappedValues.length
      ? mappedValues
      : inheritedValue === undefined
        ? []
        : [inheritedValue]
    return {
      id: String(index),
      label:
        values.length && values.join(', ') !== label
          ? `${values.join(', ')} · ${label}`
          : label,
    }
  }),
)

const compositionSelectionKey = computed(() =>
  props.compositionPath?.length
    ? [...props.compositionPath, props.composition].join('.')
    : '',
)

/** When this composition is in the request body, sync selection with the example snippet */
const requestBodyCompositionSelectionRef = inject(
  REQUEST_BODY_COMPOSITION_INDEX_SYMBOL,
  undefined,
)

const initialSelectedIndex = computed(() => {
  if (
    props.schemaContext !== 'requestBody' ||
    !requestBodyCompositionSelectionRef?.value ||
    !compositionSelectionKey.value
  ) {
    return 0
  }

  const selectedIndex =
    requestBodyCompositionSelectionRef.value[compositionSelectionKey.value]

  if (typeof selectedIndex !== 'number' || Number.isNaN(selectedIndex)) {
    return 0
  }

  return Math.max(0, Math.min(selectedIndex, listboxOptions.value.length - 1))
})

/**
 * Two-way computed property for the selected option.
 * Handles conversion between the selected index and the listbox option format.
 */
const selectedOption = ref<ScalarListboxOption | undefined>()

watch(
  [listboxOptions, initialSelectedIndex],
  ([options, selectedIndex]) => {
    if (
      !selectedOption.value ||
      !options.some((option) => option.id === selectedOption.value?.id)
    ) {
      selectedOption.value = options[selectedIndex] ?? options[0]
    }
  },
  { immediate: true },
)

const compositionLabel = (type: CompositionKeyword): string =>
  (props.schema as DiscriminatorSchema)[schemaDiscriminator]?.inheritedVariants
    ? translate('schema.variants')
    : translate(`schema.${type}`)

/** Inside the currently selected composition */
const selectedComposition = computed(
  () => composition.value[Number(selectedOption.value?.id ?? '0')]?.value,
)

/** AsyncAPI variants carry their own effective value; OpenAPI keeps its existing inference context. */
const selectedDiscriminator = computed((): DiscriminatorObject | undefined => {
  const own = selectedComposition.value?.discriminator
  return (own as DiscriminatorMetadata)?.[schemaDiscriminator]
    ? own
    : props.discriminator
})

/**
 * The request body card renders the merged `allOf` description on its outer card
 * (see `Schema.vue`), but only for the top-level request body schema. For that
 * single composition we hide the nested merged `Schema`'s description so the text
 * is not shown twice. Nested request-body compositions (deeper properties) are
 * not shown on the outer card and would otherwise lose their description
 * entirely, because the property row already skips it when `allOf` is present.
 *
 * The top-level request body composition is the one whose `compositionPath` is
 * still the request body root (`['requestBody']`); nested compositions append
 * property segments and therefore have a longer path.
 */
const isRequestBodyRootComposition = computed(
  () =>
    props.schemaContext === 'requestBody' &&
    props.compositionPath?.length === 1,
)

/**
 * Cycle key for the selected composition member, derived from its raw
 * (unresolved) value so a member that references an ancestor is detected as a
 * cycle.
 */
const selectedCompositionCycleKey = computed(() =>
  getCycleKey(
    composition.value[Number(selectedOption.value?.id ?? '0')]?.original,
  ),
)

/**
 * Controls whether the nested schema is displayed. When expanding all schema
 * properties we open it by default; the nested Schema handles cycle detection,
 * so finite compositions render fully while recursive ones still stop.
 */
const showNestedSchema = ref(!!props.options.expandAllSchemaProperties)

/** Keep explicitly addressed host links in the host's original breadcrumb space. */
const hasBranchLinks = computed((): boolean =>
  Boolean(props.breadcrumb?.length && !props.options.linkablePropertyPath),
)

const choiceAnchorKeys = computed(() =>
  hasBranchLinks.value
    ? getSchemaVariantAnchorKeys(
        composition.value.map(({ value }) => value).filter(isDefined),
        props.schema.discriminator ?? props.discriminator,
      )
    : [],
)

const choiceBreadcrumb = computed((): string[] | undefined => {
  if (!hasBranchLinks.value || !props.breadcrumb || !selectedOption.value) {
    return props.breadcrumb
  }

  const key =
    choiceAnchorKeys.value[Number(selectedOption.value.id)]?.[0] ??
    selectedOption.value.id
  return [...props.breadcrumb, `~${props.composition}-${key}`]
})

const schemaFieldTarget = inject(SCHEMA_FIELD_TARGET, undefined)
const choiceTarget = computed(
  (): { option: ScalarListboxOption; breadcrumb: string[] } | undefined => {
    const target = props.scrollTargetId
    if (!hasBranchLinks.value || props.composition === 'allOf') {
      return undefined
    }

    for (const base of [props.breadcrumb, props.alternateBreadcrumb]) {
      if (!base) {
        continue
      }
      const field = schemaFieldTarget?.value
      if (field) {
        for (const [index, keys] of choiceAnchorKeys.value.entries()) {
          const option = listboxOptions.value[index]
          const key = keys.find((candidate) =>
            matchesSchemaField(field, [
              ...base,
              `~${props.composition}-${candidate}`,
            ]),
          )
          if (option && key !== undefined) {
            return {
              option,
              breadcrumb: [...base, `~${props.composition}-${key}`],
            }
          }
        }
        continue
      }

      const prefix = `${base.join('.')}.~${props.composition}-`
      if (target?.startsWith(prefix)) {
        const key = target.slice(prefix.length).split('.', 1)[0]
        const option = listboxOptions.value.find((_, index) =>
          choiceAnchorKeys.value[index]?.includes(key ?? ''),
        )
        if (option) {
          return {
            option,
            breadcrumb: [...base, `~${props.composition}-${key}`],
          }
        }
      }
    }
    return undefined
  },
)

// Propagate only the requested spelling, even when it mixes older and newer variant keys.
const alternateChoiceBreadcrumb = computed((): string[] | undefined => {
  const requested = choiceTarget.value?.breadcrumb
  return requested?.join('.') === choiceBreadcrumb.value?.join('.')
    ? undefined
    : requested
})

watch(
  () => choiceTarget.value?.option,
  (option) => {
    if (option) {
      selectedOption.value = option
      showNestedSchema.value = true
    }
  },
  { immediate: true },
)

/** A single merged allOf object keeps the same scope as an ordinary object. */
const allOfBreadcrumb = (
  breadcrumb: string[] | undefined,
  index: number,
): string[] | undefined => {
  const segment = allOfSegments.value[index]
  if (segment?.kind === 'object' && hasSchemaConstraints(segment.schema)) {
    return [...(breadcrumb ?? []), '~allOf', String(index)]
  }
  return hasBranchLinks.value && breadcrumb && allOfSegments.value.length > 1
    ? [...breadcrumb, `~allOf-${index}`]
    : breadcrumb
}

const allOfLegacyBreadcrumb = computed((): string[] | undefined =>
  hasBranchLinks.value && allOfSegments.value.length > 1
    ? (props.legacyBreadcrumb ?? props.breadcrumb)
    : props.legacyBreadcrumb,
)

if (
  requestBodyCompositionSelectionRef &&
  props.schemaContext === 'requestBody' &&
  compositionSelectionKey.value
) {
  watch(
    selectedOption,
    (option) => {
      const index = option ? Number(option.id) : 0
      if (!Number.isNaN(index)) {
        requestBodyCompositionSelectionRef.value = {
          ...requestBodyCompositionSelectionRef.value,
          [compositionSelectionKey.value]: index,
        } satisfies RequestBodyCompositionSelection
      }
    },
    { immediate: true },
  )
}
</script>

<template>
  <!-- 6px after a container's children keeps the 12px row rhythm -->
  <div class="property-rule [.children+&]:mt-1.5!">
    <!--
      allOf: render the members in source order — object chunks as fields, each
      oneOf/anyOf group as its own picker in place. Keeps every mutually-exclusive
      selection (mergeAllOfSchemas alone drops all but the first) and preserves the
      position of each choice group among the surrounding fields, flowing inline
      with them as one continuous list (no extra spacing or card).
    -->
    <template v-if="props.composition === 'allOf'">
      <template
        v-for="(segment, segmentIndex) in allOfSegments"
        :key="segmentIndex">
        <Schema
          v-if="segment.kind === 'object'"
          :alternateBreadcrumb="
            alternateBreadcrumb &&
            allOfBreadcrumb(alternateBreadcrumb, segmentIndex)
          "
          :breadcrumb="allOfBreadcrumb(breadcrumb, segmentIndex)"
          :compact="compact"
          :compositionPath="compositionPath"
          :depth="depth"
          :discriminator="schema.discriminator ?? discriminator"
          :eventBus="eventBus"
          :expansion="expansion"
          :hideDescription="isRequestBodyRootComposition"
          :hideHeading="hideHeading"
          :hideModelNames
          :legacyBreadcrumb="allOfLegacyBreadcrumb"
          :level="level + 1"
          :name="name"
          :noncollapsible="true"
          :options="options"
          :schema="segment.schema"
          :schemaContext="schemaContext"
          :scrollTargetId="scrollTargetId"
          :specificationExtension="specificationExtension" />
        <SchemaComposition
          v-else
          :alternateBreadcrumb="
            alternateBreadcrumb &&
            allOfBreadcrumb(alternateBreadcrumb, segmentIndex)
          "
          :breadcrumb="allOfBreadcrumb(breadcrumb, segmentIndex)"
          :compact="compact"
          :composition="segment.composition"
          :compositionPath="[
            ...(compositionPath ?? []),
            String(segment.choiceIndex),
          ]"
          :depth="depth"
          :eventBus="eventBus"
          :expansion="expansion"
          :hideHeading="hideHeading"
          :hideModelNames
          :legacyBreadcrumb="allOfLegacyBreadcrumb"
          :level="level"
          :options="options"
          :schema="segment.value"
          :schemaContext="schemaContext"
          :scrollTargetId="scrollTargetId"
          :specificationExtension="specificationExtension" />
      </template>
    </template>

    <!-- The picker sits on the rail behind a circled icon, like the toggle
         pucks; the chosen variant hangs below in the same panel -->
    <SchemaRailPanel
      v-else
      class="composition-panel composition-panel--tree mt-1 mb-0.5"
      :depth="depth + 1">
      <!-- No `resize`: it would pin the popup to this compact trigger's width.
           The listbox slot must hold exactly ONE node: Headless UI renders its
           button as a fragment and passes props through to the slot root, so
           even an HTML comment in here breaks the picker. The puck is the
           picker's whole affordance: an up/down caret on the rail, like the
           plus on a row, so no trailing caret. -->
      <ScalarListbox
        v-model="selectedOption"
        class="w-fit max-w-full min-w-40"
        :options="listboxOptions">
        <button
          class="composition-selector composition-selector--tree group/tree-control font-code relative flex w-fit max-w-full cursor-pointer items-start gap-1.5 py-1 text-sm"
          type="button">
          <SchemaGlyphPuck
            anchor="line"
            class="composition-selector-icon mt-1">
            <!-- No size of its own: the puck sizes the icons it holds, so this
                 one shrinks with the others in a narrow container -->
            <ScalarIconCaretUpDown />
          </SchemaGlyphPuck>
          <!-- Keyword and choice read as one bold name, split by the same `·`
               the tree uses between details -->
          <span
            class="text-c-1 shrink-0 [font-weight:var(--scalar-bold)] whitespace-nowrap"
            >{{ compositionLabel(props.composition) }}</span
          >
          <span
            aria-hidden="true"
            class="text-c-3 shrink-0"
            >·</span
          >
          <span
            class="composition-selector-label text-c-1 min-w-0 truncate [font-weight:var(--scalar-bold)]"
            :class="{
              'line-through': selectedComposition?.deprecated,
            }"
            :title="selectedOption?.label || translate('schema.schema')">
            {{ selectedOption?.label || translate('schema.schema') }}
          </span>
          <div
            v-if="selectedComposition?.deprecated"
            class="text-red">
            {{ translate('schema.deprecated') }}
          </div>
        </button>
      </ScalarListbox>

      <!-- The reveal is one more row of the tree: a plus puck on the rail -->
      <button
        v-if="!showNestedSchema && level > 2"
        class="composition-details-toggle group/tree-control font-code text-c-1 relative flex w-fit cursor-pointer items-center py-1.5 text-sm font-normal"
        type="button"
        @click="showNestedSchema = true">
        <SchemaGlyphPuck />
        {{ translate('schema.showSchemaDetails') }}
      </button>

      <!-- Render the selected schema if it has content to display -->
      <Schema
        v-else
        :key="selectedOption?.id ?? '0'"
        :alternateBreadcrumb="alternateChoiceBreadcrumb"
        :breadcrumb="choiceBreadcrumb"
        :compact="compact"
        :compositionPath="compositionPath"
        :cycleKey="selectedCompositionCycleKey"
        :depth="depth + 1"
        :discriminator="selectedDiscriminator"
        :eventBus="eventBus"
        :expansion="expansion"
        :hideHeading="hideHeading"
        :hideModelNames
        :legacyBreadcrumb="
          legacyBreadcrumb ?? (hasBranchLinks ? breadcrumb : undefined)
        "
        :level="level + 1"
        :name="name"
        :noncollapsible="true"
        :options="options"
        :schema="selectedComposition"
        :schemaContext="schemaContext"
        :scrollTargetId="scrollTargetId"
        :specificationExtension="specificationExtension" />
    </SchemaRailPanel>
  </div>
</template>

<style scoped>
/*
 * A `oneOf`/`anyOf` whose chosen variant `allOf`s back to a shared base — most
 * commonly a discriminator-inferred `oneOf` sitting directly on the request body
 * — renders the merged variant one level deeper than a plain object variant:
 * `Schema.vue` cannot flatten the `allOf`, so it hands the merged object to
 * `SchemaProperty`, which wraps it in a headless passthrough row
 * (`.property--tree-container`). That wrapper carries a row's own
 * `--schema-row-pad`, opening a gap between the selector and the first field
 * that a plain `oneOf` does not have, so the variant reads as detached from its
 * picker. Drop that leading row pad for the panel's own variant card so the
 * field sits flush under the selector, matching a plain `oneOf`. Only the top
 * pad goes: the wrapper's trailing pad is what closes the card under the last
 * field, exactly as a plain variant's last row does.
 *
 * The rule lives here rather than in `SchemaProperty` because a body-level
 * discriminator `oneOf` is rendered straight from `Schema.vue` and never passes
 * through `SchemaProperty`, so a rule scoped there would never reach it.
 * See https://github.com/scalar/scalar/issues/9861
 */
.property-rule
  :deep(
    .composition-panel
      > .schema-card
      > .schema-properties
      > ul
      > li.property.property--tree-container
  ) {
  padding-top: 0 !important;
}
</style>
