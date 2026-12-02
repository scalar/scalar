import type { ApiReferencePlugin } from '@scalar/types/api-reference'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { hasPluginUrls, loadPluginsFromUrls } from './load-plugins-from-urls'

/** Create a `data:` URL for an ESM module that exports a minimal plugin factory as its default export */
const pluginModuleUrl = (name: string) =>
  `data:text/javascript,export default () => ({ name: '${name}', extensions: [] })`

const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

afterEach(() => {
  consoleErrorSpy.mockClear()
})

describe('hasPluginUrls', () => {
  it('returns false for configurations without plugin URLs', () => {
    expect(hasPluginUrls({})).toBe(false)
    expect(hasPluginUrls({ pluginUrls: [] })).toBe(false)
    expect(hasPluginUrls([{}, {}])).toBe(false)
  })

  it('returns true when a configuration references a plugin URL', () => {
    expect(hasPluginUrls({ pluginUrls: [pluginModuleUrl('example')] })).toBe(true)
    expect(hasPluginUrls([{}, { pluginUrls: [pluginModuleUrl('example')] }])).toBe(true)
  })
})

describe('loadPluginsFromUrls', () => {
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

  describe('relative plugin URLs', () => {
    /**
     * Point a `file:` `<base href>` at a directory that does not exist, so every import fails without
     * touching the network. The error comes from `import()` itself, so it names the URL it received.
     */
    const withPage = async (run: () => Promise<void>) => {
      const base = document.createElement('base')
      base.href = 'file:///scalar-test/docs/reference/'
      document.head.append(base)

      try {
        await run()
      } finally {
        base.remove()
      }
    }

    /** The URLs that `import()` reported it could not load, in any order */
    const attemptedImports = () => consoleErrorSpy.mock.calls.map(([, error]) => String(error))

    it('passes ./, ../ and / URLs to import() resolved against the page, including a <base href>', async () => {
      await withPage(() => loadPluginsFromUrls({ pluginUrls: ['./relative.js', '../parent.js', '/plugins/root.js'] }))

      const attempted = attemptedImports()
      expect(attempted).toHaveLength(3)
      expect(attempted).toEqual(
        expect.arrayContaining([
          expect.stringContaining("'file:///scalar-test/docs/reference/relative.js'"),
          expect.stringContaining("'file:///scalar-test/docs/parent.js'"),
          expect.stringContaining("'file:///plugins/root.js'"),
        ]),
      )
    })

    it('imports a plugin once when it is listed relative and absolute', async () => {
      await withPage(() =>
        loadPluginsFromUrls({
          pluginUrls: ['./relative.js', 'file:///scalar-test/docs/reference/relative.js'],
        }),
      )

      expect(attemptedImports()).toEqual([expect.stringContaining("'file:///scalar-test/docs/reference/relative.js'")])
    })

    it('passes bare specifiers to import() untouched, so an import map can still resolve them', async () => {
      await withPage(() => loadPluginsFromUrls({ pluginUrls: ['my-plugin'] }))

      const attempted = attemptedImports()
      expect(attempted).toHaveLength(1)
      expect(attempted[0]).toContain('my-plugin')
      expect(attempted[0]).not.toContain('file:///scalar-test/')
    })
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
