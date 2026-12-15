<script setup lang="ts">
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { getBooleanSchema } from '@scalar/workspace-store/helpers/get-boolean-schema'
import { resolve } from '@scalar/workspace-store/resolve'
import type {
  SchemaObject,
  SchemaReferenceType,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed, inject, toRef, useId, watch } from 'vue'

import { isOnSchemaTargetPath } from './helpers/is-on-schema-target-path'
import { isTypeObject } from './helpers/is-type-object'
import { getCycleKey, SCHEMA_ANCESTORS_SYMBOL } from './helpers/schema-cycle'
import { toNodeKey, useSchemaExpansion } from './helpers/schema-expansion'
import {
  SCHEMA_FIELD_TARGET,
  matchesSchemaField,
} from './helpers/schema-field-link'
import { useLocalization } from './localization'
import Schema from './Schema.vue'
import SchemaGutterToggle from './SchemaGutterToggle.vue'
import SchemaRailPanel from './SchemaRailPanel.vue'
import SchemaRequiredProperties from './SchemaRequiredProperties.vue'
import type { SchemaOptions, SchemaRenderingProps } from './types'

const {
  label,
  branches,
  breadcrumb,
  options,
  expansion: expansionProp,
  scrollTargetId,
  requiredProperties,
} = defineProps<
  {
    label: string
    branches: {
      key: string
      label?: string
      schema: SchemaReferenceType<SchemaObject> | boolean
    }[]
    requiredProperties?: string[]
    breadcrumb: string[]
    options: SchemaOptions
    eventBus: WorkspaceEventBus | null
    depth: number
    level: number
  } & SchemaRenderingProps
>()
const { translate } = useLocalization()
const panelId = useId()
const labelId = useId()
const expansion =
  expansionProp ?? useSchemaExpansion(toRef(() => scrollTargetId ?? ''))
const nodeKey = computed((): string => toNodeKey(breadcrumb))
const ancestors = inject(SCHEMA_ANCESTORS_SYMBOL, undefined)

const schemaFieldTarget = inject(SCHEMA_FIELD_TARGET, undefined)
// Keep the disclosure open after navigation clears the field target.
watch(
  () =>
    matchesSchemaField(schemaFieldTarget?.value, breadcrumb)
      ? nodeKey.value
      : undefined,
  (key) => {
    if (key) {
      expansion.setExpanded(key, true)
    }
  },
  { immediate: true },
)
const open = computed((): boolean =>
  expansion.isExpanded(nodeKey.value, {
    defaultOpen:
      !!options.expandAllSchemaProperties ||
      isOnSchemaTargetPath(toNodeKey(breadcrumb), scrollTargetId ?? ''),
  }),
)
const toggle = (): void => expansion.setExpanded(nodeKey.value, !open.value)
const views = computed(() =>
  branches.map((branch) => {
    const cycleKey = getCycleKey(branch.schema)
    const schema = resolve.schema(branch.schema)
    const cyclic = cycleKey !== undefined && !!ancestors?.has(cycleKey)
    // Property rows already carry required badges; keep names without a visible row.
    const required =
      'required' in schema
        ? schema.required?.filter(
            (name) =>
              cyclic ||
              !isTypeObject(schema) ||
              !Object.hasOwn(schema.properties ?? {}, name),
          )
        : undefined
    return {
      ...branch,
      cycleKey,
      cyclic,
      schema: Object.keys(schema).length ? schema : getBooleanSchema(true),
      required,
    }
  }),
)
</script>
<template>
  <div
    class="relative grid grid-cols-[minmax(0,1fr)] py-[var(--schema-row-pad,6px)] text-sm">
    <SchemaGutterToggle
      class="absolute start-[calc(0px_-_var(--schema-toggle-half,12px)_-_var(--schema-gutter,16px))] top-2.5 z-[1] col-start-1 row-start-1 -translate-y-1/2 print:hidden"
      :fallbackLabel="label"
      :nameId="labelId"
      :open
      :panelId
      :panelRendered="open"
      @toggle="toggle" />
    <span
      :id="labelId"
      class="text-c-1 col-start-1 row-start-1 min-h-5 cursor-pointer text-left leading-5 font-bold wrap-anywhere"
      @click="toggle">
      <slot name="label">{{ label }}</slot>
    </span>
    <SchemaRailPanel
      v-if="open"
      :id="panelId"
      class="mt-1.5 mb-0.5"
      closeOnRail
      :depth="depth + 1"
      @close="toggle">
      <SchemaRequiredProperties
        v-if="requiredProperties !== undefined"
        :names="requiredProperties" />
      <div
        v-for="(branch, index) in views"
        :key="branch.key"
        :class="{ 'mt-1': index > 0 }">
        <p
          v-if="branch.label"
          class="text-c-2 text-xs leading-4 font-medium">
          {{ branch.label }}
        </p>
        <SchemaRequiredProperties
          v-if="branch.required?.length"
          :names="branch.required" />
        <p
          v-if="branch.cyclic"
          class="text-c-2 py-1">
          {{ translate('schema.recursive') }}
        </p>
        <Schema
          v-else
          :breadcrumb="[...breadcrumb, branch.key]"
          :cycleKey="branch.cycleKey"
          :depth="depth + 1"
          :eventBus
          :expansion
          :level="level + 1"
          noncollapsible
          :options
          :schema="branch.schema"
          :scrollTargetId
          :specificationExtension />
      </div>
    </SchemaRailPanel>
  </div>
</template>
