<script setup lang="ts">
defineOptions({ name: 'LinkList' })
</script>

<template>
  <div
    class="link-list narrow:mb-3 mb-1.5 flex h-auto min-h-8 items-center gap-2 overflow-x-auto text-base whitespace-nowrap">
    <slot />
  </div>
</template>

<style scoped>
/* CSS wrapping keeps the server-rendered labels in place during hydration. */
.link-list {
  flex-wrap: wrap;
  /* The divider clip is on the physical right, including in RTL layouts. */
  justify-content: safe right;
  /* Extend each row by a divider so the clip removes only its trailing divider. */
  margin-right: calc(-8px - var(--scalar-border-width));
  clip-path: inset(0 calc(8px + var(--scalar-border-width)) 0 0);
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

  /* The row gap provides all the spacing once the dividers are hidden. */
  .link-list > :deep(.group > *) {
    margin-right: 0;
  }

  .link-list > :deep(.group:last-child) {
    padding-right: 0;
    border-right-width: 0;
  }
}
</style>
