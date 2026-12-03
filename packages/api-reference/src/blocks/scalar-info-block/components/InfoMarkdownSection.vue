<script setup lang="ts">
import { ScalarMarkdown } from '@scalar/components/markdown'
import type { Node } from '@scalar/markdown'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { useTemplateRef } from 'vue'

import { useIntersection } from '@/hooks/use-intersection'

const { eventBus, id } = defineProps<{
  id?: string
  content: string
  headingLinks?: ReadonlyMap<string, string>
  transformHeading: (node: Node) => Node
  eventBus: WorkspaceEventBus | null
}>()

const element = useTemplateRef<HTMLElement>('element')

useIntersection(element, () =>
  id ? eventBus?.emit('intersecting:nav-item', { id }) : undefined,
)
</script>

<template>
  <div
    :id
    ref="element"
    class="introduction-description-heading scroll-mt-16">
    <ScalarMarkdown
      :headingLinks
      :transform="transformHeading"
      transformType="heading"
      :value="content"
      withImages />
  </div>
</template>
