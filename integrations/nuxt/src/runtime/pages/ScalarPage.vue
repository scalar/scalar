<script lang="ts" setup>
import { toLanguageTag } from '@scalar/helpers/string/to-language-tag'
import { useHead, useRoute } from '#imports'

import type { Meta } from '../../types'

const route = useRoute()
const meta = route.meta as Meta

// Apply this fallback first so Unhead merges the host's document attributes over it.
useHead(
  () => ({
    htmlAttrs: {
      lang: toLanguageTag(
        (route.meta as Meta).configuration?.localization?.locale,
      ),
    },
  }),
  { tagPriority: 'high' },
)

// Ensure we have a spec
if (
  !meta.isOpenApiEnabled &&
  !meta.configuration?.url &&
  !meta.configuration?.content &&
  !meta.configuration?.spec?.url &&
  !meta.configuration?.spec?.content
) {
  throw new Error(
    'You must either provide a spec to scalar, or enable experimental openApi in the Nitro config.',
  )
}
</script>

<template>
  <ScalarApiReference :configuration="meta.configuration" />
</template>
