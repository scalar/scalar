<script setup lang="ts">
import { isPlainLeftClick } from '@scalar/helpers/dom/is-plain-left-click'
import { getHttpMethodInfo } from '@scalar/helpers/http/http-info'
import { ScalarIconWebhooksLogo } from '@scalar/icons'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import type {
  TraversedEntry,
  TraversedOperation,
  TraversedWebhook,
} from '@scalar/workspace-store/schemas/navigation'
import { computed } from 'vue'

import { HttpMethod } from '@/components/HttpMethod'
import { SectionHeaderTag } from '@/components/Section'
import { useDocumentOutline } from '@/features/document-outline'
import { getNavigationAnchorHref } from '@/helpers/get-navigation-anchor-href'

const {
  operation,
  eventBus,
  navigationHref = getNavigationAnchorHref,
} = defineProps<{
  operation: TraversedOperation | TraversedWebhook
  isCollapsed?: boolean
  eventBus: WorkspaceEventBus | null
  navigationHref?: (id: string) => string
}>()

const pathOrTitle = computed(() => {
  if ('path' in operation) {
    return operation.path
  }

  return operation.title
})

const isWebhook = (
  _operation: TraversedEntry,
): _operation is TraversedWebhook => _operation.type === 'webhook'

const { level: headingLevel } = useDocumentOutline('operation')

const navigate = (event: MouseEvent): void => {
  if (!eventBus || !isPlainLeftClick(event)) {
    return
  }
  event.preventDefault()
  eventBus.emit('scroll-to:nav-item', { id: operation.id })
}
</script>

<template>
  <li
    :key="operation.id"
    class="contents">
    <!-- If collapsed add hidden headers so they show up for screen readers -->
    <SectionHeaderTag
      v-if="isCollapsed"
      class="sr-only"
      :level="headingLevel">
      {{ operation.title }} (Hidden)
    </SectionHeaderTag>
    <a
      class="endpoint"
      :href="navigationHref(operation.id)"
      @click="navigate">
      <HttpMethod
        class="endpoint-method items-center justify-end gap-2"
        :method="operation.method">
        <ScalarIconWebhooksLogo
          v-if="isWebhook(operation)"
          class="size-3.5"
          :style="{
            color: getHttpMethodInfo(operation.method).colorVar,
          }" />
      </HttpMethod>
      <!-- Keeps the method and the path two words in the text of the page. A flex row does not draw it. -->
      {{ ' ' }}
      <span
        class="endpoint-path"
        :class="{ deprecated: operation.isDeprecated }">
        {{ pathOrTitle }}
      </span>
    </a>
  </li>
</template>

<style scoped>
.endpoint {
  display: flex;
  align-items: center;
  min-height: 24px;
  white-space: nowrap;
  cursor: pointer;
  text-decoration: none;
}
.endpoint:hover .endpoint-path,
.endpoint:focus-visible .endpoint-path {
  text-decoration: underline;
}
.endpoint .post,
.endpoint .get,
.endpoint .delete,
.endpoint .put {
  white-space: nowrap;
}

.endpoint-method,
.endpoint-path {
  color: var(--scalar-color-1);
  min-width: 62px;
  display: inline-flex;
  line-height: 1.55;
  font-family: var(--scalar-font-code);
  font-size: var(--scalar-small);
  cursor: pointer;
}

.endpoint-method {
  text-align: right;
}

.endpoint-path {
  margin-left: 12px;
  text-transform: initial;
}

.deprecated {
  text-decoration: line-through;
}
</style>
