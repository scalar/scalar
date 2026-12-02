import type { ApiReferencePlugin } from '@scalar/types/api-reference'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { hasPluginUrls, loadPluginsFromUrls } from './load-plugins-from-urls'

/** Create a `data:` URL for an ESM module that exports a minimal plugin factory as its default export */
const pluginModuleUrl = (name: string): string =>
  `data:text/javascript,export default () => ({ name: '${name}', extensions: [] })`

const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

/** Use a directory that does not exist so the imports exercise resolution without touching the network. */
const withPageBase = async (run: () => Promise<void>): Promise<void> => {
  const base = document.createElement('base')
  base.href = 'file:///scalar-test/docs/reference/'
  document.head.append(base)

  try {
    await run()
  } finally {
    base.remove()
  }
}

const failedImports = (): string[] => consoleErrorSpy.mock.calls.map(([message]) => String(message)).sort()

afterEach(() => {
  consoleErrorSpy.mockClear()
})

describe('load-plugins-from-urls', () => {
  it('returns false for configurations without plugin URLs', () => {
    expect(hasPluginUrls({})).toBe(false)
    expect(hasPluginUrls({ pluginUrls: [] })).toBe(false)
    expect(hasPluginUrls([{}, {}])).toBe(false)
  })

  it('returns true when a configuration references a plugin URL', () => {
    expect(hasPluginUrls({ pluginUrls: [pluginModuleUrl('example')] })).toBe(true)
    expect(hasPluginUrls([{}, { pluginUrls: [pluginModuleUrl('example')] }])).toBe(true)
  })
  it('appends the default export of the module to the plugins of the configuration', async () => {
    const configuration = { pluginUrls: [pluginModuleUrl('loaded-plugin')] }

    await loadPluginsFromUrls(configuration)

    const plugins = (configuration as { plugins?: ApiReferencePlugin[] }).plugins
    expect(plugins).toHaveLength(1)
    expect(plugins?.[0]?.()).toMatchObject({ name: 'loaded-plugin' })
  })

  it('keeps plugins that were passed directly and appends the loaded ones', async () => {
    const directPlugin: ApiReferencePlugin = () => ({ name: 'direct-plugin', extensions: [] })
    const configuration = {
      plugins: [directPlugin],
      pluginUrls: [pluginModuleUrl('loaded-plugin')],
    }

    await loadPluginsFromUrls(configuration)

    expect(configuration.plugins).toHaveLength(2)
    expect(configuration.plugins[0]).toBe(directPlugin)
    expect(configuration.plugins[1]?.()).toMatchObject({ name: 'loaded-plugin' })
  })

  it('resolves plugin URLs for every configuration in a list', async () => {
    const sharedUrl = pluginModuleUrl('shared-plugin')
    const configurations = [{ pluginUrls: [sharedUrl] }, { pluginUrls: [sharedUrl] }, {}]

    await loadPluginsFromUrls(configurations)

    expect((configurations[0] as { plugins?: ApiReferencePlugin[] }).plugins).toHaveLength(1)
    expect((configurations[1] as { plugins?: ApiReferencePlugin[] }).plugins).toHaveLength(1)
    expect((configurations[2] as { plugins?: ApiReferencePlugin[] }).plugins).toBeUndefined()
  })

  it('skips modules that do not export a function as their default export', async () => {
    const configuration = { pluginUrls: ['data:text/javascript,export default 42'] }

    await loadPluginsFromUrls(configuration)

    expect((configuration as { plugins?: ApiReferencePlugin[] }).plugins).toBeUndefined()
    expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('does not export an API Reference plugin'))
  })

  it('resolves plugin file paths against the page base URL', async () => {
    await withPageBase(() =>
      loadPluginsFromUrls({
        pluginUrls: [
          './relative.js',
          '../parent.js',
          '/plugins/root.js',
          'probe-plugin.js',
          'plugins/custom.mjs?v=1#esm',
        ],
      }),
    )

    expect(failedImports()).toStrictEqual([
      '[@scalar/api-reference] Failed to load the plugin module at file:///plugins/root.js:',
      '[@scalar/api-reference] Failed to load the plugin module at file:///scalar-test/docs/parent.js:',
      '[@scalar/api-reference] Failed to load the plugin module at file:///scalar-test/docs/reference/plugins/custom.mjs?v=1#esm:',
      '[@scalar/api-reference] Failed to load the plugin module at file:///scalar-test/docs/reference/probe-plugin.js:',
      '[@scalar/api-reference] Failed to load the plugin module at file:///scalar-test/docs/reference/relative.js:',
    ])
  })

  it('imports a plugin once when it is listed relative and absolute', async () => {
    await withPageBase(() =>
      loadPluginsFromUrls({
        pluginUrls: ['relative.js', './relative.js', 'file:///scalar-test/docs/reference/relative.js'],
      }),
    )

    expect(failedImports()).toStrictEqual([
      '[@scalar/api-reference] Failed to load the plugin module at file:///scalar-test/docs/reference/relative.js:',
    ])
  })

  it('passes bare aliases to the browser for import-map resolution', async () => {
    await withPageBase(() => loadPluginsFromUrls({ pluginUrls: ['@example/my-plugin'] }))

    expect(failedImports()).toStrictEqual([
      '[@scalar/api-reference] Failed to load the plugin module at @example/my-plugin:',
    ])
  })

  it('loads the remaining plugins in browsers without URL.canParse', async () => {
    const descriptor = Object.getOwnPropertyDescriptor(URL, 'canParse')
    Reflect.deleteProperty(URL, 'canParse')

    try {
      const configuration: { pluginUrls: string[]; plugins?: ApiReferencePlugin[] } = {
        pluginUrls: ['./missing.js', pluginModuleUrl('working-plugin')],
      }

      await withPageBase(() => loadPluginsFromUrls(configuration))

      expect(configuration.plugins?.map((plugin) => plugin().name)).toStrictEqual(['working-plugin'])
      expect(failedImports()).toStrictEqual([
        '[@scalar/api-reference] Failed to load the plugin module at file:///scalar-test/docs/reference/missing.js:',
      ])
    } finally {
      if (descriptor) {
        Object.defineProperty(URL, 'canParse', descriptor)
      }
    }
  })

  it('logs failed imports and still loads the remaining plugins', async () => {
    const configuration = {
      pluginUrls: ['data:text/javascript,this is not valid javascript(', pluginModuleUrl('working-plugin')],
    }

    await loadPluginsFromUrls(configuration)

    const plugins = (configuration as { plugins?: ApiReferencePlugin[] }).plugins
    expect(plugins).toHaveLength(1)
    expect(plugins?.[0]?.()).toMatchObject({ name: 'working-plugin' })
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining('Failed to load the plugin module'),
      expect.anything(),
    )
  })
})
