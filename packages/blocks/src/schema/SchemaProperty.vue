<script lang="ts">
/**
 * The `v-on` binding a row without a disclosure gets. Module scope, and frozen
 * so it cannot be written through: an inline `{}` in the template is a fresh
 * object on every render of every row, and this component renders once per
 * property on the page.
 */
const NO_LISTENERS = Object.freeze({})
</script>

<script lang="ts" setup>
import { ScalarMarkdown } from '@scalar/components/markdown'
import { ScalarWrappingText } from '@scalar/components/wrapping-text'
import { isObjectEqual } from '@scalar/helpers/object/is-object-equal'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { isDynamicRef } from '@scalar/workspace-store/helpers/dynamic-ref'
import { resolve } from '@scalar/workspace-store/resolve'
import type { XBadge } from '@scalar/workspace-store/schemas/extensions/operation'
import type {
  DiscriminatorObject,
  SchemaObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { isArraySchema } from '@scalar/workspace-store/schemas/v3.2/strict/type-guards'
import {
  computed,
  inject,
  onBeforeUnmount,
  onScopeDispose,
  ref,
  toRef,
  useId,
  useTemplateRef,
  watch,
  type Component,
} from 'vue'

import ExternalDocs from '../shared/ExternalDocs.vue'
import CopyLinkButton from './components/CopyLinkButton.vue'
import WithBreadcrumb from './components/WithBreadcrumb.vue'
import {
  schemaDiscriminator,
  type DiscriminatorMetadata,
} from './discriminator-metadata'
import { resolveDynamicSchema } from './helpers/dynamic-scope'
import {
  getCompositionsToRender,
  inferDiscriminatorMappingComposition,
} from './helpers/get-compositions-to-render'
import { getEnumValues } from './helpers/get-enum-values'
import { getPropertyDescriptionKey } from './helpers/get-property-description'
import { encodeSchemaAnchorSegment } from './helpers/encode-schema-anchor-segment'
import {
  matchesSchemaField,
  SCHEMA_FIELD_TARGET,
} from './helpers/schema-field-link'
import { getRefName } from './helpers/get-ref-name'
import { typeSignatureInlinesEnum } from './helpers/get-type-signature-tokens'
import { hasComplexArrayItems } from './helpers/has-complex-array-items'
import { hasSchemaConstraints } from './helpers/has-schema-constraints'
import { isTypeObject } from './helpers/is-type-object'
import { normalizeObjectComposition } from './helpers/normalize-object-composition'
import { openApiSchemaView } from './helpers/openapi-schema-view'
import { optimizeValueForDisplay } from './helpers/optimize-value-for-display'
import { partitionAllOfCompositions } from './helpers/partition-all-of-compositions'
import type { CompositionKeyword } from './helpers/schema-composition'
import { getCycleKey, SCHEMA_ANCESTORS_SYMBOL } from './helpers/schema-cycle'
import { toNodeKey, useSchemaExpansion } from './helpers/schema-expansion'
import type { SchemaModelName } from './helpers/schema-name'
import { shouldDisplayDescription } from './helpers/should-display-description'
import { shouldDisplayHeading } from './helpers/should-display-heading'
import { sortPropertyNames } from './helpers/sort-property-names'
import { unwrapForRead } from './helpers/unwrap-for-read'
import { useLocalization } from './localization'
import Schema from './Schema.vue'
import SchemaCollapsedPreview from './SchemaCollapsedPreview.vue'
import SchemaComposition from './SchemaComposition.vue'
import SchemaConstraints from './SchemaConstraints.vue'
import SchemaEnums from './SchemaEnums.vue'
import SchemaGutterToggle from './SchemaGutterToggle.vue'
import SchemaPropertyHeading from './SchemaPropertyHeading.vue'
import SchemaRailPanel from './SchemaRailPanel.vue'
import type { SchemaOptions, SchemaRenderingProps } from './types'

const props = withDefaults(
  defineProps<
    {
      is?: string | Component
      schema: SchemaObject | undefined
      /** Badges authored on this property before resolving its schema. */
      badges?: XBadge[]
      /** Extensions on the containing parameter or header; schema values take precedence. */
      extensionSource?: Record<string, unknown>
      noncollapsible?: boolean
      level?: number
      /**
       * Real nesting depth. Its own counter because `level` advances by a
       * different stride per edge (object +2, composition +1).
       */
      depth?: number
      name?: string
      required?: boolean
      compact?: boolean
      discriminator?: DiscriminatorObject
      description?: string
      hideModelNames?: boolean
      hideHeading?: boolean
      /** Display and navigation metadata for a resolved reference. */
      model?: SchemaModelName | null
      /** @deprecated Use `model` to provide the display label and model key. */
      modelName?: string | null
      variant?: 'additionalProperties' | 'patternProperties'
      breadcrumb?: string[]
      /** Structural scope for schema rows whose names are synthetic or patterns. */
      breadcrumbScope?: '~pattern' | '~additional'
      eventBus: WorkspaceEventBus | null
      options: SchemaOptions
      /** Enum values for property names (from JSON Schema propertyNames keyword). */
      propertyNamesEnum?: string[]
      /** Resolved propertyNames schema, used to show key constraints like `format`. */
      propertyNamesSchema?: SchemaObject
      /** When "requestBody", composition selection is synced with the example snippet */
      schemaContext?: string
      /** Internal path used to sync nested request body compositions with the code sample */
      compositionPath?: string[]
      /** Internal path segment for this property when building nested composition keys */
      compositionPathSegment?: string
      /** Stable identity of this property's schema, used for cycle detection. */
      cycleKey?: unknown
    } & SchemaRenderingProps
  >(),
  {
    level: 0,
    depth: 0,
    required: false,
    compact: false,
    hideModelNames: false,
  },
)

/**
 * Note: We're taking in a prop called `value` which should be a JSON Schema.
 *
 * We're using `optimizeValueForDisplay` to merge null types in compositions (anyOf, allOf, oneOf, not).
 * So you should basically use the optimizedValue everywhere in the component.
 */

/** Composition keywords that hold a list of schemas and can be flattened when they contain a single member. */
const SINGLE_ITEM_COMPOSITIONS = ['oneOf', 'anyOf', 'allOf'] as const

/**
 * Simplified composition with `null` type.
 *
 * A top-level `$dynamicRef` (e.g. a linked-list `next` node) is bound to its concrete type via the
 * magic proxy first; for ordinary schemas this is a no-op.
 *
 * The value is unwrapped here as well as at the `Schema` root, because callers such as
 * `ParameterListItem` and `Headers` hand a schema in below a root and would otherwise leave the
 * whole subtree on the reactive and detect-changes proxies. See {@link unwrapForRead}.
 */
const optimizedValue = computed(() => {
  const view = openApiSchemaView(
    unwrapForRead(props.schema),
    props.options.document,
  )
  const bound = resolveDynamicSchema(view)
  return normalizeObjectComposition(
    optimizeValueForDisplay(
      bound && '$ref' in bound ? resolve.schema(bound) : bound,
    ),
    props.name,
  )
})

/** Mixed object/choice compositions still belong inside their named property's panel. */
const hasObjectComposition = computed((): boolean => {
  const { name } = props
  const value = optimizedValue.value
  return (
    !!name &&
    !!value?.allOf &&
    partitionAllOfCompositions(value).segments.some(
      (segment) => segment.kind === 'object' && isTypeObject(segment.schema),
    )
  )
})

const childBreadcrumb = computed<string[] | undefined>(() => {
  const { breadcrumb, breadcrumbScope, depth, name, options } = props
  if (!name || !breadcrumb) {
    return breadcrumb
  }

  // Explicit host links use authored paths, including AsyncAPI correlation IDs.
  if (options.linkablePropertyPath) {
    return [...breadcrumb, name]
  }

  const encoded = encodeSchemaAnchorSegment(name)
  const segment = depth > 0 || encoded !== name ? `~p-${encoded}` : name
  return breadcrumbScope
    ? [...breadcrumb, breadcrumbScope, segment]
    : [...breadcrumb, segment]
})

const childLegacyBreadcrumb = computed((): string[] | undefined => {
  const { breadcrumb, breadcrumbScope, legacyBreadcrumb, name, options } = props
  if (!name || options.linkablePropertyPath) {
    return legacyBreadcrumb
  }
  const previous = legacyBreadcrumb ?? breadcrumb
  return previous &&
    (legacyBreadcrumb ||
      breadcrumbScope ||
      childBreadcrumb.value?.at(-1) !== name)
    ? [...previous, name]
    : undefined
})

const childAlternateBreadcrumb = computed((): string[] | undefined => {
  const { breadcrumb, alternateBreadcrumb } = props
  return breadcrumb && alternateBreadcrumb
    ? [
        ...alternateBreadcrumb,
        ...(childBreadcrumb.value?.slice(breadcrumb.length) ?? []),
      ]
    : undefined
})

const currentCompositionPath = computed<string[]>(() =>
  props.compositionPathSegment
    ? [...(props.compositionPath ?? []), props.compositionPathSegment]
    : (props.compositionPath ?? []),
)

const arrayItemsCompositionPath = computed<string[]>(() => [
  ...currentCompositionPath.value,
  'items',
])

/** Only headings that already shipped receive an alias for the previous URL. */
const legacyAnchorId = computed((): string | undefined =>
  props.level <= (props.options.legacyPropertyLinkMaxLevel ?? 2) &&
  props.name &&
  childLegacyBreadcrumb.value
    ? childLegacyBreadcrumb.value.join('.')
    : undefined,
)

const legacyAliasOnly = computed(
  (): boolean =>
    !!legacyAnchorId.value &&
    (legacyAnchorId.value.includes('.~') ||
      !!childBreadcrumb.value?.some(
        (part) => part === '~pattern' || part === '~additional',
      )),
)

/** Hosts with a specific deeper target retain their existing link policy. */
const anchorId = computed((): string | undefined => {
  const path = childBreadcrumb.value
  if (!props.name || !path?.length) {
    return undefined
  }

  const target = props.options.linkablePropertyPath
  return !target ||
    props.level <= 2 ||
    (target.length === path.length &&
      target.every((segment, index) => segment === path[index]))
    ? path.join('.')
    : undefined
})

/**
 * The array schema used for item inspection, with a `$dynamicRef` item bound to its concrete type.
 *
 * Returns the schema unchanged unless `items` is a `$dynamicRef` that the magic proxy resolves via
 * `$dynamicRef-value`, so ordinary arrays (including `$ref` items) keep their existing behavior exactly.
 */
const arrayValueWithBoundItems = computed(() => {
  const value = optimizedValue.value
  if (!value || !isArraySchema(value) || !isDynamicRef(value.items)) {
    return value
  }

  // `resolveDynamicSchema` reads the proxy's `$dynamicRef-value`; it returns the item unchanged when the
  // reference cannot be bound, so ordinary arrays keep their existing behavior exactly.
  const bound = resolveDynamicSchema(value.items)
  return bound !== value.items
    ? ({ ...value, items: bound } as SchemaObject)
    : value
})

/** Checks if array items have complex structure */
const hasComplexArrayItemsComputed = computed(() =>
  hasComplexArrayItems(arrayValueWithBoundItems.value),
)

/** Check if enum should be displayed (from value schema or from propertyNames) */
const hasEnum = computed(() => enumValues.value.length > 0)

/**
 * The `oneOf` inferred from a bare `discriminator.mapping`, or `null` when there
 * is nothing to infer. Computed once and shared: `shouldRenderObjectProperties`
 * uses it to suppress the duplicate base object block, and `compositionsToRender`
 * passes it on so the inference does not run twice per render.
 */
const inferredDiscriminatorComposition = computed(() =>
  optimizedValue.value
    ? inferDiscriminatorMappingComposition(
        optimizedValue.value,
        props.options.document,
      )
    : null,
)

/** Determine if object properties should be displayed */
const shouldRenderObjectProperties = computed(() => {
  const value = optimizedValue.value
  if (!value) {
    return false
  }

  if (!('properties' in value || 'additionalProperties' in value)) {
    return false
  }

  // `allOf` already merges the factored-out sibling `properties` into its
  // rendered result (see `mergeAllOfSchemas`), so rendering a separate object
  // block here would show those properties twice. Let the composition handle it.
  if ('allOf' in value) {
    return false
  }

  // A *plain* bare `discriminator.mapping` base (no explicit `oneOf`/`anyOf` and
  // no `allOf` of its own) is rendered as an inferred `oneOf` composition below,
  // whose variants `allOf` back to this base type and therefore already include
  // its properties (including the discriminator property). Rendering the base
  // object block here as well would show those properties a second time, outside
  // the selector. `Schema.vue` renders the two mutually exclusively; mirror that
  // here so the property and the model render the base identically.
  // See https://github.com/scalar/scalar/issues/9861
  //
  // This intentionally shows the base only through its variants, matching the
  // discriminator contract that each mapped variant extends the base. A malformed
  // mapping whose variants do not include the base (or a base carrying only
  // `additionalProperties`/`patternProperties`) would surface those fields solely
  // via the variants — the same behavior `Schema.vue` already has for the model.
  //
  // A base that composes itself via `allOf` is excluded: `optimizeValueForDisplay`
  // flattens its members up into `properties`, and those contribute fields the
  // inferred variants do not carry, so the block must still render them. The check
  // reads the raw `props.schema` because the flattening has already erased `allOf`
  // from the optimized `value`.
  const composesWithAllOf =
    !!props.schema &&
    typeof props.schema === 'object' &&
    'allOf' in props.schema
  if (!composesWithAllOf && inferredDiscriminatorComposition.value) {
    return false
  }

  // A schema may factor its common `properties` out to the top level alongside
  // a composition keyword (anyOf/oneOf/not), as described in the JSON Schema
  // "factoring schemas" guide. `isTypeObject` deliberately rejects such schemas
  // so the composition is rendered, but the factored-out properties must still
  // show. Unlike `allOf`, these compositions do not merge sibling properties.
  // Render them unless the schema is an explicit non-object (scalar or array)
  // type. See https://github.com/scalar/scalar/issues/8593
  const type = 'type' in value ? value.type : undefined
  const isExplicitNonObject = typeof type === 'string' && type !== 'object'

  return isTypeObject(value) || !isExplicitNonObject
})

/** Determine if array of objects should be rendered */
const shouldRenderArrayOfObjects = computed(() => {
  const value = optimizedValue.value
  if (!value || !isArraySchema(value) || value.items === undefined) {
    return false
  }

  return hasComplexArrayItemsComputed.value
})

/** Extract enum values from schema or array items */
const enumValues = computed(() => getEnumValues(optimizedValue.value))

/** Generate property description from type/format */
const propertyDescription = computed(() => {
  const key = getPropertyDescriptionKey(optimizedValue.value)
  return key ? translate(key) : null
})

/** Determine if description should be displayed */
const displayDescription = computed(() =>
  shouldDisplayDescription(optimizedValue.value, props.description),
)

/**
 * The schema used to render the object's own properties.
 *
 * Composition keywords are stripped so the nested object renders only its
 * properties. The compositions are rendered separately below; leaving them here
 * would route the nested `Schema` back through `SchemaProperty` and recurse.
 *
 * The `discriminator` is stripped too: its variant selector is part of the
 * composition rendered below (including the one inferred from a bare
 * `discriminator.mapping`), so keeping it here would make the nested `Schema`
 * infer and render a second, identical selector.
 *
 * When the property already renders the description, we also drop it to avoid
 * repeating it in the nested object schema card.
 */
const objectSchemaForChildren = computed(() => {
  const value = optimizedValue.value
  if (!value) {
    return value
  }

  const {
    oneOf: _oneOf,
    anyOf: _anyOf,
    allOf: _allOf,
    not: _not,
    discriminator: _discriminator,
    externalDocs: _externalDocs,
    ...objectSchema
  } = value

  if (displayDescription.value && 'description' in objectSchema) {
    const { description: _description, ...schemaWithoutDescription } =
      objectSchema
    return schemaWithoutDescription
  }

  return objectSchema
})

/** Determine if property heading should be displayed */
const shouldDisplayHeadingComputed = computed(() =>
  shouldDisplayHeading(optimizedValue.value, props.name, props.required),
)

/** Computes which compositions should be rendered and with which values */
const compositionsToRender = computed(() =>
  isCyclicProperty.value || hasObjectComposition.value
    ? []
    : getCompositionsToRender(
        optimizedValue.value,
        props.options.document,
        inferredDiscriminatorComposition.value,
      ),
)

/**
 * Whether the schema carries any `x-` key at all.
 *
 * `SpecificationExtension` renders nothing for a schema without extensions, but mounting
 * it still costs a plugin-manager inject, two computeds and a key scan per row, and almost
 * no row has an extension. This cheap scan gates the mount instead: it is a superset of the
 * component's own condition, so a row with an `x-` key still mounts it and any extension a
 * plugin registers still renders. `optimizedValue` is a plain shallow copy, so the loop
 * reads no reactive proxy.
 */
const extensionValue = computed(() =>
  props.extensionSource
    ? { ...props.extensionSource, ...optimizedValue.value }
    : optimizedValue.value,
)

const hasSpecificationExtensions = computed((): boolean => {
  const value = extensionValue.value

  if (!value || typeof value !== 'object') {
    return false
  }

  for (const key in value) {
    if (key.startsWith('x-')) {
      return true
    }
  }

  return false
})
const getCompositionDiscriminator = (
  composition: CompositionKeyword,
): DiscriminatorObject | undefined =>
  composition === 'allOf'
    ? (props.schema?.discriminator ?? props.discriminator)
    : props.schema?.discriminator

/**
 * Get resolved array items for rendering (with any `$dynamicRef` bound to the concrete type).
 *
 * When the items are wrapped in a single-item composition (e.g. `items: { allOf: [{ type: 'object', ... }] }`), we
 * flatten that wrapper into its plain form. A composition with a single member is equivalent to that member, so
 * keeping the composition keyword only makes the items render through an extra schema layer, which adds an
 * unnecessary level of nesting and duplicates the item description. See https://github.com/scalar/scalar/issues/5900
 */
const resolvedArrayItems = computed(() => {
  const value = arrayValueWithBoundItems.value
  if (!value || !isArraySchema(value) || value.items === undefined) {
    return undefined
  }

  const items = resolve.schema(value.items)
  const hasSingleItemComposition = SINGLE_ITEM_COMPOSITIONS.some(
    (keyword) =>
      Array.isArray(items?.[keyword]) && items[keyword]?.length === 1,
  )

  return hasSingleItemComposition ? optimizeValueForDisplay(items) : items
})

type ItemDocumentation = NonNullable<SchemaObject['externalDocs']>

/** Keep undocumented item positions so an inherited link can be matched at the same depth. */
const collectInlineItemDocs = (
  schema: SchemaObject | undefined,
  firstItem?: SchemaObject,
): (ItemDocumentation | undefined)[] => {
  if (!schema || !isArraySchema(schema) || hasComplexArrayItems(schema)) {
    return []
  }

  const docs: (ItemDocumentation | undefined)[] = []
  let item = firstItem ?? resolve.schema(schema.items)
  while (item) {
    docs.push(item.externalDocs)
    if (!isArraySchema(item) || hasComplexArrayItems(item)) {
      break
    }
    item = resolve.schema(item.items)
  }
  return docs
}

/** Simple items share the parent row, while complex items show their docs in a child schema. */
const inlineArrayItemDocs = computed<readonly ItemDocumentation[] | undefined>(
  () => {
    if (hasObjectComposition.value) {
      return
    }

    const docs = collectInlineItemDocs(
      arrayValueWithBoundItems.value,
      resolvedArrayItems.value,
    )
    if (!docs.some(Boolean)) {
      return
    }

    // The first allOf segment inherits the parent's items. Keep the parent
    // link only if the segment has a different link at that depth.
    const allOf = compositionsToRender.value.find(
      ({ composition }) => composition === 'allOf',
    )?.value
    const [segment] = partitionAllOfCompositions(allOf).segments
    const segmentSchema =
      segment?.kind === 'object' ? segment.schema : undefined
    const segmentDocs =
      segmentSchema && !isTypeObject(segmentSchema)
        ? collectInlineItemDocs(segmentSchema)
        : []

    return docs.filter(
      (doc, index): doc is ItemDocumentation =>
        doc !== undefined && !isObjectEqual(doc, segmentDocs[index]),
    )
  },
)

/**
 * Cycle key for the array items schema, derived from the raw (unresolved) items
 * so a self-referential array element is detected as a cycle.
 */
const arrayItemsCycleKey = computed(() => {
  const value = optimizedValue.value
  if (!value || !isArraySchema(value)) {
    return undefined
  }
  return getCycleKey(value.items)
})

/**
 * Props for a child `<Schema>`, derived once instead of at every call site.
 *
 * A row's children render in two places — an open panel and a nameless
 * container — and each used to spell out both branches in full: four
 * invocations of thirteen near-identical props. All but one belong to the row
 * rather than the site, so they live here; the sites still pass `depth` (the
 * panel steps it, the container does not).
 */
const sharedChildProps = computed(() => ({
  compact: props.compact,
  eventBus: props.eventBus,
  hideModelNames: hideModelNames.value,
  level: props.level + 1,
  name: props.name,
  options: props.options,
  schemaContext: props.schemaContext,
}))

/** The object branch: this row's own properties, under this row's anchor path. */
const objectChildProps = computed(() =>
  shouldRenderObjectProperties.value
    ? {
        ...sharedChildProps.value,
        breadcrumb: childBreadcrumb.value,
        legacyBreadcrumb: childLegacyBreadcrumb.value,
        alternateBreadcrumb: childAlternateBreadcrumb.value,
        compositionPath: currentCompositionPath.value,
        cycleKey: props.cycleKey,
        schema: objectSchemaForChildren.value,
        discriminator:
          optimizedValue.value?.discriminator ?? props.discriminator,
      }
    : null,
)

/** The structural item segment keeps the containing array on the path to its fields. */
const arrayChildProps = computed(() =>
  shouldRenderArrayOfObjects.value && resolvedArrayItems.value
    ? {
        ...sharedChildProps.value,
        breadcrumb:
          childBreadcrumb.value?.length && !props.options.linkablePropertyPath
            ? [...childBreadcrumb.value, '~items']
            : undefined,
        alternateBreadcrumb: childAlternateBreadcrumb.value && [
          ...childAlternateBreadcrumb.value,
          '~items',
        ],
        compositionPath: arrayItemsCompositionPath.value,
        cycleKey: arrayItemsCycleKey.value,
        schema: resolve.schema(resolvedArrayItems.value),
      }
    : null,
)

/**
 * What a site renders: the branches tried object-first. They are derived
 * separately above because a schema can satisfy both, and the row has to know
 * which one it draws — see `rendersArrayBranch`.
 */
const treeChildProps = computed(() => {
  const { cycleKey } = props
  return hasObjectComposition.value
    ? {
        ...sharedChildProps.value,
        breadcrumb: childBreadcrumb.value,
        legacyBreadcrumb: childLegacyBreadcrumb.value,
        alternateBreadcrumb: childAlternateBreadcrumb.value,
        compositionPath: currentCompositionPath.value,
        cycleKey,
        schema: optimizedValue.value,
      }
    : (objectChildProps.value ?? arrayChildProps.value)
})

/**
 * Whether a row draws its ARRAY branch, which is the object branch's
 * first-match complement rather than `shouldRenderArrayOfObjects` on its own.
 * The two branches are not exclusive: `isArraySchema` accepts a type LIST, so
 * a schema typed `['array', 'object']` carrying both `items` and `properties`
 * satisfies both, and `treeChildProps` renders the object one. Everything a
 * row says about its children — the cycle key, the count, the preview — has to
 * describe the branch the panel actually draws.
 */
const rendersArrayBranch = computed(
  (): boolean => !objectChildProps.value && !!arrayChildProps.value,
)

/** A named property receives the selected variant's display value, never a fabricated const. */
const discriminatorValue = computed((): string | undefined =>
  props.name === props.discriminator?.propertyName
    ? (props.discriminator as DiscriminatorMetadata)?.[schemaDiscriminator]
        ?.value
    : undefined,
)

/** Check if discriminator matches current property */
const isDiscriminatorProperty = computed(() =>
  Boolean(props.name && props.discriminator?.propertyName === props.name),
)

// ---------------------------------------------------------------------------
// The disclosure belongs to the property row itself — a gutter control on
// this <li>, a rail down its children, and the child Schema rendered flat
// (noncollapsible) inside the panel.
// ---------------------------------------------------------------------------

/*
 * THE INDENTATION MODEL. Read this before touching any offset.
 *
 * A row NEVER indents itself: it is a single-column grid, so its text starts
 * where its container puts it. Indentation is created in ONE place —
 * SchemaRailPanel (.property-children) pads its children by one gutter.
 * Floating controls hang in the margin at fixed offsets (the 24px toggle at
 * -28px, an 18px puck at -25px), both centred 16px left of the text: the
 * parent's rail line inside a panel, the open margin at the root. Never
 * reserve a gutter column per row and cancel it elsewhere; each cancellation
 * is one refactor away from re-indenting the first level.
 *
 * Every layout style is a utility in the template. The semantic classes
 * (`property--tree`, `property-children`, ...) stay as hooks for consumers.
 */

const { translate } = useLocalization()

const model = toRef(props, 'model')
const modelLabel = computed<string | null>(
  () => model.value?.label ?? props.modelName ?? null,
)

const hideModelNames = computed(
  (): boolean => props.hideModelNames || !!props.options.hideModelNames,
)

/** Whether this property has children to put behind a toggle. */
const isExpandable = computed(
  (): boolean =>
    hasObjectComposition.value ||
    shouldRenderObjectProperties.value ||
    shouldRenderArrayOfObjects.value,
)

/**
 * Whether this property loops back onto an ancestor schema. A cycle renders
 * as a leaf row whose signature line says `recursive`.
 */
const ancestors = inject(SCHEMA_ANCESTORS_SYMBOL, undefined)

const treeCycleKey = computed(() =>
  rendersArrayBranch.value ? arrayItemsCycleKey.value : props.cycleKey,
)

const isCyclicProperty = computed(
  (): boolean =>
    treeCycleKey.value != null && !!ancestors?.has(treeCycleKey.value),
)

/**
 * The schema the cycle returns to, which is what the row names. The cycle key
 * for a `$ref` node is the ref string, so the model name falls out of it;
 * naming this row instead would describe the wrong end of the loop.
 */
const cycleTargetName = computed((): string => {
  const key = treeCycleKey.value

  if (typeof key === 'string') {
    const refName = getRefName(key)

    if (refName) {
      return refName
    }
  }

  return modelLabel.value || props.name || translate('schema.schema')
})

const expansion =
  props.expansion ?? useSchemaExpansion(toRef(() => props.scrollTargetId ?? ''))

/** See Schema.vue — surfaces without breadcrumbs keep per-instance state. */
const anonymousTreeKey = useId()

/**
 * This row's identity in the expansion store: deliberately the plain anchor
 * path, identical to the string the row's own anchor uses, so `commitPath`
 * can open it for a deep link. A structural marker would not be a prefix of
 * any anchor, and bridging that gap (an alias registry, an anchorPath hint)
 * expanded unrelated siblings and clobbered the reader's explicit collapse.
 */
const treeNodeKey = computed(
  (): string =>
    toNodeKey(childBreadcrumb.value) || `~anonymous-${anonymousTreeKey}`,
)

const schemaFieldTarget = inject(SCHEMA_FIELD_TARGET, undefined)
const isFragmentTarget = computed((): boolean =>
  [childBreadcrumb.value, childAlternateBreadcrumb.value].some((path) =>
    matchesSchemaField(schemaFieldTarget?.value, path, true),
  ),
)

// An incoming URL can spell an ancestor differently from its canonical key.
watch(
  () => {
    const target = props.scrollTargetId
    const matches =
      target &&
      [childLegacyBreadcrumb.value, childAlternateBreadcrumb.value].some(
        (path) => path?.length && target.startsWith(`${toNodeKey(path)}.`),
      )
    const matchesField = [
      childBreadcrumb.value,
      childAlternateBreadcrumb.value,
    ].some((path) => matchesSchemaField(schemaFieldTarget?.value, path))
    return matches || matchesField ? treeNodeKey.value : undefined
  },
  (key) => {
    if (key) {
      expansion.setExpanded(key, true)
    }
  },
  { immediate: true },
)

/**
 * Whether this property renders as a collapsible tree row. A nameless container
 * has no heading to hang a control on, so it renders its children directly.
 */
const isTreeRow = computed(
  (): boolean =>
    isExpandable.value &&
    !props.noncollapsible &&
    shouldDisplayHeadingComputed.value &&
    !isCyclicProperty.value,
)

/** Named, always-open rows still own an indented child panel, without a toggle. */
const isStaticTreeRow = computed(
  (): boolean =>
    isExpandable.value &&
    !!props.noncollapsible &&
    !!props.name &&
    shouldDisplayHeadingComputed.value &&
    !isCyclicProperty.value,
)

const isTreeOpen = computed(
  (): boolean =>
    isTreeRow.value &&
    expansion.isExpanded(treeNodeKey.value, {
      cyclic: isCyclicProperty.value,
      defaultOpen: !!props.options.expandAllSchemaProperties,
    }),
)

/**
 * Mount policy, three states. Never opened: not rendered, which is the render
 * guard that stops a `$ref` cycle from recursing. Open: rendered. Opened then
 * closed: kept under `hidden="until-found"` so find-in-page can reach it,
 * against a budget the whole reference shares, so hundreds of closed rows across
 * every tree on the page do not pile up as hidden DOM.
 * Past the cap, and in Safari where `until-found` is inert, closed panels unmount.
 */
const keepClosedPanelMounted = ref(false)

watch(isTreeOpen, (open, wasOpen) => {
  if (open) {
    if (keepClosedPanelMounted.value) {
      expansion.untilFound.release()
      keepClosedPanelMounted.value = false
    }
    return
  }

  if (wasOpen) {
    keepClosedPanelMounted.value =
      supportsUntilFound() && expansion.untilFound.acquire()
  }
})

/*
 * A row can leave the tree while still holding a slot (a composition picker
 * remounts its subtree on every variant change), and a leaked slot drains the
 * shared budget until find-in-page retention fails silently page-wide.
 */
onScopeDispose(() => {
  if (keepClosedPanelMounted.value) {
    expansion.untilFound.release()
    keepClosedPanelMounted.value = false
  }
})

/** `hidden="until-found"` support — Safari is the lone engine without it. */
const supportsUntilFound = (): boolean =>
  typeof document !== 'undefined' && 'onbeforematch' in document.body

const isTreePanelRendered = computed(
  (): boolean =>
    isStaticTreeRow.value ||
    (isTreeRow.value && (isTreeOpen.value || keepClosedPanelMounted.value)),
)

const treePanelHidden = computed(() =>
  isStaticTreeRow.value || isTreeOpen.value ? undefined : 'until-found',
)

/** Nameless containers add no nesting level of their own. */
const rendersFlatChildren = computed(
  (): boolean =>
    isExpandable.value &&
    !isCyclicProperty.value &&
    !isTreeRow.value &&
    !isStaticTreeRow.value,
)

const treePanelId = useId()
const treeNameId = useId()
const treeCountId = useId()

/** The rail panel is a component, so the DOM node is reached through `$el`. */
const treePanelRef = useTemplateRef<{ $el: HTMLElement }>('treePanel')
const treeToggleRef = useTemplateRef<{ $el: HTMLElement } | HTMLElement>(
  'treeToggle',
)

/**
 * Hovering the heading lights this row's puck, because the heading toggles the
 * row on click too. The state is a `data-heading-hovered` attribute on the row,
 * written by pointer events, rather than the former
 * `.property--tree:has(> .property-heading:hover)` selector: a `:has()` anchor
 * on every expandable row made each element inserted under it restyle the
 * whole open subtree. The attribute exists only while hovering and says exactly
 * what `:hover` said (see tailwind.config.css). Bound on tree rows only, so
 * leaf rows carry no listener and their DOM is untouched.
 */
let headingHoveredRow: HTMLElement | null = null

const clearHeadingHover = (): void => {
  headingHoveredRow?.removeAttribute('data-heading-hovered')
  headingHoveredRow = null
}

const treeHeadingHoverListeners = {
  pointerenter: (event: Event): void => {
    clearHeadingHover()

    const row =
      event.currentTarget instanceof HTMLElement
        ? event.currentTarget.parentElement
        : null

    if (!row) {
      return
    }

    row.setAttribute('data-heading-hovered', '')
    headingHoveredRow = row
  },
  pointerleave: clearHeadingHover,
}

/*
 * The listeners come off without a pointerleave whenever the row stops being a
 * tree row under the pointer (a composition picker swaps the schema, so the
 * heading or the disclosure goes), and the marked row is this component's own
 * element, which outlives that change. Clear on both, or the puck stays lit.
 */
watch(isTreeRow, (treeRow) => {
  if (!treeRow) {
    clearHeadingHover()
  }
})

onBeforeUnmount(clearHeadingHover)

/*
 * A close that did not come from the rail strip (the toggle, or the keyboard)
 * can leave the pointer resting on the strip, which then hides without a
 * pointerleave: drop the marks the strip wrote (see SchemaRailPanel.vue), or
 * the puck stays lit. Pre-flush, so the panel is still in the DOM here.
 */
watch(isTreeOpen, (open) => {
  if (open) {
    return
  }

  const panel = treePanelRef.value?.$el
  panel?.removeAttribute('data-rail-hovered')
  panel?.parentElement?.removeAttribute('data-child-rail-hovered')
})

/**
 * The schema the panel hands to its child `Schema`, so the count and the
 * preview describe the rows that render. Object-first, like `treeChildProps`.
 */
const treeChildSchema = computed(() =>
  rendersArrayBranch.value
    ? resolvedArrayItems.value
    : objectSchemaForChildren.value,
)

/**
 * The filtered, ordered child property names for the collapsed preview, and
 * for the count only when a hide flag filters the list. `sortPropertyNames`
 * (sort plus `$ref` resolution of every child) is the hottest per-row cost, so
 * nothing reads this while the row is open. Same call the panel makes — full
 * options, no discriminator — or the preview names the wrong first rows and
 * the count disagrees with the panel.
 */
const sortedChildPropertyNames = computed((): readonly string[] =>
  treeChildSchema.value
    ? sortPropertyNames(treeChildSchema.value, undefined, props.options)
    : [],
)

/**
 * The child count that rides the toggle's `aria-describedby`. A description
 * rather than part of the name, so screen-reader verbosity settings apply.
 */
const treeChildCountLabel = computed((): string | null => {
  if (!isExpandable.value) {
    return null
  }

  // Count the rows the panel will actually render: hideReadOnly / hideWriteOnly
  // filter the list, so raw keys would announce children that do not exist.
  const source = treeChildSchema.value
  if (!source) {
    return null
  }

  // Three groups, not one: properties, patternProperties and additionalProperties,
  // or a map-only schema announces no children at all.
  //
  // The count needs only a length. Without a hide flag the panel renders every
  // key, so counting them mirrors the sort's own early return and spares an
  // open row the sort entirely (the preview, its only other reader, exists
  // while collapsed). A hide flag drops rows, so only then is the filtered
  // length genuinely needed.
  const named =
    props.options.hideReadOnly || props.options.hideWriteOnly
      ? sortedChildPropertyNames.value.length
      : isTypeObject(source) && source.properties
        ? Object.keys(source.properties).length
        : 0
  const patterns =
    'patternProperties' in source && source.patternProperties
      ? Object.keys(source.patternProperties).length
      : 0
  const additional =
    'additionalProperties' in source && source.additionalProperties ? 1 : 0
  const count = named + patterns + additional

  if (count === 0) {
    return null
  }

  return translate('schema.propertyCount', { count: String(count) })
})

/**
 * Whether the type signature will render this row's enum values inline, which
 * is the only case where suppressing the separate value list is safe.
 */
const signatureInlinesEnum = computed((): boolean =>
  typeSignatureInlinesEnum(optimizedValue.value, {
    hideModelNames: hideModelNames.value,
  }),
)

/**
 * The toggle's accessible name when the row has no visible property name (an
 * array-of-objects root, say), so it is never announced as an unnamed button.
 */
const treeFallbackLabel = computed(
  (): string => modelLabel.value || translate('schema.schema'),
)

const toggleTree = (): void => {
  const next = !isTreeOpen.value

  // Collapsing a subtree that holds focus moves focus up to this row's control
  // instead of dropping it to <body> as the panel hides.
  if (!next) {
    const active = document.activeElement
    const toggleElement =
      treeToggleRef.value instanceof HTMLElement
        ? treeToggleRef.value
        : treeToggleRef.value?.$el

    if (active && treePanelRef.value?.$el.contains(active)) {
      toggleElement?.focus()
    }
  }

  expansion.setExpanded(treeNodeKey.value, next)
}

/**
 * The whole heading is a pointer convenience for the disclosure; the gutter
 * toggle stays the accessible control. Interactive children keep their own
 * clicks, and a click that ends a text selection selects rather than toggles,
 * so property names stay copyable.
 */
const onHeadingClick = (event: MouseEvent): void => {
  if (!isTreeRow.value) {
    return
  }

  const target = event.target

  if (
    target instanceof Element &&
    target.closest('a, button, [role="button"], input, select, label')
  ) {
    return
  }

  if (window.getSelection()?.toString()) {
    return
  }

  toggleTree()
}

/** Reopen a panel the browser revealed through find-in-page. */
const onBeforeMatch = (): void => {
  expansion.setExpanded(treeNodeKey.value, true)
}
</script>
<template>
  <component
    :is="is ?? 'li'"
    class="property"
    :class="[
      `property--level-${level}`,
      {
        'property--compact': compact,
        'property--deprecated': optimizedValue?.deprecated,
      },
      /*
       * A single-column grid that never indents itself (see the indentation
       * model in the script). The tree spaces rows from --schema-row-pad and
       * separates them by rail, so the base padding and row border go.
       */
      'property--tree grid! grid-cols-[minmax(0,1fr)] border-b-0! px-0! py-[var(--schema-row-pad,6px)]!',
      {
        'property--tree-container':
          !isTreeRow &&
          !isCyclicProperty &&
          (isExpandable || !shouldDisplayHeadingComputed),
      },
      `property--depth-${depth}`,
    ]">
    <!-- The disclosure control in this row's own gutter. See SchemaGutterToggle
         for the accessible-name wiring. -->
    <!-- Absolutely positioned so the hit box never sizes the heading row, and
         z-1 beats the rail strip so the puck wins the pointer.

         Vertically: the toggle is a grid item of row 1, so `top` is measured
         from the heading's own grid area. 10px is half the heading's 20px
         first-line slot, and the -50% translate centres a control of ANY size
         on it — a fixed offset silently rides 2px high the moment the narrow
         container shrinks the control. Anchored to the first line, not the
         area's middle, so a wrapped name keeps its toggle beside line one. -->
    <SchemaGutterToggle
      v-if="isTreeRow"
      ref="treeToggle"
      class="absolute start-[calc(0px_-_var(--schema-toggle-half,12px)_-_var(--schema-gutter,16px))] top-2.5 z-[1] col-start-1 row-start-1 -translate-y-1/2 print:hidden"
      :countId="treeChildCountLabel ? treeCountId : undefined"
      :fallbackLabel="treeFallbackLabel"
      :nameId="name ? treeNameId : undefined"
      :open="isTreeOpen"
      :panelId="treePanelId"
      :panelRendered="isTreePanelRendered"
      @toggle="toggleTree" />
    <!-- `row-start-1` shares the toggle's row. Whatever precedes the trailing
         hash drops its own right margin, so the hash sits the same distance
         after the text whether or not the row shows a preview (the preview
         carries no margin of its own — see below). -->
    <SchemaPropertyHeading
      v-if="shouldDisplayHeadingComputed"
      :badges="badges"
      class="group"
      :class="[
        { 'cursor-pointer': isTreeRow },
        'relative row-start-1 min-h-5 content-center [&>*:has(+.copy-link-trailing)]:me-0!',
      ]"
      :discriminatorValue="discriminatorValue"
      :enum="hasEnum"
      :eventBus="eventBus"
      :hideModelNames
      :isDiscriminator="isDiscriminatorProperty"
      :keyKind="
        variant === 'additionalProperties'
          ? 'additional'
          : variant === 'patternProperties'
            ? 'pattern'
            : undefined
      "
      :model
      :modelLinkOptions="{
        hideModels: options.hideModels,
        document: options.document,
      }"
      :modelName="modelName"
      :propertyNames="propertyNamesSchema"
      :recursiveTo="isCyclicProperty ? cycleTargetName : undefined"
      :required
      :value="optimizedValue"
      v-on="isTreeRow ? treeHeadingHoverListeners : NO_LISTENERS"
      @click="onHeadingClick">
      <template
        v-if="name"
        #name>
        <WithBreadcrumb
          v-if="anchorId"
          :alternateAnchorId="childAlternateBreadcrumb?.join('.')"
          :anchorId
          :fragmentTarget="isFragmentTarget"
          :legacyAliasOnly
          :legacyAnchorId="legacyAnchorId">
          <!-- The ONLY node the gutter toggle's aria-labelledby points at.
               A plain inline span, never `display: contents`: the name is what
               a pointer aims at and what a test measures, and a box-less
               wrapper is unhoverable and reports no bounding box. -->
          <span :id="treeNameId">
            <!-- The map-key keyword lives in the signature line (see
                 SchemaPropertyHeading), so the chip chrome on the name —
                 dashed box, accent colour, the `regex` badge — is switched
                 off here and the name reads like any other. The class names
                 stay as styling hooks. -->
            <span
              v-if="variant === 'patternProperties'"
              class="property-name-pattern-properties text-c-1! border-0! p-0! before:hidden!">
              <ScalarWrappingText
                preset="property"
                :text="name" />
            </span>
            <span
              v-else-if="variant === 'additionalProperties'"
              class="property-name-additional-properties text-c-1! border-0! p-0! before:hidden!">
              <ScalarWrappingText
                preset="property"
                :text="name" />
            </span>
            <ScalarWrappingText
              v-else
              preset="property"
              :text="name" />
          </span>
        </WithBreadcrumb>
        <template v-else>
          <!-- The ONLY node the gutter toggle's aria-labelledby points at.
               A plain inline span, never `display: contents`: the name is what
               a pointer aims at and what a test measures, and a box-less
               wrapper is unhoverable and reports no bounding box. -->
          <span :id="treeNameId">
            <!-- The map-key keyword lives in the signature line (see
                 SchemaPropertyHeading), so the chip chrome on the name —
                 dashed box, accent colour, the `regex` badge — is switched
                 off here and the name reads like any other. The class names
                 stay as styling hooks. -->
            <span
              v-if="variant === 'patternProperties'"
              class="property-name-pattern-properties text-c-1! border-0! p-0! before:hidden!">
              <ScalarWrappingText
                preset="property"
                :text="name" />
            </span>
            <span
              v-else-if="variant === 'additionalProperties'"
              class="property-name-additional-properties text-c-1! border-0! p-0! before:hidden!">
              <ScalarWrappingText
                preset="property"
                :text="name" />
            </span>
            <ScalarWrappingText
              v-else
              preset="property"
              :text="name" />
          </span>
        </template>
      </template>
      <template
        v-if="optimizedValue?.example !== undefined"
        #example>
        Example:
        {{ optimizedValue.example }}
      </template>
      <template
        v-if="isTreeRow && !isTreeOpen"
        #preview>
        <!-- Purely visual: the child count already rides aria-describedby -->
        <!-- A zero-basis flex item must have a zero outer size, or the heading's
             9px child margin wraps it onto its own line -->
        <SchemaCollapsedPreview
          aria-hidden="true"
          class="mr-0!"
          :propertyNames="sortedChildPropertyNames"
          :schema="treeChildSchema as SchemaObject" />
      </template>
      <template
        v-if="name && anchorId"
        #trailing>
        <CopyLinkButton
          :anchorId
          :breadcrumb="
            options.linkablePropertyPath ? undefined : childBreadcrumb
          "
          :eventBus="eventBus"
          :propertyName="name" />
      </template>
    </SchemaPropertyHeading>

    <!-- Description -->
    <!-- The heading's 20px slot already leaves slack under the name, so 4px is
         enough under it; 6px above a composition keeps the row on the 12px
         rhythm. -->
    <div
      v-if="displayDescription || propertyDescription"
      class="property-description mt-1! has-[+.property-rule]:mb-1.5!">
      <ScalarMarkdown
        :value="displayDescription || propertyDescription || ''" />
    </div>

    <div
      v-if="optimizedValue?.externalDocs || inlineArrayItemDocs?.length"
      class="mt-1 flex flex-wrap items-start gap-x-2 empty:hidden">
      <ExternalDocs
        inline
        :value="optimizedValue?.externalDocs" />
      <ExternalDocs
        v-for="(docs, index) in inlineArrayItemDocs"
        :key="index"
        inline
        :value="docs" />
    </div>

    <!-- Enum for property names, on any additionalProperties/patternProperties
         schema whose propertyNames carry an enum. -->
    <SchemaEnums
      v-if="propertyNamesEnum && propertyNamesEnum.length > 0"
      propertyNames
      :value="{ enum: propertyNamesEnum } as SchemaObject" />

    <!-- Enum values -->
    <!-- The array items card rendered below already lists these same values. -->
    <!-- Skip the list when the signature already inlines the enum, but only
         when it genuinely does (never for a $ref or an untyped schema), or the
         values would be shown nowhere at all. -->
    <SchemaEnums
      v-if="
        enumValues.length > 0 &&
        !shouldRenderArrayOfObjects &&
        !signatureInlinesEnum
      "
      :value="optimizedValue" />

    <!-- The child count description and the rail panel -->
    <span
      v-if="isTreeRow && treeChildCountLabel"
      :id="treeCountId"
      class="screenreader-only"
      >{{ treeChildCountLabel }}</span
    >

    <!-- closeOnRail: a pointer-only convenience like an editor's indent
         guide; the gutter toggle stays the accessible control. -->
    <!-- Nothing inside a panel may add trailing height below the last row,
         so the descendant resets reach into the child Schema cards. -->
    <SchemaRailPanel
      v-if="isTreePanelRendered"
      :id="treePanelId"
      ref="treePanel"
      class="property-children mt-1.5 mb-0.5 [&_.schema-card]:mb-0! [&_.schema-card]:pb-0! [&_.schema-properties]:mb-0! [&_.schema-properties]:pb-0! [&_ul]:my-0! [&_ul]:py-0! [&[hidden=until-found]]:my-0 [&[hidden=until-found]]:border-s-0 [&[hidden]:not([hidden=until-found])]:hidden"
      :closeOnRail="isTreeRow"
      :depth="depth + 1"
      :hidden="treePanelHidden"
      @beforematch="onBeforeMatch"
      @close="toggleTree">
      <!-- The panel is one level deeper than the row it belongs to -->
      <Schema
        v-if="treeChildProps"
        v-bind="treeChildProps"
        :depth="depth + 1"
        :expansion="expansion"
        noncollapsible
        :scrollTargetId="scrollTargetId"
        :specificationExtension="specificationExtension" />
    </SchemaRailPanel>

    <!-- A container renders its children directly with no depth step. Not a
         v-else of the panel: a collapsed tree row must not fall through here.
         6px under a description keeps the 12px rhythm. -->
    <div
      v-if="rendersFlatChildren"
      class="children [.property-description+&]:mt-1.5!">
      <!-- A container adds no rail, so its children keep this row's depth -->
      <Schema
        v-if="treeChildProps"
        v-bind="treeChildProps"
        :depth="depth"
        :expansion="expansion"
        noncollapsible
        :scrollTargetId="scrollTargetId"
        :specificationExtension="specificationExtension" />
    </div>

    <SchemaConstraints
      v-if="
        !isCyclicProperty &&
        !objectChildProps &&
        !optimizedValue?.allOf &&
        hasSchemaConstraints(optimizedValue)
      "
      :breadcrumb="childBreadcrumb"
      class="ms-[var(--schema-gutter,16px)]"
      :depth="depth + 1"
      :eventBus
      :expansion
      :level
      :options
      :schema="optimizedValue!"
      :scrollTargetId
      :specificationExtension />

    <!-- Compositions -->
    <!-- This row's own breadcrumb, so sibling compositions do not collide on
         anchors and expansion keys. -->
    <!-- Fall back to the inherited discriminator to label the property inside an allOf variant (#9674) -->
    <SchemaComposition
      v-for="compositionData in compositionsToRender"
      :key="compositionData.composition"
      :alternateBreadcrumb="childAlternateBreadcrumb"
      :breadcrumb="childBreadcrumb"
      :compact="compact"
      :composition="compositionData.composition"
      :compositionPath="currentCompositionPath"
      :depth="depth"
      :discriminator="getCompositionDiscriminator(compositionData.composition)"
      :eventBus="eventBus"
      :expansion="expansion"
      :hideHeading="hideHeading"
      :hideModelNames
      :legacyBreadcrumb="childLegacyBreadcrumb"
      :level="level"
      :name="name"
      :noncollapsible="noncollapsible"
      :options="options"
      :schema="compositionData.value"
      :schemaContext="schemaContext"
      :scrollTargetId="scrollTargetId"
      :specificationExtension="specificationExtension" />
    <component
      :is="specificationExtension"
      v-if="hasSpecificationExtensions && specificationExtension"
      :showExtensions="options.showExtensions"
      :value="extensionValue" />
  </component>
</template>

<style scoped>
.property {
  color: var(--scalar-color-1);
  display: flex;
  flex-direction: column;
  padding: 10px;
  font-size: var(--scalar-small);
  position: relative;
}

/*  if a property doesn't have a heading, remove the top padding */
.property:has(> .property-rule:nth-of-type(1)):not(.property--compact) {
  padding-top: 8px;
  padding-bottom: 8px;
}

.property--deprecated {
  background: repeating-linear-gradient(
    -45deg,
    var(--scalar-background-2) 0,
    var(--scalar-background-2) 2px,
    transparent 2px,
    transparent 5px
  );
  background-size: 100%;
}

/*
 * A deprecated row keeps its text at full strength rather than fading it. Fading blended
 * the muted text into the card, leaving it at 3.0:1 where WCAG 1.4.3 asks 4.5:1 of body
 * text, and the row already says "deprecated" three other ways: the stripes above, the
 * strikethrough on the property name (see SchemaPropertyHeading) and the Deprecated badge
 * beside it. The fade was the one signal carrying no information and the only one costing
 * contrast, so do not reintroduce it.
 */

.property-description {
  margin-top: 6px;
  line-height: 1.4;
  font-size: var(--scalar-small);
}

.property-description:has(+ .property-rule) {
  margin-bottom: 9px;
}

/* Keep fenced code highlighted and preserve specificity for custom description styles. */
:deep(.property-description) :not(:where(pre, pre *)) {
  color: var(--scalar-color-2) !important;
}

.property:not(:last-of-type) {
  border-bottom: var(--scalar-border-width) solid var(--scalar-border-color);
}

.property-description + .children,
.children + .property-rule {
  margin-top: 9px;
}

.children {
  display: flex;
  flex-direction: column;
}

.children .property--compact.property--level-1 {
  padding: 12px;
}

.property-example-value {
  all: unset;
  font-family: var(--scalar-font-code);
  padding: 6px;
  border-top: var(--scalar-border-width) solid var(--scalar-border-color);
}

.property-rule {
  border-radius: var(--scalar-radius-lg);
  display: flex;
  flex-direction: column;
}

.property-example {
  background: transparent;
  border: none;
  display: flex;
  flex-direction: row;
  gap: 8px;
}

.property-example-label,
.property-example-value {
  padding: 3px 0 0 0;
}

.property-example-value {
  background: var(--scalar-background-2);
  border-top: 0;
  border-radius: var(--scalar-radius);
  padding: 3px 4px;
}

.property-name {
  font-family: var(--scalar-font-code);
  font-weight: var(--scalar-semibold);
}

.property-name-additional-properties::before,
.property-name-pattern-properties::before {
  text-transform: uppercase;
  font-size: var(--scalar-micro);
  display: inline-block;
  padding: 2px 4px;
  border-radius: var(--scalar-radius);
  color: var(--scalar-color-1);
  border: var(--scalar-border-width) solid var(--scalar-border-color);
  background-color: var(--scalar-background-2);
  margin-right: 4px;
}

.property-name-pattern-properties::before {
  content: 'regex';
}

.property-name-additional-properties,
.property-name-pattern-properties {
  border: 1px dashed var(--scalar-border-color);
  color: var(--scalar-color-accent);
  display: inline-block;
  padding: 2px;
  border-radius: var(--scalar-radius);
}
</style>
