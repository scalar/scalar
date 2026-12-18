<script setup lang="ts">
const {
  anchorId,
  legacyAnchorId,
  legacyAliasOnly,
  alternateAnchorId,
  fragmentTarget,
} = defineProps<{
  anchorId: string
  fragmentTarget?: boolean
  legacyAnchorId?: string
  legacyAliasOnly?: boolean
  alternateAnchorId?: string
}>()
</script>

<template>
  <!-- `tabindex="-1"`: focusable programmatically but out of the tab order,
       so a deep link can move focus to its target instead of leaving keyboard
       and screen-reader users at the top of the document -->
  <div
    :id="anchorId"
    class="static scroll-mt-24"
    :data-scalar-schema-alternate-anchor="alternateAnchorId"
    :data-scalar-schema-field-target="fragmentTarget ? '' : undefined"
    tabindex="-1">
    <div
      v-if="legacyAnchorId"
      :id="legacyAliasOnly ? undefined : legacyAnchorId"
      class="scroll-mt-24"
      :data-scalar-schema-legacy-anchor="
        legacyAliasOnly ? legacyAnchorId : undefined
      "
      tabindex="-1">
      <slot />
    </div>
    <slot v-else />
    <!-- No copy button here: the row's heading renders it as its last child
         so tab order matches visual order. See CopyLinkButton.vue -->
  </div>
</template>
