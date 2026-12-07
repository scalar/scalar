<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import { useTooltip } from '@/components/ScalarTooltip'

const { description } = defineProps<{
  /** Plain text to show when the property name is inspected. */
  description: string
}>()

defineSlots<{
  /** The property name, including any code delimiters. */
  default: () => unknown
}>()

defineOptions({ inheritAttrs: false })

const target = ref<HTMLButtonElement>()
const descriptionId = useId()

const showTooltip = useTooltip({
  content: computed(() => description),
  targetRef: target,
  delay: 200,
  // Hover on another field can change the shared tooltip while this field has focus.
  describeTarget: false,
  placement: 'top',
})

const showDescription = (): void => {
  target.value?.focus()
  showTooltip()
}
</script>
<template>
  <button
    ref="target"
    v-bind="$attrs"
    :aria-describedby="descriptionId"
    class="inline cursor-help rounded-xs border-0 bg-transparent p-0 text-left underline decoration-dotted underline-offset-3 select-text [font:inherit] focus-visible:outline"
    type="button"
    @click="showDescription">
    <slot />
  </button>
  <span
    :id="descriptionId"
    hidden
    >{{ description }}</span
  >
</template>
