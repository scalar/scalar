<script setup lang="ts">
import { useId } from 'vue'

import { SchemaGutterToggle, SchemaRailPanel } from '../../schema'
import { handleTreeKeydown } from '../../schema/helpers'

const { label, countLabel, open, schemaKeyboardNav } = defineProps<{
  label: string
  countLabel?: string
  open: boolean
  schemaKeyboardNav?: boolean
}>()

const emit = defineEmits<{
  'update:open': [open: boolean]
}>()

defineSlots<{
  default(props: { labelId: string }): unknown
}>()

const labelId = useId()
const countId = useId()
const panelId = useId()

const onGroupKeydown = (event: KeyboardEvent): void => {
  if (schemaKeyboardNav) {
    handleTreeKeydown(event)
  }
}
</script>

<template>
  <!-- The toggle straddles the response rail while the label stays in the text column. -->
  <div
    class="property property--tree relative mt-1.5 py-1.5"
    @keydown="onGroupKeydown">
    <SchemaGutterToggle
      class="absolute start-[calc(0px_-_var(--schema-toggle-half,12px)_-_var(--schema-gutter,16px))] top-[calc(6px_+_0.5lh)] z-[1] -translate-y-1/2"
      :countId="countLabel ? countId : undefined"
      :fallbackLabel="label"
      :nameId="labelId"
      :open="open"
      :panelId="panelId"
      :panelRendered="open"
      @toggle="emit('update:open', !open)" />
    <!-- The gutter button also provides the accessible disclosure control. -->
    <div
      class="property-heading cursor-pointer"
      @click="emit('update:open', !open)">
      <span
        :id="labelId"
        class="property-name font-code text-sm [font-weight:var(--scalar-bold)]">
        {{ label }}
      </span>
    </div>
    <span
      v-if="countLabel"
      :id="countId"
      class="screenreader-only">
      {{ countLabel }}
    </span>
    <SchemaRailPanel
      v-if="open"
      :id="panelId"
      class="property-children mt-1.5 mb-0.5"
      closeOnRail
      :depth="2"
      @close="emit('update:open', false)">
      <slot :labelId />
    </SchemaRailPanel>
  </div>
</template>
