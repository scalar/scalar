import { type ApiReferenceConfiguration, Scalar } from '@scalar/hono-api-reference'
import { createMockServer } from '@scalar/mock-server'
import { type Context, Hono } from 'hono'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { asyncApiDocument } from './asyncapi-document'
import { configureApiReference, createApp } from './galaxy-scalar-com'
import { upgradeWebSocket } from './upgrade-websocket'

// The OpenAPI document is mocked so the test stays isolated from the built
// @scalar/galaxy package.
vi.mock('@scalar/galaxy/3.1.json', () => ({ default: { openapi: '3.1.0' } }))
// Scalar() returns a Hono request handler; the factory keeps that shape so the
// route registered by configureApiReference is a function.
vi.mock('@scalar/hono-api-reference', () => ({ Scalar: vi.fn(() => vi.fn()) }))
vi.mock('@scalar/mock-server')

describe('galaxy-scalar-com', () => {
  const mockApp = {
    get: vi.fn(),
    fetch: vi.fn(),
  } as Partial<Hono>

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createMockServer).mockResolvedValue(new Hono())

    vi.spyOn(console, 'log').mockImplementation(vi.fn())

    return () => {
      vi.restoreAllMocks()
    }
  })

  describe('createApp', () => {
    it('creates the mock server with the bundled document', async () => {
      vi.mocked(createMockServer).mockResolvedValue(new Hono())

      await createApp()

      expect(createMockServer).toHaveBeenCalledWith({
        document: { openapi: '3.1.0' },
        onRequest: expect.any(Function),
      })
      expect(createMockServer).toHaveBeenCalledWith({ document: asyncApiDocument, upgradeWebSocket })
    })

    it('logs requests in the onRequest callback', async () => {
      vi.mocked(createMockServer).mockResolvedValue(new Hono())

      await createApp()

      // Grab the onRequest callback that was handed to createMockServer.
      const onRequestCallback = vi.mocked(createMockServer).mock.calls[1]?.[0]?.onRequest

      const mockContext = {
        req: {
          method: 'GET',
          url: 'http://localhost/api/test',
        },
      } as Context

      onRequestCallback?.({
        context: mockContext,
        operation: {
          path: '/api/test',
          method: 'GET',
        },
      })

      expect(console.log).toHaveBeenCalledWith('GET http://localhost/api/test')
    })
  })

  describe('configureApiReference', () => {
    /**
     * The route hands Scalar a resolver so the configuration is built per request. Call it with a
     * request-shaped context to read the configuration a visitor would get.
     */
    const resolveConfiguration = (
      request = new Request('https://galaxy.example/'),
    ): Partial<ApiReferenceConfiguration> => {
      const resolver = vi.mocked(Scalar).mock.calls[0]?.[0]
      if (typeof resolver !== 'function') {
        throw new Error('Expected Scalar to receive a configuration resolver')
      }
      const config = resolver({ req: { raw: request } } as Context)
      if (config instanceof Promise) {
        throw new Error('Expected a synchronous Scalar configuration resolver')
      }
      return config
    }

    /** Build a request that carries the time zone Cloudflare geolocated for the visitor. */
    const requestFrom = (timeZone: string): Request =>
      Object.assign(new Request('https://galaxy.example/'), { cf: { timezone: timeZone } })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('configures Scalar with the expected options', () => {
      configureApiReference(mockApp as Hono)

      const config = resolveConfiguration()

      expect(config).toEqual(
        expect.objectContaining({
          pageTitle: 'Scalar Galaxy',
          sources: expect.arrayContaining([
            expect.objectContaining({
              title: expect.any(String),
              url: expect.any(String),
            }),
          ]),
          theme: expect.any(String),
          proxyUrl: 'https://proxy.scalar.com',
          persistAuth: true,
          showDefaultClientsWithSdkInstallation: true,
          // Vitest builds run without the production `--define`, so the branch
          // bundle is served from the local route.
          bundle: '/scalar/standalone.esm.js',
        }),
      )

      const sources = config.sources
      expect(config.agent).toBeUndefined()
      expect(sources?.map(({ title, agent }) => ({ title, key: agent?.key }))).toStrictEqual([
        { title: 'Scalar Galaxy', key: expect.any(String) },
        { title: 'Scalar Galaxy Events (AsyncAPI)', key: expect.any(String) },
        { title: 'Petstore (OpenAPI 3.1)', key: expect.any(String) },
        { title: 'Petstore (Swagger 2.0)', key: expect.any(String) },
      ])
      expect(new Set(sources?.map(({ agent }) => agent?.key)).size).toBe(4)
    })

    it('mounts the reference UI and bundle routes', () => {
      configureApiReference(mockApp as Hono)

      expect(mockApp.get).toHaveBeenCalledWith('/', expect.any(Function))
      expect(mockApp.get).toHaveBeenCalledWith('/scalar/*', expect.any(Function))
    })

    it('renders the local document and branch-built ESM entry point', async () => {
      const { Scalar: renderScalar } =
        await vi.importActual<typeof import('@scalar/hono-api-reference')>('@scalar/hono-api-reference')
      vi.mocked(Scalar).mockImplementationOnce(renderScalar)
      const app = new Hono()
      configureApiReference(app)

      const response = await app.request('/')
      const html = await response.text()

      expect(html).toContain('/openapi.yaml')
      expect(response.status).toBe(200)
      expect(html).toContain('<script type="module">')
      expect(html).toContain("import { createApiReference } from '/scalar/standalone.esm.js'")
    })

    it('renders the processed registry document and published ESM build in production', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-04-15T12:00:00Z'))
      vi.stubGlobal('GALAXY_IS_PRODUCTION', true)
      vi.resetModules()

      try {
        const { configureApiReference: configureProduction } = await import('./galaxy-scalar-com')
        const { Scalar: renderScalar } =
          await vi.importActual<typeof import('@scalar/hono-api-reference')>('@scalar/hono-api-reference')
        vi.mocked(Scalar).mockImplementationOnce(renderScalar)
        const app = new Hono()
        configureProduction(app)

        const config = resolveConfiguration()
        expect(config.sources?.[0]?.url).toBe(
          'https://registry.scalar.com/@scalar/apis/galaxy?variant=processed&format=json',
        )

        const response = await app.request('/')
        const html = await response.text()

        expect(response.status).toBe(200)
        expect(html).toContain('"showDefaultClientsWithSdkInstallation": true')
        expect(html).toContain('<script type="module">')
        expect(html).toContain(
          "import { createApiReference } from 'https://cdn.jsdelivr.net/npm/@scalar/api-reference/esm.js'",
        )

        vi.setSystemTime(new Date('2026-07-15T12:00:00Z'))
        const themedHtml = await (await app.request('/')).text()

        expect(themedHtml).toContain("import { createApiReference } from '/scalar/standalone.esm.js'")
        expect(themedHtml).toContain('"theme": "hot-dog-day"')
        expect(themedHtml).toContain('/scalar/themes/hot-dog-day.js')
      } finally {
        vi.unstubAllGlobals()
        vi.resetModules()
      }
    })

    it.each(['/scalar/standalone.esm.js', '/scalar/chunks/vendor-example.js', '/scalar/themes/hot-dog-day.js'])(
      'serves %s through the Pages assets binding',
      async (path) => {
        const app = new Hono()
        configureApiReference(app)
        const asset = new Response('export {}', { headers: { 'Content-Type': 'text/javascript' } })
        const fetch = vi.fn().mockResolvedValue(asset)
        const request = new Request(`https://galaxy.example${path}`)

        const response = await app.request(request, undefined, { ASSETS: { fetch } })

        expect(fetch).toHaveBeenCalledExactlyOnceWith(request)
        expect(response.status).toBe(200)
        expect(response.headers.get('Content-Type')).toBe('text/javascript')
        expect(await response.text()).toBe('export {}')
      },
    )

    it.each(['2026-09-30T23:59:59Z', '2026-11-01T00:00:00Z'])(
      'uses the default theme without a plugin on %s',
      (isoDate) => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(isoDate))
        configureApiReference(mockApp as Hono)

        const config = resolveConfiguration()
        expect(config.theme).toBe('default')
        expect(config.pluginUrls).toBeUndefined()
      },
    )

    it.each([
      ['2026-02-14T12:00:00Z', 'valentines-day'],
      ['2026-03-14T12:00:00Z', 'pi-day'],
      ['2026-07-15T12:00:00Z', 'hot-dog-day'],
      ['2026-09-13T12:00:00Z', 'programmers-day'],
      ['2026-10-01T00:00:00Z', 'halloween'],
      ['2026-10-31T23:59:59Z', 'halloween'],
      ['2026-12-01T12:00:00Z', 'winter-holidays'],
    ])('loads the single theme module for %s (%s)', (date, theme) => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(date))
      configureApiReference(mockApp as Hono)

      const config = resolveConfiguration()
      expect(config.theme).toBe(theme)
      expect(config.pluginUrls).toStrictEqual([`/scalar/themes/${theme}.js`])
    })

    it('picks the theme in the visitor time zone', () => {
      // 03:00 UTC on November 1 is still Halloween evening in New York.
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-11-01T03:00:00Z'))
      configureApiReference(mockApp as Hono)

      expect(resolveConfiguration().theme).toBe('default')
      const localConfig = resolveConfiguration(requestFrom('America/New_York'))
      expect(localConfig.theme).toBe('halloween')
      expect(localConfig.pluginUrls).toStrictEqual(['/scalar/themes/halloween.js'])
    })

    it('renders the seasonal theme into the page', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      const { Scalar: renderScalar } =
        await vi.importActual<typeof import('@scalar/hono-api-reference')>('@scalar/hono-api-reference')
      vi.mocked(Scalar).mockImplementationOnce(renderScalar)
      const app = new Hono()
      configureApiReference(app)

      // The same route flips theme as the date changes, so a long-lived worker stays current.
      vi.setSystemTime(new Date('2026-10-15T12:00:00Z'))
      const duringHalloween = await (await app.request('/')).text()
      vi.setSystemTime(new Date('2026-11-15T12:00:00Z'))
      const afterHalloween = await (await app.request('/')).text()

      expect(duringHalloween).toContain('"theme": "halloween"')
      expect(duringHalloween).toContain('/scalar/themes/halloween.js')
      expect(afterHalloween).toContain('"theme": "default"')
      expect(afterHalloween).not.toContain('/scalar/themes/halloween.js')
    })

    it('includes the AsyncAPI document as a source', () => {
      configureApiReference(mockApp as Hono)

      const config = resolveConfiguration()
      const asyncApiSource = config.sources?.find((source) => source.title === 'Scalar Galaxy Events (AsyncAPI)')

      expect(asyncApiSource?.url).toBe('/asyncapi.json')
    })
  })
})
