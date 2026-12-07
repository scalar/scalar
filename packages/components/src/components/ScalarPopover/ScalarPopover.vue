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
import { useEventListener } from '@vueuse/core'
import {
  type ComponentPublicInstance,
  computed,
  nextTick,
  shallowRef,
  watch,
} from 'vue'

import { ScalarFloating, type ScalarFloatingOptions } from '../ScalarFloating'
import {
  handlePopoverEscape,
  handlePopoverPanelKeydown,
} from './handle-popover-escape'
import { focusButtonBeforeOpening, focusFirstInPanel } from './popover-focus'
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

const openPanel = shallowRef<{
  component: ComponentPublicInstance
  close: (target: HTMLElement) => void
} | null>(null)

const setOpenPanel = (
  component: Element | ComponentPublicInstance | null,
  open: boolean,
  close: (target: HTMLElement) => void,
): void => {
  openPanel.value =
    open && component && '$el' in component ? { component, close } : null
}

const panelWithFocus = computed<HTMLElement | null>(() => {
  if (!focus || !openPanel.value) {
    return null
  }
  const element: unknown = openPanel.value.component.$el
  return element instanceof HTMLElement ? element : null
})

// Headless UI compares against document.activeElement and can focus every control
// in a shadow root. Handle initial focus once the open panel is in the DOM.
watch(
  panelWithFocus,
  (panel) => {
    if (panel) {
      focusFirstInPanel(panel)
    }
  },
  { flush: 'post' },
)

// Close on focusout as Headless UI does when its autofocus behavior is enabled.
useEventListener(panelWithFocus, 'focusout', async (event) => {
  const panel = panelWithFocus.value
  const target = event.relatedTarget
  if (!panel || !(target instanceof HTMLElement) || panel.contains(target)) {
    return
  }

  // Let the browser finish moving focus before close restores it to the destination.
  await nextTick()
  if (panelWithFocus.value === panel) {
    openPanel.value?.close(target)
  }
})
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
          :ref="(panel) => setOpenPanel(panel, open, close)"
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
