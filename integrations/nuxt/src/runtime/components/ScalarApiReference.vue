<script lang="ts" setup>
// Nuxt hoists layer declarations from nested CSS imports, which can put the default palette above selected themes.
import '@scalar/api-client/style.css'
import '@scalar/api-reference/style.css'

import {
  ApiReference,
  getRenderedLanguages,
  loadLocale,
  preloadGrammars,
} from '@scalar/api-reference'
import type {
  ApiReferenceConfiguration,
  ApiReferencePlugin,
} from '@scalar/types/api-reference'
import { useColorMode } from '@scalar/use-hooks/useColorMode'
import {
  useAsyncData,
  useFetch,
  useHead,
  useRequestURL,
  useRoute,
  useSeoMeta,
  useState,
} from '#imports'
import { onMounted, ref, watch } from 'vue'

import type { Configuration } from '../../types'

import nuxtTheme from './nuxt-theme.css?inline'

const props = defineProps<{
  configuration: Configuration
}>()

const isDark = ref(props.configuration.darkMode)
const forcedMode = props.configuration.forceDarkModeState

const { colorMode } = useColorMode({
  initialColorMode: props.configuration.darkMode ? 'dark' : 'light',
  overrideColorMode: props.configuration.forceDarkModeState,
})

const content = props.configuration.spec?.content ?? props.configuration.content
const url = props.configuration.spec?.url ?? props.configuration.url

// Get the route to check if OpenAPI is enabled
const currentRoute = useRoute()
const meta = currentRoute.meta as { isOpenApiEnabled?: boolean }

// Grab spec if we can.
// The state key is namespaced by the route name so that each configuration keeps
// its own document. With a shared key, navigating between multiple Scalar routes
// would reuse the first document instead of fetching each one.
const document = useState<string | null>(
  `scalar-document:${String(currentRoute.name)}`,
  () => null,
)

// If the document is not set, we need to fetch it
if (!document.value) {
  // If the content is a function, we need to call it
  if (typeof content === 'function') {
    document.value = content()
  }
  // Otherwise its a string
  else if (content) {
    document.value =
      typeof content === 'string' ? content : JSON.stringify(content)
  }
  // Fetch the url
  else if (url) {
    try {
      const response = await useFetch<string>(url, { responseType: 'text' })
      document.value = response.data.value || null
    } catch (error) {
      console.error('Failed to fetch spec from URL:', error)
    }
  }
  // Or grab from nitro
  else if (meta.isOpenApiEnabled) {
    try {
      // Use useAsyncData for proper server-to-client data flow
      const { data } = await useAsyncData(
        `scalar-openapi-spec:${String(currentRoute.name)}`,
        async () => {
          const response = await $fetch<string>('/_openapi.json', {
            responseType: 'text',
          })
          return response
        },
      )
      document.value = data.value || null
    } catch (error) {
      console.error('Failed to fetch OpenAPI spec from /_openapi.json:', error)
    }
  }
}

// Check for empty spec
if (!document.value) {
  throw new Error(
    'You must provide a document for Scalar API References. Either provide a spec URL/content, or enable experimental openAPI in the Nitro config.',
  )
}

// Load up the metadata
if (props.configuration?.metaData) {
  useSeoMeta(props.configuration.metaData)
}

useHead({
  script: [
    {
      // Inject dark / light detection that runs before loading Nuxt to avoid flicker
      // This is a bit of a hack inspired by @nuxtjs/color-mode, but it works
      id: 'scalar-color-mode-script',
      tagPosition: 'bodyClose',
      innerHTML: `((isDark, forced) => {
        try {
          const stored = window.localStorage.getItem('colorMode');
          const useDark = forced === 'dark' || !forced && (stored === 'dark' || !stored && isDark);
          window.document.body.classList.add(useDark ? 'dark-mode' : 'light-mode');
        } catch {}
      })(${isDark.value}, ${JSON.stringify(forcedMode)});`
        .replace(/[\n\r]/g, '')
        .replace(/ +/g, ' '),
    },
  ],
})

watch(colorMode, () => {
  isDark.value = colorMode.value === 'dark'
})

onMounted(() => {
  // Adjust the color mode toggle switch
  isDark.value = window.document.body.classList.contains('dark-mode')
  // Remove scalar-color-mode-script
  window.document.getElementById('scalar-color-mode-script')?.remove()
})

// Add baseServerURL and _integration
const { origin } = useRequestURL()

const route = useRoute()

const nuxtThemePlugin: ApiReferencePlugin = () => ({
  name: '@scalar/nuxt/theme',
  extensions: [],
  themes: [{ slug: 'nuxt', name: 'Nuxt', theme: nuxtTheme }],
})

const config: Partial<ApiReferenceConfiguration> = {
  baseServerURL: origin,
  _integration: 'nuxt',
  layout: 'modern',
  ...props.configuration,
  theme: props.configuration.theme ?? 'nuxt',
  plugins: [nuxtThemePlugin, ...(props.configuration.plugins ?? [])],
  // Match the workspace-store name/slug to the route name
  slug: route.name as string,
  // Set the fetched spec to the config content to prevent ApiReferenceLayout from fetching it again on the client side
  content: document.value,
}

// Built-in locales other than English and syntax highlighting grammars load on demand. Nuxt suspends
// this async setup both while server rendering and before hydrating, so waiting here keeps the server
// markup translated and lets the browser hydrate it without rendering the English fallback first.
//
// Hydration also patches `v-html`, so a code block whose grammar has not loaded yet would replace the
// server's highlighted code with plain text until the grammar arrives. The server markup says which
// grammars it used, so the browser loads exactly those first. On the server there is no markup yet,
// and the code blocks wait for their own grammars. (This reads `window.document`, because `document`
// in this component is the OpenAPI document.)
const renderedLanguages =
  typeof window === 'undefined'
    ? []
    : [...window.document.querySelectorAll('.scalar-api-reference')].flatMap(
        (element) => getRenderedLanguages(element),
      )

await Promise.all([
  loadLocale(config.localization?.locale),
  preloadGrammars(renderedLanguages),
])
</script>

<template>
  <ApiReference :configuration="config" />
</template>
