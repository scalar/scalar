import type { ApiReferenceConfiguration } from '@scalar/types'
import { coerce, validate } from '@scalar/validation'
import { describe, expect, it, vi } from 'vitest'

import {
  apiReferenceConfigurationSchema,
  apiReferenceConfigurationWithSourceSchema,
} from './api-reference-configuration'

describe('api-reference-configuration', () => {
  it.each([
    { config: {}, expected: true },
    { config: { persistSelectedClient: true }, expected: true },
    { config: { persistSelectedClient: false }, expected: false },
  ])('preserves selected client persistence as $expected for $config', ({ config, expected }) => {
    expect(apiReferenceConfigurationWithSourceSchema({ ...config, url: '/openapi.json' }).persistSelectedClient).toBe(
      expected,
    )
  })

  it.each([undefined, false, true])('preserves combined SDK/client mode %s through normalization', (value) => {
    expect(
      coerce(apiReferenceConfigurationSchema, { showDefaultClientsWithSdkInstallation: value })
        .showDefaultClientsWithSdkInstallation,
    ).toBe(value)
    expect(
      apiReferenceConfigurationWithSourceSchema({ showDefaultClientsWithSdkInstallation: value, url: '/openapi.json' })
        .showDefaultClientsWithSdkInstallation,
    ).toBe(value)
  })

  it.each([undefined, [], ['node/undici', 'shell/*']].map((httpClients) => ({ httpClients })))(
    'preserves the HTTP client allowlist $httpClients',
    ({ httpClients }) => {
      const config = apiReferenceConfigurationWithSourceSchema({ httpClients, url: '/openapi.json' })
      expect(config.httpClients).toStrictEqual(httpClients)
    },
  )

  it.each(['node/fetch', 'custom/python/1'])('preserves the string default client %s', (defaultHttpClient) => {
    const config = apiReferenceConfigurationWithSourceSchema({ defaultHttpClient, url: '/openapi.json' })
    expect(config.defaultHttpClient).toBe(defaultHttpClient)
  })

  it('preserves a custom default client through normalization', () => {
    const defaultHttpClient = { targetKey: 'custom', clientKey: 'python/1' }
    expect(coerce(apiReferenceConfigurationSchema, { defaultHttpClient }).defaultHttpClient).toStrictEqual(
      defaultHttpClient,
    )
  })

  it('turns sidebar badges off by default and keeps them on when set', () => {
    expect(coerce(apiReferenceConfigurationSchema, {}).showBadgesInSidebar).toBe(false)
    expect(
      apiReferenceConfigurationWithSourceSchema({ showBadgesInSidebar: true, url: '/openapi.json' })
        .showBadgesInSidebar,
    ).toBe(true)
  })

  it.each([undefined, true, false])('preserves urlRouting %s through configuration normalization', (urlRouting) => {
    expect(apiReferenceConfigurationWithSourceSchema({ urlRouting, url: '/openapi.json' }).urlRouting).toBe(urlRouting)
  })

  it('preserves selected extensions through runtime configuration normalization', () => {
    expect(coerce(apiReferenceConfigurationSchema, {}).showExtensions).toBeUndefined()
    expect(
      apiReferenceConfigurationWithSourceSchema({ showExtensions: ['x-scopes'], url: '/openapi.json' }).showExtensions,
    ).toStrictEqual(['x-scopes'])
    expect(coerce(apiReferenceConfigurationSchema, { showExtensions: [] }).showExtensions).toStrictEqual([])
  })

  it.each([
    [undefined, 12],
    [0, 0],
    [1, 1],
    [50, 50],
    [-1, 12],
    [1.5, 12],
    [Number.POSITIVE_INFINITY, 12],
    [Number.NaN, 12],
    [Number.MAX_SAFE_INTEGER + 1, 12],
    ['50', 12],
    [null, 12],
  ])('normalizes request body property limit %s to %s', (value, expected) => {
    expect(
      coerce(apiReferenceConfigurationSchema, { maxVisibleRequestBodyProperties: value })
        .maxVisibleRequestBodyProperties,
    ).toBe(expected)
  })

  it.each([
    [{}, false],
    [{ hideModelNames: true }, true],
    [{ hideModelNames: false }, false],
  ])('preserves model name visibility for %j', (config, expected) => {
    expect(coerce(apiReferenceConfigurationSchema, config).hideModelNames).toBe(expected)
  })

  it.each([
    [{}, true],
    [{ expandAllParameters: true }, true],
    [{ expandAllParameters: false }, false],
  ])('preserves parameter expansion for %j', (config, expected) => {
    expect(coerce(apiReferenceConfigurationSchema, config).expandAllParameters).toBe(expected)
  })

  describe('schema', () => {
    it('validates a minimal configuration', () => {
      const minimalConfig = {}
      expect(() => coerce(apiReferenceConfigurationSchema, minimalConfig)).not.toThrow()
    })

    it('validates a complete configuration', () => {
      const completeConfig = {
        theme: 'default',
        layout: 'modern',
        url: 'https://example.com/openapi.json',
        content: '{"openapi": "3.1.0"}',
        proxyUrl: 'https://proxy.example.com',
        oauth2RedirectUri: 'myapp://oauth/callback',
        trustedLocalOrigins: ['http://auth.dev.internal:8080'],
        isEditable: true,
        showSidebar: true,
        hideModels: false,
        hideTestRequestButton: false,
        documentDownloadType: 'both',
        hideSearch: false,
        darkMode: true,
        localization: {
          locale: 'es',
          direction: 'auto',
          translations: {
            search: { label: 'Buscar' },
          },
        },
        forceDarkModeState: 'dark',
        hideDarkModeToggle: false,
        searchHotKey: 'k',
        favicon: '/favicon.ico',
        hiddenClients: ['fetch', 'xhr'],
        defaultHttpClient: {
          targetKey: 'target1',
          clientKey: 'client1',
        },
        customCss: '.custom { color: red; }',
        pathRouting: {
          basePath: '/api',
        },
        baseServerURL: 'https://api.example.com',
        withDefaultFonts: true,
        defaultOpenAllTags: false,
        tagsSorter: 'alpha',
        operationsSorter: 'method',
        _integration: 'nextjs',
        hideClientButton: false,
      }

      expect(() => coerce(apiReferenceConfigurationSchema, completeConfig)).not.toThrow()
    })

    it('validates localization configuration', () => {
      const config = {
        localization: {
          locale: 'ar',
          direction: 'rtl',
          translations: {
            operation: { testRequest: 'اختبار الطلب' },
          },
        },
      }

      expect(coerce(apiReferenceConfigurationSchema, config)).toMatchObject(config)
    })

    it('preserves the OAuth redirect URI and trusted local origins', () => {
      const config = {
        oauth2RedirectUri: 'myapp://oauth/callback',
        trustedLocalOrigins: ['http://auth.dev.internal:8080'],
      }

      expect(coerce(apiReferenceConfigurationSchema, config)).toMatchObject(config)
    })

    it('validates hiddenClients true', () => {
      const config = { hiddenClients: true }

      expect(coerce(apiReferenceConfigurationSchema, config)).toMatchObject({ hiddenClients: true })
    })

    it('validates featuredClients', () => {
      const config = { featuredClients: ['node/fetch', 'shell/curl'] }

      expect(coerce(apiReferenceConfigurationSchema, config)).toMatchObject(config)
    })

    it('validates theme enum values', () => {
      expect(coerce(apiReferenceConfigurationSchema, { theme: 42 })).toMatchObject({ theme: 'default' })

      const validThemes = [
        'alternate',
        'default',
        'moon',
        'purple',
        'solarized',
        'bluePlanet',
        'deepSpace',
        'saturn',
        'kepler',
        'elysiajs',
        'fastify',
        'mars',
        'none',
      ]

      validThemes.forEach((theme) => {
        expect(coerce(apiReferenceConfigurationSchema, { theme })).toMatchObject({ theme })
      })
    })

    it('keeps a custom theme name, which is resolved against customThemes when rendering', () => {
      expect(coerce(apiReferenceConfigurationSchema, { theme: 'my-brand' })).toMatchObject({ theme: 'my-brand' })
    })

    it('drops malformed custom slugs without dropping valid themes', () => {
      const brand = { slug: 'brand-theme', name: 'Brand', url: '/brand.css' }

      const parsed = apiReferenceConfigurationWithSourceSchema({
        url: '/api.json',
        theme: 'brand-theme',
        customThemes: [{ ...brand, slug: 'Brand Theme' }, brand],
      })

      expect(parsed.customThemes).toStrictEqual([brand])
    })

    it('drops custom themes with missing or blank stylesheet URLs', () => {
      const brand = { slug: 'brand', name: 'Brand', url: '/brand.css' }

      const parsed = apiReferenceConfigurationWithSourceSchema({
        url: '/api.json',
        customThemes: [{ slug: 'missing', name: 'Missing' }, { ...brand, slug: 'blank', url: '  ' }, brand],
      })

      expect(parsed.customThemes).toStrictEqual([brand])
    })

    it('keeps custom themes linked by URL', () => {
      const customThemes = [
        {
          slug: 'my-brand',
          name: 'My Brand',
          url: 'https://example.com/my-brand.css',
          extends: 'moon',
          description: 'Our colors',
        },
        { slug: 'plain', name: 'Plain', url: '/themes/plain.css' },
      ]

      expect(coerce(apiReferenceConfigurationSchema, { theme: 'my-brand', customThemes })).toMatchObject({
        theme: 'my-brand',
        customThemes,
      })
    })

    it('validates layout enum values', () => {
      const config = { layout: 'invalid-layout' }
      expect(coerce(apiReferenceConfigurationSchema, config)).toMatchObject({ layout: 'modern' })

      const validLayouts = ['modern', 'classic']
      validLayouts.forEach((layout) => {
        expect(coerce(apiReferenceConfigurationSchema, { layout })).toMatchObject({ layout })
      })
    })

    it('keeps the indexed multipart naming mode in runtime configuration', () => {
      expect(coerce(apiReferenceConfigurationSchema, { multipartNaming: 'indexed-dot' }).multipartNaming).toBe(
        'indexed-dot',
      )
      expect(coerce(apiReferenceConfigurationSchema, {}).multipartNaming).toBeUndefined()
    })

    it('keeps defaultRequestBodyView enum values', () => {
      const validViews = ['form', 'raw']
      validViews.forEach((defaultRequestBodyView) => {
        expect(coerce(apiReferenceConfigurationSchema, { defaultRequestBodyView })).toMatchObject({
          defaultRequestBodyView,
        })
      })

      // It is optional, so an omitted value stays undefined (the raw view is the default behaviour).
      expect(coerce(apiReferenceConfigurationSchema, {}).defaultRequestBodyView).toBeUndefined()
    })

    it('validates content and url configuration', () => {
      const validConfigs = [
        { url: 'https://example.com/openapi.json' },
        { content: '{"openapi": "3.1.0"}' },
        { content: { openapi: '3.1.0' } },
        { content: () => ({ openapi: '3.1.0' }) },
        { content: null },
      ]

      validConfigs.forEach((config) => {
        expect(() => coerce(apiReferenceConfigurationSchema, config)).not.toThrow()
      })
    })

    it('validates function parameters', () => {
      const config = {
        generateHeadingSlug: (heading: any) => `#${heading.slug}`,
        generateModelSlug: (model: { name: string }) => `model-${model.name}`,
        generateTagSlug: (tag: any) => `tag-${tag.name}`,
        generateOperationSlug: (operation: { path: string; method: string }) => `${operation.method}-${operation.path}`,
        generateWebhookSlug: (webhook: { name: string }) => `webhook-${webhook.name}`,
        setPageTitle: (input: { title: string; document: { title: string; slug: string } }) =>
          `${input.document.title} - ${input.title}`,
        onLoaded: () => console.log('loaded'),
      }

      expect(() => coerce(apiReferenceConfigurationSchema, config)).not.toThrow()
    })

    it('validates integration enum values', () => {
      const validIntegrations = [
        'adonisjs',
        'astro',
        'docusaurus',
        'dotnet',
        'elysiajs',
        'express',
        'fastapi',
        'fastify',
        'go',
        'hono',
        'html',
        'laravel',
        'litestar',
        'nestjs',
        'nextjs',
        'nitro',
        'nuxt',
        'platformatic',
        'react',
        'rust',
        'svelte',
        'vue',
        null,
      ]

      validIntegrations.forEach((integration) => {
        expect(() => coerce(apiReferenceConfigurationSchema, { _integration: integration })).not.toThrow()
      })

      expect(validate(apiReferenceConfigurationSchema, { _integration: 'invalid-integration' })).toBe(false)
    })

    it('validates sorter configurations', () => {
      const validConfigs = [
        { tagsSorter: 'alpha' },
        { tagsSorter: (a: any, b: any) => a.name.localeCompare(b.name) },
        { operationsSorter: 'alpha' },
        { operationsSorter: 'method' },
        { operationsSorter: (a: any, b: any) => a.path.localeCompare(b.path) },
      ]

      validConfigs.forEach((config) => {
        expect(() => coerce(apiReferenceConfigurationSchema, config)).not.toThrow()
      })

      const invalidConfigs = [{ tagsSorter: 'invalid' }, { operationsSorter: 'invalid' }]

      invalidConfigs.forEach((config) => {
        expect(validate(apiReferenceConfigurationSchema, config)).toBe(false)
      })
    })
  })

  describe('migrations', () => {
    it('migrates proxy to proxyUrl', () => {
      const config = {
        proxy: 'https://proxy.example.com',
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema(config)

      expect(migratedConfig.proxyUrl).toBe('https://proxy.example.com')
      expect(migratedConfig.proxy).toBeUndefined()
    })

    it('keeps proxyUrl if both proxy and proxyUrl are set', () => {
      const config = {
        proxy: 'https://proxy.example.com',
        proxyUrl: 'https://existing.example.com',
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema(config)
      expect(migratedConfig.proxyUrl).toBe('https://existing.example.com')
      expect(migratedConfig.proxy).toBeUndefined()
    })

    it('migrates the old proxy URL to the new one', () => {
      const config = {
        proxyUrl: 'https://api.scalar.com/request-proxy',
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema(config)
      expect(migratedConfig.proxyUrl).toBe('https://proxy.scalar.com')

      expect(migratedConfig.proxy).toBeUndefined()
    })

    it('migrates fetch to customFetch', () => {
      const fetchFn = (() => Promise.resolve(new Response())) as typeof fetch

      const config = {
        fetch: fetchFn,
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema(config)

      expect(migratedConfig.customFetch).toBe(fetchFn)
      expect(migratedConfig.fetch).toBeUndefined()
    })

    it('keeps customFetch if both fetch and customFetch are set', () => {
      const fetchFn = (() => Promise.resolve(new Response())) as typeof fetch
      const customFetchFn = (() => Promise.resolve(new Response())) as typeof fetch

      const config = {
        fetch: fetchFn,
        customFetch: customFetchFn,
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema(config)

      expect(migratedConfig.customFetch).toBe(customFetchFn)
      expect(migratedConfig.fetch).toBeUndefined()
    })

    it('migrates spec.url to url', () => {
      const config = {
        spec: {
          url: 'https://example.com/openapi.json',
        },
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema(config)

      expect(migratedConfig.spec).toBeUndefined()
      expect(migratedConfig.url).toBe('https://example.com/openapi.json')
    })

    it('migrates spec.content to content', () => {
      const config = {
        spec: {
          content: '{"openapi": "3.1.0"}',
        },
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema(config)

      expect(migratedConfig.spec).toBeUndefined()
      expect(migratedConfig.content).toBe('{"openapi": "3.1.0"}')
    })

    it('migrates showToolbar to showDeveloperTools', () => {
      const config = {
        showToolbar: 'always',
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema(config)

      expect(migratedConfig.showDeveloperTools).toBe('always')
      expect(migratedConfig.showToolbar).toBeUndefined()
    })
  })

  describe('externalUrls', () => {
    const expectedDefaults = {
      dashboardUrl: 'https://dashboard.scalar.com',
      registryUrl: 'https://registry.scalar.com',
      proxyUrl: 'https://proxy.scalar.com',
      apiBaseUrl: 'https://api.scalar.com',
    }

    it('provides all default URLs when config is empty', () => {
      const result = coerce(apiReferenceConfigurationSchema, {})
      expect(result.externalUrls).toEqual(expectedDefaults)
    })

    it('provides all default URLs when externalUrls is undefined', () => {
      const result = coerce(apiReferenceConfigurationSchema, { externalUrls: undefined })
      expect(result.externalUrls).toEqual(expectedDefaults)
    })

    it('fills missing URLs with defaults when partially overridden', () => {
      const result = coerce(apiReferenceConfigurationSchema, {
        externalUrls: { apiBaseUrl: 'https://custom-api.example.com' },
      })

      expect(result.externalUrls).toEqual({
        ...expectedDefaults,
        apiBaseUrl: 'https://custom-api.example.com',
      })
    })

    it('uses all custom URLs when fully overridden', () => {
      const custom = {
        dashboardUrl: 'https://dash.example.com',
        registryUrl: 'https://reg.example.com',
        proxyUrl: 'https://proxy.example.com',
        apiBaseUrl: 'https://api.example.com',
      }

      const result = coerce(apiReferenceConfigurationSchema, { externalUrls: custom })
      expect(result.externalUrls).toEqual(custom)
    })

    it('provides defaults through the full configuration with source schema', () => {
      const result = apiReferenceConfigurationWithSourceSchema({})
      expect(result.externalUrls).toEqual(expectedDefaults)
    })

    it('guarantees all fields are present in the output type', () => {
      const result = coerce(apiReferenceConfigurationSchema, {})

      const dashboardUrl: string = result.externalUrls.dashboardUrl
      const registryUrl: string = result.externalUrls.registryUrl
      const proxyUrl: string = result.externalUrls.proxyUrl
      const apiBaseUrl: string = result.externalUrls.apiBaseUrl

      expect(dashboardUrl).toBe(expectedDefaults.dashboardUrl)
      expect(registryUrl).toBe(expectedDefaults.registryUrl)
      expect(proxyUrl).toBe(expectedDefaults.proxyUrl)
      expect(apiBaseUrl).toBe(expectedDefaults.apiBaseUrl)
    })
  })

  describe('hooks', () => {
    it('allows a function as onDocumentSelect', () => {
      const config = {
        onDocumentSelect: vi.fn().mockReturnValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = coerce(apiReferenceConfigurationSchema, config)
      expect(migratedConfig.onDocumentSelect).toBeInstanceOf(Function)
    })

    it('allows an async function as onDocumentSelect', () => {
      const config = {
        onDocumentSelect: vi.fn().mockResolvedValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = coerce(apiReferenceConfigurationSchema, config)

      expect(migratedConfig.onDocumentSelect?.()).toBeInstanceOf(Promise)
    })

    it('preserves synchronous and async response replacements through configuration coercion', async () => {
      const response = Response.json({ replaced: true })
      const input = { response: new Response('original'), request: new Request('https://example.com') }
      const syncConfig = coerce(apiReferenceConfigurationSchema, { onResponseReceived: () => response })
      const asyncConfig = coerce(apiReferenceConfigurationSchema, {
        onResponseReceived: () => Promise.resolve(response),
      })

      expect(syncConfig.onResponseReceived?.(input)).toBe(response)
      expect(await asyncConfig.onResponseReceived?.(input)).toBe(response)
    })

    it('allows a function as onBeforeRequest', () => {
      const config = {
        onBeforeRequest: vi.fn().mockReturnValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = coerce(apiReferenceConfigurationSchema, config)
      expect(migratedConfig.onBeforeRequest).toBeInstanceOf(Function)
    })

    it('allows an async function as onBeforeRequest', () => {
      const config = {
        onBeforeRequest: vi.fn().mockResolvedValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = coerce(apiReferenceConfigurationSchema, config)

      expect(
        migratedConfig.onBeforeRequest?.({
          request: new Request('https://example.com'),
          requestBuilder: {
            options: {},
            baseUrl: 'https://example.com',
            path: { variables: {}, raw: '/api/test' },
            method: 'GET',
            proxyUrl: '',
            query: new URLSearchParams(),
            headers: new Headers(),
            body: null,
            cookies: [],
            cache: 'default',
            security: [],
          },
          envVariables: {},
        }),
      ).toBeInstanceOf(Promise)
    })

    it('allows a function as onShowMore', () => {
      const config = {
        onShowMore: vi.fn().mockReturnValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = coerce(apiReferenceConfigurationSchema, config)
      expect(migratedConfig.onShowMore).toBeInstanceOf(Function)
    })

    it('allows an async function as onShowMore', () => {
      const config = {
        onShowMore: vi.fn().mockResolvedValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = coerce(apiReferenceConfigurationSchema, config)

      expect(migratedConfig.onShowMore?.('a')).toBeInstanceOf(Promise)
    })

    it('allows a function as onSidebarClick', () => {
      const config = {
        onSidebarClick: vi.fn().mockReturnValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = coerce(apiReferenceConfigurationSchema, config)
      expect(migratedConfig.onSidebarClick).toBeInstanceOf(Function)
    })

    it('allows an async function as onSidebarClick', () => {
      const config = {
        onSidebarClick: vi.fn().mockResolvedValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = coerce(apiReferenceConfigurationSchema, config)

      expect(migratedConfig.onSidebarClick?.('a')).toBeInstanceOf(Promise)
    })
  })
})
