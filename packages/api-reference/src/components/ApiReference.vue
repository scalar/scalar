<script lang="ts">
/* global PACKAGE_VERSION */
// Injected by Vite at build time (see vite.config.ts and vite.standalone.config.ts).
// Read via process.env so the constant is replaced inline without pulling package.json
// into the TypeScript program — that would expand rootDir and emit declarations under dist/src/.
const version = PACKAGE_VERSION

if (version && typeof window !== 'undefined') {
  console.info(`@scalar/api-reference@${version}`)
}

/**
 * Numbers the localhost shell's side panels, so every reference on a page gets its own panel id.
 * A plain counter rather than `useId()`: that would take an id from the shared sequence on every
 * host, and shift the ids of everything rendered after the reference.
 */
let shellPanelCount = 0
const createShellPanelId = (): string => {
  shellPanelCount += 1
  return `scalar-shell-panel-${shellPanelCount}`
}
</script>

<script setup lang="ts">
import { provideUseId } from '@headlessui/vue'
import { OpenApiClientButton } from '@scalar/api-client/blocks/operation-block'
import { useLazyApiClient } from '@scalar/api-client/modal/use-lazy-api-client'
import { initializeWorkspaceEventHandlers } from '@scalar/api-client/v2/workspace-events'
import { useSchemaExpansion } from '@scalar/blocks/schema/expansion'
import {
  ScalarColorModeToggleButton,
  ScalarColorModeToggleIcon,
} from '@scalar/components/color-mode-toggle'
import { addScalarClassesToHeadless } from '@scalar/components/helpers'
import { MARKDOWN_RENDER_HOOKS } from '@scalar/components/markdown'
import {
  ScalarSidebarFooter,
  ScalarSidebarSection,
} from '@scalar/components/sidebar'
import { useProvideTeleport } from '@scalar/components/teleport'
import { escapeCssForStyleTag } from '@scalar/helpers/dom/escape-css-for-style-tag'
import { getActiveElement } from '@scalar/helpers/dom/get-active-element'
import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { toJsonCompatible } from '@scalar/helpers/object/to-json-compatible'
import { slugify } from '@scalar/helpers/string/slugify'
import { getColorModeClass } from '@scalar/helpers/theme/color-mode'
import { isLocalUrl } from '@scalar/helpers/url/is-local-url'
import { makePoweredByUrl } from '@scalar/helpers/url/make-powered-by-url'
import { apiReferenceConfigurationSchema } from '@scalar/schemas/api-reference'
import {
  createSidebarState,
  ScalarSidebar,
  scrollSidebarToTop,
  type Item,
} from '@scalar/sidebar'
import {
  getThemeStyles,
  hasObtrusiveScrollbars,
  isBuiltInThemeId,
  isReservedThemeSlug,
} from '@scalar/themes'
import {
  DEFAULT_MODELS_SECTION_LABEL,
  type AnyApiReferenceConfiguration,
  type ApiReferenceConfiguration,
  type ApiReferenceConfigurationRaw,
} from '@scalar/types/api-reference'
import { useClipboard } from '@scalar/use-hooks/useClipboard'
import { useColorMode } from '@scalar/use-hooks/useColorMode'
import { useDocumentRoot } from '@scalar/use-hooks/useDocumentRoot'
import { ScalarToasts, useToasts } from '@scalar/use-toasts'
import { coerce } from '@scalar/validation'
import { getAsyncApiServers } from '@scalar/workspace-store/channel-example'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { ASYNC_API_SCHEMA_RESOURCES } from '@scalar/workspace-store/helpers/use-async-api-schema-resources'
import { EXTERNAL_EXAMPLES } from '@scalar/workspace-store/helpers/use-external-examples'
import {
  findServerForSelectionUpdate,
  getActiveEnvironment,
  getSelectedServer,
  getServerSelectionKeys,
  getServers,
  getServerTarget,
  prepareServer,
  resolveServerUrl,
  resolveServerUrlTemplate,
} from '@scalar/workspace-store/request-example'
import type {
  TraversedEntry,
  TraversedTag,
} from '@scalar/workspace-store/schemas/navigation'
import { isPluginDocument } from '@scalar/workspace-store/schemas/plugin-document'
import {
  isAsyncApiDocument,
  isOpenApiDocument,
} from '@scalar/workspace-store/schemas/type-guards'
import { useMediaQuery, useMutationObserver, useScrollLock } from '@vueuse/core'
import {
  computed,
  defineAsyncComponent,
  getCurrentInstance,
  nextTick,
  onBeforeMount,
  onBeforeUnmount,
  onMounted,
  onServerPrefetch,
  provide,
  ref,
  useId,
  shallowRef,
  useTemplateRef,
  watch,
  type Component,
} from 'vue'

import {
  AsyncApiSidebarFilters,
  filterAsyncApiNavigation,
} from '@/blocks/scalar-asyncapi-sidebar-filters-block'
import { hasRenderableSdks } from '@/blocks/scalar-sdk-installation-instructions'
import { AgentScalarButton, OpenMCPButton } from '@/components/AgentScalar'
import ClassicHeader from '@/components/ClassicHeader.vue'
import Content from '@/components/Content/Content.vue'
import CrawlerNav from '@/components/CrawlerNav.vue'
import MobileHeader from '@/components/MobileHeader.vue'
/*
 * The one-time invitation to the API Hosting beta, mounted only by the localhost shell on this
 * machine's own addresses. It is imported directly rather than as a lazy chunk on purpose: a lazy
 * chunk shares modules with the main bundle, and the ESM build splits every shared module into a
 * chunk of its own that every page then fetches, hosted ones included. In the main bundle it is
 * inert code that hosted pages never run.
 */
import ApiHostingBetaPrompt from '@/features/api-hosting-beta/components/ApiHostingBetaPrompt.vue'
import { isLocalDevelopmentPage } from '@/features/api-hosting-beta/helpers/is-local-development-page'
import { DeveloperTools } from '@/features/developer-tools'
import {
  useShellPanel,
  type ShellPanel,
} from '@/features/developer-tools/use-shell-panel'
import {
  GENERATE_SDK_CONTEXT_SYMBOL,
  useGenerateSdk,
} from '@/features/generate-sdk'
import {
  provideLocalization,
  resolveLocalization,
  toLanguageTag,
} from '@/features/localization'
import DocumentSelector from '@/features/multiple-documents/DocumentSelector.vue'
import SearchButton from '@/features/Search/components/SearchButton.vue'
import { createClientLauncher } from '@/features/test-request-button/client-launcher'
import { buildModelsIndex } from '@/helpers/build-models-index'
import { getSystemModePreference } from '@/helpers/color-mode'
import { downloadDocument } from '@/helpers/download'
import { getDownloadFilename } from '@/helpers/get-download-filename'
import { hasDocumentChanges } from '@/helpers/has-document-changes'
import {
  parseHydrationState,
  serializeHydrationState,
} from '@/helpers/hydration-state'
import {
  getIdFromHash,
  getSchemaFieldFromUrl,
  getIdFromUrl,
  getOperationPropertyFromUrl,
  makeHrefFromId,
  makeUrlFromId,
  matchesBasePath,
  redirectUrl,
  resolveHashPrefix,
  type WebhookRedirectSource,
} from '@/helpers/id-routing'
import {
  INTRODUCTION_ENTRY_ID_SUFFIX,
  isIntroductionEntry,
} from '@/helpers/is-introduction-entry'
import {
  scrollToLazy as _scrollToLazy,
  addToPriorityQueue,
  blockIntersection,
  intersectionEnabled,
  scrollTargetId,
} from '@/helpers/lazy-bus'
import {
  loadAuthFromStorage,
  loadClientFromStorage,
} from '@/helpers/load-from-perssistance'
import { mapConfigPlugins } from '@/helpers/map-config-plugins'
import { mapConfigToWorkspaceStore } from '@/helpers/map-config-to-workspace-store'
import {
  getRestoredServerSelection,
  restoreScopedServerSelections,
} from '@/helpers/restore-scoped-server-selections'
import {
  normalizeConfigurations,
  type NormalizedConfiguration,
} from '@/helpers/normalize-configurations'
import { resolveIntersectingEntry } from '@/helpers/resolve-intersecting-entry'
import {
  CLIENT_LAUNCHER_SYMBOL,
  type ClientLoadingStatus,
  REQUEST_BAR_THEME,
  type OperationPropertyLink,
  OPERATION_PROPERTY_TARGET,
  SCHEMA_FIELD_TARGET,
  type SchemaFieldLink,
  getSchemaFieldOperationProperty,
  getSchemaFieldScrollTarget,
  SCHEMA_ANCHOR_PARAM,
  setOperationPropertyInUrl,
} from '@scalar/blocks/operation/reference'
import { safeDeepClone } from '@/helpers/safe-deep-clone'
import { toStoreDocumentTypes } from '@/helpers/to-store-document-types'
import { useDocumentEnvironment } from '@/helpers/use-document-environment'
import { AGENT_CONTEXT_SYMBOL, useAgent } from '@/hooks/use-agent'
import { useConfiguredServers } from '@/hooks/use-configured-servers'
import { useIntersection } from '@scalar/blocks/shared'
import { useRegisteredHeaderOffset } from '@/hooks/use-registered-header-offset'
import { createPluginManager, PLUGIN_MANAGER_SYMBOL } from '@/plugins'
import { persistencePlugin } from '@/plugins/persistence-plugin'

const props = defineProps<{
  /**
   * Configuration for the API reference.
   * Can be a single configuration or an array of configurations for multiple documents.
   */
  configuration?: AnyApiReferenceConfiguration
}>()

defineSlots<{
  'content-start'?(): { breadcrumb: string }
  'content-end'?(): { breadcrumb: string }
  'sidebar-start'?(): { breadcrumb: string }
  'sidebar-end'?(): { breadcrumb: string }
  'footer'?(): { breadcrumb: string }
}>()

const { copyToClipboard } = useClipboard()

/** Where to look things up by id or selector, the shadow root when the reference is embedded in one */
const documentRoot = useDocumentRoot()

/** Whether the reference is embedded in a shadow root, where the host page's body is out of reach */
const isEmbedded = isShadowRoot(documentRoot)

/**
 * Popups in an embed render into a target next to the reference, so they get its theme colors.
 * On a normal page they keep going to the body.
 *
 * The target is at the end of the template. It is the one <ScalarTeleportRoot> renders, which we
 * cannot use because it would also redirect the popups of normal pages.
 *
 * @see ScalarTeleportRoot
 */
const teleportTargetId = isEmbedded ? useProvideTeleport() : undefined

/**
 * Used to inject the environment into built packages
 *
 * Primary use case is the open-in-client button
 */
const isDevelopment = import.meta.env.DEV

/**
 * Whether scrollbars take up screen real estate.
 *
 * This defaults to `false` so the first client render matches the server (where
 * there is no DOM to measure). The real value is resolved in `onMounted` to
 * avoid a hydration mismatch on the root class.
 */
const obtrusiveScrollbars = ref(false)
onMounted(() => {
  obtrusiveScrollbars.value = hasObtrusiveScrollbars()
})

const eventBus = createWorkspaceEventBus({ debug: isDevelopment })
const isSidebarOpen = ref(false)

/**
 * Due to a bug in headless UI, we need to set an ID here that can be shared across server/client
 * TODO remove this once the bug is fixed
 *
 * @see https://github.com/tailwindlabs/headlessui/issues/2979
 */
provideUseId(() => useId())

/**
 * Which schema properties are open, for this reference only.
 *
 * Deliberately per-instance rather than module-global: `createApiReference` can
 * be called twice on one page, and two references must not share expansion.
 */
const expansion = useSchemaExpansion(scrollTargetId)
const operationPropertyTarget = shallowRef<OperationPropertyLink>()
provide(OPERATION_PROPERTY_TARGET, operationPropertyTarget)
const schemaFieldTarget = shallowRef<SchemaFieldLink>()
provide(SCHEMA_FIELD_TARGET, schemaFieldTarget)

// ---------------------------------------------------------------------------
/**
 * Configuration Handling
 *
 * We will normalize the configurations and store them in a computed property.
 * The active configuration will be associated with the active document.
 */
const configList = computed(() => normalizeConfigurations(props.configuration))

const isMultiDocument = computed(() => Object.keys(configList.value).length > 1)

/** Search for the source with a default attribute or use the first one */
const activeSlug = ref<string>(
  Object.values(configList.value).find((c) => c.default)?.slug ??
    configList.value[Object.keys(configList.value)?.[0] ?? '']?.slug ??
    '',
)

/**
 * On initial page load we need to determine if there is a valid document slug in the URL
 *
 * If there is we set the active slug to the document slug
 */
if (
  typeof window !== 'undefined' &&
  configList.value[activeSlug.value]?.config.urlRouting !== false
) {
  const url = new URL(window.location.href)

  // To handle legacy query parameter multi-document support we redirect
  // to the new path routing format
  const apiParam = url.searchParams.get('api')
  if (apiParam && configList.value[apiParam]) {
    activeSlug.value = apiParam
    const idFromUrl = getIdFromUrl(
      url,
      configList.value[apiParam].config.pathRouting?.basePath,
      apiParam,
    )
    const newUrl = makeUrlFromId(
      idFromUrl,
      configList.value[apiParam].config.pathRouting?.basePath,
      isMultiDocument.value,
      getOperationPropertyFromUrl(
        url,
        isMultiDocument.value ? undefined : apiParam,
      ),
      url.searchParams.has(SCHEMA_ANCHOR_PARAM),
    )
    if (newUrl) {
      newUrl.searchParams.delete('api')
      window.history.replaceState({}, '', newUrl.toString())
    }
  }

  /**
   * For path routing on initial load we do not know which basePath to check for
   * we need to search the configs to see if any of the base paths match the URL
   * and then use that basePath to get the initial id
   *
   * With this approach we cannot support multi-document mode with one of configs having
   * an empty basePath
   *
   * Other conflicts are possible.
   */
  const basePaths = Object.values(configList.value).map(
    (c) => c.config.pathRouting?.basePath,
  )

  const initialId = getIdFromUrl(
    url,
    basePaths.find((p) => (p ? matchesBasePath(url, p) : false)),
    isMultiDocument.value ? undefined : activeSlug.value,
  )
  const documentSlug = initialId.split('/')[0]

  if (documentSlug && configList.value[documentSlug]) {
    activeSlug.value = documentSlug
  }
}

/** Computed document options list for the selector logic */
const documentOptionList = computed(() =>
  Object.values(configList.value).map((c) => ({
    label: c.title,
    id: c.slug,
  })),
)

/**
 * AsyncAPI sidebar filters (protocol, server, and tag).
 *
 * These mirror the document picker: stacked dropdowns at the top of the sidebar
 * that narrow the visible operations. State resets whenever the active document
 * changes so a filter never leaks across documents.
 */
const selectedProtocol = ref<string>('')
const selectedServer = ref<string>('')
const selectedTag = ref<string>('')

/** The active document, narrowed to AsyncAPI (or `null` for OpenAPI documents). */
const activeAsyncApiDocument = computed(() => {
  const document = workspaceStore.workspace.activeDocument
  return isAsyncApiDocument(document) ? document : null
})

// Reset the filters when switching documents.
watch(activeSlug, () => {
  selectedProtocol.value = ''
  selectedServer.value = ''
  selectedTag.value = ''
})

/** Configuration overrides to apply to the selected document (from the localhost toolbar) */
const configurationOverrides = ref<
  Partial<Omit<ApiReferenceConfiguration, 'slug' | 'title' | ''>>
>({})

const withLocalizedConfigurationDefaults = (
  config: ApiReferenceConfiguration,
  activeConfig: Partial<ApiReferenceConfiguration> | undefined,
): ApiReferenceConfiguration => {
  const localization = resolveLocalization(config.localization)
  const configuredModelsSectionLabel =
    configurationOverrides.value.modelsSectionLabel ??
    (activeConfig?.modelsSectionLabel !== DEFAULT_MODELS_SECTION_LABEL
      ? activeConfig?.modelsSectionLabel
      : undefined)

  return {
    ...config,
    modelsSectionLabel:
      configuredModelsSectionLabel ??
      localization.translations.models.label ??
      DEFAULT_MODELS_SECTION_LABEL,
  }
}

/** Any dev toolbar modifications are merged with the active configuration */
const mergedConfig = computed<ApiReferenceConfiguration>(() => {
  const activeConfig = configList.value[activeSlug.value]?.config
  const initialConfig = Array.isArray(props.configuration)
    ? (props.configuration.find((config) => config.default) ??
      props.configuration[0])
    : props.configuration
  const merged = {
    // Provides a default set of values when the lookup fails
    ...coerce(apiReferenceConfigurationSchema, {
      // Embeddings may supply their source later; honor their storage preference from the first render.
      persistSelectedClient: initialConfig?.persistSelectedClient,
    }),
    // The active configuration based on the slug
    ...activeConfig,
    // Any overrides from the localhost toolbar
    ...configurationOverrides.value,
  }

  return withLocalizedConfigurationDefaults(merged, activeConfig)
})

const apiReferenceLocalization = provideLocalization(
  () => mergedConfig.value.localization,
)

const sidebarOptions = computed(() => ({
  ...mergedConfig.value,
  labels: {
    closeGroup: apiReferenceLocalization.translate('navigation.closeGroup'),
    httpMethod: apiReferenceLocalization.translate('common.httpMethod'),
    openGroup: apiReferenceLocalization.translate('navigation.openGroup'),
  },
}))

/** Tags the "Powered by Scalar" link with the integration, so we know where visitors come from */
const poweredByUrl = computed(() =>
  makePoweredByUrl(mergedConfig.value._integration),
)

/** Locale string for the `lang` attribute, as a valid BCP-47 language tag (`es_MX` becomes `es-MX`). */
const documentLang = computed(() =>
  toLanguageTag(apiReferenceLocalization.locale.value),
)

/** Embeds can keep navigation local without taking over the host page URL. */
const urlRouting = computed<boolean>(
  () => mergedConfig.value.urlRouting !== false,
)

/** Keep the detected host route stable while navigation changes the section hash. */
const inferredHashBasePath = ref<string>()

/** Explicit routing always takes precedence over automatic host-prefix detection. */
const basePath = computed(
  () => mergedConfig.value.pathRouting?.basePath ?? inferredHashBasePath.value,
)

/** Builds navigation URLs for the active reference routing configuration. */
const getNavigationHref = (id: string): string =>
  makeHrefFromId(id, basePath.value, isMultiDocument.value)

/**
 * Builds the href for a sidebar item so the sidebar renders real anchor tags.
 *
 * Rendering anchors (instead of buttons) lets search engines crawl the
 * navigation, and lets users open entries in a new tab.
 */
const getSidebarItemHref = (item: Item): string => getNavigationHref(item.id)

// ---------------------------------------------------------------------------
/** Navigation State Handling */

// Collects every webhook entry in a navigation subtree, so old deep links can be
// redirected from the legacy dot-dropped slug to the current one. Webhook ids are
// only known once the document is loaded, so the redirect itself runs later, in
// `changeSelectedDocument`.
const collectWebhooks = (entries: TraversedEntry[]): WebhookRedirectSource[] =>
  entries.flatMap((entry) => {
    const nested =
      'children' in entry && entry.children
        ? collectWebhooks(entry.children)
        : []
    return entry.type === 'webhook'
      ? [{ name: entry.name, method: entry.method, id: entry.id }, ...nested]
      : nested
  })

// Rewrite outdated `model/` and `models/` schema URLs to the current models
// section slug so bookmarks from before the slug changed keep resolving. Webhook
// deep links are handled separately once the document (and its navigation) loads.
if (urlRouting.value && typeof window !== 'undefined') {
  const canonical = redirectUrl(
    window.location.href,
    slugify(
      mergedConfig.value.modelsSectionLabel ?? DEFAULT_MODELS_SECTION_LABEL,
    ),
    activeSlug.value,
    isMultiDocument.value,
    basePath.value,
  )
  if (canonical) {
    window.history.replaceState({}, '', canonical.toString())
  }
}

// Front-end redirect
if (
  urlRouting.value &&
  mergedConfig.value.redirect &&
  typeof window !== 'undefined'
) {
  const newPath = mergedConfig.value.redirect(
    (mergedConfig.value.pathRouting ? window.location.pathname : '') +
      window.location.hash,
  )
  if (newPath) {
    const currentUrl = new URL(window.location.href)
    const operationProperty = getOperationPropertyFromUrl(currentUrl, undefined)
    const schemaAnchor = currentUrl.searchParams.get(SCHEMA_ANCHOR_PARAM)
    const redirected =
      operationProperty || schemaAnchor
        ? new URL(newPath, currentUrl)
        : undefined
    if (redirected) {
      setOperationPropertyInUrl(redirected, operationProperty)
      if (schemaAnchor) {
        redirected.searchParams.set(SCHEMA_ANCHOR_PARAM, schemaAnchor)
      }
    }
    window.history.replaceState({}, '', redirected ?? newPath)
  }
}

/**
 * Sets the active slug and updates the URL with the selected document slug
 *
 * If an element ID is passed in we will configure the path or hash routing
 */
function syncSlugAndUrlWithDocument(
  slug: string,
  elementId: string | undefined,
  config: ApiReferenceConfigurationRaw,
  operationProperty?: OperationPropertyLink,
  schemaAnchor = false,
) {
  // We create a new URL and go to the root element if an ID is not provided
  const url = makeUrlFromId(
    elementId || slug,
    config.pathRouting?.basePath ?? inferredHashBasePath.value,
    isMultiDocument.value,
    operationProperty,
    schemaAnchor,
  )

  if (config.urlRouting !== false && url) {
    window.history.replaceState({}, '', url.toString())
  }

  // Update the active slug
  activeSlug.value = slug
}

// ---------------------------------------------------------------------------
/** Plugin Initialization */

/**
 * Plugin injection is not reactive. All plugins must be provided at first render.
 *
 * Created before the stores so they can be given the plugins' document types. The auth accessor
 * reads the client store lazily: the reference-side Authentication panel (Content → Auth.vue)
 * persists credentials into `clientStore.auth`, so plugins must read the same store to see what the
 * user entered. Hooks only run from `notifyInit` onwards, once the client store exists.
 */
const pluginManager = createPluginManager({
  isReservedThemeSlug,
  plugins: Object.values(configList.value).flatMap(
    (c) => c.config.plugins ?? [],
  ),
  /**
   * Read-only view of the global authentication state, so plugins can read stored secrets and
   * the selected security schemes without being able to mutate them. Wraps the client store's
   * auth methods (rather than passing the store directly) to keep the setters out of the plugin API.
   *
   * The getters return a deep copy (`export` already snapshots internally, the others go through
   * `toJsonCompatible`) so plugins receive plain data rather than the store's live reactive proxies —
   * mutating what they get back can never leak into the store.
   */
  auth: {
    export: () => clientStore.auth.export(),
    getAuthSecrets: (documentName, schemeName) =>
      toJsonCompatible(
        clientStore.auth.getAuthSecrets(documentName, schemeName),
      ),
    getAuthSelectedSchemas: (payload) =>
      toJsonCompatible(clientStore.auth.getAuthSelectedSchemas(payload)),
  },
})
provide(PLUGIN_MANAGER_SYMBOL, pluginManager)
provide(MARKDOWN_RENDER_HOOKS, pluginManager.getMarkdownRenderHooks())

/** Document formats contributed by plugins, registered with both stores so they agree on every document. */
const documentTypes = toStoreDocumentTypes(pluginManager.getDocumentTypes())

// ---------------------------------------------------------------------------
/** Theme Styles */

/** Themes contributed by plugins, next to the built-in ones */
const registeredThemes = pluginManager.getThemes()

/** The theme picked in the localhost developer tools, if it differs from the configured one. */
const toolbarTheme = computed<ApiReferenceConfiguration['theme'] | undefined>(
  () => {
    const overrideTheme = configurationOverrides.value.theme
    if (!overrideTheme) {
      return undefined
    }

    const configuredTheme =
      configList.value[activeSlug.value]?.config?.theme ?? 'default'

    return overrideTheme === configuredTheme ? undefined : overrideTheme
  },
)

const activeTheme = computed(
  () => toolbarTheme.value ?? mergedConfig.value.theme,
)
const activeRegisteredTheme = computed(() =>
  registeredThemes.find(({ slug }) => slug === activeTheme.value),
)

// Integrations suppress their bundled palette when a registered theme is active.
// Built-in toolbar picks still need unlayered CSS to override those palettes.
const hasUnlayeredToolbarTheme = computed(() =>
  Boolean(toolbarTheme.value && !activeRegisteredTheme.value),
)

const themeStyle = computed(() =>
  getThemeStyles(activeTheme.value, {
    layer: hasUnlayeredToolbarTheme.value ? false : undefined,
    themes: registeredThemes,
  }),
)

/**
 * Keep the unlayered toolbar theme in its own style element before custom CSS.
 * This preserves custom CSS priority without invalidating its leading `@import` rules.
 */
const toolbarStyleContent = computed(() =>
  hasUnlayeredToolbarTheme.value ? escapeCssForStyleTag(themeStyle.value) : '',
)

/**
 * Custom CSS followed by the active theme when it is layered.
 *
 * This is rendered with `v-html` so the CSS is emitted verbatim. Interpolating
 * it as text content makes Vue HTML-escape characters like `"` into `&quot;` on
 * the server while the client keeps `"`, which both breaks the CSS and causes a
 * hydration mismatch.
 *
 * A closing `</style>` tag is neutralized first. It never appears in valid CSS,
 * but during server rendering the string lands in the HTML stream unescaped, so
 * `customCss` coming from a docs platform where readers can supply their own
 * theme would otherwise be able to close the tag and open a `<script>`.
 */
const styleContent = computed(() => {
  const customCss = mergedConfig.value.customCss ?? ''

  return escapeCssForStyleTag(
    hasUnlayeredToolbarTheme.value
      ? customCss
      : `${customCss}\n${themeStyle.value}`,
  )
})

/**
 * An unknown theme renders the default theme, so warn once per name. A typo, or a plugin URL that failed to
 * load, would otherwise go unnoticed. Only in the browser: on the server, `pluginUrls` have not loaded yet.
 */
const warnedThemes = new Set<string>()
watch(
  activeTheme,
  (theme) => {
    if (
      typeof window === 'undefined' ||
      !theme ||
      isBuiltInThemeId(theme) ||
      warnedThemes.has(theme) ||
      activeRegisteredTheme.value
    ) {
      return
    }
    warnedThemes.add(theme)
    console.warn(
      `[@scalar/api-reference] No theme is registered as "${theme}", so the default theme is used.`,
    )
  },
  { immediate: true },
)

// ---------------------------------------------------------------------------
/** Workspace Store Initialization */

/**
 * Initializes the new client workspace store.
 */
const workspaceStore = createWorkspaceStore({
  verbose: isDevelopment,
  documentTypes,
})

provide(ASYNC_API_SCHEMA_RESOURCES, () =>
  workspaceStore.asyncApiSchemaResources(),
)
provide(EXTERNAL_EXAMPLES, () => workspaceStore.externalExamples())

/**
 * We need to keep the client store separate from the workspace store
 * This is because we want the client store to be a playground where users can test out their requests without affecting the references store
 */
const clientStore = createWorkspaceStore({
  verbose: isDevelopment,
  documentTypes,
  plugins: [
    persistencePlugin({
      persistAuth: () => mergedConfig.value.persistAuth ?? false,
      persistSelectedClient: () =>
        mergedConfig.value.persistSelectedClient ?? true,
    }),
  ],
})

/** Keep the first browser render identical to the preloaded server render. */
const hydrationState = ref<string>()
const requestedSlug = activeSlug.value
const hydrationElement = getCurrentInstance()?.vnode.el
const serializedState =
  typeof Element !== 'undefined' && hydrationElement instanceof Element
    ? hydrationElement.querySelector(':scope > script[data-scalar-hydration]')
        ?.textContent
    : undefined

if (serializedState) {
  try {
    const state = parseHydrationState(serializedState)
    workspaceStore.loadWorkspace(state.reference)
    clientStore.loadWorkspace(state.client)
    activeSlug.value = state.slug
    hydrationState.value = serializedState
  } catch {
    // A damaged inline payload must not prevent the normal client load.
  }
}

useDocumentEnvironment(workspaceStore)
useDocumentEnvironment(clientStore)
// The modal edits its own document but shares downloads and the configured source transport.
clientStore.externalExamples = workspaceStore.externalExamples

useConfiguredServers({
  configurations: configList,
  sourceStore: workspaceStore,
  clientStore,
})

/** Preserve config server precedence while reading the values users edit in the client store. */
const runtimeConfig = computed<ApiReferenceConfiguration>(() => {
  const config = mergedConfig.value
  const document = clientStore.workspace.documents[activeSlug.value]
  return config.servers !== undefined && isOpenApiDocument(document)
    ? { ...config, servers: document.servers }
    : config
})

// Plugin `onInit` hooks may call `auth` synchronously, so they only run once the client store exists.
pluginManager.notifyInit(mergedConfig.value)

watch(mergedConfig, (config) => pluginManager.notifyConfigChange(config))

/** Registered themes follow the Docusaurus site mode when its bundled palette is inactive. */
const docusaurusColorMode = ref<'light' | 'dark'>()
const docusaurusRoot = computed(() =>
  typeof document !== 'undefined' &&
  mergedConfig.value._integration === 'docusaurus' &&
  activeRegisteredTheme.value
    ? document.documentElement
    : undefined,
)
const syncDocusaurusColorMode = (): void => {
  const mode = docusaurusRoot.value?.dataset.theme
  docusaurusColorMode.value =
    mode === 'light' || mode === 'dark' ? mode : undefined
}
onMounted(syncDocusaurusColorMode)
watch(docusaurusRoot, syncDocusaurusColorMode)
useMutationObserver(docusaurusRoot, syncDocusaurusColorMode, {
  attributes: true,
  attributeFilter: ['data-theme'],
})

const {
  toggleColorMode,
  isDarkMode: browserIsDarkMode,
  appliedColorMode,
} = useColorMode({
  initialColorMode: {
    true: 'dark' as const,
    false: 'light' as const,
    undefined: 'system' as const,
  }[String(mergedConfig.value.darkMode)],
  overrideColorMode: mergedConfig.value.forceDarkModeState,
  // `overrideColorMode` is only read once, so an embed also passes the forced mode here to follow
  // a configuration that changes later
  hostColorMode: () =>
    docusaurusRoot.value || isEmbedded
      ? (mergedConfig.value.forceDarkModeState ?? docusaurusColorMode.value)
      : undefined,
})

/** Browser preferences must not overwrite the server's controls before hydration finishes. */
const hydratedIsDarkMode = hydrationState.value
  ? workspaceStore.workspace['x-scalar-color-mode'] === 'dark'
  : browserIsDarkMode.value
const isDarkMode = computed(() =>
  hydrationState.value ? hydratedIsDarkMode : browserIsDarkMode.value,
)

/** The color mode class for an embed, which cannot use the one on the host page's body */
const embeddedColorModeClass = computed<string | undefined>(() =>
  isEmbedded ? getColorModeClass(appliedColorMode.value) : undefined,
)

/**
 * The bundled Docusaurus palette switches with `data-theme` on the root element, and the color
 * mode above only follows that attribute while a registered theme replaces the palette. The
 * request bars pick their method colors against the palette, so they need to hear about every
 * switch. We keep the value instead of counting changes, because Docusaurus can set the attribute
 * again without changing it.
 */
const docusaurusSiteRoot = computed(() =>
  typeof document !== 'undefined' &&
  mergedConfig.value._integration === 'docusaurus'
    ? document.documentElement
    : undefined,
)
const docusaurusSiteTheme = ref<string | undefined>(
  docusaurusSiteRoot.value?.dataset.theme,
)
useMutationObserver(
  docusaurusSiteRoot,
  () => {
    docusaurusSiteTheme.value = docusaurusSiteRoot.value?.dataset.theme
  },
  { attributes: true, attributeFilter: ['data-theme'] },
)

provide(
  REQUEST_BAR_THEME,
  computed(() => [
    appliedColorMode.value,
    styleContent.value,
    toolbarStyleContent.value,
    docusaurusSiteTheme.value ?? '',
  ]),
)

/**
 * The active document passed to the search modal. Both OpenAPI and AsyncAPI
 * documents are surfaced so the search index can include their navigation content.
 * Documents of a registered document type are not indexed yet.
 */
const activeSearchableDocument = computed(() => {
  const document = workspaceStore.workspace.activeDocument
  return isPluginDocument(document) ? undefined : document
})

/**
 * Sidebar entries contributed by plugin views (content.start / content.end).
 *
 * Each entry reuses the same id as the rendered plugin component, so the existing
 * navigation and scroll-spy logic can scroll to and highlight it. Plugins are static for
 * the lifetime of the manager, so this only needs to be resolved once.
 */
const pluginSidebarEntries = computed(() =>
  pluginManager
    .getSidebarEntries(activeSlug.value)
    .reduce<Record<'content.start' | 'content.end', TraversedEntry[]>>(
      (grouped, entry) => {
        grouped[entry.viewName].push({
          id: entry.id,
          title: entry.label,
          type: 'text',
        })
        return grouped
      },
      { 'content.start': [], 'content.end': [] },
    ),
)

/**
 * Localize the synthetic labels we generate for the sidebar (introduction, webhooks, and the models
 * section). Entries are only cloned when a label actually changes, so the common English-default case
 * does not allocate a new navigation tree on every recompute.
 */
const localizeNavigationEntries = (
  entries: TraversedEntry[],
): TraversedEntry[] => {
  const introductionTitle = apiReferenceLocalization.translate(
    'navigation.introduction',
  )
  const webhooksTitle = apiReferenceLocalization.translate(
    'navigation.webhooks',
  )
  const modelsSectionLabel =
    mergedConfig.value.modelsSectionLabel ?? DEFAULT_MODELS_SECTION_LABEL
  const messagesSectionLabel = apiReferenceLocalization.translate(
    'navigation.messages',
  )

  const localize = (list: TraversedEntry[]): TraversedEntry[] => {
    let changed = false

    const result = list.map((entry) => {
      let localized = entry

      if (isIntroductionEntry(entry) && entry.title !== introductionTitle) {
        localized = { ...entry, title: introductionTitle } as TraversedEntry
      } else if (
        entry.type === 'tag' &&
        entry.isWebhooks === true &&
        (entry.title !== webhooksTitle || entry.name !== webhooksTitle)
      ) {
        localized = {
          ...entry,
          title: webhooksTitle,
          name: webhooksTitle,
        } as TraversedEntry
      } else if (
        entry.type === 'models' &&
        (entry.title !== modelsSectionLabel ||
          entry.name !== modelsSectionLabel)
      ) {
        localized = {
          ...entry,
          title: modelsSectionLabel,
          name: modelsSectionLabel,
        } as TraversedEntry
      } else if (
        entry.type === 'asyncapi-messages' &&
        entry.title !== messagesSectionLabel
      ) {
        localized = {
          ...entry,
          title: messagesSectionLabel,
          name: messagesSectionLabel,
        }
      }

      if ('children' in entry && entry.children) {
        const localizedChildren = localize(entry.children)

        if (localizedChildren !== entry.children) {
          localized =
            localized === entry ? ({ ...entry } as TraversedEntry) : localized
          ;(localized as { children?: TraversedEntry[] }).children =
            localizedChildren
        }
      }

      if (localized !== entry) {
        changed = true
      }

      return localized
    })

    // Preserve the original reference when nothing changed to avoid downstream re-renders.
    return changed ? result : list
  }

  return localize(entries)
}

/**
 * Create top level sidebar entries for each document
 * This allows sharing a single sidebar state for across the workspace
 */
const itemsFromWorkspace = computed<TraversedEntry[]>(() => {
  return Object.entries(workspaceStore.workspace.documents).map(
    ([slug, document]) => {
      // Both OpenAPI and AsyncAPI documents carry an `x-scalar-navigation` tree.
      const children = document['x-scalar-navigation']?.children ?? []

      // Plugin views render once for the active document, so only surface their sidebar
      // entries there. `content.start` sits above the Introduction, `content.end` below.
      const childrenWithPlugins =
        slug === activeSlug.value
          ? [
              ...pluginSidebarEntries.value['content.start'],
              ...localizeNavigationEntries(children),
              ...pluginSidebarEntries.value['content.end'],
            ]
          : localizeNavigationEntries(children)

      return {
        id: slug,
        type: 'document',
        description: document.info.description,
        name: document.info.title ?? slug,
        title: document.info.title ?? slug,
        children: childrenWithPlugins,
      }
    },
  )
})

/** Initialize the sidebar */
const sidebarState = createSidebarState<TraversedEntry>(itemsFromWorkspace, {
  hooks: {},
})

/** Recursively set all children of the given items to open */
const setChildrenOpen = (items: TraversedEntry[]): void => {
  items.forEach((item) => {
    if (
      item.type === 'tag' ||
      item.type === 'models' ||
      item.type === 'asyncapi-channel' ||
      item.type === 'asyncapi-messages'
    ) {
      sidebarState.setExpanded(item.id, true)
    }
    if ('children' in item && item.children) {
      setChildrenOpen(item.children)
    }
  })
}

/** Unfiltered entries keep tag options available while a filter is active. */
const unfilteredSidebarItems = computed<TraversedEntry[]>(
  () =>
    sidebarState.items.value.find(
      (item): item is TraversedTag => item.id === activeSlug.value,
    )?.children ?? [],
)

/** We get the sub items for the sidebar based on the configuration/document slug */
const sidebarItems = computed<TraversedEntry[]>(() => {
  const config = mergedConfig.value

  if (!config) {
    return []
  }

  const rawDocItems = unfilteredSidebarItems.value

  // Apply the AsyncAPI protocol/server/tag filters to the sidebar tree. This is a no-op
  // for OpenAPI documents and when no filter is selected.
  const docItems = activeAsyncApiDocument.value
    ? filterAsyncApiNavigation(rawDocItems, activeAsyncApiDocument.value, {
        protocol: selectedProtocol.value,
        server: selectedServer.value,
        tag: selectedTag.value,
      })
    : rawDocItems

  // When the default open all tags configuration is enabled we open all the children of the document
  if (config.defaultOpenAllTags) {
    setChildrenOpen(docItems)
  }

  // When the expand all model sections configuration is enabled we open all the children of the models tag
  if (config.expandAllModelSections) {
    const models = docItems.find(
      (item): item is TraversedTag => item.type === 'models',
    )
    if (models) {
      sidebarState.setExpanded(models.id, true)
      models.children?.forEach((child) => {
        sidebarState.setExpanded(child.id, true)
      })
    }
  }

  return docItems
})

/** The tag that is opened by default when the URL does not point at a specific target */
const getFirstTag = (): TraversedEntry | undefined =>
  sidebarItems.value.find((item) => item.type === 'tag')

/**
 * The server opens the first tag by default, because it cannot see the URL fragment. The first
 * browser render has to open the same tag, or Vue replaces the server-rendered sidebar and tag
 * content. A deep link closes it again after hydration, unless it was open for another reason
 * such as `defaultOpenAllTags`.
 */
let hydratedFirstTagId: string | undefined
if (hydrationState.value && mergedConfig.value.defaultOpenFirstTag) {
  const firstTag = getFirstTag()
  if (firstTag && !sidebarState.isExpanded(firstTag.id)) {
    sidebarState.setExpanded(firstTag.id, true)
    hydratedFirstTagId = firstTag.id
  }
}

/**
 * Find the sidebar entry that represents the introduction section.
 *
 * A plugin document has no introduction, so the top of the page belongs to the document itself.
 * Falling through to the suffix would put an id in the URL that resolves to nothing.
 */
const infoSectionId = computed(
  () =>
    sidebarItems.value.find(isIntroductionEntry)?.id ??
    (isPluginDocument(workspaceStore.workspace.activeDocument)
      ? activeSlug.value
      : `${activeSlug.value}${INTRODUCTION_ENTRY_ID_SUFFIX}`),
)

/**
 * Whether to render the crawler-only navigation links.
 *
 * The list is part of the server-rendered HTML so crawlers can discover the URL of every
 * sidebar entry, including the ones inside collapsed groups that the interactive sidebar
 * keeps out of the DOM. The flag must stay `true` through the client's hydration render —
 * flipping it any earlier (for example in onBeforeMount) would make the client render a
 * different tree than the server HTML and cause a hydration mismatch. Once the app is
 * interactive the real sidebar takes over, so the list is dropped right after mount.
 */
const showCrawlerNav = ref(true)
onMounted(() => {
  showCrawlerNav.value = false
})

/** User for mobile navigation */
const breadcrumb = ref('')

const slotProps = computed(() => ({
  breadcrumb: breadcrumb.value,
}))

const setBreadcrumb = (id: string) => {
  const item = sidebarState.getEntryById(id)

  if (!item || item.type === 'document') {
    breadcrumb.value = ''
  } else {
    breadcrumb.value = item.title
  }
}

/**
 * Ancestor tags (root → section in view) for the sticky context bar. Walks up
 * the reverse-indexed navigation tree from the selected entry, keeping only tag
 * nodes that render a header of their own. Empty for top-level sections, so the
 * reserved bar stays blank until a section is actually nested — deep OpenAPI 3.2
 * `parent` hierarchies that cannot be conveyed by indentation alone.
 */
const contextChain = computed(() => {
  const selectedId = sidebarState.selectedItem.value
  if (!selectedId) {
    return []
  }

  const crumbs: { id: string; title: string }[] = []
  let node = sidebarState.getEntryById(selectedId)

  while (node) {
    if (node.type === 'tag') {
      // Legacy `x-tagGroups` wrappers only render a header of their own in the classic layout.
      // The modern layout flattens them, so a breadcrumb pointing at them there would reference
      // an invisible section.
      const rendersHeader =
        node.isTagGroup !== true || mergedConfig.value.layout === 'classic'

      if (rendersHeader) {
        crumbs.unshift({ id: node.id, title: node.title })
      }
    }
    node = node.parent
  }

  return crumbs
})

const scrollToLazyElement = (
  id: string,
  {
    focusTarget,
    operationProperty,
    schemaAnchor,
    schemaField,
  }: {
    focusTarget?: boolean
    operationProperty?: OperationPropertyLink
    schemaAnchor?: boolean
    schemaField?: SchemaFieldLink
  } = {},
): void => {
  setBreadcrumb(id)
  sidebarState.setSelected(id)
  _scrollToLazy(
    schemaField ? getSchemaFieldScrollTarget(schemaField) : id,
    sidebarState.setExpanded,
    sidebarState.getEntryById,
    {
      schemaField: schemaField && {
        link: schemaField,
        target: schemaFieldTarget,
      },
      focusTarget,
      root: referenceLayout.value,
      schemaAnchor,
      operationProperty: operationProperty && {
        link: operationProperty,
        target: operationPropertyTarget,
        root: referenceLayout.value,
      },
    },
  )
}

/**
 * Updates the browser tab title via the user-provided `setPageTitle` callback.
 *
 * Called whenever the section in view changes — on sidebar clicks, on scroll, and
 * when switching documents — so the tab title always reflects what the reader sees.
 */
const updatePageTitle = (id: string) => {
  const setPageTitle = mergedConfig.value?.setPageTitle
  const entry = sidebarState.getEntryById(id)

  if (!setPageTitle || typeof document === 'undefined' || !entry?.title) {
    return
  }

  const activeDocument = workspaceStore.workspace.activeDocument

  document.title = setPageTitle({
    title: entry.title,
    document: {
      title: activeDocument?.info?.title ?? activeSlug.value,
      slug: activeSlug.value,
    },
  })
}

/** Maps some config values to the workspace store to keep it reactive */
mapConfigToWorkspaceStore({
  config: () => mergedConfig.value,
  store: workspaceStore,
  isDarkMode,
})

mapConfigToWorkspaceStore({
  config: () => mergedConfig.value,
  store: clientStore,
  isDarkMode,
})

/** Merged environment variables from workspace and document levels */
const environment = computed(
  () =>
    getActiveEnvironment(
      workspaceStore,
      workspaceStore.workspace.activeDocument ?? null,
    ).environment,
)

if (typeof window !== 'undefined') {
  // The debug hook is optional because it only exists after a reference is mounted.
  const debugWindow: Window & {
    dataDumpWorkspace?: () => typeof workspaceStore
  } = window
  debugWindow.dataDumpWorkspace = () => workspaceStore
}

// For testing
defineExpose({
  eventBus,
  workspaceStore,
  sidebarItems,
})

/**
 * Computes a mapping from model names to their sidebar entry IDs.
 *
 * We collect model entries from the whole navigation tree, not just the top-level `models` group,
 * so that schemas grouped under a tag via `x-tags` are still reachable by name.
 *
 * @see https://github.com/scalar/scalar/issues/9854
 */
const modelsIndex = computed(() => buildModelsIndex(sidebarItems.value))

eventBus.on('scroll-to:model-by-name', ({ name }) => {
  /** Find the model in the models index */
  const model = modelsIndex.value[name]

  if (model) {
    scrollToLazyElement(model)
  }
})

const addDocument = async (
  input: Parameters<typeof workspaceStore.addDocument>[0],
  config: ApiReferenceConfigurationRaw,
): Promise<boolean> => {
  const result = await workspaceStore.addDocument(input, config)

  // The selected server lives only on the client store document. The user picks it in the
  // reference, it is never part of the imported source. Reloading the freshly imported document
  // below would drop it, so any config update that rebases the document — a new auth token,
  // reordered servers, an edited spec — would otherwise reset the server back to the first one.
  // Capture it here and re-apply it after the reload so the user's choice survives. See #5071.
  const previousDocument = clientStore.workspace.documents[input.name]
  const selectedServer =
    previousDocument && typeof previousDocument === 'object'
      ? (previousDocument as Record<string, unknown>)[
          'x-scalar-selected-server'
        ]
      : undefined

  // Now add it to the client store
  const state = workspaceStore.exportWorkspace()
  const nextDocument = safeDeepClone(state.documents[input.name]) ?? {
    'openapi': '3.1.0',
    'info': {
      title: '',
      version: '',
    },
    'x-scalar-original-document-hash': '',
  }

  // Carry the user's server selection over to the reloaded document. An empty string is a
  // deliberate "no server selected" state, so it is preserved too; only `undefined` (a first
  // load with no prior selection) falls through to the default-server logic elsewhere.
  if (typeof selectedServer === 'string') {
    Object.assign(nextDocument, { 'x-scalar-selected-server': selectedServer })
  }

  clientStore.loadWorkspace({
    auth: {},
    documents: {
      [input.name]: nextDocument,
    },
    intermediateDocuments: {},
    originalDocuments: {},
    overrides: {},
    history: {},
    meta: {},
  })

  const document = clientStore.workspace.documents[input.name]
  if (result === true && isOpenApiDocument(document)) {
    if (isOpenApiDocument(previousDocument)) {
      restoreScopedServerSelections(
        previousDocument,
        document,
        config.baseServerURL,
      )
    }

    // Configured servers have been applied synchronously by useConfiguredServers. Resolve
    // relative URLs before comparing them with the selection retained from the previous load.
    // Use this document's own URL because background preloads may target an inactive document.
    const servers = getServers(document.servers, {
      allowSchemelessHost: config.servers !== undefined,
      baseServerUrl: config.baseServerURL,
      documentUrl: document['x-scalar-original-source-url'],
    })
    const selectedServerKey = document['x-scalar-selected-server']

    // An empty string is intentional deselection. A removed server is not: select the first
    // available server so live document edits do not leave the reference and requests blank.
    const previousSelection =
      isOpenApiDocument(previousDocument) && typeof selectedServer === 'string'
        ? getRestoredServerSelection(previousDocument, servers, {
            baseServerUrl: config.baseServerURL,
            documentUrl: previousDocument['x-scalar-original-source-url'],
          })
        : undefined
    const sourceSelection =
      typeof selectedServer === 'string'
        ? undefined
        : getSelectedServer(document, null, null, servers)
    const fallback = sourceSelection ?? servers[0]
    const resolvedSelection =
      previousSelection ??
      getServerSelectionKeys(servers)[fallback ? servers.indexOf(fallback) : -1]
    if (
      servers.length > 0 &&
      selectedServerKey !== '' &&
      selectedServerKey !== resolvedSelection
    ) {
      clientStore.updateDocument(
        input.name,
        'x-scalar-selected-server',
        resolvedSelection,
      )
    }
  }
  return result
}

// ---------------------------------------------------------------------------
// Document Management

/** In-flight document loads, so a background preload and a user selection never load the same document twice */
const documentLoadPromises = new Map<string, Promise<void>>()

/**
 * Load a document into the workspace store by slug, fetching URL sources or using inline content.
 *
 * This does not change the active document, so it is safe to call in the background to warm up
 * documents the user has not selected yet. Repeated calls are deduplicated and it becomes a no-op
 * once the document is loaded.
 */
const ensureDocumentLoaded = (slug: string): Promise<void> => {
  // Already loaded, nothing to do
  if (workspaceStore.workspace.documents[slug]) {
    return Promise.resolve()
  }

  // A load is already in flight, reuse it
  const pending = documentLoadPromises.get(slug)
  if (pending) {
    return pending
  }

  const normalized = configList.value[slug]

  if (!normalized) {
    return Promise.resolve()
  }

  const config = withLocalizedConfigurationDefaults(
    {
      ...normalized.config,
      ...configurationOverrides.value,
    },
    normalized.config,
  )

  const promise = (async () => {
    const result = await addDocument(
      normalized.source.url
        ? {
            name: slug,
            url: normalized.source.url,
            fetch: config.customFetch,
          }
        : {
            name: slug,
            document: normalized.source.content ?? {},
          },
      config,
    )

    const document = clientStore.workspace.documents[slug]

    // Seed the request body editor view from config, unless the document already sets it
    // explicitly via the `x-scalar-default-request-body-view` extension.
    if (
      result === true &&
      config.defaultRequestBodyView &&
      isOpenApiDocument(document) &&
      document['x-scalar-default-request-body-view'] === undefined
    ) {
      clientStore.updateDocument(
        slug,
        'x-scalar-default-request-body-view',
        config.defaultRequestBodyView,
      )
    }
  })().finally(() => {
    documentLoadPromises.delete(slug)
  })

  documentLoadPromises.set(slug, promise)

  return promise
}

/** Whether idle preloading has been stopped, for example when the component unmounts */
let isPreloadStopped = false
/** Cancels the currently scheduled idle preload callback, if one is pending */
let cancelScheduledPreload: (() => void) | undefined
/**
 * Whether idle preloading has run out of documents to load. Until then a large document can still
 * hold the page for a moment while it is parsed, so the localhost API Hosting beta popup waits for
 * it rather than open in the middle of that and leave its email field unresponsive. A document that
 * never finishes loading keeps the popup away for that page load.
 */
const hasPreloadedDocuments = ref(false)

/**
 * Stop any in-progress idle preloading. Without this, an orphaned instance (an Astro view
 * transition or a `createApiReference` remount) would keep fetching and parsing documents into
 * an abandoned store after unmount.
 */
const stopPreloadingDocuments = () => {
  isPreloadStopped = true
  cancelScheduledPreload?.()
  cancelScheduledPreload = undefined
}

/**
 * Warm up the documents the user has not selected yet while the browser is idle, so switching
 * between documents is instant. Runs on the client only and loads one document at a time to avoid
 * a burst of fetches and parsing work competing with the active document.
 */
const preloadDocumentsWhenIdle = () => {
  if (typeof window === 'undefined') {
    return
  }

  const pendingSlugs = Object.keys(configList.value).filter(
    (slug) => !workspaceStore.workspace.documents[slug],
  )

  const scheduleIdle = (callback: () => void) => {
    if (typeof window.requestIdleCallback === 'function') {
      const handle = window.requestIdleCallback(callback, { timeout: 1500 })
      cancelScheduledPreload = () => window.cancelIdleCallback(handle)
    } else {
      const handle = window.setTimeout(callback, 200)
      cancelScheduledPreload = () => window.clearTimeout(handle)
    }
  }

  const loadNext = () => {
    if (isPreloadStopped) {
      return
    }

    const slug = pendingSlugs.shift()

    if (!slug) {
      hasPreloadedDocuments.value = true
      return
    }

    // Load one document, then queue the next once the browser is idle again
    void ensureDocumentLoaded(slug).finally(() => {
      if (!isPreloadStopped) {
        scheduleIdle(loadNext)
      }
    })
  }

  scheduleIdle(loadNext)
}

/**
 * Handle changing the active document
 *
 * 1. If the document has not be loaded to the workspace store we set it to empty and asynchronously load it
 * 2. If the document has been loaded to the workspace store we just set it to active
 * 3. If the content from the configuration has changes we need to update the document in the workspace store
 */
const changeSelectedDocument = async (
  slug: string,
  elementId?: string | undefined,
  operationProperty?: OperationPropertyLink,
  schemaAnchor = false,
  field?: SchemaFieldLink,
) => {
  const normalized = configList.value[slug]

  if (!normalized) {
    console.warn(`Document ${slug} not found in configList`)
    return
  }

  const config = withLocalizedConfigurationDefaults(
    {
      ...normalized.config,
      ...configurationOverrides.value,
    },
    normalized.config,
  )

  // Store `onDocumentSelect` result to await its execution later, before calling `onLoaded`
  const onDocumentSelectPromise = config.onDocumentSelect?.()

  // Set the active slug and update any routing
  if (field) {
    activeSlug.value = slug
  } else {
    syncSlugAndUrlWithDocument(
      slug,
      elementId,
      config,
      operationProperty,
      schemaAnchor,
    )
  }

  // Sync the modal to the new document without naming an operation. Leaving path and
  // method out resolves them to the document's first operation instead of a route that
  // does not exist, so the modal still has something valid to show if it opens before
  // a specific operation is selected.
  apiClient.value?.route({
    documentSlug: slug,
  })

  // Load the document if it is not in the store yet (a background preload may already be loading it)
  await ensureDocumentLoaded(slug)

  // Always set it to active; if the document is null we show a loading state
  workspaceStore.update('x-scalar-active-document', slug)
  clientStore.update('x-scalar-active-document', slug)

  // Now that the navigation is available, canonicalize a legacy webhook deep link:
  // old ids dropped the dot in the event name (`account-holdercreated`), so rewrite
  // the URL and the scroll target to the current slug before we scroll to it.
  const schemaField =
    field &&
    (elementId === field.ownerId ||
      !sidebarState.getEntryById(elementId ?? '')) &&
    sidebarState.getEntryById(field.ownerId)
      ? field
      : undefined
  let scrollTargetId = schemaField?.ownerId ?? elementId
  if (
    !schemaField &&
    config.urlRouting !== false &&
    elementId &&
    typeof window !== 'undefined'
  ) {
    const canonical = redirectUrl(
      window.location.href,
      slugify(config.modelsSectionLabel ?? DEFAULT_MODELS_SECTION_LABEL),
      slug,
      isMultiDocument.value,
      config.pathRouting?.basePath ?? inferredHashBasePath.value,
      collectWebhooks(
        workspaceStore.workspace.activeDocument?.['x-scalar-navigation']
          ?.children ?? [],
      ),
    )
    if (canonical) {
      window.history.replaceState({}, '', canonical.toString())
      scrollTargetId =
        getIdFromUrl(
          canonical.href,
          config.pathRouting?.basePath ?? inferredHashBasePath.value,
          isMultiDocument.value ? undefined : slug,
        ) || elementId
    }
  }

  // If the document has persistence enabled we load the auth schemes from storage
  if (config.persistAuth) {
    loadAuthFromStorage(clientStore, slug)
  }

  // ensure that `onLoaded` hook doesn't block execution but is executed after `onDocumentSelect`
  void (async () => {
    await onDocumentSelectPromise
    void config.onLoaded?.(slug)
  })()

  // When loading to a specified element we need to freeze and scroll
  if (scrollTargetId && scrollTargetId !== slug) {
    // The target replaces the first tag that was only open to match the server render
    if (hydratedFirstTagId) {
      sidebarState.setExpanded(hydratedFirstTagId, false)
    }
    scrollToLazyElement(scrollTargetId, {
      operationProperty: schemaField
        ? getSchemaFieldOperationProperty(schemaField)
        : operationProperty,
      schemaAnchor,
      schemaField,
    })
  }
  // If there is no child element of the document specified and defaultOpenFirstTag is enabled, we expand the first tag
  else if (config.defaultOpenFirstTag) {
    const firstTag = getFirstTag()
    if (firstTag) {
      sidebarState.setExpanded(firstTag.id, true)
    }
  }
  hydratedFirstTagId = undefined

  // Reflect the freshly selected document in the browser tab title
  updatePageTitle(
    scrollTargetId && scrollTargetId !== slug ? scrollTargetId : slug,
  )
}

/**
 * TODO:Move this to a dedicated updateDocument function in the future and
 * away from vue-reactivity based updates
 */
watch(
  () => Object.values(configList.value),
  async (newConfigList, oldConfigList) => {
    /**
     * Handles replacing and updating documents within the workspace store
     * when we detect configuration changes.
     */
    const updateSource = async (
      updated: NormalizedConfiguration,
      previous: NormalizedConfiguration | undefined,
    ) => {
      const config = withLocalizedConfigurationDefaults(
        {
          ...updated.config,
          ...configurationOverrides.value,
        },
        updated.config,
      )

      /**
       * A background preload may still be loading this document against the previous
       * configuration. Wait for it to finish so the update below rebases onto the loaded
       * document instead of being skipped, which would otherwise leave stale content in the store.
       */
      const pendingLoad = documentLoadPromises.get(updated.slug)
      if (pendingLoad) {
        await pendingLoad
      }

      /** If we have not loaded the document previously we don't need to handle any updates to store */
      if (!workspaceStore.workspace.documents[updated.slug]) {
        return
      }
      /** If the URL has changed we fetch and rebase */
      if (updated.source.url && updated.source.url !== previous?.source.url) {
        await addDocument(
          {
            name: updated.slug,
            url: updated.source.url,
            fetch: config.customFetch,
          },
          config,
        )

        return
      }

      // If the was not a URL change then we require a document to continue
      if (!updated.source.content) {
        return
      }

      /**
       * We need to deeply check for document changes. Parse documents and then only rebase
       * if we detect deep changes in the two sources
       */
      if (
        hasDocumentChanges(
          updated.source.content,
          previous && 'content' in previous.source
            ? (previous.source.content ?? {})
            : {},
        )
      ) {
        await addDocument(
          {
            name: updated.slug,
            document: updated.source.content,
          },
          config,
        )
      }
    }

    newConfigList.forEach((newConfig, index) =>
      updateSource(newConfig, oldConfigList[index]),
    )

    const newSlugs = newConfigList.map((c) => c.slug)
    const oldSlugs = oldConfigList.map((c) => c.slug)

    // If the slugs have changed, we need to update the active document and the URL query param
    if (
      newSlugs.length !== oldSlugs.length ||
      !newSlugs.every((slug, index) => slug === oldSlugs[index])
    ) {
      await changeSelectedDocument(newSlugs[0] ?? '')
    }
  },
  {
    deep: true,
  },
)

/** Preload the first document during SSR */
onServerPrefetch(async () => {
  await changeSelectedDocument(activeSlug.value)
  hydrationState.value = serializeHydrationState({
    slug: activeSlug.value,
    reference: workspaceStore.exportWorkspace(),
    client: clientStore.exportWorkspace(),
  })
})

/** Load the first document on page load */
onBeforeMount(async () => {
  if (hydrationState.value) {
    // Hydrate the server's document first, then honor the document selected by the browser URL.
    await nextTick()
    activeSlug.value = requestedSlug
  }

  // We read the client from the client store so we need to set it to the client store
  if (mergedConfig.value.persistSelectedClient !== false) {
    loadClientFromStorage(clientStore)
  }

  if (
    urlRouting.value &&
    basePath.value === undefined &&
    window.location.hash
  ) {
    const hashUrl = new URL(window.location.href)
    const hash = getIdFromHash(hashUrl, undefined)
    const field = getSchemaFieldFromUrl(hashUrl, undefined, undefined)
    // Only load documents that could be named in the link, plus the default document.
    const segments = new Set(hash.split('/'))
    const candidates = Object.keys(configList.value).filter(
      (slug) =>
        slug === activeSlug.value ||
        (isMultiDocument.value && segments.has(slug)),
    )
    await Promise.all(candidates.map((slug) => ensureDocumentLoaded(slug)))

    const operationProperty = getOperationPropertyFromUrl(
      new URL(window.location.href),
      isMultiDocument.value ? undefined : activeSlug.value,
    )
    const navigationIds = [
      ...sidebarState.index.value.keys(),
      // Heading-first descriptions still render a document-start section outside the sidebar.
      ...candidates.map((slug) => `${slug}${INTRODUCTION_ENTRY_ID_SUFFIX}`),
    ]
    const fieldPrefix =
      field &&
      resolveHashPrefix(
        field.ownerId,
        navigationIds,
        isMultiDocument.value,
        undefined,
        true,
      )
    const prefix =
      field && fieldPrefix !== field.ownerId
        ? fieldPrefix
        : resolveHashPrefix(
            hash,
            navigationIds,
            isMultiDocument.value,
            operationProperty?.operationId,
            hashUrl.searchParams.has(SCHEMA_ANCHOR_PARAM),
          )
    inferredHashBasePath.value = prefix ? `#${prefix}` : undefined

    if (isMultiDocument.value) {
      const id = getIdFromUrl(window.location.href, basePath.value, undefined)
      const slug = id.split('/')[0]
      if (slug && configList.value[slug]) {
        activeSlug.value = slug
      }
    }
  }

  const url = urlRouting.value ? new URL(window.location.href) : undefined
  const slugPrefix = isMultiDocument.value ? undefined : activeSlug.value
  await changeSelectedDocument(
    activeSlug.value,
    url && getIdFromUrl(url, basePath.value, slugPrefix),
    url && getOperationPropertyFromUrl(url, slugPrefix),
    url?.searchParams.has(SCHEMA_ANCHOR_PARAM),
    url && getSchemaFieldFromUrl(url, basePath.value, slugPrefix),
  )

  // Warm up the remaining documents in the background so switching between them is instant
  preloadDocumentsWhenIdle()
})

const documentUrl = computed(() => {
  return configList.value[activeSlug.value]?.source?.url
})

// --------------------------------------------------------------------------- */
// Agent Scalar

/** Browser-only controls must stay hidden until hydration finishes. */
const isMounted = ref(false)
const isLocalhost = ref(false)
onMounted(() => {
  hydrationState.value = undefined
  isMounted.value = true
  isLocalhost.value = isLocalUrl(window.location.href)
})

/**
 * Determines if Agent Scalar should be enabled based on the configuration and the current URL
 *
 * - If the agent is disabled in the configuration, it should not be enabled
 * - If the current URL is a local URL, it should be enabled
 * - If the agent key is set, it should be enabled
 */
const agent = useAgent({
  activeSource: () => workspaceStore.workspace['x-scalar-active-document'],
  agentEnabled: computed(() => {
    const currentConfiguration = configList.value[activeSlug.value]

    const document = workspaceStore.workspace.activeDocument
    if (!isOpenApiDocument(document) && !isAsyncApiDocument(document)) {
      return false
    }

    if (currentConfiguration?.agent?.disabled) {
      return false
    }

    if (isLocalhost.value) {
      return true
    }

    return Boolean(configList.value[activeSlug.value]?.agent?.key)
  }),
})
watch(agent.agentEnabled, (enabled) => {
  if (!enabled) {
    agent.closeAgent()
  }
})
provide(AGENT_CONTEXT_SYMBOL, agent)

// --------------------------------------------------------------------------- */
// Generate SDK

/**
 * Lets the developer toolbar's "Generate SDK" open the Explore Scalar content. Only enabled while
 * the reference runs on a local URL, an OpenAPI document has loaded, and that document does not
 * already list its own SDKs (the same rule Content uses to swap the client libraries for SDK
 * installation instructions).
 */
const generateSdk = useGenerateSdk({
  enabled: computed(() => isLocalhost.value),
  disabled: () => mergedConfig.value.showDeveloperTools === 'never',
  hasDocument: () => isOpenApiDocument(workspaceStore.workspace.activeDocument),
  hasSdk: () => hasRenderableSdks(workspaceStore.workspace.activeDocument),
})
// Provided further down, next to the localhost shell's side panel it can open instead

/** Only mounted while Generate SDK is offered, so public hosts never fetch the dialog chunk */
const GenerateSdkDialog = defineAsyncComponent(
  () => import('@/features/explore-scalar/components/ExploreScalarModal.vue'),
)

const AgentScalarDrawer = defineAsyncComponent(
  () => import('@/components/AgentScalar/AgentScalarDrawer.vue'),
)

const hasOpenedAgent = ref(false)

// Keep the conversation mounted so closing and reopening preserves its state.
watch(agent.showAgent, (open) => {
  if (open) {
    hasOpenedAgent.value = true
  }
})

// --------------------------------------------------------------------------- */
// Api Client Modal

// Reference controls must keep working before the modal installs its own event handlers.
const stopReferenceClientEvents = initializeWorkspaceEventHandlers({
  getConfiguredSecuritySchemes: () =>
    mergedConfig.value.authentication?.securitySchemes,
  eventBus,
  store: ref(clientStore),
  hooks: {},
})
const modal = useTemplateRef<HTMLElement>('modal')
const clientLoadingStatus = ref<ClientLoadingStatus>('idle')
/**
 * Test Request buttons open the client through the launcher: the button that asked shows the
 * download, and the client grows out of the request bar around it. When the client closes, the
 * launcher takes it back into that bar.
 */
const {
  launcher: clientLauncher,
  present: presentClient,
  dismiss: dismissClient,
  closed: returnRequestBar,
} = createClientLauncher({
  eventBus,
  status: clientLoadingStatus,
  isReady: () => apiClient.value !== null,
  isOpen: () => apiClient.value?.modalState.open ?? false,
})
provide(CLIENT_LAUNCHER_SYMBOL, clientLauncher)
/** A failed download is rare and has no place of its own on the page, so it is reported as a toast */
const { toast } = useToasts()
watch(clientLoadingStatus, (status) => {
  if (status === 'error') {
    toast(
      apiReferenceLocalization.translate('operation.testRequestLoadFailed'),
      'error',
    )
  }
})
const apiClient = useLazyApiClient({
  eventBus,
  status: clientLoadingStatus,
  present: presentClient,
  load: async () => {
    const { createApiClientModal } = await import('@scalar/api-client/modal')
    return () => {
      if (!modal.value) {
        return null
      }
      stopReferenceClientEvents()
      const client = createApiClientModal({
        el: modal.value,
        mountOnInitialize: false,
        eventBus,
        workspaceStore: clientStore,
        options: runtimeConfig,
        dismiss: dismissClient,
        plugins: [
          ...pluginManager.getApiClientPlugins(),
          ...mapConfigPlugins(mergedConfig, environment),
        ],
      })
      client.app.provide(
        MARKDOWN_RENDER_HOOKS,
        pluginManager.getMarkdownRenderHooks(),
      )
      client.mount(modal.value)
      return client
    }
  },
})
/*
 * The request bar the client grew out of stays off the page while the client is open, and comes
 * back when the client says it has closed, whichever way that happened. It is back before the
 * browser takes its picture of the page the client goes back into.
 */
watch(
  () => apiClient.value?.modalState.open ?? false,
  (isOpen) => {
    if (!isOpen) {
      returnRequestBar()
    }
  },
  { flush: 'sync' },
)
onBeforeUnmount(() => {
  stopPreloadingDocuments()
  stopReferenceClientEvents()
  pluginManager.notifyDestroy()
})

// ---------------------------------------------------------------------------
// Top level event handlers and user specified callbacks

/** Notify the host which server was selected. */
eventBus.on('server:update:selected', (selection) => {
  const { onServerChange, baseServerURL, servers } = mergedConfig.value
  if (!onServerChange) {
    return
  }

  const document = clientStore.workspace.activeDocument
  const options = {
    allowSchemelessHost: servers !== undefined,
    baseServerUrl: baseServerURL,
    documentUrl: document?.['x-scalar-original-source-url'],
  }
  const { url, key, meta } = selection
  const selected =
    key && document
      ? findServerForSelectionUpdate(
          getServers(getServerTarget(document, meta)?.servers, options),
          selection,
        )
      : undefined
  if (selected) {
    onServerChange(resolveServerUrl(selected))
    return
  }

  const server = prepareServer({ url }, options)
  onServerChange(server ? resolveServerUrlTemplate(server) : url)
})

/**
 * AsyncAPI servers are keyed by name, so resolve the selected name to its
 * constructed connection URL before firing onServerChange, keeping the callback
 * payload consistent with OpenAPI (a URL string).
 */
eventBus.on('asyncapi-server:update:selected', ({ name }) => {
  const document = clientStore.workspace.activeDocument
  if (!isAsyncApiDocument(document)) {
    return
  }

  const server = getAsyncApiServers(document, { webSocketOnly: false }).find(
    (s) => s.name === name,
  )
  mergedConfig.value.onServerChange?.(server?.url ?? name)
})

/** Download the document from the store */
eventBus.on('ui:download:document', ({ format }) => {
  const document = workspaceStore.exportActiveDocument(format)

  if (!document) {
    console.error('No document found to download')
    return
  }

  const activeConfiguration = configList.value[activeSlug.value]
  const filename = getDownloadFilename({
    slug: activeConfiguration?.slug,
    isSlugGenerated: activeConfiguration?.isSlugGenerated,
    title: workspaceStore.workspace.activeDocument?.info?.title,
  })

  void downloadDocument(document, filename, format)
})

// ---------------------------------------------------------------------------
// Local event and scroll handling

/**
 * Handler for a direct navigation event such as a sidebar or search click
 *
 * Depending on the item type we handle a selection event differently:
 *
 * - Tag: If a tag is closed we open it and all its parents and scroll to it
 *        If a tag is open we just close the tag
 * - Operation:
 *        Open all parents and scroll to the operation
 */
const handleSelectSidebarEntry = async (id: string, caller?: 'sidebar') => {
  // Search covers the full document, so reveal a target hidden by sidebar filters.
  if (!caller && activeAsyncApiDocument.value) {
    const containsTarget = (entries: TraversedEntry[]): boolean =>
      entries.some(
        (entry) =>
          entry.id === id ||
          ('children' in entry &&
            !!entry.children &&
            containsTarget(entry.children)),
      )
    if (!containsTarget(sidebarItems.value)) {
      selectedProtocol.value = ''
      selectedServer.value = ''
      selectedTag.value = ''
      await nextTick()
    }
  }
  const item = sidebarState.getEntryById(id)
  const isSection =
    item?.type === 'tag' ||
    item?.type === 'models' ||
    item?.type === 'asyncapi-messages'

  updatePageTitle(id)

  if (
    (isSection || item?.type === 'text') &&
    sidebarState.isExpanded(id) && // Only close if the item is expanded
    sidebarState.selectedItem.value === id // Only close if the item is not the currently selected item
  ) {
    // hack until we fix intersection logic
    const unblock = blockIntersection()

    sidebarState.setExpanded(id, false)

    unblock()

    return
  }

  // Keep focus in the open mobile menu while scrolling to the group beneath it.
  const keepSidebarFocus =
    isSection &&
    caller === 'sidebar' &&
    isSidebarOpen.value &&
    !isWideViewport.value
  if (!isSection) {
    isSidebarOpen.value = false
  }
  scrollToLazyElement(id, { focusTarget: !keepSidebarFocus })

  const url = makeUrlFromId(id, basePath.value, isMultiDocument.value)
  if (url) {
    if (urlRouting.value) {
      window.history.pushState({}, '', url)
    }

    // Trigger the onSidebarClick callback if the caller is sidebar
    if (caller === 'sidebar') {
      mergedConfig.value.onSidebarClick?.(url.toString())
    }
  }

  if (agent.showAgent.value) {
    agent.closeAgent()
  }
}

/** Handle a navigation item selection event */
eventBus.on('select:nav-item', ({ id }) => handleSelectSidebarEntry(id))

/** Handle a scroll to navigation item event */
eventBus.on('scroll-to:nav-item', ({ id }) => handleSelectSidebarEntry(id))

/**
 * Sentinel rendered at the very start of the document. Its position resolves which entry an
 * intersecting section selects while the top of the document is still in view, and it drives the
 * observer set up further down.
 */
const documentStartRef = useTemplateRef<HTMLElement>('documentStartRef')

/** Handle an intersecting navigation item event */
eventBus.on('intersecting:nav-item', ({ id: intersectingId }) => {
  if (!intersectionEnabled.value) {
    return
  }

  // Resolved from the sentinel's position, not from the order the observers report in
  const id = resolveIntersectingEntry({
    id: intersectingId,
    documentStartId: infoSectionId.value,
    documentStartTop: documentStartRef.value?.getBoundingClientRect().top,
  })

  // Reveal a newly active operation without undoing a manual collapse when the
  // observer reports the same operation again.
  if (
    mergedConfig.value.layout === 'modern' &&
    id !== sidebarState.selectedItem.value
  ) {
    const entry = sidebarState.getEntryById(id)
    if (
      (entry?.type === 'operation' || entry?.type === 'webhook') &&
      entry.parent
    ) {
      sidebarState.setExpanded(entry.parent.id, true)
    }
  }

  sidebarState.setSelected(id)
  setBreadcrumb(id)

  // Keep the browser tab title in sync with the section scrolled into view
  updatePageTitle(id)

  // Scroll the sidebar to keep the selected element near the top
  scrollSidebarToTop(id, undefined, documentRoot)

  const url = makeUrlFromId(id, basePath.value, isMultiDocument.value)
  if (urlRouting.value && url && workspaceStore.workspace.activeDocument) {
    window.history.replaceState({}, '', url.toString())
  }
})

eventBus.on('toggle:nav-item', ({ id, open }) => {
  if (open) {
    mergedConfig.value.onShowMore?.(id)

    // Pre-queue first child so it renders immediately when the tag expands
    const entry = sidebarState.getEntryById(id)
    if (entry && 'children' in entry && entry.children) {
      const first = entry.children[0]

      if (first) {
        addToPriorityQueue(first.id)
      }
    }
  }
  sidebarState.setExpanded(id, open ?? !sidebarState.isExpanded(id))
})

eventBus.on(
  'copy-url:nav-item',
  ({ id, operationProperty, schemaAnchor, schemaField }) => {
    const url = makeUrlFromId(
      id,
      basePath.value,
      isMultiDocument.value,
      operationProperty,
      schemaAnchor,
      schemaField,
    )?.toString()
    return url && copyToClipboard(url)
  },
)

// ---------------------------------------------------------------------------
// History and scroll restoration

const handlePopState = (): void => {
  if (!urlRouting.value) {
    return
  }
  const url = new URL(window.location.href)
  const slugPrefix = isMultiDocument.value ? undefined : activeSlug.value
  const id = getIdFromUrl(url, basePath.value, slugPrefix)
  const field = getSchemaFieldFromUrl(url, basePath.value, slugPrefix)
  if (
    field &&
    (id === field.ownerId || !sidebarState.getEntryById(id)) &&
    sidebarState.getEntryById(field.ownerId)
  ) {
    scrollToLazyElement(field.ownerId, {
      operationProperty: getSchemaFieldOperationProperty(field),
      schemaField: field,
    })
  } else if (id) {
    scrollToLazyElement(id, {
      operationProperty: getOperationPropertyFromUrl(url, slugPrefix),
      schemaAnchor: url.searchParams.has(SCHEMA_ANCHOR_PARAM),
    })
  }
}

onBeforeMount(() => {
  if (urlRouting.value) {
    window.history.scrollRestoration = 'manual'
  }
  // Ensure we add our scalar wrapper class to the headless ui root, mounted is too late
  addScalarClassesToHeadless()

  // When we detect a back button press we scroll to the new id
  window.addEventListener('popstate', handlePopState)
})

onBeforeUnmount(() => {
  window.removeEventListener('popstate', handlePopState)
})

// ---------------------------------------------------------------------------
// Document start intersection observer

/**
 * Uses `immediate` so the sentinel fires as soon as it enters the viewport (not just at the center strip).
 * When the user scrolls away from the top, both this observer and the first section's center-strip
 * observer are intersecting simultaneously, so the section observer does not re-fire on its own.
 * The `onExit` callback bridges that gap by finding whichever section is at the viewport center
 * and re-emitting the nav event for it.
 *
 * We emit the Introduction entry rather than the document slug so this sentinel and the Introduction
 * section's own intersection observer resolve to the same entry. Otherwise the two race at the top of
 * the document and the tab title flickers between the section title and the document title.
 */
useIntersection(
  documentStartRef,
  () => {
    eventBus.emit('intersecting:nav-item', { id: infoSectionId.value })
  },
  {
    onExit: () => {
      const centerY = window.innerHeight / 2
      const section = document
        .elementsFromPoint(window.innerWidth / 2, centerY)
        .find((el) => el.tagName === 'SECTION' && el.id)

      if (section?.id) {
        eventBus.emit('intersecting:nav-item', { id: section.id })
      }
    },
    immediate: true,
  },
)

const colorMode = computed(() => {
  const mode = workspaceStore.workspace['x-scalar-color-mode']

  if (mode === 'system') {
    return getSystemModePreference()
  }

  return mode
})

const bodyScrollLocked = useScrollLock(
  typeof document !== 'undefined' ? document.body : null,
)

watch(agent.showAgent, () => (bodyScrollLocked.value = agent.showAgent.value))

/**
 * Localhost only: the developer toolbar leaves the content column for a sticky bar above the whole
 * reference, and the reference renders as a bordered card on a tinted backdrop.
 *
 * Gated on the host itself rather than on `showDeveloperTools`, so a hosted reference never gets
 * the shell, not even with `showDeveloperTools: 'always'` (its toolbar stays in the content column).
 * `isLocalhost` resolves after mount, so the server and the hydrating client both render the plain
 * layout and the shell appears before the first paint of a client-only mount.
 */
const isShell = computed(
  () => isLocalhost.value && mergedConfig.value.showDeveloperTools !== 'never',
)

/**
 * The shell's side panel shows one developer tool at a time beside the card, which narrows to make
 * room for it. Only the toolbar's breakpoint has that room: narrower screens hide the toolbar, keep
 * the dialog for Generate SDK, and close the panel when the window shrinks past it.
 */
const shellPanel = useShellPanel(createShellPanelId())
const isWideViewport = useMediaQuery('(min-width: 1000px)')
/**
 * Set when the panel's chunk fails to load. The shell then behaves as if it had no room for a panel:
 * toggles stay closed and Generate SDK opens its dialog.
 */
const shellPanelFailed = ref(false)
const hasShellPanel = computed(
  () => isShell.value && isWideViewport.value && !shellPanelFailed.value,
)

/** Whether focus was last inside the panel, kept by its focusin and focusout */
const shellPanelHadFocus = ref(false)
const onShellPanelFocusOut = (event: FocusEvent): void => {
  // Focus dropped to nowhere (a hidden control) still counts as the panel's
  if (event.relatedTarget !== null) {
    shellPanelHadFocus.value = false
  }
}

/** Whether focus is in the panel, which then hands it back to the trigger when the panel goes away */
const isFocusInShellPanel = (): boolean =>
  documentRoot
    ?.getElementById(shellPanel.id)
    ?.contains(getActiveElement(documentRoot)) ?? false

/**
 * Closes the panel from outside it (the window narrowed, its tool stopped applying). Focus inside it
 * goes back to the trigger, or to the content when the trigger is hidden with the toolbar, so
 * keyboard users carry on from the reference rather than the top of the page.
 */
const closeShellPanelFromOutside = (): void => {
  // Narrowing the window hides the panel before this runs, and the browser then drops focus to the
  // body, so focus that was last inside the panel counts too
  const hadFocus =
    isFocusInShellPanel() ||
    (shellPanelHadFocus.value && document.activeElement === document.body)
  shellPanelHadFocus.value = false
  shellPanel.close({ restoreFocus: hadFocus })

  const active = getActiveElement(documentRoot)
  const backOnTrigger =
    active instanceof HTMLElement &&
    active !== document.body &&
    active.checkVisibility?.() !== false

  if (hadFocus && !backOnTrigger) {
    const content = referenceLayout.value?.querySelector<HTMLElement>(
      '.references-rendered',
    )
    if (content) {
      content.setAttribute('tabindex', '-1')
      content.focus({ preventScroll: true })
      content.addEventListener(
        'blur',
        () => content.removeAttribute('tabindex'),
        { once: true },
      )
    }
  }
}

watch(hasShellPanel, (available) => {
  if (!available) {
    closeShellPanelFromOutside()
  }
})

/**
 * A panel only makes sense while its tool does: sharing, deploying and Generate SDK need a document,
 * and Generate SDK only applies to an OpenAPI document without SDKs of its own.
 */
watch(
  () =>
    shellPanel.active.value === 'sdk'
      ? generateSdk.enabled.value
      : shellPanel.active.value === 'share' ||
          shellPanel.active.value === 'deploy'
        ? Boolean(workspaceStore.workspace.activeDocument)
        : true,
  (available) => {
    if (!available) {
      closeShellPanelFromOutside()
    }
  },
)

/**
 * The panel's component, fetched once the shell is active, so a hosted reference never loads it.
 * Held as a resolved component (not an async wrapper) so a panel renders in the same tick it opens,
 * which lets the reading position below be measured around that change.
 */
const ShellPanelComponent = shallowRef<Component>()
let shellPanelChunk: Promise<void> | undefined
const loadShellPanel = (): Promise<void> =>
  (shellPanelChunk ??=
    import('@/features/developer-tools/DeveloperToolsPanel.vue')
      .then((module) => {
        ShellPanelComponent.value = module.default
      })
      .catch((error: unknown) => {
        // Browsers cache a failed import, so retrying cannot help: the shell drops the panel instead
        shellPanelFailed.value = true
        console.error(error)
      }))

watch(isShell, (shell) => {
  if (shell) {
    void loadShellPanel()
  }
})

const isShellPanelShown = computed(
  () =>
    ShellPanelComponent.value !== undefined &&
    hasShellPanel.value &&
    shellPanel.active.value !== undefined,
)

/** The reference card, which the reading position and the focus fallback look into */
const referenceLayout = useTemplateRef<HTMLElement>('documentEl')
const referenceRoot = useTemplateRef<HTMLElement>('referenceRoot')
const referenceContent = useTemplateRef<HTMLElement>('referenceContent')
const getStickyNavigation = (
  card: HTMLElement,
): {
  element: HTMLElement
  controls: HTMLElement[]
  naturalTop: number
  isDesktop: boolean
} | null => {
  const element = Array.from(
    card.querySelectorAll<HTMLElement>(
      ':scope > :is(.t-doc__sidebar, .t-doc__header)',
    ),
  ).find((element) => element.getClientRects().length > 0)
  if (!element) {
    return null
  }
  const isDesktop = element.matches('.t-doc__sidebar')
  // The rendered content shares the desktop sidebar's grid row and stays in flow.
  const inFlow = isDesktop
    ? (card.querySelector(':scope > .references-rendered') ?? card)
    : card
  return {
    element,
    controls: Array.from(
      element.querySelectorAll<HTMLElement>(
        isDesktop
          ? '.document-selector, [data-scalar-sidebar-actions]'
          : ':scope > header, .document-selector, [data-scalar-sidebar-actions]',
      ),
    ),
    naturalTop: inFlow.getBoundingClientRect().top,
    isDesktop,
  }
}
const getStickyToolbar = (root: HTMLElement): HTMLElement | null => {
  const toolbar = root.querySelector<HTMLElement>(
    ':scope > .references-shell-toolbar',
  )
  return toolbar?.getClientRects().length ? toolbar : null
}
const {
  navigationInset,
  navigationMaxHeight,
  toolbarInset,
  contentInset,
  contentReservation,
} = useRegisteredHeaderOffset(
  referenceRoot,
  referenceLayout,
  referenceContent,
  getStickyNavigation,
  getStickyToolbar,
)

/**
 * The shell mirrors its layout with the document direction. Header measurements are client-only.
 * An embed carries its color mode here, so everything the reference renders is inside it.
 */
const referenceRootAttrs = computed(() => {
  const shellAttrs = isShell.value
    ? {
        'class': ['scalar-app references-shell', embeddedColorModeClass.value],
        'dir': apiReferenceLocalization.direction.value,
        'data-shell-panel': isShellPanelShown.value ? '' : undefined,
      }
    : embeddedColorModeClass.value
      ? { class: embeddedColorModeClass.value }
      : {}

  return navigationInset.value ||
    toolbarInset.value !== undefined ||
    contentInset.value !== undefined
    ? {
        ...shellAttrs,
        style: {
          '--refs-registered-header-offset': navigationInset.value
            ? `${navigationInset.value}px`
            : undefined,
          '--refs-registered-navigation-max-height':
            navigationMaxHeight.value === undefined
              ? undefined
              : `${navigationMaxHeight.value}px`,
          '--refs-registered-toolbar-offset':
            toolbarInset.value === undefined
              ? undefined
              : `${toolbarInset.value}px`,
          '--refs-registered-content-offset':
            contentInset.value === undefined
              ? undefined
              : `${contentInset.value}px`,
          '--refs-measured-content-reservation': contentReservation.value
            ? `${contentReservation.value}px`
            : undefined,
        },
      }
    : shellAttrs
})

/**
 * The element the reader is looking at: the first piece of content that starts at or just below the
 * toolbar, in the left column where people read. Scanning down from the toolbar finds it even when
 * the line itself crosses padding or a container whose inside reflows. Sticky boxes (the example
 * column, for one) stay put while the page scrolls, so they never anchor anything. When nothing
 * qualifies, the section the sidebar marks as current anchors instead.
 */
const findReadingAnchor = (): Element | null => {
  const content = referenceLayout.value?.querySelector('.references-rendered')
  const toolbar = documentRoot?.querySelector('.references-shell-toolbar')
  if (!content || !toolbar) {
    return null
  }

  const area = content.getBoundingClientRect()
  const line = Math.max(area.top, toolbar.getBoundingClientRect().bottom)

  const isPinned = (element: Element): boolean => {
    for (
      let current: Element | null = element;
      current && current !== content;
      current = current.parentElement
    ) {
      const { position } = getComputedStyle(current)
      if (position === 'sticky' || position === 'fixed') {
        return true
      }
    }
    return false
  }

  for (let y = line + 4; y < line + 240; y += 12) {
    for (const fraction of [0.05, 0.15, 0.3]) {
      const hit = documentRoot?.elementFromPoint(
        area.left + area.width * fraction,
        y,
      )
      if (!hit || hit === content || !content.contains(hit)) {
        continue
      }
      const { top, height } = hit.getBoundingClientRect()
      if (top >= line - 4 && height > 0 && height < 240 && !isPinned(hit)) {
        return hit
      }
    }
  }

  const selectedId = sidebarState.selectedItem.value
  const section = selectedId ? documentRoot?.getElementById(selectedId) : null
  return section && content.contains(section) ? section : null
}

/**
 * Opening or closing the panel changes the card's width, and the content reflows with it (operations
 * switch between one and two columns around 900px). Keep what the reader was looking at in place, so
 * the page does not jump to another operation and the address bar keeps pointing at the same one.
 * Runs before the panel renders, measures, then corrects the scroll once the new layout is in.
 */
watch(
  isShellPanelShown,
  () => {
    const anchor = findReadingAnchor()
    if (!anchor) {
      return
    }

    const before = anchor.getBoundingClientRect().top
    void nextTick(() => {
      if (!anchor.isConnected) {
        return
      }
      const shift = anchor.getBoundingClientRect().top - before
      if (Math.abs(shift) >= 1) {
        window.scrollBy({ top: shift, behavior: 'instant' })
      }
    })
  },
  { flush: 'pre' },
)

/** Opens or closes a panel from the toolbar; nothing to open when the panel could not load */
const toggleShellPanel = (panel: ShellPanel): void => {
  if (!hasShellPanel.value) {
    return
  }
  void loadShellPanel()
  shellPanel.toggle(panel)
}

/**
 * Wide localhost screens show the Explore Scalar content in the shell's side panel instead of the
 * dialog. Focus follows it there, unless the button sits in the toolbar right above the panel.
 */
const openGenerateSdk = (): void => {
  if (!hasShellPanel.value) {
    generateSdk.open()
    return
  }

  const fromToolbar =
    getActiveElement(documentRoot)?.closest('.references-shell-toolbar') != null
  void loadShellPanel()
  shellPanel.toggle('sdk', { focus: !fromToolbar })
}

provide(GENERATE_SDK_CONTEXT_SYMBOL, {
  ...generateSdk,
  open: openGenerateSdk,
  panel: {
    id: shellPanel.id,
    active: hasShellPanel,
    expanded: computed(() => shellPanel.active.value === 'sdk'),
  },
})

type SidebarCta = 'mcp' | 'client' | null

/** Exactly one footer call to action may render, so the choice lives in a single computed */
const sidebarCta = computed((): SidebarCta => {
  const { mcp, hideClientButton } = mergedConfig.value

  // An MCP server configured on purpose keeps the connect rows, in the localhost shell too
  if (!mcp?.disabled && (mcp?.name || mcp?.url)) {
    return 'mcp'
  }

  // The localhost shell keeps its tools in the developer toolbar, so the sidebar offers nothing:
  // no API client button, and no "Generate MCP" fan-out for `mcp: {}`
  if (isShell.value) {
    return null
  }

  // mcp.disabled is the existing opt-out for the MCP fan-out; it keeps working
  if (mcp?.disabled) {
    return hideClientButton ? null : 'client'
  }

  // Localhost with developer tools disabled renders like a hosted reference, minus the fan-out
  if (isLocalhost.value) {
    return hideClientButton ? null : 'client'
  }

  // `mcp: {}` off localhost keeps today's "Generate MCP" fan-out
  if (mcp) {
    return 'mcp'
  }

  return hideClientButton ? null : 'client'
})
</script>

<template>
  <div
    ref="referenceRoot"
    v-bind="referenceRootAttrs">
    <!-- Keep a single root with no leading comment: hydration detection reads vnode.el. -->
    <!-- eslint-disable vue/no-v-text-v-html-on-component -->
    <component
      :is="'script'"
      v-if="hydrationState"
      data-scalar-hydration
      type="application/json"
      v-html="hydrationState" />
    <!-- eslint-enable vue/no-v-text-v-html-on-component -->
    <!-- Keep imports at the start of the custom CSS stylesheet. -->
    <!-- eslint-disable vue/no-v-text-v-html-on-component -->
    <component
      :is="'style'"
      v-if="toolbarStyleContent"
      v-html="toolbarStyleContent" />
    <component
      :is="'style'"
      :data-scalar-registered-theme="activeRegisteredTheme?.slug"
      v-html="styleContent" />
    <!-- eslint-enable vue/no-v-text-v-html-on-component -->
    <!-- Localhost only, in a single conditional so a hosted root gains one placeholder at most -->
    <template v-if="isShell">
      <!-- The developer toolbar as a sticky bar above the whole reference. It renders before the
           document loads, so the card does not shift down when it arrives. -->
      <DeveloperTools
        v-model:overrides="configurationOverrides"
        :activePanel="shellPanel.active.value"
        class="references-developer-tools references-shell-toolbar"
        :configuration="mergedConfig"
        :externalUrls="mergedConfig.externalUrls"
        :panelId="shellPanel.id"
        variant="shell"
        :workspace="
          workspaceStore.workspace.activeDocument ? workspaceStore : undefined
        "
        @togglePanel="toggleShellPanel" />
      <!-- The side panel beside the card, for the tool picked in the toolbar -->
      <component
        :is="ShellPanelComponent"
        v-if="isShellPanelShown"
        :id="shellPanel.id"
        v-model:overrides="configurationOverrides"
        class="references-shell-panel"
        :configuration="mergedConfig"
        :documentKey="workspaceStore.workspace['x-scalar-active-document']"
        :externalUrls="mergedConfig.externalUrls"
        :focusRequest="shellPanel.focusRequest.value"
        :integration="mergedConfig._integration"
        :panel="shellPanel.active.value"
        :url="documentUrl"
        :workspace="
          workspaceStore.workspace.activeDocument ? workspaceStore : undefined
        "
        @close="shellPanel.close({ restoreFocus: true })"
        @focusin="shellPanelHadFocus = true"
        @focusout="onShellPanelFocusOut" />
      <!-- The card's rounded frame, stuck to the viewport while the page scrolls -->
      <div
        aria-hidden="true"
        class="references-shell-frame" />
      <!-- One-time invitation to the API Hosting beta, once the document is on screen, and only when
           this machine serves the page to itself: the shell also covers `.test` and other reserved
           names, which can be shared sites. It opens only after the other documents have loaded in
           the background, but it notices someone starting to read from the moment it mounts. The
           popup renders in a portal, so where it sits here does not matter. -->
      <ApiHostingBetaPrompt
        v-if="
          workspaceStore.workspace.activeDocument && isLocalDevelopmentPage()
        "
        :integration="mergedConfig._integration"
        :ready="hasPreloadedDocuments" />
    </template>
    <div
      ref="documentEl"
      class="scalar-app scalar-api-reference references-layout"
      :class="[
        {
          'scalar-api-references-standalone-mobile': mergedConfig.showSidebar,
          'scalar-scrollbars-obtrusive': obtrusiveScrollbars,
          'references-editable': mergedConfig.isEditable,
          'references-sidebar': mergedConfig.showSidebar,
          'references-sidebar-mobile-open': isSidebarOpen,
          'references-classic': mergedConfig.layout === 'classic',
          'references-shell-card': isShell,
        },
        $attrs.class,
      ]"
      :dir="apiReferenceLocalization.direction.value"
      :lang="documentLang">
      <!-- The Explore Scalar dialog Generate SDK opens where the side panel has no room -->
      <GenerateSdkDialog
        v-if="generateSdk.enabled.value"
        :externalUrls="mergedConfig.externalUrls"
        :morphStickers="false"
        :state="generateSdk.dialog"
        :url="documentUrl"
        :usesViewTransition="false"
        :workspace="workspaceStore" />

      <!-- Agent Scalar -->
      <AgentScalarDrawer
        v-if="agent.agentEnabled.value && hasOpenedAgent"
        :agentScalarConfiguration="configList[activeSlug]?.agent"
        :externalUrls="mergedConfig.externalUrls"
        :workspaceStore />

      <!-- Mobile Header and Sidebar when in modern layout -->

      <MobileHeader
        v-if="mergedConfig.layout === 'modern'"
        :breadcrumb="breadcrumb"
        :isSidebarOpen="isSidebarOpen"
        :showSidebar="mergedConfig.showSidebar"
        @toggleSidebar="() => (isSidebarOpen = !isSidebarOpen)">
        <template #search>
          <SearchButton
            v-if="!mergedConfig.hideSearch"
            class="my-2"
            :document="activeSearchableDocument"
            :eventBus="eventBus"
            :hideModels="mergedConfig.hideModels"
            :modelsSectionLabel="mergedConfig.modelsSectionLabel"
            :searchHotKey="mergedConfig.searchHotKey"
            :showSidebar="mergedConfig.showSidebar"
            teleportModal />
        </template>
        <template #sidebar="{ sidebarClasses }">
          <ScalarSidebar
            v-if="mergedConfig.showSidebar && mergedConfig.layout === 'modern'"
            :aria-label="
              apiReferenceLocalization.translate('navigation.sidebarFor', {
                name:
                  workspaceStore.workspace.activeDocument?.info?.title ?? '',
              })
            "
            class="t-doc__sidebar"
            :class="sidebarClasses"
            :getHref="getSidebarItemHref"
            :isExpanded="sidebarState.isExpanded"
            :isSelected="sidebarState.isSelected"
            :items="sidebarItems"
            layout="reference"
            :options="sidebarOptions"
            @selectItem="(id) => handleSelectSidebarEntry(id, 'sidebar')"
            @toggleGroup="
              (id: string) =>
                sidebarState.setExpanded(id, !sidebarState.isExpanded(id))
            ">
            <template #header>
              <!-- Wrap in a div when slot is filled -->
              <DocumentSelector
                v-if="documentOptionList.length > 1"
                :modelValue="activeSlug"
                :options="documentOptionList"
                @update:modelValue="changeSelectedDocument" />

              <!-- Search -->
              <div
                v-show="!mergedConfig.hideSearch"
                class="flex gap-1.5 px-3 pt-3"
                data-scalar-sidebar-actions>
                <template v-if="!mergedConfig.hideSearch">
                  <SearchButton
                    :document="activeSearchableDocument"
                    :eventBus="eventBus"
                    :hideModels="mergedConfig.hideModels"
                    :modelsSectionLabel="mergedConfig.modelsSectionLabel"
                    :searchHotKey="mergedConfig.searchHotKey" />

                  <AgentScalarButton v-if="agent.agentEnabled.value" />
                </template>
              </div>

              <!-- Sidebar Start -->
              <slot
                name="sidebar-start"
                v-bind="slotProps" />
            </template>
            <template #before>
              <!-- AsyncAPI filters appear when there are options to select -->
              <AsyncApiSidebarFilters
                v-model:protocol="selectedProtocol"
                v-model:server="selectedServer"
                v-model:tag="selectedTag"
                :document="activeAsyncApiDocument"
                :entries="unfilteredSidebarItems" />
              <ScalarSidebarSection
                v-if="activeAsyncApiDocument"
                class="asyncapi-sidebar-document-section">
                Document
              </ScalarSidebarSection>
            </template>
            <template #footer>
              <slot
                name="sidebar-end"
                v-bind="slotProps">
                <!-- We default the sidebar footer to the standard scalar elements -->
                <ScalarSidebarFooter class="darklight-reference">
                  <OpenApiClientButton
                    v-if="sidebarCta === 'client'"
                    buttonSource="sidebar"
                    :integration="mergedConfig._integration"
                    :isDevelopment="isDevelopment"
                    :url="documentUrl" />
                  <OpenMCPButton
                    v-if="sidebarCta === 'mcp'"
                    :config="mergedConfig.mcp"
                    :externalUrls="mergedConfig.externalUrls"
                    :url="documentUrl"
                    :workspace="workspaceStore" />
                  <template #description>
                    <a
                      class="no-underline hover:underline"
                      :href="poweredByUrl"
                      rel="noopener"
                      target="_blank">
                      {{
                        apiReferenceLocalization.translate(
                          'footer.poweredByScalar',
                        )
                      }}
                    </a>
                  </template>
                  <!-- Override the dark mode toggle slot to hide it -->
                  <template #toggle>
                    <ScalarColorModeToggleButton
                      v-if="
                        !mergedConfig.hideDarkModeToggle &&
                        !mergedConfig.forceDarkModeState
                      "
                      :modelValue="colorMode === 'dark'"
                      @update:modelValue="() => toggleColorMode()" />
                    <span v-else />
                  </template>
                </ScalarSidebarFooter>
              </slot>
            </template>
          </ScalarSidebar>
        </template>
      </MobileHeader>

      <!-- Crawler-only navigation: exposes every sidebar URL in the server-rendered HTML -->
      <!-- Passing the same `sidebarOptions` the interactive sidebar reads (see the
           ScalarSidebar below) keeps both filtering the tree identically, so the crawler
           list can never drift from what the sidebar would show. -->
      <CrawlerNav
        v-if="showCrawlerNav"
        :basePath="basePath"
        :isMultiDocument="isMultiDocument"
        :items="sidebarItems"
        :options="sidebarOptions" />

      <!-- Primary Content -->
      <main
        ref="referenceContent"
        :aria-label="
          apiReferenceLocalization.translate('navigation.mainContent', {
            name: workspaceStore.workspace.activeDocument?.info?.title ?? '',
          })
        "
        class="references-rendered"
        :inert="agent.showAgent.value">
        <Content
          :authStore="clientStore.auth"
          :clientDocument="clientStore.workspace.activeDocument"
          :contextChain
          :document="workspaceStore.workspace.activeDocument"
          :documentSlug="activeSlug"
          :documents="workspaceStore.workspace.documents"
          :environment
          :eventBus
          :expandedItems="sidebarState.expandedItems.value"
          :expansion="expansion"
          :headingSlugGenerator="
            mergedConfig.generateHeadingSlug ??
            ((heading) => `${activeSlug}/description/${heading.slug}`)
          "
          :infoSectionId
          :items="sidebarItems"
          :navigationHref="getNavigationHref"
          :options="runtimeConfig"
          :scrollTargetId="scrollTargetId"
          :xScalarDefaultClient="
            clientStore.workspace['x-scalar-default-client']
          "
          :xScalarDefaultExample="
            clientStore.workspace['x-scalar-default-example']
          ">
          <template #start>
            <!-- Placeholder intersection observer that emits an empty string to clear the hash when scrolled to the top -->
            <div ref="documentStartRef" />

            <DeveloperTools
              v-if="
                isMounted && !isShell && workspaceStore.workspace.activeDocument
              "
              v-model:overrides="configurationOverrides"
              class="references-developer-tools"
              :configuration="mergedConfig"
              :externalUrls="mergedConfig.externalUrls"
              :workspace="workspaceStore" />

            <ClassicHeader v-if="mergedConfig.layout === 'classic'">
              <div class="w-64 empty:hidden">
                <DocumentSelector
                  v-if="documentOptionList.length > 1"
                  :modelValue="activeSlug"
                  :options="documentOptionList"
                  @update:modelValue="changeSelectedDocument" />
              </div>
              <SearchButton
                v-if="!mergedConfig.hideSearch"
                class="t-doc__sidebar max-w-64"
                :document="activeSearchableDocument"
                :eventBus="eventBus"
                :hideModels="mergedConfig.hideModels"
                :modelsSectionLabel="mergedConfig.modelsSectionLabel"
                :searchHotKey="mergedConfig.searchHotKey" />
              <template #dark-mode-toggle>
                <ScalarColorModeToggleIcon
                  v-if="
                    !mergedConfig.hideDarkModeToggle &&
                    !mergedConfig.forceDarkModeState
                  "
                  class="text-c-2 hover:text-c-1"
                  :mode="colorMode"
                  style="transform: scale(1.4)"
                  variant="icon"
                  @click="() => toggleColorMode()" />
              </template>
            </ClassicHeader>
            <div
              v-if="mergedConfig.layout === 'classic' && activeAsyncApiDocument"
              class="mx-auto w-full max-w-[var(--refs-content-max-width)] px-6 pb-4">
              <div class="max-w-64">
                <AsyncApiSidebarFilters
                  is="div"
                  v-model:protocol="selectedProtocol"
                  v-model:server="selectedServer"
                  v-model:tag="selectedTag"
                  :document="activeAsyncApiDocument"
                  :entries="unfilteredSidebarItems" />
              </div>
            </div>
            <slot
              name="content-start"
              v-bind="slotProps" />
          </template>
          <template #end>
            <slot
              name="content-end"
              v-bind="slotProps" />
          </template>
        </Content>
      </main>
      <!-- Optional Footer -->
      <div
        v-if="$slots.footer"
        class="references-footer">
        <slot
          name="footer"
          v-bind="slotProps" />
      </div>
      <!-- Client Modal mount point -->
      <div ref="modal" />
      <!--
        The Test Request button shows the download itself. This region is always present, so a
        screen reader announces the wait when the text appears.
      -->
      <div
        class="sr-only"
        role="status">
        {{
          clientLoadingStatus === 'loading'
            ? apiReferenceLocalization.translate('operation.testRequestLoading')
            : ''
        }}
      </div>
    </div>
    <ScalarToasts />
    <div
      v-if="teleportTargetId"
      :id="teleportTargetId"
      class="scalar-teleport-root contents" />
  </div>
</template>

<style>
/** Used to check if css is loaded */
:root {
  --scalar-loaded-api-reference: true;
}

.asyncapi-sidebar-document-section > .group\/spacer-after {
  height: 0;
}
</style>
<style scoped>
/* Configurable Layout Variables */
@layer scalar-config {
  .scalar-api-reference {
    /* Resolve the desktop reservation on the card, which owns the sidebar inset. */
    --refs-manual-header-offset: var(--scalar-custom-header-height, 0px);
    /* A measured inset already includes any part reserved by the host. */
    --refs-host-header-offset: var(
      --refs-registered-header-offset,
      var(--refs-manual-header-offset)
    );
    /* The header height */
    --refs-manual-header-height: calc(
      var(--scalar-custom-header-height, 0px) + var(--scalar-header-height, 0px)
    );
    --refs-header-height: var(--refs-manual-header-height);
    --refs-content-reservation: var(--refs-header-height, 0px);
    --refs-manual-viewport-offset: calc(
      var(--refs-content-reservation) + var(--refs-content-offset, 0px)
    );
    /* Keep automatic content clearance separate from the sidebar's authored inset. */
    --refs-registered-scroll-offset: var(
      --refs-registered-content-offset,
      none
    );
    --refs-content-header-height: var(--refs-registered-content-offset);
    /* The offset of visible references content (minus headers) */
    --refs-viewport-offset: calc(
      var(--refs-content-header-height, var(--refs-header-height, 0px)) +
        var(--refs-content-offset, 0px)
    );
    /* The calculated height of visible references content (minus headers) */
    --refs-viewport-height: calc(
      var(--full-height, 100dvh) - var(--refs-viewport-offset, 0px)
    );
    /* The width of the sidebar */
    --refs-sidebar-width: var(--scalar-sidebar-width, 0px);
    --refs-sidebar-chrome-height: var(--scalar-header-height, 0px);
    --refs-sidebar-top: calc(
      var(--refs-registered-header-offset) + var(--refs-sidebar-chrome-height)
    );
    /* The height of the sidebar */
    --refs-sidebar-height: calc(
      var(--full-height, 100dvh) -
        var(--refs-sidebar-top, var(--refs-header-height, 0px))
    );
    /* The maximum width of the content column */
    --refs-content-max-width: var(--scalar-content-max-width, 1540px);
  }

  @media (width >= 1000px) {
    .scalar-api-reference > :deep(.t-doc__sidebar) {
      --refs-manual-header-offset: calc(
        var(--refs-header-height) - var(--refs-sidebar-chrome-height)
      );
      --refs-configured-header-offset: calc(
        var(--refs-manual-header-height) - var(--refs-sidebar-chrome-height)
      );
    }
  }

  .scalar-api-reference.references-classic {
    /* Classic layout is wider */
    --refs-content-max-width: var(--scalar-content-max-width, 1420px);
    min-height: 100dvh;
    --refs-sidebar-width: 0;
  }
}
.t-doc__sidebar {
  z-index: 10;
}

/* ----------------------------------------------------- */
/* References Layout */
.references-layout {
  /* Try to fill the container */
  min-height: 100dvh;
  min-width: 100%;
  max-width: 100%;
  flex: 1;

  /*
  Calculated by a resize observer and set in the style attribute
  Falls back to the viewport height
  */
  --full-height: 100dvh;

  /* Grid layout */
  display: grid;
  grid-template-rows: var(--scalar-header-height, 0px) repeat(2, auto);
  grid-template-columns: auto 1fr;
  grid-template-areas:
    'header header'
    'navigation rendered'
    'footer footer';

  background: var(--scalar-background-1);
}

.references-editor {
  grid-area: editor;
  display: flex;
  min-width: 0;
  background: var(--scalar-background-1);
}

.references-rendered {
  position: relative;
  grid-area: rendered;
  min-width: 0;
  background: var(--scalar-background-1);
}
.scalar-api-reference.references-classic,
.references-classic .references-rendered {
  height: initial !important;
  max-height: initial !important;
}
/* Give the classic layout some breathing room at the end of the scroll */
.references-classic .references-rendered {
  padding-bottom: 80px;
}

@layer scalar-config {
  .references-sidebar {
    /* Set a default width if references are enabled */
    --refs-sidebar-width: var(--scalar-sidebar-width, 288px);
  }
}

/* Footer */
.references-footer {
  grid-area: footer;
}
/* ----------------------------------------------------- */
/* Responsive / Mobile Layout */

/*
 * Stop just below the `lg` breakpoint (1000px). The sidebar visibility is driven
 * by Tailwind's `lg:` variant, which is `min-width: 1000px` and therefore treats
 * exactly 1000px as desktop. A `max-width: 1000px` query would make the grid
 * switch to the mobile (stacked) layout at the very same width, so the desktop
 * sidebar would render on top of the content. `width < 1000px` is the exact
 * complement of `lg:` (`width >= 1000px`), keeping the two in sync.
 */
@media (width < 1000px) {
  /* Keep toolbar hidden on mobile without forcing desktop display mode. */
  .references-developer-tools {
    display: none;
  }

  /* Stack view on mobile */
  .references-layout {
    --refs-registered-scroll-offset: var(--refs-registered-header-offset, none);
    --refs-content-header-height: max(
      var(--refs-measured-content-reservation, 0px),
      var(--refs-sidebar-top)
    );
    /* Adjust the sidebar height to the viewport height minus the header height */
    --refs-sidebar-height: calc(
      var(--full-height, 100dvh) - var(--refs-host-header-offset)
    );

    grid-template-columns: 100%;
    grid-template-rows: var(--scalar-header-height, 0px) 0px auto auto;

    grid-template-areas:
      'header'
      'navigation'
      'rendered'
      'footer';
  }
  .references-editable {
    grid-template-areas:
      'header'
      'navigation'
      'editor';
  }

  .references-rendered {
    position: static;
  }
}

/* ----------------------------------------------------- */
/* Localhost Shell */

/*
 * Localhost only (see `isShell` in the script). The toolbar leaves the content column for a sticky
 * bar above the whole reference, which becomes a bordered card on a tinted backdrop, with an
 * optional side panel next to it. The page keeps scrolling as a whole: the card grows with the
 * document, and only the toolbar, the sidebar, the frame around the card and the panel stick.
 *
 * The root is a grid: the toolbar on top, the card in the first column, and the panel in a second
 * column that only takes room while a panel is open, so the card narrows to make space for it.
 *
 * Scoped to the breakpoint that shows the toolbar, so narrow viewports keep the plain layout.
 */
@media (width >= 1000px) {
  .references-shell {
    /* The toolbar reads this for its height, so the offsets below always match what it renders */
    --refs-shell-toolbar-height: 48px;
    /* Breathing room between the card and the viewport edge, and between the card and the panel */
    --refs-shell-gutter: 8px;
    /* Where the card starts: below an embedding page's own sticky header and the toolbar */
    --refs-shell-top: calc(
      var(
          --refs-registered-toolbar-offset,
          var(--scalar-custom-header-height, 0px)
        ) +
        var(--refs-shell-toolbar-height)
    );
    /* How tall the frame and the panel are while they stick: the viewport below the toolbar */
    --refs-shell-stuck-height: calc(
      100dvh - var(--refs-shell-top) - var(--refs-shell-gutter)
    );
    --refs-shell-panel-width: clamp(320px, 28vw, 400px);
    --refs-shell-backdrop: var(--scalar-background-2);

    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: var(--refs-shell-toolbar-height) auto;
    padding: 0 var(--refs-shell-gutter) var(--refs-shell-gutter);
    background: var(--refs-shell-backdrop);
  }

  /* Darker than the card rather than lighter, so it still reads as a backdrop */
  .dark-mode .references-shell,
  .references-shell.dark-mode {
    --refs-shell-backdrop: color-mix(
      in srgb,
      var(--scalar-background-1) 25%,
      black 75%
    );
  }

  .references-shell-toolbar {
    --refs-manual-header-offset: var(--scalar-custom-header-height, 0px);
    /*
     * A sticky grid item only sticks within its own grid area, so the toolbar spans the whole grid
     * and sits at the top of it, while the first row keeps its height free.
     */
    grid-area: 1 / 1 / -1 / -1;
    align-self: start;
    position: sticky;
    /* Below an embedding page's own sticky header, like the sidebar */
    top: var(
      --refs-registered-toolbar-offset,
      var(--refs-manual-header-offset)
    );
    /* Above the frame and the panel, so its buttons sit on top of the backdrop the frame paints */
    z-index: 20;
    background: var(--refs-shell-backdrop);
  }

  .references-shell-card {
    grid-area: 2 / 1;
    /* Fill the viewport below the toolbar, so a short document still ends at the frame */
    min-height: var(--refs-shell-stuck-height);
  }

  /*
   * The frame sits on the card and sticks to the viewport, so the rounded corners stay in view while
   * the page scrolls underneath. Its shadow paints the backdrop outside the rounded rectangle: over
   * the card's own square corners, the sticky sidebar, and whatever has scrolled past the bottom
   * edge. The clip keeps that shadow within a gutter of the frame (none above it, where the toolbar
   * is), so it never covers an embedding page's header or footer.
   *
   * It sticks within the card's grid area, so it follows the card's end when the page has more
   * content after the reference. Above the sidebar and the context bar, below the panel and toolbar.
   */
  .references-shell-frame {
    grid-area: 2 / 1;
    align-self: start;
    position: sticky;
    top: var(--refs-shell-top);
    z-index: 15;
    height: var(--refs-shell-stuck-height);
    border: var(--scalar-border-width) solid var(--scalar-border-color);
    border-radius: var(--scalar-radius-lg);
    box-shadow: 0 0 0 100vmax var(--refs-shell-backdrop);
    clip-path: inset(
      0 calc(-1 * var(--refs-shell-gutter)) calc(-1 * var(--refs-shell-gutter))
    );
    pointer-events: none;
  }

  /*
   * The open side panel: its own column, so the card narrows next to it, and sticky like the frame.
   * Below the toolbar, which it slides under when the card ends before the page does. Dropdowns
   * inside it are teleported, so they still open above the toolbar.
   */
  .references-shell-panel {
    grid-area: 2 / 2;
    align-self: start;
    position: sticky;
    top: var(--refs-shell-top);
    z-index: 16;
    width: var(--refs-shell-panel-width);
    /* As tall as the frame, so every panel's card ends at the same bottom edge as the reference */
    height: var(--refs-shell-stuck-height);
    margin-inline-start: var(--refs-shell-gutter);
    transform-origin: top center;
    animation: refs-shell-panel-in 180ms cubic-bezier(0.32, 0.72, 0, 1);
  }

  /*
   * Keyboard focus scrolls a control to the top edge when moving up the page, where the toolbar
   * would cover it. Sections already leave that room through their own scroll margin, and so do
   * deep-link targets (anything with an id), which keep theirs. The ids Headless UI generates for
   * its pickers and tabs do not make them targets, so those controls get the room too. Only the
   * content needs it: the sidebar scrolls on its own, below the toolbar.
   *
   * Inside an operation the request bar is stuck below the toolbar and takes room of its own
   * (see ModernLayout.vue in @scalar/blocks).
   */
  .references-shell-card
    .references-rendered
    :deep(
      :is(
        a[href],
        button,
        input,
        select,
        textarea,
        summary,
        [tabindex]:not([tabindex='-1'])
      ):not([id]:not([id^='headlessui-']))
    ) {
    scroll-margin-top: calc(
      var(--refs-content-header-height, var(--refs-header-height)) +
        var(--refs-operation-bar-clearance, 0px) + 8px
    );
  }

  /*
   * The agent drawer flies out from under the sidebar and stays inside the card, the way it does
   * across the window on a hosted reference. The drawer and its backdrop keep their own stacking,
   * below the sidebar, the frame, the panel and the toolbar: the sidebar hides the drawer's shadow
   * and its slide-in, and the frame keeps the card's rounded corners and border on top.
   *
   * Both follow the card's visible edges instead of the window's: below the toolbar, above the
   * bottom gutter, and inside the end gutter (or the open panel). The drawer starts at the
   * sidebar's edge and stops 48px short of the card's end, as it stops short of the window's edge
   * on a hosted reference, where the backdrop shows through.
   *
   * Doubled classes: the drawer's own narrow-screen rules still match at exactly 1000px.
   */
  .references-shell :deep(.agent-scalar-overlay.agent-scalar-overlay),
  .references-shell :deep(.agent-scalar.agent-scalar) {
    --refs-shell-agent-end: var(--refs-shell-gutter);
    z-index: 10;
  }
  .references-shell[data-shell-panel]
    :deep(.agent-scalar-overlay.agent-scalar-overlay),
  .references-shell[data-shell-panel] :deep(.agent-scalar.agent-scalar) {
    --refs-shell-agent-end: calc(
      var(--refs-shell-gutter) * 2 + var(--refs-shell-panel-width)
    );
  }
  .references-shell :deep(.agent-scalar-overlay.agent-scalar-overlay) {
    inset: var(--refs-shell-top) var(--refs-shell-agent-end)
      var(--refs-shell-gutter) var(--refs-shell-gutter);
  }
  .references-shell :deep(.agent-scalar.agent-scalar) {
    inset: var(--refs-shell-top) calc(var(--refs-shell-agent-end) + 48px)
      var(--refs-shell-gutter)
      calc(var(--refs-shell-gutter) + var(--refs-sidebar-width));
  }
  /* The classic layout has no sidebar, and its unitless 0 width would make the sum above invalid */
  .references-shell :deep(.references-classic .agent-scalar.agent-scalar) {
    left: var(--refs-shell-gutter);
  }

  @layer scalar-config {
    .scalar-api-reference.references-shell-card {
      --refs-sidebar-chrome-height: calc(
        var(--scalar-header-height, 0px) + var(--refs-shell-toolbar-height)
      );
      --refs-manual-header-height: calc(
        var(--refs-manual-header-offset) + var(--refs-sidebar-chrome-height)
      );
      --refs-registered-scroll-offset: var(
        --refs-registered-toolbar-offset,
        none
      );
      /* Content jumps clear the moved toolbar while the sidebar keeps its manual reservation. */
      --refs-content-header-height: max(
        var(--refs-measured-content-reservation, 0px),
        calc(
          var(--refs-registered-toolbar-offset) +
            var(--refs-sidebar-chrome-height)
        )
      );
      /*
       * Stop at the card's bottom edge. A sidebar as tall as the viewport would be pushed up under
       * the toolbar once the card's bottom gutter scrolls into view.
       */
      --refs-sidebar-height: calc(
        var(--full-height, 100dvh) -
          var(--refs-sidebar-top, var(--refs-header-height, 0px)) -
          var(--refs-shell-gutter) - var(--scalar-border-width)
      );
    }
  }
}

/* The panel only exists at the toolbar's breakpoint; the script closes it below that */
@media (width < 1000px) {
  .references-shell-panel {
    display: none;
  }
}

/* Scales in place rather than sliding, so it never pokes past the viewport edge or needs mirroring */
@keyframes refs-shell-panel-in {
  from {
    opacity: 0;
    scale: 0.985;
  }
}

@media (prefers-reduced-motion: reduce) {
  .references-shell-panel {
    animation: none;
  }
}
</style>
<style scoped>
/**
* Sidebar CSS for standalone
* TODO: @brynn move this to the sidebar block OR the ApiReferenceStandalone component
* when the new elements are available
*/
/* Match the layout breakpoint above so the mobile header height is only applied below `lg`. */
@media (width < 1000px) {
  .scalar-api-references-standalone-mobile:not(.references-classic) {
    --scalar-header-height: 50px;
  }
}
</style>
<style scoped>
.darklight-reference {
  width: 100%;
  margin-top: auto;
}
</style>
