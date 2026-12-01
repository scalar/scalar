<script setup lang="ts">
import { resolve } from '@scalar/workspace-store/resolve'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { isArraySchema } from '@scalar/workspace-store/schemas/v3.2/strict/type-guards'
import { computed, ref } from 'vue'

import { useLocalization } from './localization'
import SchemaEnumPropertyItem from './SchemaEnumPropertyItem.vue'
import SchemaGlyphPuck from './SchemaGlyphPuck.vue'

const { value, propertyNames = false } = defineProps<{
  /** The schema object containing enum values and metadata */
  value: SchemaObject | undefined
  /** Whether to display the enum for property names */
  propertyNames?: boolean
}>()
const { translate } = useLocalization()

/**
 * Past this many values the list collapses behind a reveal. 12/8 rather than a
 * tighter pair: with 9/5 a 10-value enum hides half its values.
 */
const ENUM_DISPLAY_THRESHOLD = 12
const INITIAL_VISIBLE_COUNT = 8
/** Values at or under this length can render as wrapped chips */
const CHIP_MAX_LENGTH = 24
const THIN_SPACE = '\u2009'

/**
 * Resolves the schema that carries the enum values.
 * For arrays, the enum and its x-enum-* metadata live on the items schema, so
 * both the values and their varnames/descriptions have to be read from there.
 */
const enumSchema = computed(() => {
  if (!value) {
    return undefined
  }
  if (value.enum) {
    return value
  }
  return isArraySchema(value) ? resolve.schema(value.items) : undefined
})

/**
 * Extracts enum values from the schema object.
 * Handles both direct enum values and nested enum arrays.
 */
const enumValues = computed(() => enumSchema.value?.enum ?? [])

/**
 * Determines if we should show the long enum list UI.
 * When there are many enum values, we initially show only a subset.
 */
const shouldUseLongListDisplay = computed(
  () => enumValues.value.length > ENUM_DISPLAY_THRESHOLD,
)

const initialVisibleCount = computed(() =>
  shouldUseLongListDisplay.value
    ? INITIAL_VISIBLE_COUNT
    : enumValues.value.length,
)

/**
 * Short flat enums render as wrapped chips: three lines instead of a 40-row
 * wall. Values with descriptions keep the rows instead.
 *
 * `!shouldUseLongListDisplay` is what bounds the COUNT. Chips have no reveal of
 * their own — the "show all values" control is a row of the list below — so a
 * long enum of short values (currency or country codes, hundreds of them)
 * would otherwise render every value at once with no way to collapse it.
 * Past the threshold the rows take over and bring their toggle with them.
 */
const shouldRenderAsChips = computed(
  () =>
    !propertyNames &&
    enumValues.value.length > 0 &&
    !shouldUseLongListDisplay.value &&
    enumValues.value.every(
      // Measure the text the chip actually renders (value plus any varname), not
      // the bare value, so a short value with a long x-enum-varname still wraps.
      (entry, index) =>
        formatEnumValueWithName(entry, index).length <= CHIP_MAX_LENGTH,
    ) &&
    !hasAnyDescription.value,
)

/** Whether any value carries an x-enum description (chips have nowhere to put one) */
const hasAnyDescription = computed(() =>
  enumValues.value.some(
    (entry, index) => getEnumValueDescription(entry, index) !== undefined,
  ),
)

const visibleEnumValues = computed(() =>
  enumValues.value.slice(0, initialVisibleCount.value),
)

const hiddenEnumValues = computed(() =>
  enumValues.value.slice(initialVisibleCount.value),
)

/**
 * Gets the description for an enum value.
 * Supports both array and object formats for x-enumDescriptions.
 */
const getEnumValueDescription = (
  enumValue: any,
  index: number,
): string | undefined => {
  const schema = enumSchema.value
  const descriptions =
    schema?.['x-enumDescriptions'] ?? schema?.['x-enum-descriptions']

  if (!descriptions) {
    return undefined
  }

  if (Array.isArray(descriptions)) {
    return descriptions[index] || undefined
  }

  if (typeof descriptions === 'object' && descriptions !== null) {
    return descriptions[String(enumValue)] || undefined
  }

  return undefined
}

const isStructuredEnumValue = (enumValue: unknown): enumValue is object =>
  enumValue !== null && typeof enumValue === 'object'

/**
 * Formats an enum value with its variable name if available.
 * This supports both x-enum-varnames and x-enumNames extensions.
 */
const formatEnumValueWithName = (enumValue: unknown, index: number): string => {
  const label = isStructuredEnumValue(enumValue)
    ? JSON.stringify(enumValue)
    : String(enumValue)
  const varNames =
    enumSchema.value?.['x-enum-varnames'] ?? enumSchema.value?.['x-enumNames']
  const varName = Array.isArray(varNames) ? varNames[index] : undefined
  return varName ? `${label}${THIN_SPACE}=${THIN_SPACE}${varName}` : label
}

/**
 * Controls whether the hidden enum values are visible.
 */
const isExpanded = ref(false)

const toggleExpanded = () => {
  isExpanded.value = !isExpanded.value
}
</script>

<template>
  <div
    v-if="enumSchema?.enum !== undefined"
    class="property-enum property-enum--tree mt-2 rounded-(--scalar-radius-lg) border">
    <!-- A bordered card with a muted header row and one hairline row per
         value; the chips and the long-list toggle are rows of it too -->
    <div class="property-enum-header text-c-2 px-3 py-2 text-sm capitalize">
      {{
        propertyNames
          ? translate('schema.propertyNames')
          : translate('schema.values')
      }}
    </div>
    <p
      v-if="enumValues.length === 0"
      class="text-c-2 border-t px-3 py-2 text-sm">
      {{ translate('schema.noAllowedValues') }}
    </p>
    <div
      v-else-if="shouldRenderAsChips"
      class="property-enum-chip-list flex flex-wrap gap-1 border-t px-3 py-2"
      role="list">
      <span
        v-for="(enumValue, index) in enumValues"
        :key="index"
        class="property-enum-chip font-code text-c-2 rounded-(--scalar-radius-lg) border px-1.5 py-px text-(length:--scalar-mini)"
        :class="{ 'whitespace-pre-wrap': isStructuredEnumValue(enumValue) }"
        role="listitem">
        {{ formatEnumValueWithName(enumValue, index) }}
      </span>
    </div>
    <ul
      v-else
      class="property-enum-values-card"
      role="list">
      <SchemaEnumPropertyItem
        v-for="(enumValue, index) in visibleEnumValues"
        :key="index"
        :description="getEnumValueDescription(enumValue, index)"
        :label="formatEnumValueWithName(enumValue, index)"
        :structured="isStructuredEnumValue(enumValue)" />

      <template v-if="shouldUseLongListDisplay && isExpanded">
        <SchemaEnumPropertyItem
          v-for="(enumValue, index) in hiddenEnumValues"
          :key="initialVisibleCount + index"
          :description="
            getEnumValueDescription(enumValue, initialVisibleCount + index)
          "
          :label="
            formatEnumValueWithName(enumValue, initialVisibleCount + index)
          "
          :structured="isStructuredEnumValue(enumValue)" />
      </template>

      <li
        v-if="shouldUseLongListDisplay"
        class="border-t">
        <!-- The reveal is a tree control like the row toggles, so it draws the
             same puck and lights it the same way when the row is hovered -->
        <button
          class="enum-toggle-button group/tree-control text-c-2 hover:text-c-1 flex w-full cursor-pointer items-center gap-1.5 px-3 py-2 text-sm"
          type="button"
          @click="toggleExpanded">
          <SchemaGlyphPuck
            :floating="false"
            :open="isExpanded" />
          {{
            isExpanded
              ? translate('schema.hideValues')
              : translate('schema.showAllValues')
          }}
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.property-heading:empty + .property-description:last-of-type,
.property-description:first-of-type:last-of-type {
  margin-top: 0;
}

.property-list {
  border: var(--scalar-border-width) solid var(--scalar-border-color);
  border-radius: var(--scalar-radius);
  margin-top: 10px;
}

.property-list .property:last-of-type {
  padding-bottom: 10px;
}

.enum-toggle-button:hover {
  color: var(--scalar-color-1);
}
</style>
