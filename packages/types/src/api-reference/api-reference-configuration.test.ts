import { describe, expect, it, vi } from 'vitest'

import {
  type ApiReferenceConfiguration,
  apiReferenceConfigurationSchema,
  apiReferenceConfigurationWithSourceSchema,
} from './api-reference-configuration'

describe('api-reference-configuration', () => {
  it.each([
    { config: {}, expected: true },
    { config: { persistSelectedClient: true }, expected: true },
    { config: { persistSelectedClient: false }, expected: false },
  ])('parses selected client persistence as $expected for $config', ({ config, expected }) => {
    expect(apiReferenceConfigurationSchema.parse(config).persistSelectedClient).toBe(expected)
  })

  it('preserves the opt-in combined SDK and built-in client setting', () => {
    expect(apiReferenceConfigurationSchema.parse({}).showDefaultClientsWithSdkInstallation).toBeUndefined()
    for (const value of [true, false]) {
      expect(
        apiReferenceConfigurationSchema.parse({ showDefaultClientsWithSdkInstallation: value })
          .showDefaultClientsWithSdkInstallation,
      ).toBe(value)
    }
    expect(apiReferenceConfigurationSchema.safeParse({ showDefaultClientsWithSdkInstallation: 'true' }).success).toBe(
      false,
    )
  })

  it('preserves a custom default client', () => {
    const defaultHttpClient = { targetKey: 'custom', clientKey: 'python/1' }
    expect(apiReferenceConfigurationSchema.parse({ defaultHttpClient }).defaultHttpClient).toStrictEqual(
      defaultHttpClient,
    )
  })

  it('turns sidebar badges off by default and keeps them on when set', () => {
    expect(apiReferenceConfigurationSchema.parse({}).showBadgesInSidebar).toBe(false)
    expect(apiReferenceConfigurationSchema.parse({ showBadgesInSidebar: true }).showBadgesInSidebar).toBe(true)
    expect(apiReferenceConfigurationSchema.parse({ showBadgesInSidebar: 'yes' }).showBadgesInSidebar).toBe(false)
  })

  it('preserves an explicit extension allowlist and disables it by default', () => {
    expect(apiReferenceConfigurationSchema.parse({}).showExtensions).toBeUndefined()
    expect(apiReferenceConfigurationSchema.parse({ showExtensions: ['x-scopes'] }).showExtensions).toStrictEqual([
      'x-scopes',
    ])
    expect(apiReferenceConfigurationSchema.parse({ showExtensions: [] }).showExtensions).toStrictEqual([])
    expect(apiReferenceConfigurationSchema.safeParse({ showExtensions: ['summary'] }).success).toBe(false)
    expect(apiReferenceConfigurationSchema.safeParse({ showExtensions: true }).success).toBe(false)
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
      apiReferenceConfigurationSchema.parse({ maxVisibleRequestBodyProperties: value }).maxVisibleRequestBodyProperties,
    ).toBe(expected)
  })

  it.each([
    [{}, false],
    [{ hideModelNames: true }, true],
    [{ hideModelNames: false }, false],
    [{ hideModelNames: 'true' }, false],
  ])('parses model name visibility for %j', (config, expected) => {
    expect(apiReferenceConfigurationSchema.parse(config).hideModelNames).toBe(expected)
  })

  it.each([
    [{}, true],
    [{ expandAllParameters: true }, true],
    [{ expandAllParameters: false }, false],
  ])('preserves parameter expansion for %j', (config, expected) => {
    expect(apiReferenceConfigurationSchema.parse(config).expandAllParameters).toBe(expected)
  })

  it('preserves API Client translations in reference configuration', () => {
    const localization = {
      locale: 'de',
      translations: {
        operation: { testRequest: 'Anfrage testen' },
        apiClient: { addressBar: { send: 'Senden' } },
      },
    }
    expect(apiReferenceConfigurationSchema.parse({ localization }).localization).toStrictEqual(localization)
  })

  describe('schema', () => {
    it('validates a minimal configuration', () => {
      const minimalConfig = {}
      expect(() => apiReferenceConfigurationSchema.parse(minimalConfig)).not.toThrow()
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
        localization: {
          locale: 'es',
          direction: 'auto',
          translations: {
            search: {
              label: 'Buscar',
            },
          },
        },
        hideTestRequestButton: false,
        documentDownloadType: 'both',
        hideSearch: false,
        darkMode: true,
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

      expect(() => apiReferenceConfigurationSchema.parse(completeConfig)).not.toThrow()
    })

    it('preserves the OAuth redirect URI and trusted local origins', () => {
      const config = {
        oauth2RedirectUri: 'myapp://oauth/callback',
        trustedLocalOrigins: ['http://auth.dev.internal:8080'],
      }

      expect(apiReferenceConfigurationSchema.parse(config)).toMatchObject(config)
    })

    it('validates hiddenClients true', () => {
      const config = { hiddenClients: true }

      expect(apiReferenceConfigurationSchema.parse(config)).toMatchObject({ hiddenClients: true })
    })

    it('validates featuredClients', () => {
      const config = { featuredClients: ['node/fetch', 'shell/curl'] }

      expect(apiReferenceConfigurationSchema.parse(config)).toMatchObject(config)
    })

    it('validates localization configuration', () => {
      const config = {
        localization: {
          locale: 'ar',
          direction: 'rtl',
          translations: {
            operation: {
              testRequest: 'اختبار الطلب',
            },
          },
        },
      }

      expect(apiReferenceConfigurationSchema.parse(config)).toMatchObject(config)
    })

    it('validates theme enum values', () => {
      expect(apiReferenceConfigurationSchema.parse({ theme: 'Not a theme!' })).toMatchObject({ theme: 'default' })
      expect(apiReferenceConfigurationSchema.parse({ theme: 42 })).toMatchObject({ theme: 'default' })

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
        expect(apiReferenceConfigurationSchema.parse({ theme })).toMatchObject({ theme })
      })
    })

    it('keeps a custom theme name, which is resolved against customThemes when rendering', () => {
      expect(apiReferenceConfigurationSchema.parse({ theme: 'my-brand' })).toMatchObject({ theme: 'my-brand' })
    })

    it('accepts custom themes linked by URL', () => {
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

      expect(apiReferenceConfigurationSchema.parse({ theme: 'my-brand', customThemes })).toMatchObject({
        theme: 'my-brand',
        customThemes,
      })
    })

    it('ignores malformed custom theme registrations', () => {
      const invalid = [
        { customThemes: [{ slug: 'My Brand', name: 'My Brand', url: '/my-brand.css' }] },
        { customThemes: [{ slug: 'my-brand', name: 'My Brand', url: '/my-brand.css', extends: 'none' }] },
        { customThemes: [{ slug: 'my-brand', name: 'My Brand' }] },
        { customThemes: [{ slug: 'my-brand', name: 'My Brand', url: '  ' }] },
      ]

      invalid.forEach((config) => {
        expect(apiReferenceConfigurationSchema.parse(config).customThemes).toBeUndefined()
      })
    })

    it('validates layout enum values', () => {
      const config = { layout: 'invalid-layout' }
      expect(apiReferenceConfigurationSchema.parse(config)).toMatchObject({ layout: 'modern' })

      const validLayouts = ['modern', 'classic']
      validLayouts.forEach((layout) => {
        expect(apiReferenceConfigurationSchema.parse({ layout })).toMatchObject({ layout })
      })
    })

    it('accepts the indexed multipart naming mode', () => {
      expect(apiReferenceConfigurationSchema.parse({ multipartNaming: 'indexed-dot' }).multipartNaming).toBe(
        'indexed-dot',
      )
      expect(apiReferenceConfigurationSchema.safeParse({ multipartNaming: 'unsupported' }).success).toBe(false)
    })

    it('validates defaultRequestBodyView enum values', () => {
      const validViews = ['form', 'raw']
      validViews.forEach((defaultRequestBodyView) => {
        expect(apiReferenceConfigurationSchema.parse({ defaultRequestBodyView })).toMatchObject({
          defaultRequestBodyView,
        })
      })

      // It is optional, so an omitted value stays undefined (the raw view is the default behaviour).
      expect(apiReferenceConfigurationSchema.parse({}).defaultRequestBodyView).toBeUndefined()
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
        expect(() => apiReferenceConfigurationSchema.parse(config)).not.toThrow()
      })

      const invalidConfigs = [{ url: 999 }, { content: 123 }]

      invalidConfigs.forEach((config) => {
        expect(() => apiReferenceConfigurationWithSourceSchema.parse(config)).toThrow()
      })
    })

    it('validates function parameters', () => {
      const config = {
        generateHeadingSlug: (heading: any) => `#${heading.slug}`,
        generateModelSlug: (model: { name: string }) => `model-${model.name}`,
        generateTagSlug: (tag: any) => `tag-${tag.name}`,
        generateOperationSlug: (operation: { path: string; method: string }) => `${operation.method}-${operation.path}`,
        generateWebhookSlug: (webhook: { name: string }) => `webhook-${webhook.name}`,
        onLoaded: () => console.log('loaded'),
      }

      expect(() => apiReferenceConfigurationSchema.parse(config)).not.toThrow()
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
        expect(() => apiReferenceConfigurationSchema.parse({ _integration: integration })).not.toThrow()
      })

      expect(() => apiReferenceConfigurationSchema.parse({ _integration: 'invalid-integration' })).toThrow()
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
        expect(() => apiReferenceConfigurationSchema.parse(config)).not.toThrow()
      })

      const invalidConfigs = [{ tagsSorter: 'invalid' }, { operationsSorter: 'invalid' }]

      invalidConfigs.forEach((config) => {
        expect(() => apiReferenceConfigurationSchema.parse(config)).toThrow()
      })
    })
  })

  describe('migrations', () => {
    it('migrates proxy to proxyUrl', () => {
      const config = {
        proxy: 'https://proxy.example.com',
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema.parse(config)

      expect(migratedConfig.proxyUrl).toBe('https://proxy.example.com')
      // @ts-expect-error proxy is not in the type
      expect(migratedConfig.proxy).toBeUndefined()
    })

    it('keeps proxyUrl if both proxy and proxyUrl are set', () => {
      const config = {
        proxy: 'https://proxy.example.com',
        proxyUrl: 'https://existing.example.com',
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema.parse(config)
      expect(migratedConfig.proxyUrl).toBe('https://existing.example.com')
      // @ts-expect-error proxy is not in the type
      expect(migratedConfig.proxy).toBeUndefined()
    })

    it('migrates the old proxy URL to the new one', () => {
      const config = {
        proxyUrl: 'https://api.scalar.com/request-proxy',
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema.parse(config)
      expect(migratedConfig.proxyUrl).toBe('https://proxy.scalar.com')

      // @ts-expect-error proxy is not in the type
      expect(migratedConfig.proxy).toBeUndefined()
    })

    it('migrates spec.url to url', () => {
      const config = {
        spec: {
          url: 'https://example.com/openapi.json',
        },
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema.parse(config)

      expect(migratedConfig.spec).toBeUndefined()
      expect(migratedConfig.url).toBe('https://example.com/openapi.json')
    })

    it('migrates spec.content to content', () => {
      const config = {
        spec: {
          content: '{"openapi": "3.1.0"}',
        },
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema.parse(config)

      expect(migratedConfig.spec).toBeUndefined()
      expect(migratedConfig.content).toBe('{"openapi": "3.1.0"}')
    })

    it('migrates showToolbar to showDeveloperTools', () => {
      const config = {
        showToolbar: 'always',
      }

      const migratedConfig = apiReferenceConfigurationWithSourceSchema.parse(config)

      expect(migratedConfig.showDeveloperTools).toBe('always')
      // @ts-expect-error showToolbar is not in the type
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
      const result = apiReferenceConfigurationSchema.parse({})
      expect(result.externalUrls).toEqual(expectedDefaults)
    })

    it('provides all default URLs when externalUrls is undefined', () => {
      const result = apiReferenceConfigurationSchema.parse({ externalUrls: undefined })
      expect(result.externalUrls).toEqual(expectedDefaults)
    })

    it('fills missing URLs with defaults when partially overridden', () => {
      const result = apiReferenceConfigurationSchema.parse({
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

      const result = apiReferenceConfigurationSchema.parse({ externalUrls: custom })
      expect(result.externalUrls).toEqual(custom)
    })

    it('provides defaults through the full configuration with source schema', () => {
      const result = apiReferenceConfigurationWithSourceSchema.parse({})
      expect(result.externalUrls).toEqual(expectedDefaults)
    })

    it('guarantees all fields are present in the output type', () => {
      const result = apiReferenceConfigurationSchema.parse({})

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
      const migratedConfig = apiReferenceConfigurationSchema.parse(config)
      expect(migratedConfig.onDocumentSelect).toBeInstanceOf(Function)
    })

    it('allows an async function as onDocumentSelect', () => {
      const config = {
        onDocumentSelect: vi.fn().mockResolvedValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = apiReferenceConfigurationSchema.parse(config)

      expect(migratedConfig.onDocumentSelect?.()).toBeInstanceOf(Promise)
    })

    it('preserves synchronous and async response replacements through configuration parsing', async () => {
      const response = Response.json({ replaced: true })
      const input = { response: new Response('original'), request: new Request('https://example.com') }
      const syncConfig = apiReferenceConfigurationSchema.parse({ onResponseReceived: () => response })
      const asyncConfig = apiReferenceConfigurationSchema.parse({ onResponseReceived: () => Promise.resolve(response) })

      expect(syncConfig.onResponseReceived?.(input)).toBe(response)
      expect(await asyncConfig.onResponseReceived?.(input)).toBe(response)
    })

    it('allows a function as onBeforeRequest', () => {
      const config = {
        onBeforeRequest: vi.fn().mockReturnValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = apiReferenceConfigurationSchema.parse(config)
      expect(migratedConfig.onBeforeRequest).toBeInstanceOf(Function)
    })

    it('allows an async function as onBeforeRequest', () => {
      const config = {
        onBeforeRequest: vi.fn().mockResolvedValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = apiReferenceConfigurationSchema.parse(config)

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
      const migratedConfig = apiReferenceConfigurationSchema.parse(config)
      expect(migratedConfig.onShowMore).toBeInstanceOf(Function)
    })

    it('allows an async function as onShowMore', () => {
      const config = {
        onShowMore: vi.fn().mockResolvedValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = apiReferenceConfigurationSchema.parse(config)

      expect(migratedConfig.onShowMore?.('a')).toBeInstanceOf(Promise)
    })

    it('allows a function as onSidebarClick', () => {
      const config = {
        onSidebarClick: vi.fn().mockReturnValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = apiReferenceConfigurationSchema.parse(config)
      expect(migratedConfig.onSidebarClick).toBeInstanceOf(Function)
    })

    it('allows an async function as onSidebarClick', () => {
      const config = {
        onSidebarClick: vi.fn().mockResolvedValue(undefined),
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = apiReferenceConfigurationSchema.parse(config)

      expect(migratedConfig.onSidebarClick?.('a')).toBeInstanceOf(Promise)
    })

    it('uses custom setPageTitle', () => {
      const config = {
        setPageTitle: ({ title, document }) => `${document.title} | ${title}`,
      } satisfies Partial<ApiReferenceConfiguration>
      const migratedConfig = apiReferenceConfigurationSchema.parse(config)

      const result = migratedConfig.setPageTitle?.({
        title: 'Authentication',
        document: { title: 'My API', slug: 'my-api' },
      })

      expect(result).toBe('My API | Authentication')
    })
  })
})
