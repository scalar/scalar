<script lang="ts">
/**
 * Scalar Combobox Popover component
 *
 * Wraps combobox content in a floating popover panel.
 * Handles open/close behavior and keyboard interactions.
 *
 * @example
 * <ScalarComboboxPopover>
 *   <button>Toggle</button>
 *   <template #popover="{ close }">Content</template>
 * </ScalarComboboxPopover>
 */
export default {}
</script>

<script setup lang="ts">
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'
import { useBindCx } from '@scalar/use-hooks/useBindCx'
import { ref } from 'vue'

import { ScalarFloating, type ScalarFloatingOptions } from '../ScalarFloating'
import type { ScalarPopoverSlots } from '../ScalarPopover'
import {
  handlePopoverEscape,
  handlePopoverPanelKeydown,
} from '../ScalarPopover/handle-popover-escape'
import { focusButtonBeforeOpening } from '../ScalarPopover/popover-focus'

defineProps<ScalarFloatingOptions>()

defineSlots<ScalarPopoverSlots>()

defineOptions({ inheritAttrs: false })
const { cx } = useBindCx()

/** Expose the popover button so we can close the popup */
const popoverButtonRef = ref<typeof PopoverButton | null>(null)

/** Open the popover if the up or down arrows are pressed, and close it on Escape */
const handleButtonKeydown = (
  e: KeyboardEvent,
  open: boolean,
  close: () => void,
): void => {
  handlePopoverEscape(e, open, close)

  if (!['ArrowUp', 'ArrowDown'].includes(e.key)) {
    return
  }
  e.preventDefault()
  e.target?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
}

defineExpose({ popoverButtonRef })
</script>
<template>
  <Popover
    v-slot="{ open, close }"
    as="template">
    <ScalarFloating v-bind="$props">
      <PopoverButton
        ref="popoverButtonRef"
        as="template"
        @click="focusButtonBeforeOpening($event, open)"
        @keydown="handleButtonKeydown($event, open, close)">
        <slot :open />
      </PopoverButton>
      <template
        v-if="open"
        #floating="{ width }">
        <PopoverPanel
          :style="{ width }"
          v-bind="{
            ...cx(
              'relative flex flex-col max-h-[inherit] w-40 rounded-xl bg-b-1 dark:bg-b-1.5 text-sm shadow-md inset-shadow-border',
            ),
            onKeydown: (event: KeyboardEvent) =>
              handlePopoverPanelKeydown(event, open, close, $attrs.onKeydown),
          }">
          <slot
            :close
            name="popover"
            :open />
        </PopoverPanel>
      </template>
    </ScalarFloating>
  </Popover>
</template>
