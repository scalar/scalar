<script setup lang="ts">
import { ScalarMarkdown } from '@scalar/components/markdown'
import { isPlainLeftClick } from '@scalar/helpers/dom/is-plain-left-click'
import { prettyPrintJson } from '@scalar/helpers/json/pretty-print-json'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed, inject, useId } from 'vue'

import {
  type SchemaExpansionStore,
  toNodeKey,
  useSchemaExpansion,
} from '../../schema/expansion'

import type { ResolvedResponseLink } from '../helpers/get-resolved-response-links'
import { getResponseLinkTarget } from '../helpers/get-response-link-target'
import { useLocalization } from '../localization'
import { RESPONSE_LINK_NAVIGATE } from '../response-link-navigation'
import { NAVIGATION_URLS } from '../navigation-urls'

import ResponseDetailsGroup from './ResponseDetailsGroup.vue'

const {
  breadcrumb,
  document,
  expandAllSchemaProperties,
  expansion: expansionProp,
  links,
  schemaKeyboardNav,
} = defineProps<{
  breadcrumb?: string[]
  document?: OpenApiDocument
  expandAllSchemaProperties?: boolean
  expansion?: SchemaExpansionStore
  links: ResolvedResponseLink[]
  schemaKeyboardNav?: boolean
}>()

const { translate } = useLocalization()
const navigationUrls = inject(NAVIGATION_URLS, undefined)
const onResponseLinkNavigate = inject(RESPONSE_LINK_NAVIGATE, null)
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
  const urls = navigationUrls?.value
  return links.map((resolved) => {
    const { name, link } = resolved
    const target =
      urls?.size && document
        ? getResponseLinkTarget(document, resolved)
        : undefined
    const href = target ? urls?.get(target) : undefined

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

    return { name, link, target, href, metadata }
  })
})

const navigate = (event: MouseEvent, id: string): void => {
  const handleClick = onResponseLinkNavigate?.value
  if (handleClick && !event.defaultPrevented && isPlainLeftClick(event)) {
    event.preventDefault()
    handleClick(id)
  }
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
        v-for="{ name, link, target, href, metadata } in items"
        :key="name">
        <a
          v-if="target && href"
          class="text-c-1 font-code inline-block min-h-6 max-w-full rounded py-0.5 text-sm font-bold underline focus-visible:outline"
          :href
          @click="navigate($event, target)">
          {{ name }}
        </a>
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
