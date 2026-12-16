<script setup lang="ts">
import { ScalarMarkdown } from '@scalar/components/markdown'
import { prettyPrintJson } from '@scalar/helpers/json/pretty-print-json'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed, useId } from 'vue'

import {
  type SchemaExpansionStore,
  toNodeKey,
  useSchemaExpansion,
} from '../../schema/expansion'

import type { ResolvedResponseLink } from '../helpers/get-resolved-response-links'
import { getResponseLinkTarget } from '../helpers/get-response-link-target'
import { useLocalization } from '../localization'

import ResponseDetailsGroup from './ResponseDetailsGroup.vue'

const {
  breadcrumb,
  document,
  eventBus,
  expandAllSchemaProperties,
  expansion: expansionProp,
  links,
  schemaKeyboardNav,
} = defineProps<{
  breadcrumb?: string[]
  document?: OpenApiDocument
  eventBus: WorkspaceEventBus | null
  expandAllSchemaProperties?: boolean
  expansion?: SchemaExpansionStore
  links: ResolvedResponseLink[]
  schemaKeyboardNav?: boolean
}>()

const { translate } = useLocalization()
const expansion = expansionProp ?? useSchemaExpansion()
const anonymousKey = useId()
const nodeKey = computed(() =>
  toNodeKey([...(breadcrumb ?? [anonymousKey]), '~response-links']),
)
const isOpen = computed(() =>
  expansion.isExpanded(nodeKey.value, {
    defaultOpen: !!expandAllSchemaProperties,
  }),
)

const formatValue = (value: unknown): string =>
  value !== null && typeof value === 'object'
    ? prettyPrintJson(value)
    : String(value)

const items = computed(() => {
  return links.map((resolved) => {
    const { name, link } = resolved
    const target =
      eventBus && document
        ? getResponseLinkTarget(document, resolved)
        : undefined

    const metadata = Object.entries(link.parameters ?? {}).map(
      ([label, value]) => ({
        label,
        value: formatValue(value),
        isParameter: true,
      }),
    )
    if (link.requestBody !== undefined) {
      metadata.push({
        label: translate('operation.requestBody'),
        value: formatValue(link.requestBody),
        isParameter: false,
      })
    }
    if (link.server) {
      metadata.push({
        label: translate('server.label'),
        value: link.server.url,
        isParameter: false,
      })
    }

    return { name, link, target, metadata }
  })
})

const navigate = (id: string): void => {
  eventBus?.emit('scroll-to:nav-item', { id })
}
</script>

<template>
  <ResponseDetailsGroup
    v-slot="{ labelId }"
    :label="translate('response.links')"
    :open="isOpen"
    :schemaKeyboardNav="schemaKeyboardNav"
    @update:open="expansion.setExpanded(nodeKey, $event)">
    <ul
      :aria-labelledby="labelId"
      class="m-0 min-w-0 list-none space-y-2 p-0 [overflow-wrap:anywhere]"
      role="list">
      <li
        v-for="{ name, link, target, metadata } in items"
        :key="name">
        <button
          v-if="target"
          class="text-c-1 font-code inline-block min-h-6 max-w-full rounded py-0.5 text-start text-sm font-bold underline focus-visible:outline"
          type="button"
          @click="navigate(target)">
          {{ name }}
        </button>
        <template v-else>
          <span class="text-c-1 font-code text-sm font-bold">{{ name }}</span>
          <p
            v-if="link.operationRef || link.operationId"
            class="text-c-2">
            <code class="font-code text-xs">{{
              link.operationRef || link.operationId
            }}</code>
          </p>
        </template>
        <div
          v-if="link.description"
          class="text-c-2 text-[length:var(--scalar-small)] leading-[1.4]">
          <ScalarMarkdown :value="link.description" />
        </div>
        <dl
          v-if="metadata.length"
          class="text-c-2"
          :class="{ 'mt-2': link.description }">
          <div
            v-for="({ label, value, isParameter }, index) in metadata"
            :key="index"
            class="flex flex-wrap items-baseline gap-x-2">
            <dt
              :class="
                isParameter
                  ? 'text-c-1 font-code text-sm font-bold'
                  : 'font-medium'
              ">
              {{ label }}
            </dt>
            <dd class="min-w-0">
              <code class="font-code text-xs whitespace-pre-wrap">{{
                value
              }}</code>
            </dd>
          </div>
        </dl>
      </li>
    </ul>
  </ResponseDetailsGroup>
</template>
