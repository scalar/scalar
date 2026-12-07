<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import { useTooltip } from '@/components/ScalarTooltip'

const { description } = defineProps<{ description: string }>()

defineOptions({ inheritAttrs: false })

const target = ref<HTMLElement>()
const descriptionId = useId()

useTooltip({
  content: computed(() => description),
  targetRef: target,
  delay: 200,
  // Hover on another field can change the shared tooltip while this field has focus.
  describeTarget: false,
  placement: 'top',
})
</script>
<template>
  <!-- prettier-ignore -->
  <span
    ref="target"
    v-bind="$attrs"
    :aria-describedby="descriptionId"
    class="cursor-help rounded-xs underline decoration-dotted underline-offset-3 focus-visible:outline"
    tabindex="0"
    @click="target?.focus()"><slot /></span>
  <span
    :id="descriptionId"
    hidden
    >{{ description }}</span
  >
</template>
