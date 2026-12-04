<script lang="ts">
/**
 * Scalar Popover component
 *
 * A floating panel that appears when a trigger element is clicked.
 * Built on HeadlessUI Popover with Floating UI positioning.
 *
 * @example
 * <ScalarPopover>
 *   <button>Open</button>
 *   <template #popover="{ close }">Popover content</template>
 * </ScalarPopover>
 */
export default {}
</script>
<script setup lang="ts">
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'
import { useBindCx } from '@scalar/use-hooks/useBindCx'
import { nextTick, ref, watch } from 'vue'

import { ScalarFloating, type ScalarFloatingOptions } from '../ScalarFloating'
import {
  handlePopoverEscape,
  handlePopoverPanelKeydown,
} from './handle-popover-escape'
import {
  focusButtonBeforeOpening,
  focusFirstInShadowRoot,
} from './popover-focus'
import type { Slots } from './types'

const { focus } = defineProps<
  {
    /** Automatically focus the popover panel when it opens */
    focus?: boolean
  } & ScalarFloatingOptions
>()

defineSlots<Slots>()

defineOptions({ inheritAttrs: false })
const { cx } = useBindCx()

const panelRef = ref<InstanceType<typeof PopoverPanel> | null>(null)

watch(
  () => panelRef.value?.$el,
  async (panel) => {
    if (!focus || !(panel instanceof HTMLElement)) {
      return
    }
    // Headless UI moves focus in the same flush, so wait for all of it to finish
    await nextTick()
    focusFirstInShadowRoot(panel)
  },
)
</script>
<template>
  <Popover
    v-slot="{ open, close }"
    as="template">
    <ScalarFloating v-bind="$props">
      <PopoverButton
        as="template"
        @click="focusButtonBeforeOpening($event, open)"
        @keydown="handlePopoverEscape($event, open, close)">
        <slot :open="open" />
      </PopoverButton>
      <template #floating="{ width, height }">
        <PopoverPanel
          ref="panelRef"
          :focus="focus"
          :style="{ width, height }"
          v-bind="{
            ...cx(
              'relative flex flex-col rounded-xl bg-b-1 dark:bg-b-1.5 p-0.75 shadow-md inset-shadow-border',
            ),
            onKeydown: (event: KeyboardEvent) =>
              handlePopoverPanelKeydown(event, open, close, $attrs.onKeydown),
          }">
          <slot
            :close="() => close()"
            name="popover"
            :open="open" />
        </PopoverPanel>
      </template>
    </ScalarFloating>
  </Popover>
</template>
