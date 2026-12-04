<script lang="ts">
/**
 * Scalar Listbox component
 *
 * A dropdown select component built on HeadlessUI Listbox.
 * Supports single and multiple selection modes.
 *
 * @example
 * <ScalarListbox v-model="selected" :options="options">
 *   <ScalarButton>{{ selected?.label ?? 'Select' }}</ScalarButton>
 * </ScalarListbox>
 */
export default {}
</script>

<script setup lang="ts">
import {
  Listbox,
  ListboxButton,
  ListboxLabel,
  ListboxOptions,
} from '@headlessui/vue'
import { useBindCx } from '@scalar/use-hooks/useBindCx'
import type { VNode } from 'vue'

import { ScalarFloating, type ScalarFloatingOptions } from '../ScalarFloating'
import ScalarListboxOption from './ScalarListboxItem.vue'
import type { Option } from './types'

type SingleSelectListboxProps = {
  multiple?: false | undefined
  modelValue?: Option | undefined
}

type MultipleSelectListboxProps = {
  multiple: true
  modelValue?: Option[] | undefined
}

defineProps<
  {
    options: Option[]
    id?: string
    label?: string
  } & (SingleSelectListboxProps | MultipleSelectListboxProps) &
    ScalarFloatingOptions
>()

defineEmits<{
  (e: 'update:modelValue', v: Option): void
}>()

defineSlots<{
  /** The reference element for the listbox */
  default(props: {
    /** Whether or not the listbox is open */
    open: boolean
  }): unknown
}>()

defineOptions({ inheritAttrs: false })
const { cx } = useBindCx()

/**
 * Headless UI waits two animation frames to focus the listbox after a click.
 * Focus the mounted options immediately so Escape reaches the listbox before
 * the enclosing dialog can handle it.
 */
const focusOptions = ({ el }: VNode): void => {
  if (el instanceof HTMLElement) {
    el.focus({ preventScroll: true })
  }
}
</script>
<template>
  <Listbox
    v-slot="{ open }"
    :modelValue="modelValue"
    :multiple="multiple"
    @update:modelValue="(v) => $emit('update:modelValue', v)">
    <ListboxLabel
      v-if="label"
      class="sr-only">
      {{ label }}
    </ListboxLabel>
    <ScalarFloating
      v-bind="$props"
      :placement="placement ?? 'bottom-start'">
      <ListboxButton
        :id="id"
        as="template">
        <slot :open="open" />
      </ListboxButton>
      <template #floating="{ width }">
        <!-- Background container -->
        <div
          v-if="open"
          :style="{ width }"
          v-bind="
            cx(
              'relative flex max-h-[inherit] w-40 max-w-[inherit] rounded-xl bg-b-1 dark:bg-b-1.5 text-sm shadow-md inset-shadow-border',
            )
          ">
          <!-- Scroll container -->
          <div class="custom-scroll min-h-0 flex-1 rounded-[inherit]">
            <!-- Options list -->
            <ListboxOptions
              class="flex flex-col gap-0.75 p-0.75 -outline-offset-1"
              @vue:mounted="focusOptions">
              <ScalarListboxOption
                v-for="option in options"
                :key="option.id"
                :multiselect="multiple"
                :option="option" />
            </ListboxOptions>
          </div>
        </div>
      </template>
    </ScalarFloating>
  </Listbox>
</template>
