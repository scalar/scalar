<script setup lang="ts">
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import type { TraversedTag } from '@scalar/workspace-store/schemas/navigation'
import { computed, useId } from 'vue'

import { SectionContainer } from '@/components/Section'
import ShowMoreButton from '@/components/ShowMoreButton.vue'
import { useDocumentOutline } from '@/features/document-outline'
import { useLocalization } from '@/features/localization'

import TagSection from './TagSection.vue'

const {
  tag,
  moreThanOneTag,
  isCollapsed,
  nested = false,
  showDefaultTagHeader = false,
  showSidebar = true,
} = defineProps<{
  /** AsyncAPI has real tags named default, rather than a synthetic untagged section. */
  showDefaultTagHeader?: boolean
  tag: TraversedTag
  moreThanOneTag: boolean
  isCollapsed: boolean
  eventBus: WorkspaceEventBus | null
  /** Whether this tag sits inside a parent tag's container (drops its own padding). */
  nested?: boolean
  showSidebar?: boolean
}>()
const { translate } = useLocalization()

const headerId = useId()
const toggleDescriptionId = useId()

const moreThanOneDefaultTag = computed(
  () =>
    showDefaultTagHeader ||
    moreThanOneTag ||
    tag?.title !== 'default' ||
    tag?.description !== '',
)

const hasChildren = computed(() => (tag?.children?.length ?? 0) > 0)

/**
 * A lone top-level tag never collapses, because the whole reference would disappear with it.
 * A nested tag always has its parent as context, so it respects the collapsed state even
 * when it has no sibling tags.
 */
const respectsCollapse = computed(() => moreThanOneTag || nested)

const sectionCollapsed = computed(() => isCollapsed && respectsCollapse.value)

// Without a sidebar the same control stays available in both states.
const showSectionToggle = computed(
  () =>
    respectsCollapse.value &&
    hasChildren.value &&
    (sectionCollapsed.value || !showSidebar),
)

/** Nested sections remain transparent so only first-level tags establish a surface. */
const hasCollapsedSurface = computed(
  () => sectionCollapsed.value && hasChildren.value && !nested,
)

defineSlots<{
  default?: () => unknown
  actions?: () => unknown
}>()

const { level: headingLevel } = useDocumentOutline('tag')
</script>

<template>
  <SectionContainer
    :aria-labelledby="headerId"
    class="tag-section-container"
    :class="{
      'tag-section-collapsed': hasCollapsedSurface,
      'tag-section-nested': nested,
    }"
    role="region">
    <TagSection
      v-if="moreThanOneDefaultTag"
      :eventBus="eventBus"
      :headerId="headerId"
      :headingLevel
      :isCollapsed="isCollapsed"
      :tag="tag">
      <template
        v-if="$slots.actions"
        #actions>
        <slot name="actions" />
      </template>
    </TagSection>
    <template v-if="showSectionToggle">
      <ShowMoreButton
        :id="moreThanOneDefaultTag ? undefined : tag.id"
        :aria-describedby="toggleDescriptionId"
        :aria-expanded="!sectionCollapsed"
        :expanded="!sectionCollapsed"
        @click="
          () =>
            eventBus?.emit('toggle:nav-item', {
              id: tag.id,
              open: sectionCollapsed,
            })
        " />
      <span
        :id="toggleDescriptionId"
        hidden>
        {{
          sectionCollapsed
            ? translate('navigation.showAllEndpoints', { name: tag.title })
            : tag.title
        }}
      </span>
    </template>

    <div
      v-if="!sectionCollapsed"
      class="contents divide-y">
      <slot />
    </div>
  </SectionContainer>
</template>

<style scoped>
.section-container {
  border-top: var(--scalar-border-width) solid var(--scalar-border-color);
}
/*
 * A tag nested inside another tag's container would otherwise inherit a second
 * layer of horizontal padding. Dropping it keeps every section flush left
 * regardless of how deep the tag hierarchy goes.
 */
.tag-section-container.tag-section-nested {
  padding-inline: 0;
}
.section-container.tag-section-collapsed {
  background-color: color-mix(in srgb, var(--scalar-background-2), transparent);
}
</style>
