<script setup lang="ts">
import type { AsyncApiInfoObject } from '@scalar/types/asyncapi/3.1'
import { getDocumentationUrl } from '@scalar/workspace-store/helpers/documentation-url'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type {
  ExternalDocumentationObject,
  InfoObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed } from 'vue'

import { LinkList } from '@/components/LinkList'
import { ExternalDocs } from '@/features/external-docs'
import {
  Contact,
  InfoLink,
  License,
  TermsOfService,
} from '@/features/info-object'

const { info, externalDocs } = defineProps<{
  info: InfoObject | AsyncApiInfoObject
  externalDocs?: ExternalDocumentationObject
}>()

/** Additional named links from the `x-scalar-links` extension (e.g. privacy policy, imprint) */
const links = computed(() => {
  const value = 'x-scalar-links' in info ? info['x-scalar-links'] : undefined

  // Guard against malformed extension values from the OpenAPI document (a string, a single object, …)
  // so we only ever render well-formed `{ name, url }` entries.
  if (!Array.isArray(value)) {
    return []
  }

  return value.filter(
    (link) => typeof link?.name === 'string' && typeof link?.url === 'string',
  )
})

/** Whether there is at least one link to show, so we do not render an empty list */
const hasLinks = computed(() =>
  Boolean(
    externalDocs ||
    info.contact ||
    info.license ||
    info.termsOfService ||
    links.value.length,
  ),
)
</script>

<template>
  <LinkList v-if="hasLinks">
    <ExternalDocs
      v-if="externalDocs"
      :value="externalDocs" />
    <Contact
      v-if="info.contact"
      :value="info.contact" />
    <License
      v-if="info.license"
      :value="getResolvedRef(info.license)" />
    <TermsOfService
      v-if="info.termsOfService"
      :value="getDocumentationUrl(info.termsOfService, info)" />
    <InfoLink
      v-for="link in links"
      :key="link.url"
      :name="link.name"
      :url="link.url" />
  </LinkList>
</template>
