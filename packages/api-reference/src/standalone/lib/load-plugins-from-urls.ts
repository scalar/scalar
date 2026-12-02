import { makeUrlAbsolute } from '@scalar/helpers/url/make-url-absolute'
import type { AnyApiReferenceConfiguration, ApiReferencePlugin } from '@scalar/types/api-reference'

/**
 * Import a plugin module with a browser-native dynamic `import()`.
 *
 * Plugin URLs are resolved at runtime. Keep the import native when consumers bundle
 * this package with Vite, Webpack, or Turbopack.
 */
const importModule = (url: string): Promise<Record<string, unknown>> =>
  import(/* @vite-ignore */ /* webpackIgnore: true */ url)

/**
 * Resolve a relative plugin URL against the page, including its `<base href>`.
 *
 * A native `import()` resolves a relative URL against the script that calls it, not the page. With the
 * bundle on a CDN, `/plugins/my-plugin.js` would point at the CDN, or not resolve at all when the bundle
 * is loaded as a cross-origin classic script. Using `document.baseURI` also respects a `<base href>`.
 *
 * Treat unprefixed JavaScript file paths as URLs too. Other bare specifiers go straight to
 * the browser so an import map can resolve them.
 */
const resolvePluginUrl = (url: string): string => {
  const isPath = /^\.{0,2}\//.test(url) || /^[^?#]*\.m?js(?:[?#]|$)/i.test(url)
  if (!isPath || typeof document === 'undefined') {
    return url
  }

  return makeUrlAbsolute(url, { baseUrl: document.baseURI })
}

/**
 * Load a single plugin module and return its default export.
 *
 * Failures (network errors, modules without a function default export) are logged and swallowed
 * so a broken plugin URL never prevents the API reference itself from mounting.
 */
const loadPluginFromUrl = async (moduleUrl: string): Promise<ApiReferencePlugin | undefined> => {
  try {
    const pluginModule = await importModule(moduleUrl)
    const plugin = pluginModule?.default

    if (typeof plugin !== 'function') {
      console.error(
        `[@scalar/api-reference] The module at ${moduleUrl} does not export an API Reference plugin as its default export.`,
      )
      return undefined
    }

    return plugin as ApiReferencePlugin
  } catch (error) {
    console.error(`[@scalar/api-reference] Failed to load the plugin module at ${moduleUrl}:`, error)
    return undefined
  }
}

/** Normalize the configuration input to a list of configuration objects */
const getConfigurations = (configuration: AnyApiReferenceConfiguration) =>
  Array.isArray(configuration) ? configuration : [configuration]

/** Whether any of the passed configurations reference a plugin by URL */
export const hasPluginUrls = (configuration: AnyApiReferenceConfiguration): boolean =>
  getConfigurations(configuration).some((config) => Boolean(config.pluginUrls?.length))

/**
 * Resolve the `pluginUrls` of all passed configurations and append the loaded plugins to the
 * respective configuration's `plugins`.
 *
 * Plugin registration is not reactive — plugins are read once when the API reference renders for
 * the first time — so this must complete before the app is mounted. URLs are compared after
 * resolving them, so each module is imported and registered only once, even when configurations
 * spell it differently or list it more than once.
 */
export const loadPluginsFromUrls = async (configuration: AnyApiReferenceConfiguration): Promise<void> => {
  const pendingImports = new Map<string, Promise<ApiReferencePlugin | undefined>>()

  const importOnce = (moduleUrl: string) => {
    const pending = pendingImports.get(moduleUrl) ?? loadPluginFromUrl(moduleUrl)
    pendingImports.set(moduleUrl, pending)
    return pending
  }

  await Promise.all(
    getConfigurations(configuration).map(async (config) => {
      if (!config.pluginUrls?.length) {
        return
      }

      const moduleUrls = new Set(config.pluginUrls.map(resolvePluginUrl))
      const loadedPlugins = await Promise.all([...moduleUrls].map(importOnce))
      const plugins = loadedPlugins.filter((plugin): plugin is ApiReferencePlugin => plugin !== undefined)

      if (plugins.length) {
        config.plugins = [...(config.plugins ?? []), ...plugins]
      }
    }),
  )
}
