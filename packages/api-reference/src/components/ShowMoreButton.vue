<script setup lang="ts">
import { ScalarIconCaretDown } from '@scalar/icons'

import { useLocalization } from '@/features/localization'

const { expanded = false } = defineProps<{ expanded?: boolean }>()

const { translate } = useLocalization()
</script>

<template>
  <button
    class="show-more"
    type="button">
    {{ translate(expanded ? 'actions.showLess' : 'actions.showMore') }}
    <ScalarIconCaretDown
      class="text-c-2 mt-0.25 size-3"
      :class="{ 'rotate-180': expanded }"
      weight="bold" />
  </button>
</template>

<style scoped>
.show-more {
  appearance: none;
  border: none;
  border: var(--scalar-border-width) solid var(--scalar-border-color);
  margin: auto;
  padding: 8px 12px 8px 16px;
  border-radius: var(--scalar-radius-full);
  color: var(--scalar-color-1);
  font-weight: var(--scalar-semibold);
  font-size: var(--scalar-small);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  gap: 6px;
  top: -48px;
}

.show-more:hover {
  background: var(--scalar-background-2);
  cursor: pointer;
}

.show-more:active {
  box-shadow: 0 0 0 1px var(--scalar-border-color);
}

@container references-container (max-width: 900px) {
  .show-more {
    top: -24px;
  }

  .show-more[aria-expanded='true'] {
    /* Keep the button above the divider at the end of the expanded summary. */
    top: -40px;
  }
}
</style>
