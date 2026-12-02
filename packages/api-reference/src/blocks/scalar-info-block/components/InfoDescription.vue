<script setup lang="ts">
import { slugger } from '@scalar/helpers/string/slugger'
import {
  getHeadings,
  isHeading,
  splitContent,
  textFromNode,
  type Node,
} from '@scalar/markdown'
import type { Heading } from '@scalar/types/legacy'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { computed } from 'vue'

import InfoMarkdownSection from './InfoMarkdownSection.vue'

const { description, headingSlugGenerator } = defineProps<{
  eventBus: WorkspaceEventBus | null
  headingSlugGenerator: (heading: Heading) => string
  /** Markdown document */
  description?: string
}>()

/**
 * Descriptions, but split into multiple sections.
 * We need this to wrap the headings in IntersectionObserver components.
 */
const formattedDescription = computed(() => {
  const headingLinks = new Map<string, string>()
  const { slug } = slugger()

  const sections = splitContent(description ?? '').map((markdown) => {
    const [heading, ...nestedHeadings] = getHeadings(markdown)
    if (!heading) {
      return { id: undefined, content: markdown }
    }

    const headingSlug = slug(heading.value)
    const id = headingSlugGenerator({ ...heading, slug: headingSlug })
    headingLinks.set(headingSlug, id)

    // A section can also contain multiple headings inside a blockquote or list.
    for (const nestedHeading of nestedHeadings) {
      const nestedSlug = slugger().slug(nestedHeading.value)
      if (!headingLinks.has(nestedSlug)) {
        headingLinks.set(
          nestedSlug,
          headingSlugGenerator({ ...nestedHeading, slug: nestedSlug }),
        )
      }
    }

    return { id, content: markdown }
  })

  return { sections, headingLinks }
})

/** Add ids to all headings */
const transformHeading = (node: Node) => {
  if (!isHeading(node)) {
    return node
  }

  const { slug } = slugger()

  const value = textFromNode(node)

  node.data = {
    hProperties: {
      id: headingSlugGenerator({
        depth: node.depth,
        value,
        slug: slug(value),
      }),
    },
  }

  return node
}
</script>

<template>
  <div
    v-if="description"
    class="introduction-description mt-6 flex flex-col">
    <InfoMarkdownSection
      v-for="section in formattedDescription.sections"
      :id="section.id"
      :key="section.id"
      :content="section.content"
      :eventBus="eventBus"
      :headingLinks="formattedDescription.headingLinks"
      :transformHeading="transformHeading" />
  </div>
</template>

<style scoped>
.references-classic .introduction-description :deep(img) {
  max-width: 720px;
}
</style>
