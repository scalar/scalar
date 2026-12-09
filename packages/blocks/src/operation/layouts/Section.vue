<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { useIntersection } from '../../shared/use-intersection'

const { hideDivider } = defineProps<{
  /** Let the embedding page control the section divider. */
  hideDivider?: boolean
}>()

const emit = defineEmits<{
  (e: 'intersecting'): void
}>()

const section = useTemplateRef<HTMLElement>('section')

useIntersection(section, () => emit('intersecting'))
</script>
<template>
  <section
    ref="section"
    class="section"
    :class="{ 'section-with-divider': !hideDivider }">
    <slot />
  </section>
</template>

<style scoped>
.section {
  position: relative;
  display: flex;
  flex-direction: column;

  max-width: var(--refs-content-max-width);
  margin: auto;

  --section-padding-block: 90px;
  padding: var(--section-padding-block) 0;

  /* Offset by header height to line up scroll position */
  scroll-margin-top: var(--refs-viewport-offset);
}
/* Navigation moves focus here for accessibility, but the section is not a control. */
.section[tabindex='-1']:focus {
  outline: none;
}
.section-with-divider:has(~ div.contents),
.section-with-divider:not(:last-of-type) {
  border-bottom: var(--scalar-border-width) solid var(--scalar-border-color);
}
.references-classic .section {
  padding: 48px 0;
  gap: 24px;
}
@container references-container (max-width: 900px) {
  .references-classic .section,
  .section {
    padding: 48px 24px;
  }
}
</style>
