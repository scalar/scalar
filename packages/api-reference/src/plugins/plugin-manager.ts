import type { MarkdownRenderHook } from '@scalar/helpers/markdown/markdown-render-hook'
import type { ClientPlugin } from '@scalar/oas-utils/helpers'
import type {
  ActionViewComponent,
  ApiReferencePlugin as OriginalApiReferencePlugin,
  PluginAuthState,
  PluginDocumentType,
  PluginTheme,
  SpecificationExtension,
  ViewComponent,
} from '@scalar/types/api-reference'

export type ApiReferencePlugin = OriginalApiReferencePlugin

export type { PluginAuthState }

type CreatePluginManagerParams = {
  plugins?: ApiReferencePlugin[]
  /**
   * Read-only accessor for the global authentication state.
   *
   * Passed through to plugin lifecycle hooks and exposed via `getAuthState`, letting plugins read
   * stored secrets and the selected security schemes without being able to mutate them.
   */
  auth?: PluginAuthState
  /**
   * Whether a built-in theme already uses a slug, so a plugin cannot take it.
   *
   * Passed in rather than imported, because `@scalar/themes` contains the CSS of every built-in theme and this
   * module is also published on its own as `@scalar/api-reference/plugins`.
   */
  isReservedThemeSlug?: (slug: string) => boolean
}

/** Explain why a theme is missing. Only in the browser, so a server does not log it for every request. */
const warnSkippedTheme = (pluginName: string, reason: string): void => {
  if (typeof window !== 'undefined') {
    console.warn(`[@scalar/api-reference] Skipped a theme from the plugin "${pluginName}": ${reason}.`)
  }
}

/**
 * A no-op auth state used when no accessor is provided (e.g. in tests or a standalone manager).
 * It reports an empty authentication state so plugins can call the read methods unconditionally.
 */
const createEmptyAuthState = (): PluginAuthState => ({
  export: () => ({}),
  getAuthSecrets: () => undefined,
  getAuthSelectedSchemas: () => undefined,
})

/** Plugin view slots that can render custom components in the content area */
const PLUGIN_VIEW_NAMES = ['content.start', 'content.end'] as const

type PluginViewName = (typeof PLUGIN_VIEW_NAMES)[number]

/** Plugin view slots that render inline in the header actions of an entry. They have no sidebar entries. */
export type PluginActionViewName = 'asyncapi.operation.actions' | 'asyncapi.channel.actions'

/** A plugin view component paired with the stable id used for the DOM and sidebar navigation */
export type PluginViewComponent = ViewComponent & { id: string }

/** A sidebar entry contributed by a plugin view */
type PluginSidebarEntry = {
  id: string
  label: string
  viewName: PluginViewName
}

/**
 * Build a stable, unique id for a plugin view component.
 *
 * The same id is used as the DOM element id (so scroll navigation can find it) and as the
 * sidebar navigation entry id (so clicking it scrolls to the element). Keeping both in sync
 * is what lets plugin views participate in the existing scroll-spy and navigation logic.
 *
 * The id is prefixed with the document slug so it matches the navigation id convention. That is
 * what lets URL deep-linking work: `getIdFromUrl` re-prepends the document slug on initial load,
 * so a hash like `plugin-view/<plugin>/<view>/<index>` resolves back to this exact id.
 */
const getPluginViewId = (documentSlug: string, pluginName: string, viewName: PluginViewName, index: number): string =>
  `${documentSlug}/plugin-view/${pluginName}/${viewName}/${index}`

/**
 * Create the plugin manager store
 *
 * This store manages all plugins registered with the API client
 */
export const createPluginManager = ({
  plugins = [],
  auth,
  isReservedThemeSlug = () => false,
}: CreatePluginManagerParams) => {
  const registeredPlugins = new Map<string, ReturnType<ApiReferencePlugin>>()

  // Fall back to an empty read-only auth state so hooks and `getAuthState` always have an accessor.
  const authState = auth ?? createEmptyAuthState()

  // Register initial plugins
  plugins.forEach((plugin) => {
    const pluginInstance = plugin()
    registeredPlugins.set(pluginInstance.name, pluginInstance)
  })

  /**
   * Every plugin's themes, in registration order. Plugin output is not validated at runtime (and `pluginUrls`
   * modules are plain JavaScript), so entries that cannot be used are skipped here. The first theme with a slug
   * wins, as with document types.
   */
  const themes: PluginTheme[] = []
  for (const plugin of registeredPlugins.values()) {
    for (const theme of Array.isArray(plugin.themes) ? plugin.themes : []) {
      if (typeof theme?.slug !== 'string' || !theme.slug || typeof theme.theme !== 'string') {
        warnSkippedTheme(plugin.name, 'it has no slug or no CSS')
      } else if (isReservedThemeSlug(theme.slug)) {
        warnSkippedTheme(plugin.name, `"${theme.slug}" is a built-in theme name`)
      } else if (themes.some(({ slug }) => slug === theme.slug)) {
        warnSkippedTheme(plugin.name, `"${theme.slug}" is already registered`)
      } else {
        const name = typeof theme.name === 'string' && theme.name.trim() ? theme.name : theme.slug
        themes.push({ ...theme, name })
      }
    }
  }

  return {
    /** The themes plugins added to the list of available themes, in registration order */
    getThemes: (): PluginTheme[] => themes,
    /** Markdown enhancements from explicitly registered plugins. */
    getMarkdownRenderHooks: (): MarkdownRenderHook[] =>
      Array.from(registeredPlugins.values()).flatMap((plugin) => (plugin.markdown ? [plugin.markdown] : [])),
    /**
     * Get all extensions with the given name from registered plugins
     */
    getSpecificationExtensions: (name: `x-${string}`): SpecificationExtension[] => {
      const extensions: SpecificationExtension[] = []

      for (const plugin of registeredPlugins.values()) {
        for (const extension of plugin.extensions) {
          if (extension.name === name) {
            extensions.push(extension)
          }
        }
      }

      return extensions
    },

    /**
     * Get all components for a specific view from registered plugins.
     *
     * Each component carries a stable `id` (scoped to the active document slug) so the rendered
     * DOM element and the sidebar entry (see `getSidebarEntries`) share the same id and stay in
     * sync for scroll navigation and deep-linking.
     */
    getViewComponents: (viewName: PluginViewName, documentSlug: string): PluginViewComponent[] => {
      const components: PluginViewComponent[] = []

      for (const plugin of registeredPlugins.values()) {
        const viewComponents = plugin.views?.[viewName]
        if (viewComponents) {
          viewComponents.forEach((component: ViewComponent, index: number) => {
            components.push({ ...component, id: getPluginViewId(documentSlug, plugin.name, viewName, index) })
          })
        }
      }

      return components
    },

    /**
     * Get all header action components for an entry type from registered plugins, in registration order.
     *
     * Action views render inline next to the built-in actions, so they carry no id and never become
     * sidebar entries.
     */
    getActionComponents: (viewName: PluginActionViewName): ActionViewComponent[] =>
      Array.from(registeredPlugins.values()).flatMap((plugin) => {
        const components = plugin.views?.[viewName]
        return Array.isArray(components) ? components : []
      }),

    /**
     * Get all document types contributed by registered plugins, in registration order.
     */
    getDocumentTypes: (): PluginDocumentType[] =>
      Array.from(registeredPlugins.values()).flatMap((plugin) => plugin.documentTypes ?? []),

    /**
     * Get the document type with the given identifier (the `x-scalar-document-type` of a document).
     */
    getDocumentType: (type: string): PluginDocumentType | undefined => {
      for (const plugin of registeredPlugins.values()) {
        const documentType = plugin.documentTypes?.find((candidate) => candidate.type === type)
        if (documentType) {
          return documentType
        }
      }
      return undefined
    },

    /**
     * Notify all plugins that the API Reference has been initialized
     */
    notifyInit: (config: Record<string, unknown>): void => {
      for (const plugin of registeredPlugins.values()) {
        plugin.hooks?.onInit?.({ config, auth: authState })
      }
    },

    /**
     * Notify all plugins that the configuration has changed
     */
    notifyConfigChange: (config: Record<string, unknown>): void => {
      for (const plugin of registeredPlugins.values()) {
        plugin.hooks?.onConfigChange?.({ config, auth: authState })
      }
    },

    /**
     * Get the read-only accessor for the global authentication state.
     *
     * Plugin view components can call this (via `usePluginManager`) to read stored secrets and the
     * selected security schemes. Returns an empty auth state when no accessor was provided.
     */
    getAuthState: (): PluginAuthState => authState,

    /**
     * Notify all plugins that the API Reference is being destroyed
     */
    notifyDestroy: (): void => {
      for (const plugin of registeredPlugins.values()) {
        plugin.hooks?.onDestroy?.()
      }
    },

    /**
     * Get all client plugins provided by registered plugins
     */
    getApiClientPlugins: (): ClientPlugin[] => {
      const apiClientPlugins: ClientPlugin[] = []

      for (const plugin of registeredPlugins.values()) {
        if (plugin.apiClientPlugins) {
          apiClientPlugins.push(...(plugin.apiClientPlugins as ClientPlugin[]))
        }
      }

      return apiClientPlugins
    },

    /**
     * Get all sidebar entries contributed by plugin views.
     *
     * Only views that opt in via `sidebar.show` are returned. Each entry's `id` matches the
     * id of the rendered component (see `getViewComponents`), so the API Reference can add it
     * to the sidebar navigation and scrolling/active-tracking work out of the box.
     */
    getSidebarEntries: (documentSlug: string): PluginSidebarEntry[] => {
      const entries: PluginSidebarEntry[] = []

      for (const plugin of registeredPlugins.values()) {
        for (const viewName of PLUGIN_VIEW_NAMES) {
          const viewComponents = plugin.views?.[viewName]
          viewComponents?.forEach((component: ViewComponent, index: number) => {
            if (component.sidebar?.show && component.sidebar.label) {
              entries.push({
                id: getPluginViewId(documentSlug, plugin.name, viewName, index),
                label: component.sidebar.label,
                viewName,
              })
            }
          })
        }
      }

      return entries
    },
  }
}

export type PluginManager = ReturnType<typeof createPluginManager>
