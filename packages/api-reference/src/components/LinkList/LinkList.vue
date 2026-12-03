<script setup lang="ts">
defineOptions({ name: 'LinkList' })
</script>

<template>
  <div
    class="link-list custom-scroll narrow:mb-3 mb-1.5 flex h-auto min-h-8 max-w-full items-center gap-2 overflow-x-auto text-base whitespace-nowrap">
    <slot />
  </div>
</template>

<style scoped>
/* CSS wrapping keeps the server-rendered labels in place during hydration. */
.link-list {
  flex-wrap: wrap;
  justify-content: safe flex-end;
}

.link-list > :deep(*) {
  min-width: 0;
}

.link-list :deep(span) {
  overflow: hidden;
  text-overflow: ellipsis;
}

.link-list :deep(svg) {
  flex-shrink: 0;
}

/* Place a divider at the end of every item so each right-aligned row ends
   at the same edge. Extend the row by one divider and clip that divider. */
.link-list {
  max-width: none;
  margin-right: calc(-8px - var(--scalar-border-width));
  clip-path: inset(0 calc(8px + var(--scalar-border-width)) 0 0);
}

.link-list > :deep(.group:last-child) {
  padding-right: 8px;
  border-right-width: var(--scalar-border-width);
}

/* Keep the keyboard focus ring inside the links at the clipped edge. */
.link-list :deep(a:focus-visible) {
  outline-offset: -1px;
}

@container references-container (max-width: 900px) {
  .link-list {
    justify-content: flex-start;
    max-width: 100%;
    margin-right: 0;
    clip-path: none;
  }

  .link-list > :deep(.group:last-child) {
    padding-right: 0;
    border-right-width: 0;
  }
}
</style>
