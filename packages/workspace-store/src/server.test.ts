import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import { createServer } from 'node:http'
import { syncBuiltinESMExports } from 'node:module'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path, { join, relative } from 'node:path'
import { cwd } from 'node:process'

import type { LoaderPlugin } from '@scalar/json-magic/bundle'
import { fetchUrls, readFiles } from '@scalar/json-magic/bundle/plugins/node'
import { getRaw } from '@scalar/json-magic/magic-proxy'
import { literalReferencesDocument } from '@test/literal-references'
import { overlayBase, partnerOverlay } from '@test/overlays'
import { type FastifyInstance, fastify } from 'fastify'
import { assert, beforeEach, describe, expect, it, vi } from 'vitest'
import YAML from 'yaml'

import { createWorkspaceStore } from '@/client'
import { getPathItemOperation } from '@/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@/helpers/get-resolved-ref'
import { getResolvedSecurityScheme } from '@/helpers/get-resolved-security-scheme'
import { isAsyncApiDocument, isOpenApiDocument } from '@/schemas'
import { extensions } from '@/schemas/extensions'
import type { TraversedDocument, TraversedEntry } from '@/schemas/navigation'
import { coerceValue } from '@/schemas/typebox-coerce'
import { OpenAPIDocumentSchema, SchemaObjectSchema } from '@/schemas/v3.2/strict/openapi-document'

import { allFilesMatch, getOpenApiServerDocument } from '../test/helpers'
import {
  WORKSPACE_FILE_NAME,
  createServerWorkspaceStore,
  escapePaths,
  externalizeComponentReferences,
  externalizePathReferences,
  filterHttpMethodsOnly,
} from './server'

// Pass-through spies, so tests can check that supplied loaders replace the built-in ones entirely.
vi.mock('@scalar/json-magic/bundle/plugins/node', async (importOriginal) => {
  const plugins = await importOriginal<typeof import('@scalar/json-magic/bundle/plugins/node')>()
  return { ...plugins, fetchUrls: vi.fn(plugins.fetchUrls), readFiles: vi.fn(plugins.readFiles) }
})

describe('create-server-store', () => {
  it('composes a file Overlay before generating operation chunks and navigation', async () => {
    const directory = await fs.mkdtemp(join(tmpdir(), 'scalar-overlay-'))
    const basePath = join(directory, 'openapi@partner.yaml')
    const overlayDirectory = join(directory, 'overlays')
    const overlayPath = join(overlayDirectory, 'partner.yaml')
    const overlay = { ...partnerOverlay, extends: '../openapi@partner.yaml' }
    const legacy = {
      document: {
        overlay: '1.0.0',
        info: overlay.info,
        actions: [{ target: "$.paths['/pets'].get", update: { summary: 'List visible pets' } }],
      },
    }
    const error = vi.spyOn(console, 'warn').mockReturnValue(undefined)
    try {
      await fs.mkdir(overlayDirectory)
      await fs.writeFile(basePath, YAML.stringify(overlayBase))
      await fs.writeFile(overlayPath, YAML.stringify(overlay))
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documentLoading: { basePath: directory },
        documents: [{ name: 'partner', path: basePath, overlays: [legacy, { path: overlayPath }] }],
      })
      const reference = '#/partner/operations/~1pets/get'
      const operation = store.get(reference)
      expect(operation).toStrictEqual({
        tags: ['Public'],
        summary: 'List visible pets',
        responses: {
          '200': {
            description: 'OK',
            content: {
              'application/json': {
                schema: { type: 'object' },
                examples: { partner: { value: { name: 'Rufus' } } },
              },
            },
          },
        },
      })
      expect(store.get('#/partner/operations/~1internal/get')).toBeUndefined()
      const document = getOpenApiServerDocument(store, 'partner')
      expect(getPathItemOperation(document?.paths?.['/internal'], 'get')).toBeUndefined()
      expect(document?.['x-scalar-navigation']?.children?.map((entry) => entry.title)).toStrictEqual([
        'Introduction',
        'Public',
        'Partner',
      ])

      await fs.writeFile(
        overlayPath,
        YAML.stringify({
          ...overlay,
          actions: [...overlay.actions, { target: '$.info.title', update: [] }],
        }),
      )
      await store.addDocument({ name: 'partner', path: basePath, overlays: [{ path: overlayPath }] })
      expect(error).toHaveBeenCalledTimes(1)
      expect(store.get(reference)).toStrictEqual(operation)
      expect(store.getWorkspace().documents.partner).toStrictEqual(document)
    } finally {
      error.mockRestore()
      await fs.rm(directory, { recursive: true, force: true })
    }
  })

  it('uses the configured loader and its retrieval URLs for both the description and its Overlay', async () => {
    const url = 'https://example.test/base'
    const overlayUrl = 'https://example.test/partner'
    const requests: string[] = []
    const loader: LoaderPlugin = {
      type: 'loader',
      validate: (location) => location === url || location === overlayUrl,
      exec: (location) => {
        requests.push(location)
        const isBase = location === url
        const data = isBase ? overlayBase : partnerOverlay
        return Promise.resolve({
          ok: true,
          data,
          raw: JSON.stringify(data),
          retrievalUrl: isBase
            ? 'https://example.test/specs/openapi.yaml'
            : 'https://example.test/specs/overlays/partner.yaml',
        })
      },
    }

    const store = await createServerWorkspaceStore({
      mode: 'ssr',
      baseUrl: '/docs',
      documentLoading: { loaders: [loader] },
      documents: [{ name: 'partner', url, overlays: [{ url: overlayUrl }] }],
    })

    expect(requests).toStrictEqual([url, overlayUrl])
    expect(getOpenApiServerDocument(store, 'partner')?.tags?.map(({ name }) => name)).toStrictEqual([
      'Public',
      'Partner',
    ])
    expect(store.get('#/partner/operations/~1internal/get')).toBeUndefined()
  })

  it('requires the same file permissions for an Overlay as for the base description', async () => {
    const store = await createServerWorkspaceStore({
      mode: 'ssr',
      baseUrl: '/docs',
      documents: [{ name: 'partner', document: overlayBase }],
    })
    const error = vi.spyOn(console, 'warn').mockReturnValue(undefined)
    try {
      await store.addDocument({
        name: 'partner',
        document: { ...overlayBase, info: { title: 'Replacement', version: '2' } },
        overlays: [{ path: './overlay.yaml' }],
      })
      expect(error).toHaveBeenCalledTimes(1)
      expect(getOpenApiServerDocument(store, 'partner')?.info.title).toBe('Partner API')
    } finally {
      error.mockRestore()
    }
  })

  it.each(['3.1.0', '3.2.0'])('preserves literal references when loading OpenAPI %s', async (openapi) => {
    const fetchDocument = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => Promise.resolve(new Response('{"type":"object"}')))
    try {
      const document = { ...structuredClone(literalReferencesDocument), openapi }
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'literal', document }],
        documentLoading: { allowPrivateNetworks: true },
      })
      const raw = getRaw(store.getResolvedDocument('literal'))
      assert(raw && !isAsyncApiDocument(raw))
      expect(raw.info).toStrictEqual(document.info)
      expect(raw.components).toStrictEqual(document.components)
      expect(raw.paths).toStrictEqual(document.paths)
      expect(fetchDocument).toHaveBeenCalledTimes(0)
    } finally {
      fetchDocument.mockRestore()
    }
  })

  it('retains the original OpenAPI version across server and client upgrades', async () => {
    const store = await createServerWorkspaceStore({
      mode: 'ssr',
      baseUrl: '/docs',
      documents: [{ name: 'api', document: { openapi: '3.0.4', info: { title: 'Numbers', version: '1' }, paths: {} } }],
    })
    const document = store.getResolvedDocument('api')!
    assert('openapi' in document)
    expect(document['x-original-oas-version']).toBe('3.0.4')
    const client = createWorkspaceStore()
    await client.addDocument({ name: 'api', document })
    const clientDocument = client.workspace.documents.api
    assert(clientDocument && 'openapi' in clientDocument)
    expect(clientDocument['x-original-oas-version']).toBe('3.0.4')
  })

  it('inherits HTTPS when the server store loads an OpenAPI 2.0 description that omits schemes', async () => {
    const document = {
      swagger: '2.0',
      info: { title: 'Orders API', version: '1.0' },
      host: 'api.example.test',
      basePath: '/api',
      paths: { '/orders': { get: { responses: { '200': { description: 'OK' } } } } },
    }
    const fetchDocument = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(document))

    try {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'orders', url: 'https://docs.example.test/swagger.json' }],
        documentLoading: { allowPrivateNetworks: true },
      })

      expect(getOpenApiServerDocument(store, 'orders')?.servers).toStrictEqual([
        { url: 'https://api.example.test/api' },
      ])
    } finally {
      fetchDocument.mockRestore()
    }
  })

  it('preserves Paths Object extensions when externalizing operations', () => {
    const extensions = {
      'x-origins': ['https://example.com'],
      'x-metadata': { get: { summary: 'Metadata' } },
      'x-null': null,
    }
    const document = coerceValue(OpenAPIDocumentSchema, {
      openapi: '3.1.0',
      info: { title: 'Pets', version: '1' },
      paths: { ...extensions, '/pets': { get: {} } },
    })
    expect(externalizePathReferences(document, { mode: 'ssr', name: 'pets', baseUrl: '/docs' })).toStrictEqual({
      ...extensions,
      '/pets': { get: { $ref: '/docs/pets/operations/~1pets/get#', $global: true } },
    })
  })

  const loadingDocument = { openapi: '3.2.0', info: { title: 'Trusted API', version: '1' }, paths: {} }
  it('blocks private initial URLs, later additions, and external references without contacting them', async () => {
    const requests: string[] = []
    const server = createServer((request, response) => {
      requests.push(request.url ?? '')
      response.end(JSON.stringify(loadingDocument))
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    try {
      const address = server.address()
      if (address === null || typeof address === 'string') {
        throw new Error('Missing test server address')
      }
      const url = `http://127.0.0.1:${address.port}/openapi.json`
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'blocked', url }],
      })
      await store.addDocument({ name: 'also-blocked', url })
      expect(Object.keys(store.getWorkspace().documents)).toStrictEqual([])
      await store.addDocument({
        name: 'external',
        document: {
          ...loadingDocument,
          paths: { '/external': { $ref: url } },
          components: { securitySchemes: { external: { $ref: `${url}#/components/securitySchemes/auth` } } },
        },
      })
      expect(requests).toStrictEqual([])

      const trusted = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'trusted', url }],
        documentLoading: { allowPrivateNetworks: true },
      })
      expect(Object.keys(trusted.getWorkspace().documents)).toStrictEqual(['trusted'])
      expect(requests).toStrictEqual(['/openapi.json'])
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
    }
  })

  it('requires an approved directory and rejects traversal and symlinks for initial and added files', async () => {
    const directory = await fs.mkdtemp(join(tmpdir(), 'workspace-permissions-'))
    const approved = join(directory, 'approved')
    await fs.mkdir(approved)
    const outside = join(directory, 'outside.json')
    const inside = join(approved, 'inside.json')
    const link = join(approved, 'link.json')
    try {
      await fs.writeFile(
        outside,
        JSON.stringify({ ...loadingDocument, paths: { '/private': { get: { summary: 'Confidential operation' } } } }),
      )
      await fs.writeFile(inside, JSON.stringify(loadingDocument))
      await fs.symlink(outside, link)
      const disabled = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'disabled', path: inside }],
      })
      expect(Object.keys(disabled.getWorkspace().documents)).toStrictEqual([])
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [
          { name: 'inside', path: inside },
          { name: 'outside', path: outside },
        ],
        documentLoading: { basePath: approved },
      })
      for (const path of [outside, join(approved, '../outside.json'), link]) {
        await store.addDocument({ name: 'blocked', path })
      }
      expect(Object.keys(store.getWorkspace().documents)).toStrictEqual(['inside'])
      for (const path of [outside, link]) {
        await store.addDocument({
          name: 'external',
          document: {
            ...loadingDocument,
            paths: { '/leak': { $ref: `${path}#/paths/~1private` } },
          },
        })
        expect(JSON.stringify(store.getWorkspace())).not.toContain('Confidential operation')
      }
    } finally {
      await fs.rm(directory, { recursive: true, force: true })
    }
  })

  describe('caller-supplied loaders', () => {
    /** Serves fixed responses for locations under `prefix` and records every request. */
    const fixedLoader = (prefix: string, files: Record<string, unknown>, requested: string[]): LoaderPlugin => ({
      type: 'loader',
      validate: (value) => value.startsWith(prefix),
      exec: (value) => {
        requested.push(value)
        const data = files[value]
        if (!Object.hasOwn(files, value)) {
          return Promise.resolve({ ok: false, status: 404 })
        }
        return Promise.resolve({ ok: true, data, raw: typeof data === 'string' ? data : JSON.stringify(data) })
      },
    })

    /** Ways a caller's `exec` can fail, each of which must count as a failed load. */
    const failures: Record<string, () => ReturnType<LoaderPlugin['exec']>> = {
      rejects: () => Promise.reject(new Error('Timed out')),
      throws: () => {
        throw new Error('Broken loader')
      },
      'resolves undefined': () => Promise.resolve(undefined as never),
      'resolves null': () => Promise.resolve(null as never),
      'resolves a string': () => Promise.resolve('not a result' as never),
      'omits parsed data': () => Promise.resolve({ ok: true, raw: '' } as never),
      'omits raw text': () => Promise.resolve({ ok: true, data: loadingDocument } as never),
      'returns non-string raw text': () => Promise.resolve({ ok: true, data: loadingDocument, raw: 42 } as never),
    }

    beforeEach(() => {
      vi.mocked(fetchUrls).mockClear()
      vi.mocked(readFiles).mockClear()
    })

    it('loads URL and file documents and their external references only through the supplied loaders', async () => {
      const requested: string[] = []
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [
          { name: 'remote', url: 'https://example.com/openapi.json' },
          { name: 'file', path: '/virtual/openapi.json' },
        ],
        documentLoading: {
          loaders: [
            fixedLoader(
              'https://example.com/',
              {
                'https://example.com/openapi.json': { ...loadingDocument, paths: { '/pets': { $ref: './pets.json' } } },
                'https://example.com/pets.json': { get: { summary: 'List pets' } },
              },
              requested,
            ),
            fixedLoader('/virtual/', { '/virtual/openapi.json': loadingDocument }, requested),
          ],
        },
      })

      expect(Object.keys(store.getWorkspace().documents).sort()).toStrictEqual(['file', 'remote'])
      expect(JSON.stringify(getRaw(store.getResolvedDocument('remote')))).toContain('List pets')
      expect(requested.sort()).toStrictEqual([
        '/virtual/openapi.json',
        'https://example.com/openapi.json',
        'https://example.com/pets.json',
      ])
      expect(fetchUrls).not.toHaveBeenCalled()
      expect(readFiles).not.toHaveBeenCalled()
    })

    it('resolves nested references independently when two documents share a cached path item', async () => {
      const requested: string[] = []
      const schema = { type: 'string' }
      const cachedPathItem = {
        get: {
          responses: {
            '200': {
              description: 'OK',
              content: { 'application/json': { schema: { $ref: './pet.json' } } },
            },
          },
        },
      }
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [],
        documentLoading: {
          loaders: [
            fixedLoader(
              'https://example.com/',
              { 'https://example.com/pets.json': cachedPathItem, 'https://example.com/pet.json': schema },
              requested,
            ),
          ],
        },
      })

      for (const name of ['first', 'second']) {
        await store.addDocument({
          name,
          document: { ...loadingDocument, paths: { '/pets': { $ref: 'https://example.com/pets.json' } } },
        })
        const document = store.getResolvedDocument(name)
        assert(document && isOpenApiDocument(document))
        const operation = getResolvedRef(getResolvedRef(document.paths?.['/pets'])?.get)
        const response = getResolvedRef(operation?.responses?.['200'])
        expect(getRaw(getResolvedRef(response?.content?.['application/json']?.schema))).toStrictEqual(schema)
      }

      expect(cachedPathItem.get.responses['200'].content['application/json'].schema.$ref).toBe('./pet.json')
      expect(requested).toStrictEqual([
        'https://example.com/pets.json',
        'https://example.com/pet.json',
        'https://example.com/pets.json',
        'https://example.com/pet.json',
      ])
    })

    it('loads a resolved document proxy with a recursive schema', async () => {
      const node = {
        type: 'object',
        properties: { child: { $ref: '#/components/schemas/Node' } },
      }
      const authored = { ...loadingDocument, components: { schemas: { Node: node } } }
      const source = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'source', document: authored }],
      })
      const data = source.getResolvedDocument('source')
      const url = 'https://example.com/openapi.json'
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'loaded', url }],
        documentLoading: {
          loaders: [
            {
              type: 'loader',
              validate: (location) => location === url,
              exec: () => Promise.resolve({ ok: true, data, raw: JSON.stringify(authored) }),
            },
          ],
        },
      })

      const document = getRaw(store.getResolvedDocument('loaded'))
      assert(document && isOpenApiDocument(document))
      expect(document.components?.schemas?.Node).toStrictEqual(node)
    })

    it('preserves YAML timestamps loaded through the supplied fetch adapter', async () => {
      const yaml = [
        '%YAML 1.1',
        '---',
        'openapi: 3.2.0',
        'info: { title: Dates, version: "1" }',
        'components:',
        '  schemas:',
        '    Timestamp:',
        '      type: string',
        '      format: date-time',
        '      default: 2026-01-02T03:04:05Z',
        '      examples: [2026-01-02T03:04:05Z]',
      ].join('\n')
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'api', url: 'https://example.com/openapi.yaml' }],
        documentLoading: { loaders: [fetchUrls({ fetch: async () => new Response(yaml) })] },
      })

      const document = getRaw(store.getResolvedDocument('api'))
      assert(document && isOpenApiDocument(document))
      expect(document.components?.schemas?.Timestamp).toStrictEqual({
        type: 'string',
        format: 'date-time',
        default: '2026-01-02T03:04:05.000Z',
        examples: ['2026-01-02T03:04:05.000Z'],
      })
    })

    it('uses the final retrieval URL as the base for relative references', async () => {
      const url = 'https://example.com/openapi.json'
      const retrievalUrl = 'https://example.com/redirected/openapi.json'
      const data = { ...loadingDocument, paths: { '/pets': { $ref: './pets.json' } } }
      const requested: string[] = []
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'api', url }],
        documentLoading: {
          loaders: [
            {
              type: 'loader',
              validate: (location) => location === url,
              exec: () => Promise.resolve({ ok: true, data, raw: JSON.stringify(data), retrievalUrl }),
            },
            fixedLoader(
              'https://example.com/redirected/',
              { 'https://example.com/redirected/pets.json': { get: { summary: 'List pets' } } },
              requested,
            ),
          ],
        },
      })

      const document = store.getResolvedDocument('api')
      assert(document && isOpenApiDocument(document))
      expect(getResolvedRef(getResolvedRef(document.paths?.['/pets'])?.get)?.summary).toBe('List pets')
      expect(requested).toStrictEqual(['https://example.com/redirected/pets.json'])
    })

    it.each([
      ['an empty response', 200, 'Loader returned an invalid data field for "https://example.com/pets.json"'],
      ['an HTTP error', 403, '[WARN] Fetch failed with status 403 for URL: "https://example.com/pets.json"'],
    ])('keeps the reference and redacts warnings when the supplied fetch receives %s', async (_, status, message) => {
      const ref = 'https://user:password@example.com/pets.json?signature=secret'
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      try {
        const store = await createServerWorkspaceStore({
          mode: 'ssr',
          baseUrl: '/docs',
          documents: [{ name: 'api', document: { ...loadingDocument, paths: { '/pets': { $ref: ref } } } }],
          documentLoading: { loaders: [fetchUrls({ fetch: async () => new Response('', { status }) })] },
        })

        const document = getRaw(store.getResolvedDocument('api'))
        assert(document && isOpenApiDocument(document))
        expect(document.paths?.['/pets']).toStrictEqual({ $ref: ref })
        expect(warn.mock.calls).toStrictEqual([
          [message],
          [
            'Failed to resolve external reference "https://example.com/pets.json". The reference may be invalid, inaccessible, or missing a loader for this type of reference.',
          ],
        ])
      } finally {
        warn.mockRestore()
      }
    })

    it('skips documents that no supplied loader accepts or loads, without falling back to the built-in loaders', async () => {
      const directory = await fs.mkdtemp(join(tmpdir(), 'workspace-loaders-'))
      const file = join(directory, 'openapi.json')
      const requested: string[] = []
      try {
        await fs.writeFile(file, JSON.stringify(loadingDocument))
        const loaders = [fixedLoader('https://example.com/', {}, requested)]
        const store = await createServerWorkspaceStore({
          mode: 'ssr',
          baseUrl: '/docs',
          documents: [
            { name: 'missing', url: 'https://example.com/missing.json' },
            { name: 'unaccepted', url: 'https://example.org/openapi.json' },
            { name: 'file', path: file },
          ],
          // @ts-expect-error basePath configures the built-in file loader, which supplied loaders replace
          documentLoading: { loaders, basePath: directory },
        })
        await store.addDocument({ name: 'added', url: 'https://example.org/openapi.json' })

        expect(store.getWorkspace().documents).toStrictEqual({})
        expect(requested).toStrictEqual(['https://example.com/missing.json'])
        expect(fetchUrls).not.toHaveBeenCalled()
        expect(readFiles).not.toHaveBeenCalled()
      } finally {
        await fs.rm(directory, { recursive: true, force: true })
      }
    })

    it('loads an input that also carries a document from its url or path, through the supplied loaders', async () => {
      const requested: string[] = []
      const inline = { ...loadingDocument, info: { title: 'Inline', version: '1' } }
      const loaded = { ...loadingDocument, info: { title: 'Loaded', version: '1' } }
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [
          { name: 'remote', url: 'https://example.com/openapi.json', document: inline },
          { name: 'file', path: '/virtual/openapi.json', document: inline },
        ],
        documentLoading: {
          loaders: [
            fixedLoader('https://example.com/', { 'https://example.com/openapi.json': loaded }, requested),
            fixedLoader('/virtual/', { '/virtual/openapi.json': loaded }, requested),
          ],
        },
      })

      const documents = store.getWorkspace().documents
      expect([documents.remote?.info.title, documents.file?.info.title]).toStrictEqual(['Loaded', 'Loaded'])
      expect(requested.sort()).toStrictEqual(['/virtual/openapi.json', 'https://example.com/openapi.json'])
      expect(fetchUrls).not.toHaveBeenCalled()
      expect(readFiles).not.toHaveBeenCalled()
    })

    it('resolves URI security requirements through the supplied loaders', async () => {
      const requested: string[] = []
      const key = 'https://example.com/auth.json#/components/securitySchemes/Key'
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'api', document: { ...loadingDocument, security: [{ [key]: [] }] } }],
        documentLoading: {
          loaders: [
            fixedLoader(
              'https://example.com/',
              {
                'https://example.com/auth.json': {
                  components: { securitySchemes: { Key: { type: 'apiKey', in: 'header', name: 'X-Key' } } },
                },
              },
              requested,
            ),
          ],
        },
      })

      const document = store.getResolvedDocument('api')
      assert(document && isOpenApiDocument(document))
      expect(getResolvedSecurityScheme(document.components?.securitySchemes?.[key])).toStrictEqual({
        type: 'apiKey',
        in: 'header',
        name: 'X-Key',
      })
      expect(requested).toStrictEqual(['https://example.com/auth.json'])
      expect(fetchUrls).not.toHaveBeenCalled()
    })

    it.each(['3.1.0', '3.2.0'])(
      'loads OpenAPI %s code sample sources as text through the supplied loaders',
      async (openapi) => {
        const source = 'print("sample")\n'
        const calls: [string, unknown][] = []
        const store = await createServerWorkspaceStore({
          mode: 'ssr',
          baseUrl: '/docs',
          documents: [{ name: 'api', url: 'https://example.com/openapi.json' }],
          documentLoading: {
            loaders: [
              {
                type: 'loader',
                validate: (value) => value.startsWith('https://example.com/'),
                exec: (value, options) => {
                  calls.push([value, options])
                  const document = {
                    openapi,
                    info: { title: 'Samples', version: '1' },
                    paths: {
                      '/sample': { get: { 'x-codeSamples': [{ lang: 'python', source: { $ref: './sample.py' } }] } },
                    },
                  }
                  return Promise.resolve(
                    value.endsWith('.py')
                      ? { ok: true, data: undefined, raw: source }
                      : { ok: true, data: document, raw: JSON.stringify(document) },
                  )
                },
              },
            ],
          },
        })

        const document = getRaw(store.getResolvedDocument('api'))
        assert(document && isOpenApiDocument(document))
        const operation = getResolvedRef(getResolvedRef(document.paths?.['/sample'])?.get)
        expect(operation?.['x-codeSamples']?.[0]?.source).toBe(source)
        expect(calls).toContainEqual(['https://example.com/sample.py', { parseAs: 'text' }])
        expect(fetchUrls).not.toHaveBeenCalled()
      },
    )

    it.each(['2.0', '3.0.3'])(
      'keeps external references of an upgraded %s document lazy, loading only the entry through the supplied loaders',
      async (version) => {
        const requested: string[] = []
        const store = await createServerWorkspaceStore({
          mode: 'ssr',
          baseUrl: '/docs',
          documents: [{ name: 'api', url: 'https://example.com/openapi.json' }],
          documentLoading: {
            loaders: [
              fixedLoader(
                'https://example.com/',
                {
                  'https://example.com/openapi.json': {
                    ...(version === '2.0' ? { swagger: version } : { openapi: version }),
                    info: { title: 'Upgraded', version: '1' },
                    paths: { '/pets': { $ref: './pets.json' } },
                  },
                  'https://example.com/pets.json': { get: { summary: 'List pets', responses: {} } },
                },
                requested,
              ),
            ],
          },
        })

        // The upgrade bundle preserves external path items for the client to resolve on demand.
        const document = getRaw(store.getResolvedDocument('api'))
        assert(document && isOpenApiDocument(document))
        expect(document.paths?.['/pets']).toStrictEqual({ $ref: './pets.json' })
        expect(requested).toStrictEqual(['https://example.com/openapi.json'])
        expect(fetchUrls).not.toHaveBeenCalled()
      },
    )

    it.each([
      ...Object.keys(failures).map((failure) => ['path item reference', failure]),
      ['path item reference', 'throws while validating'],
      ['security requirement', 'rejects'],
    ])('keeps a document whose %s loader %s, leaving the reference unresolved', async (reference, failure) => {
      const requested: string[] = []
      const target =
        reference === 'security requirement' ? 'https://example.com/auth.json' : 'https://example.com/pets.json'
      const authored =
        reference === 'security requirement' ? `${target}#/components/securitySchemes/Key` : './pets.json'
      const document =
        reference === 'security requirement'
          ? { ...loadingDocument, security: [{ [authored]: [] }] }
          : { ...loadingDocument, paths: { '/pets': { $ref: authored } } }
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'api', url: 'https://example.com/openapi.json' }],
        documentLoading: {
          loaders: [
            {
              type: 'loader',
              validate: (value) => {
                if (failure === 'throws while validating' && value === target) {
                  throw new Error('Unsupported location')
                }
                return value.startsWith('https://example.com/')
              },
              exec: (value) => {
                requested.push(value)
                return value === target
                  ? (failures[failure] ?? failures.rejects!)()
                  : Promise.resolve({ ok: true, data: document, raw: JSON.stringify(document) })
              },
            },
          ],
        },
      })

      const resolved = getRaw(store.getResolvedDocument('api'))
      assert(resolved && isOpenApiDocument(resolved))
      if (reference === 'security requirement') {
        expect(resolved.security).toStrictEqual([{ [authored]: [] }])
        expect(resolved.components?.securitySchemes?.[authored]).toBeUndefined()
      } else {
        expect(resolved.paths?.['/pets']).toStrictEqual({ $ref: authored })
      }
      expect(requested.includes(target)).toBe(failure !== 'throws while validating')
      expect(fetchUrls).not.toHaveBeenCalled()
    })

    it('uses only loader plugins and treats a rejected entry document load as a failed load', async () => {
      const exec = vi.fn(() => Promise.resolve({ ok: true as const, data: loadingDocument, raw: '' }))
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [
          { name: 'unused', url: 'https://example.com/openapi.json' },
          { name: 'rejected', url: 'https://example.org/openapi.json' },
        ],
        documentLoading: {
          loaders: [
            // A JavaScript caller can pass a plugin of another type; like the bundler, the store ignores it.
            { type: 'lifecycle', validate: () => true, exec } as unknown as LoaderPlugin,
            {
              type: 'loader',
              validate: (value) => value.startsWith('https://example.org/'),
              exec: () => Promise.reject(new Error('Timed out')),
            },
          ],
        },
      })

      expect(store.getWorkspace().documents).toStrictEqual({})
      expect(exec).not.toHaveBeenCalled()
      expect(fetchUrls).not.toHaveBeenCalled()
    })

    it.each(Object.keys(failures))('skips an entry document whose loader %s', async (failure) => {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'api', url: 'https://example.com/openapi.json' }],
        documentLoading: { loaders: [{ type: 'loader', validate: () => true, exec: failures[failure]! }] },
      })
      expect(store.getWorkspace().documents).toStrictEqual({})
    })

    it('tries the next loader when a loader throws while validating', async () => {
      const requested: string[] = []
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'api', url: 'https://example.com/openapi.json' }],
        documentLoading: {
          loaders: [
            {
              type: 'loader',
              validate: () => {
                throw new Error('Unsupported location')
              },
              exec: failures.rejects!,
            },
            fixedLoader('https://example.com/', { 'https://example.com/openapi.json': loadingDocument }, requested),
          ],
        },
      })
      expect(Object.keys(store.getWorkspace().documents)).toStrictEqual(['api'])
      expect(requested).toStrictEqual(['https://example.com/openapi.json'])
    })

    it('stops at the first matching loader when it reports a failure', async () => {
      const exec = vi.fn(failures.rejects!)
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'api', url: 'https://example.com/openapi.json' }],
        documentLoading: {
          loaders: [
            { type: 'loader', validate: () => true, exec: () => Promise.resolve({ ok: false }) },
            { type: 'loader', validate: () => true, exec },
          ],
        },
      })

      expect(store.getWorkspace().documents).toStrictEqual({})
      expect(exec).not.toHaveBeenCalled()
    })

    it.each([
      ['throws while validating', 'Loader validate failed'],
      ['rejects', 'Loader exec failed'],
      ['returns an invalid result', 'Loader returned an invalid raw field'],
    ])('redacts credentials and payloads from diagnostics when a loader %s', async (failure, message) => {
      const url = 'https://user:password@example.com/openapi.json?signature=secret#fragment'
      const payload = { headers: { authorization: 'secret' }, body: 'private API description' }
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      try {
        await createServerWorkspaceStore({
          mode: 'ssr',
          baseUrl: '/docs',
          documents: [{ name: 'api', url }],
          documentLoading: {
            loaders: [
              {
                type: 'loader',
                validate: () => {
                  if (failure === 'throws while validating') {
                    throw new Error(JSON.stringify(payload))
                  }
                  return true
                },
                exec: () =>
                  failure === 'rejects'
                    ? Promise.reject(new Error(JSON.stringify(payload)))
                    : Promise.resolve({ ok: true, data: payload, raw: payload } as never),
              },
            ],
          },
        })
        expect(warn.mock.calls).toStrictEqual([
          [`${message} for "https://example.com/openapi.json"`],
          ['Failed to load document "api"'],
        ])
      } finally {
        warn.mockRestore()
      }
    })

    it.each(['rejects', 'throws while validating', 'omits raw text', 'returns non-string raw text'])(
      'keeps a code sample reference whose loader %s',
      async (failure) => {
        const sample = 'https://example.com/sample.py'
        const document = {
          openapi: '3.1.0',
          info: { title: 'Samples', version: '1' },
          paths: { '/sample': { get: { 'x-codeSamples': [{ lang: 'python', source: { $ref: './sample.py' } }] } } },
        }
        const store = await createServerWorkspaceStore({
          mode: 'ssr',
          baseUrl: '/docs',
          documents: [{ name: 'api', url: 'https://example.com/openapi.json' }],
          documentLoading: {
            loaders: [
              {
                type: 'loader',
                validate: (value) => {
                  if (failure === 'throws while validating' && value === sample) {
                    throw new Error('Unsupported location')
                  }
                  return value.startsWith('https://example.com/')
                },
                exec: (value) =>
                  value === sample
                    ? failures[failure]!()
                    : Promise.resolve({ ok: true, data: document, raw: JSON.stringify(document) }),
              },
            ],
          },
        })

        const resolved = getRaw(store.getResolvedDocument('api'))
        assert(resolved && isOpenApiDocument(resolved))
        const operation = getResolvedRef(getResolvedRef(resolved.paths?.['/sample'])?.get)
        expect(operation?.['x-codeSamples']?.[0]?.source).toStrictEqual({ $ref: sample })
      },
    )

    it('builds the built-in loaders from the permissions when no loaders are supplied', async () => {
      await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [
          { name: 'default', document: loadingDocument },
          { name: 'unreadable', path: '/virtual/openapi.json' },
        ],
      })
      expect(vi.mocked(fetchUrls).mock.calls).toContainEqual([{ blockPrivateNetworks: true }])
      expect(vi.mocked(fetchUrls).mock.calls).not.toContainEqual([{ blockPrivateNetworks: false }])
      expect(readFiles).not.toHaveBeenCalled()

      await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'default', document: loadingDocument }],
        documentLoading: { allowPrivateNetworks: true, basePath: '/approved' },
      })
      expect(vi.mocked(fetchUrls).mock.calls.at(-1)).toStrictEqual([{ blockPrivateNetworks: false }])
      expect(vi.mocked(readFiles).mock.calls).toStrictEqual([[{ basePath: '/approved' }]])
    })

    it('loads an input that also carries a document from its url when no loaders are supplied', async () => {
      // The url wins over the inline document, so this private address is refused and nothing is added.
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'private', url: 'http://127.0.0.1:9/openapi.json', document: loadingDocument }],
      })
      expect(store.getWorkspace().documents).toStrictEqual({})
      expect(vi.mocked(fetchUrls).mock.calls).toStrictEqual([[{ blockPrivateNetworks: true }]])
    })

    it('loads an input that also carries a document from its path when no loaders are supplied', async () => {
      // The path wins over the inline document, and file access is disabled without a basePath.
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'file', path: '/virtual/openapi.json', document: loadingDocument }],
      })
      expect(store.getWorkspace().documents).toStrictEqual({})
      expect(readFiles).not.toHaveBeenCalled()
    })

    it('treats null document loading options as the defaults', async () => {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: '/docs',
        documents: [{ name: 'inline', document: loadingDocument }],
        // A JavaScript caller can pass null, which the types do not allow.
        documentLoading: null as never,
      })
      expect(Object.keys(store.getWorkspace().documents)).toStrictEqual(['inline'])
      expect(vi.mocked(fetchUrls).mock.calls).toStrictEqual([[{ blockPrivateNetworks: true }]])
    })
  })

  it('loads unnamed inline XML bodies without upgrading the document to 3.2', async () => {
    const schema = { type: 'object', properties: { id: { type: 'string', xml: { attribute: true } } } }
    const requestBody = { content: { 'application/xml': { schema } } }
    const input = {
      openapi: '3.1.0',
      info: { title: 'XML compatibility', version: '1.0.0' },
      paths: { '/pets': { post: { requestBody, responses: { '200': { description: 'OK' } } } } },
    }
    const original = structuredClone(input)
    const store = await createServerWorkspaceStore({
      mode: 'ssr',
      baseUrl: 'https://example.com',
      documents: [{ name: 'xml', document: input }],
    })
    const document = getOpenApiServerDocument(store, 'xml')
    const operation = store.get('#/xml/operations/~1pets/post')

    expect(document?.openapi).toBe('3.1.0')
    expect(operation).toStrictEqual(input.paths['/pets'].post)
    expect(input).toStrictEqual(original)
  })

  it('keeps a __proto__ schema in the sparse server document', async () => {
    const store = await createServerWorkspaceStore({
      mode: 'ssr',
      baseUrl: 'https://example.com',
      documents: [
        {
          name: 'api',
          document: {
            openapi: '3.1.0',
            info: { title: 'Prototype names', version: '1.0.0' },
            components: { schemas: { ['__proto__']: { type: 'string' } } },
          },
        },
      ],
    })
    const document = getOpenApiServerDocument(store, 'api')
    expect(JSON.parse(JSON.stringify(document?.components))).toStrictEqual({
      schemas: { ['__proto__']: { $ref: 'https://example.com/api/components/schemas/__proto__#', $global: true } },
    })
    expect(store.get('#/api/components/schemas/__proto__')).toStrictEqual({ type: 'string' })
  })

  it('resolves SSR additional operation chunks with HTTP token punctuation', async () => {
    const methods = ['deliver~Event', 'custom#Method', 'custom&Method', 'custom+Method']
    const store = await createServerWorkspaceStore({
      mode: 'ssr',
      baseUrl: 'https://example.com',
      documents: [
        {
          name: 'custom',
          document: {
            openapi: '3.2.1',
            info: { title: 'Custom', version: '1' },
            paths: {
              '/pets': {
                additionalOperations: Object.fromEntries(methods.map((method) => [method, { summary: method }])),
              },
            },
          },
        },
      ],
    })
    const document = getOpenApiServerDocument(store, 'custom')
    for (const method of methods) {
      const operation = getResolvedRef(document?.paths?.['/pets'])?.additionalOperations?.[method]
      assert(operation && '$ref' in operation)
      expect(store.get(operation.$ref)).toEqual({ summary: method })
    }
  })

  const exampleDocument = () => ({
    'openapi': '3.1.1',
    'info': {
      'title': 'Scalar Galaxy',
      'version': '0.3.2',
    },
    'paths': {
      '/planets': {
        get: { summary: 'List planets' },
      },
    },
    'components': {
      'parameters': {
        'planetId': {
          'name': 'planetId',
          'description': 'The ID of the planet to get',
          'in': 'path',
          'required': true,
          'schema': {
            'type': 'integer',
            'format': 'int64',
            'examples': [1],
          },
        },
      },
    },
  })

  it('stores QUERY operations as chunks and includes them in navigation', async () => {
    const operation = {
      summary: 'Search planets',
      requestBody: {
        content: { 'application/json': { schema: { type: 'object' } } },
      },
      responses: { '200': { description: 'Search results' } },
    }
    const store = await createServerWorkspaceStore({
      mode: 'ssr',
      baseUrl: 'https://example.com',
      documents: [
        {
          name: 'query-api',
          document: {
            openapi: '3.2.1',
            info: { title: 'Search API', version: '1.0.0' },
            paths: { '/planets': { query: operation } },
          },
        },
      ],
    })

    expect(store.get('#/query-api/operations/~1planets/query')).toStrictEqual(operation)
    const document = store.getWorkspace().documents['query-api']
    assert(isOpenApiDocument(document))
    expect(document.paths?.['/planets']).toStrictEqual({
      query: { $ref: 'https://example.com/query-api/operations/~1planets/query#', $global: true },
    })
    expect(document['x-scalar-navigation']?.children?.filter((entry) => entry.type === 'operation')).toStrictEqual([
      {
        id: 'query-api/QUERY/planets',
        children: undefined,
        method: 'query',
        type: 'operation',
        isDeprecated: false,
        ref: '#/paths/~1planets/query',
        path: '/planets',
        title: 'Search planets',
      },
    ])
  })

  describe('ssr', () => {
    it('should be able to pass a list of documents and get the workspace', async () => {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: 'https://example.com',
        documents: [
          {
            name: 'api-1',
            document: exampleDocument(),
          },
          {
            name: 'api-2',
            document: exampleDocument(),
          },
        ],
        meta: {
          'x-scalar-active-document': 'api-1',
          'x-scalar-color-mode': 'dark',
        },
      })

      const workspaceDocument = (name: string) => ({
        'openapi': '3.1.1',
        'info': {
          'title': 'Scalar Galaxy',
          'version': '0.3.2',
        },
        'paths': {
          '/planets': {
            get: {
              '$ref': `https://example.com/${name}/operations/~1planets/get#`,
              $global: true,
            },
          },
        },
        'components': {
          parameters: {
            planetId: {
              '$ref': `https://example.com/${name}/components/parameters/planetId#`,
              $global: true,
            },
          },
        },
        'x-scalar-navigation': {
          type: 'document',
          id: name,
          name: name,
          title: 'Scalar Galaxy',
          children: [
            {
              id: `${name}/description/introduction`,
              title: 'Introduction',
              type: 'text',
            },
            {
              'id': `${name}/GET/planets`,
              method: 'get',
              type: 'operation',
              isDeprecated: false,
              'ref': '#/paths/~1planets/get',
              path: '/planets',
              title: 'List planets',
            },
          ],
        },
        'x-scalar-order': [`${name}/description/introduction`, `${name}/GET/planets`],
        'x-scalar-original-document-hash': '',
      })

      expect(store.getWorkspace()).toEqual({
        'x-scalar-active-document': 'api-1',
        'x-scalar-color-mode': 'dark',
        documents: {
          'api-1': workspaceDocument('api-1'),
          'api-2': workspaceDocument('api-2'),
        },
      })
    })

    it('should be able to get the document chunks', async () => {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: 'https://example.com',
        documents: [
          {
            name: 'doc-1',
            document: exampleDocument(),
          },
        ],
      })

      expect(store.get('#/doc-1/operations/~1planets/get')).toEqual({ summary: 'List planets' })
      expect(store.get('#/doc-1/components/parameters/planetId')).toEqual({
        'name': 'planetId',
        'description': 'The ID of the planet to get',
        'in': 'path',
        'required': true,
        'schema': {
          'type': 'integer',
          'format': 'int64',
          'examples': [1],
        },
      })
    })

    it('should be able to add more documents on the workspace', async () => {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: 'https://example.com',
        documents: [
          {
            name: 'doc-1',
            document: exampleDocument(),
            meta: {
              'x-scalar-selected-server': 'test',
            },
          },
          {
            name: 'doc-2',
            document: exampleDocument(),
          },
        ],
      })

      await store.addDocument({
        name: 'doc-3',
        meta: { 'x-scalar-selected-server': 'test' },
        document: exampleDocument(),
      })
      const workspace = store.getWorkspace()

      expect(workspace.documents['doc-1']).toEqual({
        'openapi': '3.1.1',
        'info': {
          'title': 'Scalar Galaxy',
          'version': '0.3.2',
        },
        'paths': {
          '/planets': {
            get: { '$ref': 'https://example.com/doc-1/operations/~1planets/get#', $global: true },
          },
        },
        'components': {
          'parameters': {
            planetId: {
              '$ref': 'https://example.com/doc-1/components/parameters/planetId#',
              $global: true,
            },
          },
        },
        'x-scalar-selected-server': 'test',
        'x-scalar-navigation': {
          type: 'document',
          id: 'doc-1',
          name: 'doc-1',
          title: 'Scalar Galaxy',
          children: [
            {
              id: 'doc-1/description/introduction',
              title: 'Introduction',
              type: 'text',
            },
            {
              'id': 'doc-1/GET/planets',
              isDeprecated: false,
              method: 'get',
              type: 'operation',
              'ref': '#/paths/~1planets/get',
              path: '/planets',
              title: 'List planets',
            },
          ],
        },
        'x-scalar-order': ['doc-1/description/introduction', 'doc-1/GET/planets'],
        'x-scalar-original-document-hash': '',
      })

      expect(workspace.documents['doc-3']).toEqual({
        'openapi': '3.1.1',
        'info': {
          'title': 'Scalar Galaxy',
          'version': '0.3.2',
        },
        'paths': {
          '/planets': {
            get: { '$ref': 'https://example.com/doc-3/operations/~1planets/get#', $global: true },
          },
        },
        'components': {
          'parameters': {
            planetId: {
              '$ref': 'https://example.com/doc-3/components/parameters/planetId#',
              $global: true,
            },
          },
        },
        'x-scalar-navigation': {
          type: 'document',
          id: 'doc-3',
          name: 'doc-3',
          title: 'Scalar Galaxy',
          children: [
            {
              id: 'doc-3/description/introduction',
              title: 'Introduction',
              type: 'text',
            },
            {
              'id': 'doc-3/GET/planets',
              isDeprecated: false,
              method: 'get',
              type: 'operation',
              'ref': '#/paths/~1planets/get',
              path: '/planets',
              title: 'List planets',
            },
          ],
        },
        'x-scalar-order': ['doc-3/description/introduction', 'doc-3/GET/planets'],
        'x-scalar-original-document-hash': '',
        'x-scalar-selected-server': 'test',
      })
    })

    it('applies workspace navigationOptions when building initial documents', async () => {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: 'https://example.com',
        navigationOptions: {
          generateOperationSlug: () => 'workspace-operation',
        },
        documents: [
          {
            name: 'doc-1',
            document: exampleDocument(),
          },
        ],
      })

      const document = getOpenApiServerDocument(store, 'doc-1')
      expect(document?.['x-scalar-order']).toEqual(['doc-1/description/introduction', 'doc-1/workspace-operation'])
      expect(document?.['x-scalar-navigation']?.children?.[1]?.id).toBe('doc-1/workspace-operation')
    })

    it('applies addDocument navigationOptions over workspace defaults', async () => {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: 'https://example.com',
        navigationOptions: {
          generateOperationSlug: () => 'workspace-operation',
        },
        documents: [],
      })

      await store.addDocument(
        {
          name: 'doc-2',
          document: exampleDocument(),
        },
        {
          generateOperationSlug: () => 'add-document-operation',
        },
      )

      const document = getOpenApiServerDocument(store, 'doc-2')
      expect(document?.['x-scalar-order']).toEqual(['doc-2/description/introduction', 'doc-2/add-document-operation'])
      expect(document?.['x-scalar-navigation']?.children?.[1]?.id).toBe('doc-2/add-document-operation')
    })
  })

  describe('ssg', () => {
    it.each([String.raw`D:\nested output\chunks`, String.raw`\\server\share\chunks`, 'chunks'])(
      'resolves the output root %s from a Windows working directory',
      async (directory) => {
        const store = await createServerWorkspaceStore({
          mode: 'static',
          directory,
          documents: [{ name: 'default', document: exampleDocument() }],
        })
        const stopWriting = new Error('Stop after resolving the output root')
        vi.spyOn(process, 'cwd').mockReturnValue(String.raw`C:\project`)
        const mkdir = vi.spyOn(fs, 'mkdir').mockRejectedValue(stopWriting)
        vi.spyOn(path, 'resolve').mockImplementation(path.win32.resolve)
        syncBuiltinESMExports()

        try {
          await expect(store.generateWorkspaceChunks()).rejects.toBe(stopWriting)
          expect(mkdir).toHaveBeenCalledWith(path.win32.resolve(String.raw`C:\project`, directory), { recursive: true })
        } finally {
          vi.restoreAllMocks()
          syncBuiltinESMExports()
        }
      },
    )

    it.each(['absolute', 'relative'])('writes workspace chunks to a %s output directory', async (kind) => {
      const directory = await fs.mkdtemp(join(tmpdir(), 'scalar-workspace-'))
      const output = join(directory, 'nested output', 'chunks')
      const store = await createServerWorkspaceStore({
        mode: 'static',
        directory: kind === 'absolute' ? output : relative(cwd(), output),
        documents: [{ name: 'default', document: exampleDocument() }],
      })

      try {
        await store.generateWorkspaceChunks()
        const workspace = JSON.parse(await fs.readFile(join(output, WORKSPACE_FILE_NAME), 'utf-8'))
        expect(workspace.documents.default.info.title).toBe('Scalar Galaxy')
        const operation = JSON.parse(
          await fs.readFile(join(output, 'chunks/default/operations/~1planets/get.json'), 'utf-8'),
        )
        expect(operation.summary).toBe('List planets')
      } finally {
        await fs.rm(directory, { recursive: true, force: true })
      }
    })

    it('should generate the workspace file and also all the related chunks', async () => {
      const dir = 'temp'

      const store = await createServerWorkspaceStore({
        mode: 'static',
        directory: dir,
        documents: [
          {
            document: exampleDocument(),
            name: 'doc-1',
            meta: {
              'x-scalar-selected-server': 'test',
            },
          },
        ],
        meta: {
          'x-scalar-active-document': 'test',
          'x-scalar-color-mode': 'dark',
          'x-scalar-default-client': 'node/fetch',
          'x-scalar-theme': 'default',
        },
      })

      await store.addDocument({
        document: exampleDocument(),
        name: 'doc-2',
        meta: {
          'x-scalar-selected-server': 'test',
        },
      })
      await store.generateWorkspaceChunks()

      const basePath = `${cwd()}/${dir}`

      const sparseWorkspace = await fs.readFile(`${basePath}/scalar-workspace.json`, { encoding: 'utf-8' })

      // check the workspace is the correct format
      expect(JSON.parse(sparseWorkspace)).toEqual({
        documents: {
          'doc-1': {
            'x-scalar-selected-server': 'test',
            'openapi': '3.1.1',
            'info': {
              'title': 'Scalar Galaxy',
              'version': '0.3.2',
            },
            'paths': {
              '/planets': {
                get: { '$ref': './chunks/doc-1/operations/~1planets/get.json#', $global: true },
              },
            },
            'components': {
              'parameters': {
                planetId: { '$ref': './chunks/doc-1/components/parameters/planetId.json#', $global: true },
              },
            },
            'x-scalar-navigation': {
              type: 'document',
              id: 'doc-1',
              name: 'doc-1',
              title: 'Scalar Galaxy',
              children: [
                {
                  id: 'doc-1/description/introduction',
                  title: 'Introduction',
                  type: 'text',
                },
                {
                  'id': 'doc-1/GET/planets',
                  isDeprecated: false,
                  method: 'get',
                  path: '/planets',
                  title: 'List planets',
                  type: 'operation',
                  'ref': '#/paths/~1planets/get',
                },
              ],
            },
            'x-scalar-order': ['doc-1/description/introduction', 'doc-1/GET/planets'],
            'x-scalar-original-document-hash': '',
          },
          'doc-2': {
            'x-scalar-selected-server': 'test',
            'openapi': '3.1.1',
            'info': {
              'title': 'Scalar Galaxy',
              'version': '0.3.2',
            },
            'paths': {
              '/planets': {
                get: { '$ref': './chunks/doc-2/operations/~1planets/get.json#', $global: true },
              },
            },
            'components': {
              'parameters': {
                planetId: { '$ref': './chunks/doc-2/components/parameters/planetId.json#', $global: true },
              },
            },
            'x-scalar-order': ['doc-2/description/introduction', 'doc-2/GET/planets'],
            'x-scalar-navigation': {
              type: 'document',
              id: 'doc-2',
              name: 'doc-2',
              title: 'Scalar Galaxy',
              children: [
                {
                  id: 'doc-2/description/introduction',
                  title: 'Introduction',
                  type: 'text',
                },
                {
                  'id': 'doc-2/GET/planets',
                  isDeprecated: false,
                  method: 'get',
                  type: 'operation',
                  'ref': '#/paths/~1planets/get',
                  path: '/planets',
                  title: 'List planets',
                },
              ],
            },
            'x-scalar-original-document-hash': '',
          },
        },
        'x-scalar-active-document': 'test',
        'x-scalar-color-mode': 'dark',
        'x-scalar-default-client': 'node/fetch',
        'x-scalar-theme': 'default',
      })

      // check the generated chucks
      expect(
        await allFilesMatch([
          {
            content: JSON.stringify({
              ...exampleDocument().components.parameters.planetId,
            }),
            path: `${basePath}/chunks/doc-1/components/parameters/planetId.json`,
          },
          {
            content: JSON.stringify({
              ...exampleDocument().paths['/planets'].get,
            }),
            path: `${basePath}/chunks/doc-1/operations/~1planets/get.json`,
          },
        ]),
      ).toBe(true)

      await fs.rm(basePath, { recursive: true })
    })

    it('escapes malicious component keys so chunks cannot escape the directory', async () => {
      const dir = randomUUID()

      const store = await createServerWorkspaceStore({
        mode: 'static',
        directory: dir,
        documents: [
          {
            name: 'doc',
            document: {
              openapi: '3.1.0',
              info: { title: 'Evil', version: '1.0.0' },
              paths: {},
              components: { schemas: { '../../../pwned': { type: 'string' } } },
            },
          },
        ],
      })

      await store.generateWorkspaceChunks()

      const basePath = `${cwd()}/${dir}`

      // The slashes in the key are escaped, so it collapses into a single filename inside the
      // schemas directory instead of walking up the tree.
      const written = await fs.readdir(`${basePath}/chunks/doc/components/schemas`)
      expect(written).toEqual(['..~1..~1..~1pwned.json'])

      // Without escaping the write would have landed at `${basePath}/chunks/pwned.json`.
      await expect(fs.access(`${basePath}/chunks/pwned.json`)).rejects.toThrow()

      await fs.rm(basePath, { recursive: true, force: true })
    })
  })

  describe('load document on the workspace', () => {
    describe('load from external urls', () => {
      let server: FastifyInstance
      let url: string

      beforeEach(() => {
        server = fastify({ logger: false })

        return async () => {
          await server.close()
        }
      })

      it('should load a document on the workspace from an external url', async () => {
        server.get('/', () => {
          return exampleDocument()
        })
        await server.listen({ port: 0 })
        url = `http://localhost:${(server.server.address() as AddressInfo).port}`

        const store = await createServerWorkspaceStore({
          baseUrl: url,
          documentLoading: { allowPrivateNetworks: true },
          documents: [
            {
              name: 'default',
              url: url,
            },
          ],
          mode: 'ssr',
        })

        expect(Object.keys(store.getWorkspace().documents).length).toBe(1)
        expect(Object.keys(store.getWorkspace().documents)[0]).toBe('default')
      })

      it('should be able to add a document from an external url', async () => {
        server.get('/', () => {
          return exampleDocument()
        })
        await server.listen({ port: 0 })
        url = `http://localhost:${(server.server.address() as AddressInfo).port}`

        const store = await createServerWorkspaceStore({
          mode: 'ssr',
          baseUrl: url,
          documentLoading: { allowPrivateNetworks: true },
          documents: [],
        })

        expect(Object.keys(store.getWorkspace().documents).length).toBe(0)

        await store.addDocument({
          name: 'default',
          url,
        })

        expect(Object.keys(store.getWorkspace().documents).length).toBe(1)
        expect(Object.keys(store.getWorkspace().documents)[0]).toBe('default')
      })
    })

    describe('load from file system', () => {
      it('should load a document on the workspace from the file path', async () => {
        const fileName = randomUUID()
        await fs.writeFile(fileName, JSON.stringify(exampleDocument()))

        const store = await createServerWorkspaceStore({
          baseUrl: 'example.com',
          documentLoading: { basePath: cwd() },
          documents: [
            {
              path: fileName,
              name: 'default',
            },
          ],
          mode: 'ssr',
        })

        expect(Object.keys(store.getWorkspace().documents).length).toBe(1)
        expect(Object.keys(store.getWorkspace().documents)[0]).toBe('default')

        await fs.rm(fileName)
      })

      it('should add a document to the store from a file path', async () => {
        const fileName = randomUUID()
        await fs.writeFile(fileName, JSON.stringify(exampleDocument()))

        const store = await createServerWorkspaceStore({
          baseUrl: 'example.com',
          documentLoading: { basePath: cwd() },
          documents: [],
          mode: 'ssr',
        })

        expect(Object.keys(store.getWorkspace().documents).length).toBe(0)

        await store.addDocument({
          path: fileName,
          name: 'default',
        })
        await fs.rm(fileName)

        expect(Object.keys(store.getWorkspace().documents).length).toBe(1)
        expect(Object.keys(store.getWorkspace().documents)[0]).toBe('default')
      })
    })
  })

  describe('local reference resolution', () => {
    const refPathItemDocument = () => ({
      'openapi': '3.1.0',
      'info': { 'title': 'Galaxy', 'version': '1.0.0' },
      'paths': {
        '/planets': { 'get': { 'summary': 'List all planets', 'tags': ['Inline'] } },
        '/moons': { '$ref': '#/components/pathItems/Moons' },
      },
      'components': {
        'parameters': { 'Limit': { 'name': 'limit', 'in': 'query' } },
        'pathItems': {
          'Moons': {
            // Path-level keys alongside the operation, so the branch that copies non-method keys out
            // of a `$ref`'d path item is exercised too. One of them is object-valued on purpose: the
            // proxy returns primitives untouched, so a string alone cannot show whether that branch
            // unwraps what it stores.
            'summary': 'Everything about moons',
            'servers': [{ 'url': 'https://moons.example.com' }],
            'get': {
              'summary': 'List all moons',
              'tags': ['Referenced'],
              // A reference nested inside the operation, so the assertions about what reaches the
              // stored document and the chunks are not vacuous.
              'parameters': [{ '$ref': '#/components/parameters/Limit' }],
            },
          },
        },
      },
    })

    const navigationTitles = (navigation: TraversedDocument | undefined): string[] => {
      const titles: string[] = []

      const walk = (entries: TraversedEntry[] = []) => {
        for (const entry of entries) {
          titles.push(entry.title)
          walk('children' in entry ? entry.children : undefined)
        }
      }

      walk(navigation?.children)
      return titles
    }

    const addDocument = async (document: Record<string, unknown>) => {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: 'https://example.com',
        documents: [{ name: 'api', document }],
      })

      return { store, document: store.getWorkspace().documents['api'] }
    }

    it('keeps an operation whose path item is a local $ref', async () => {
      const { document } = await addDocument(refPathItemDocument())

      expect(navigationTitles(document?.[extensions.document.navigation])).toContain('List all moons')
    })

    it('keeps an operation whose path item came from another file', async () => {
      // The shape a split-file document has by the time it reaches the store: bundling rewrites
      // `$ref: './paths-moons.yaml'` into a local pointer into `x-ext` rather than inlining it.
      const { document } = await addDocument({
        'openapi': '3.1.0',
        'info': { 'title': 'Galaxy', 'version': '1.0.0' },
        'paths': { '/moons': { '$ref': '#/x-ext/45c71c7' } },
        'x-ext': {
          '45c71c7': { 'get': { 'summary': 'List all moons', 'tags': ['Referenced'] } },
        },
      })

      expect(navigationTitles(document?.[extensions.document.navigation])).toContain('List all moons')
    })

    it('follows a reference whose target is itself a reference', async () => {
      // Bundling a split file that holds nothing but a `$ref` to a second file produces exactly this:
      // a bucket entry whose only key is a `$ref` at another bucket entry. Resolving a single hop
      // leaves the path item unresolved and drops its operations, same as no resolution at all.
      const { store, document } = await addDocument({
        'openapi': '3.1.0',
        'info': { 'title': 'Galaxy', 'version': '1.0.0' },
        'paths': { '/moons': { '$ref': '#/x-ext/3bc5a94' } },
        'x-ext': {
          '3bc5a94': { '$ref': '#/x-ext/43932ba' },
          '43932ba': { 'get': { 'summary': 'List all moons' } },
        },
        'x-ext-urls': { '3bc5a94': 'paths/moons.yaml', '43932ba': 'paths/moons-impl.yaml' },
      })

      expect(navigationTitles(document?.[extensions.document.navigation])).toContain('List all moons')
      expect(JSON.parse(JSON.stringify(store.get('#/api/operations/~1moons/get')))).toEqual({
        'summary': 'List all moons',
      })
    })

    it('gives up on a reference cycle instead of following it forever', async () => {
      const { store, document } = await addDocument({
        'openapi': '3.1.0',
        'info': { 'title': 'Galaxy', 'version': '1.0.0' },
        'paths': { '/moons': { '$ref': '#/components/pathItems/Loop' } },
        'components': { 'pathItems': { 'Loop': { '$ref': '#/components/pathItems/Loop' } } },
      })

      // No operations to serve, but the half-resolved hop must not be left behind on the way out.
      expect(JSON.stringify(document)).not.toContain('$ref-value')
      expect(store.get('#/api/operations/~1moons/get')).toBeUndefined()
    })

    it('does not spread a reference that points at something other than a path item', async () => {
      // A mistargeted pointer used to be spread key by key, so a `$ref` at a string turned into
      // `{ 0: 'G', 1: 'a', ... }` and every consumer downstream read those digits as real properties.
      const { document } = await addDocument({
        'openapi': '3.1.0',
        'info': { 'title': 'Galaxy', 'version': '1.0.0' },
        'paths': { '/mistargeted': { '$ref': '#/info/title' } },
      })

      expect(JSON.parse(JSON.stringify(document))?.paths?.['/mistargeted']).toEqual({})
    })

    it('externalizes the operations of a $ref path item into resolvable chunks', async () => {
      // A navigation entry is only useful when the chunk it points at exists.
      const { store } = await addDocument(refPathItemDocument())
      const chunk = store.get('#/api/operations/~1moons/get')

      expect(JSON.parse(JSON.stringify(chunk))).toMatchObject({ 'summary': 'List all moons' })

      // Asserted on the stored value rather than its serialization: `getRaw` returns a proxy's target
      // and anything else untouched, so this is the invariant itself — nothing live was stored. Its
      // serialization cannot carry the check, because coercion injects a `$ref-value` beside every
      // `$ref` it models (`parameters` among them) on main too, and that is not a leak.
      expect(getRaw(chunk)).toBe(chunk)
    })

    it('keeps the operations written beside an unresolvable reference', async () => {
      // The sibling operation resolves perfectly well even though the reference does not, and it is
      // what navigation and the chunks are built from. Dropping it would leave the sidebar pointing
      // at a page the document never externalizes.
      const { store, document } = await addDocument({
        'openapi': '3.1.0',
        'info': { 'title': 'Galaxy', 'version': '1.0.0' },
        'paths': {
          '/moons': { '$ref': './never-bundled.yaml', 'get': { 'summary': 'List all moons' } },
        },
      })

      expect(JSON.parse(JSON.stringify(document))?.paths?.['/moons']).toHaveProperty('get')
      expect(JSON.parse(JSON.stringify(store.get('#/api/operations/~1moons/get')))).toMatchObject({
        'summary': 'List all moons',
      })
    })

    it('stores no live proxy for a self-referential schema', async () => {
      // The hazard: a magic proxy enumerates `$ref-value`, so serializing one inlines the referenced
      // value at every hop and a schema that references itself never terminates.
      //
      // Asserted as `getRaw(x) === x` rather than by serializing. `getRaw` returns a proxy's target
      // and anything else untouched, so this is the invariant itself. Serializing cannot stand in for
      // it: coercion strips `$ref` from a schema in most positions it models, so a leaked proxy over
      // this document serializes perfectly happily and the cycle the test is named for never forms.
      const { store } = await addDocument({
        'openapi': '3.1.0',
        'info': { 'title': 'Galaxy', 'version': '1.0.0' },
        'paths': { '/planets': { 'get': { 'summary': 'List all planets' } } },
        'components': {
          'schemas': {
            'Node': { 'type': 'object', 'properties': { 'child': { '$ref': '#/components/schemas/Node' } } },
          },
        },
      })

      const schema = store.get('#/api/components/schemas/Node')
      const operation = store.get('#/api/operations/~1planets/get')

      expect(getRaw(schema)).toBe(schema)
      expect(getRaw(operation)).toBe(operation)
      expect(() => JSON.stringify(schema)).not.toThrow()
    })

    it('carries the bundler buckets through the coerce step', async () => {
      const { document } = await addDocument({
        'openapi': '3.1.0',
        'info': { 'title': 'Galaxy', 'version': '1.0.0' },
        'paths': { '/moons': { '$ref': '#/x-ext/45c71c7' } },
        'x-ext': { '45c71c7': { 'get': { 'summary': 'List all moons' } } },
        'x-ext-urls': { '45c71c7': './paths-moons.yaml' },
      })

      // Both have to survive. `x-ext` is what the rewritten references resolve against — including
      // the ones left inside the generated chunks — and `x-ext-urls` is what `restoreOriginalRefs`
      // reads to turn them back into the references the author wrote.
      expect(document).toHaveProperty('x-ext')
      expect(document).toHaveProperty('x-ext-urls')
    })

    it('leaves the stored document and its chunks serializing as plain $refs', async () => {
      const { store, document } = await addDocument(refPathItemDocument())

      // Serialized rather than subset-matched throughout: a stored proxy satisfies toMatchObject
      // while still expanding its resolved copies the moment it is written to a chunk file.
      expect(JSON.parse(JSON.stringify(document))?.paths?.['/moons']).toEqual({
        'get': { '$ref': 'https://example.com/api/operations/~1moons/get#', '$global': true },
        'summary': 'Everything about moons',
        'servers': [{ 'url': 'https://moons.example.com' }],
      })
      expect(JSON.stringify(document)).not.toContain('$ref-value')

      // The path-level value is stored raw, not as a proxy over the referenced path item.
      // Narrowed by hand: the stored document is the OpenAPI/AsyncAPI union, which has no `paths`.
      const storedServers = (document as { paths?: Record<string, { servers?: unknown }> }).paths?.['/moons']?.servers
      expect(getRaw(storedServers)).toBe(storedServers)

      const chunk = JSON.parse(JSON.stringify(store.get('#/api/operations/~1moons/get')))
      expect(chunk.parameters[0]['$ref']).toBe('#/components/parameters/Limit')
    })
  })

  describe('asyncapi documents', () => {
    const exampleAsyncApiDocument = () => ({
      'asyncapi': '3.0.0',
      'info': {
        'title': 'Scalar Galaxy Events',
        'version': '1.0.0',
      },
      'servers': {
        'broker': {
          'host': 'broker.example.com',
          'protocol': 'mqtt',
        },
      },
      'channels': {
        'planetEvents': {
          'address': 'planet/events',
          'messages': {
            'planetCreated': { '$ref': '#/components/messages/PlanetCreated' },
          },
        },
      },
      'operations': {
        'onPlanetCreated': {
          'action': 'receive',
          'channel': { '$ref': '#/channels/planetEvents' },
          'messages': [{ '$ref': '#/channels/planetEvents/messages/planetCreated' }],
        },
      },
      'components': {
        'messages': {
          'PlanetCreated': {
            'name': 'PlanetCreated',
            'title': 'Planet Created',
            'payload': { '$ref': '#/components/schemas/Planet' },
          },
        },
        'schemas': {
          'Planet': {
            'type': 'object',
            'properties': {
              'id': { 'type': 'integer' },
              'name': { 'type': 'string' },
            },
          },
        },
      },
    })

    const addAsyncApiDocument = async (document: Record<string, unknown> = exampleAsyncApiDocument()) => {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: 'https://example.com',
        documents: [{ name: 'events', document }],
      })

      const storedDocument = store.getWorkspace().documents['events']
      assert(isAsyncApiDocument(storedDocument))

      return { store, document: storedDocument }
    }

    it('keeps the channels and operations of an asyncapi document', async () => {
      const { store } = await addAsyncApiDocument()
      const resolved = store.getResolvedDocument('events')
      assert(isAsyncApiDocument(resolved))

      const channel = resolved.channels?.['planetEvents']
      assert(channel && !('$ref' in channel))
      expect(channel.address).toBe('planet/events')
      expect(Object.keys(channel.messages ?? {})).toEqual(['planetCreated'])

      const operation = resolved.operations?.['onPlanetCreated']
      assert(operation && !('$ref' in operation))
      expect(operation.action).toBe('receive')
      expect(operation.channel).toMatchObject({ '$ref': '#/channels/planetEvents' })
    })

    it('does not run the openapi ingestion pipeline on an asyncapi document', async () => {
      const { document } = await addAsyncApiDocument()

      // The OpenAPI coerce would set `openapi: ''`, which breaks the discriminator both stores
      // branch on, and would add an empty `paths` object the renderer then treats as an API with
      // no operations.
      expect(document).not.toHaveProperty('openapi')
      expect(document).not.toHaveProperty('paths')
      expect(document.asyncapi).toBe('3.1.0')
    })

    it('records the original asyncapi version and upgrades legacy documents', async () => {
      const { document } = await addAsyncApiDocument({
        'asyncapi': '2.6.0',
        'info': { 'title': 'Legacy Galaxy Events', 'version': '1.0.0' },
        'channels': {
          'planet/events': {
            'publish': {
              'operationId': 'onPlanetCreated',
              'message': { '$ref': '#/components/messages/PlanetCreated' },
            },
          },
        },
        'components': {
          'messages': { 'PlanetCreated': { 'name': 'PlanetCreated' } },
        },
      })

      expect(document.asyncapi).toBe('3.1.0')
      expect(document['x-original-aas-version']).toBe('2.6.0')

      // The 2.x upgrade lifts `publish`/`subscribe` into top-level operations.
      expect(Object.keys(document.operations ?? {})).toEqual(['onPlanetCreated'])
      expect(Object.keys(document.channels ?? {})).toEqual(['planet-events'])
    })

    it('builds channel and operation navigation entries', async () => {
      const { document } = await addAsyncApiDocument()

      const navigation = document['x-scalar-navigation'] as TraversedDocument

      const channelEntry = navigation.children?.find((entry) => entry.type === 'asyncapi-channel')
      assert(channelEntry?.type === 'asyncapi-channel')
      expect(channelEntry.title).toBe('planet/events')
      expect(channelEntry.channelName).toBe('planetEvents')
      expect(channelEntry.channelAddress).toBe('planet/events')

      const operationEntry = channelEntry.children?.[0]
      assert(operationEntry?.type === 'asyncapi-operation')
      expect(operationEntry.operationName).toBe('onPlanetCreated')
      expect(operationEntry.action).toBe('receive')
      expect(operationEntry.channelName).toBe('planetEvents')
      expect(operationEntry.channelAddress).toBe('planet/events')
    })

    it('resolves a referenced message title rather than its map key', async () => {
      // The channel names `planetCreated` as a `$ref` into `components.messages`, so the sidebar
      // label only reads correctly when local references resolve during the traversal. Unresolved,
      // it falls back to the map key — which is why the same message reads "Planet Created" in the
      // rendered page and `planetCreated` in the sidebar built alongside it.
      const { document } = await addAsyncApiDocument()

      const navigation = document['x-scalar-navigation'] as TraversedDocument
      const channelEntry = navigation.children?.find((entry) => entry.type === 'asyncapi-channel')
      assert(channelEntry?.type === 'asyncapi-channel')
      const operationEntry = channelEntry.children?.[0]
      assert(operationEntry?.type === 'asyncapi-operation')
      const messageEntry = operationEntry.children?.[0]
      assert(messageEntry?.type === 'asyncapi-message')

      expect(messageEntry.messageName).toBe('planetCreated')
      expect(messageEntry.title).toBe('Planet Created')
    })

    it('leaves the document it was handed untouched', async () => {
      // The navigation traversal writes `x-scalar-order` onto channels, and the upgrader rewrites
      // legacy documents in place, so callers that keep using their own object (the docs build
      // does) must not see either.
      const input = exampleAsyncApiDocument()

      await addAsyncApiDocument(input)

      expect(input).toEqual(exampleAsyncApiDocument())
    })

    it('registers AsyncAPI channel and component chunks', async () => {
      const { store, document } = await addAsyncApiDocument()
      expect(document.channels?.planetEvents).toMatchObject({ $global: true })
      expect(store.get('#/events/asyncapi/channels/planetEvents')).toMatchObject({ address: 'planet/events' })
      expect(store.get('#/events/asyncapi/components-messages/group-0')).toMatchObject({
        PlanetCreated: { title: 'Planet Created' },
      })
    })

    it('writes chunks for an asyncapi document in static mode', async () => {
      const directory = randomUUID()
      const store = await createServerWorkspaceStore({
        mode: 'static',
        directory,
        documents: [{ name: 'events', document: exampleAsyncApiDocument() }],
      })

      await store.generateWorkspaceChunks()

      const written = await fs.readdir(`${cwd()}/${directory}`)
      expect(written).toEqual(['chunks', WORKSPACE_FILE_NAME])

      await fs.rm(`${cwd()}/${directory}`, { recursive: true, force: true })
    })

    it('normalizes a partial document instead of throwing', async () => {
      // `info` is read unguarded by the traversal, so a document without it used to take the whole
      // store down. Coercion fills it, the same way the client store's asyncapi path does.
      const { document } = await addAsyncApiDocument({ 'asyncapi': '3.0.0' })

      expect(document.info).toEqual({ title: '', version: '' })
    })

    it('normalizes a null info rather than treating it as fatal', async () => {
      const { document } = await addAsyncApiDocument({ 'asyncapi': '3.0.0', 'info': null })

      expect(document.info).toEqual({ title: '', version: '' })
    })

    it('does not let one unprocessable document fail the workspace', async () => {
      // Nothing in the happy path throws any more, so this exercises the contract itself: whatever
      // does throw in future, the other documents still load.
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: 'https://example.com',
        navigationOptions: {
          generateOperationSlug: () => {
            throw new Error('slug generator exploded')
          },
        },
        documents: [
          { name: 'broken', document: exampleDocument() },
          { name: 'events', document: exampleAsyncApiDocument() },
        ],
      })

      expect(Object.keys(store.getWorkspace().documents)).toEqual(['events'])
      expect(store.get('#/broken')).toBeUndefined()
    })

    it('stores the order the traversal computed rather than the one it was handed', async () => {
      // The traversal writes `x-scalar-order` onto the document as its last act, so the stored copy
      // has to be taken after it runs — otherwise the input's value survives and contradicts the
      // navigation stored beside it. (An input order whose ids match real entries is still honoured
      // as a sort order; this fixture's does not match, so only the write ordering is observed.)
      const { document } = await addAsyncApiDocument({
        ...exampleAsyncApiDocument(),
        'x-scalar-order': ['stale-entry-id'],
      })

      const ordered = document as typeof document & { 'x-scalar-order'?: string[] }
      expect(ordered['x-scalar-order']).toEqual([
        'events/description/introduction',
        'events/channel/planetevents',
        'events/~components/messages',
        'events/models',
      ])
    })

    it('resolves own document names and skips the reserved name', async () => {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: 'https://example.com',
        documents: [
          { name: '__proto__', document: exampleDocument() },
          { name: '__proto__', document: exampleAsyncApiDocument() },
          { name: 'constructor', document: exampleAsyncApiDocument() },
          { name: 'prototype', document: exampleDocument() },
          { name: 'events', document: exampleAsyncApiDocument() },
        ],
      })

      expect(Object.keys(store.getWorkspace().documents).sort()).toStrictEqual(['constructor', 'events', 'prototype'])
      expect(store.getResolvedDocument('constructor')?.info.title).toBe(exampleAsyncApiDocument().info.title)
      expect(store.getResolvedDocument('prototype')?.info.title).toBe(exampleDocument().info.title)
      expect(store.getResolvedDocument('toString')).toBeUndefined()
      expect(store.get('#/toString')).toBeUndefined()
      expect(store.get('#/prototype/operations/~1planets/get')).toMatchObject({ summary: 'List planets' })
    })

    it('leaves an existing document intact when a later one reuses its name and fails', async () => {
      const store = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: 'https://example.com',
        documents: [{ name: 'events', document: exampleDocument() }],
      })

      await store.addDocument(
        { name: 'events', document: exampleDocument() },
        {
          generateOperationSlug: () => {
            throw new Error('slug generator exploded')
          },
        },
      )

      // The healthy document's chunks are still served — the failed add restored what it found.
      expect(store.get('#/events/operations/~1planets/get')).toMatchObject({ summary: 'List planets' })
    })

    it('stores a document carrying both discriminators as the type it was read as', async () => {
      // `getDocumentType` checks OpenAPI first, so leaving `openapi` behind would classify the
      // stored document as OpenAPI while its navigation is full of channel entries.
      const { document } = await addAsyncApiDocument({
        ...exampleAsyncApiDocument(),
        'openapi': '3.1.0',
      })

      expect(document).not.toHaveProperty('openapi')
      expect(document.asyncapi).toBe('3.1.0')
    })
  })
})

describe('filter-http-methods-only', () => {
  it('ignores Paths Object extensions even when they contain HTTP method names', () => {
    const result = filterHttpMethodsOnly({
      'x-metadata': { get: { description: 'Not an operation' } },
      '/path': {
        get: { description: 'List items' },
        // @ts-expect-error Exercise an extension alongside a real operation.
        'x-metadata': { post: { description: 'Not an operation either' } },
      },
    })

    expect(result).toStrictEqual({ '/path': { get: { description: 'List items' } } })
  })

  it('should only keep the http methods', () => {
    const result = filterHttpMethodsOnly({
      '/path': {
        get: { description: 'some description' },
        // @ts-expect-error - this is a test
        'x-scalar-test': 'test',
        servers: [],
        parameters: [{ name: 'name', in: 'path' }],
      },
    })

    // check that all the other keys are filtered
    expect(Object.keys(result['/path'] ?? {})).toEqual(['get'])

    // check the contents of the operation
    expect(result['/path']?.get).toEqual({ description: 'some description' })
  })
})

describe('escape-paths', () => {
  it('should correctly escape / paths', () => {
    const result = escapePaths({ '/hello/users': { get: { description: 'some description' } } })
    expect(Object.keys(result)).toEqual(['~1hello~1users'])
    expect(result['~1hello~1users']).toEqual({ get: { description: 'some description' } })
  })

  it('should correctly escape ~ paths', () => {
    const result = escapePaths({ '/hello~world/users': { get: { description: 'some description' } } })
    expect(Object.keys(result)).toEqual(['~1hello~0world~1users'])

    expect(result['~1hello~0world~1users']).toEqual({ get: { description: 'some description' } })
  })
})

describe('externalize-component-references', () => {
  it.each(['ssr', 'static'] as const)(
    'does not change the prototype for an unrecognized component type in %s mode',
    (mode) => {
      // This component type is invalid OpenAPI, but the exported helper must still handle untrusted input safely.
      const result = externalizeComponentReferences(
        {
          openapi: '3.1.0',
          info: { title: 'Prototype type', version: '1.0.0' },
          'x-scalar-original-document-hash': '',
          // @ts-expect-error Exercise malformed component types received at runtime.
          components: { ['__proto__']: { Example: { type: 'string' } } },
        },
        mode === 'ssr'
          ? { mode, name: 'api', baseUrl: 'https://example.com' }
          : { mode, name: 'api', directory: 'assets' },
      )
      const ref =
        mode === 'ssr'
          ? 'https://example.com/api/components/__proto__/Example#'
          : './chunks/api/components/__proto__/Example.json#'
      const expected = { ['__proto__']: { Example: { $ref: ref, $global: true } } }

      expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
      expect(Object.hasOwn(result, '__proto__')).toBe(true)
      expect(JSON.parse(JSON.stringify(result))).toStrictEqual(expected)
    },
  )

  it.each(['ssr', 'static'] as const)('preserves prototype-named components in %s mode', (mode) => {
    const result = externalizeComponentReferences(
      {
        openapi: '3.1.0',
        info: { title: 'Prototype names', version: '1.0.0' },
        'x-scalar-original-document-hash': '',
        components: {
          schemas: {
            ['__proto__']: { type: 'string' },
            constructor: { type: 'number' as const },
            toString: { type: 'boolean' as const },
          },
        },
      },
      mode === 'ssr'
        ? { mode, name: 'api', baseUrl: 'https://example.com' }
        : { mode, name: 'api', directory: 'assets' },
    )
    const prefix = mode === 'ssr' ? 'https://example.com/api/components/schemas/' : './chunks/api/components/schemas/'
    const suffix = mode === 'ssr' ? '#' : '.json#'
    const expected = {
      ['__proto__']: { $ref: `${prefix}__proto__${suffix}`, $global: true },
      constructor: { $ref: `${prefix}constructor${suffix}`, $global: true },
      toString: { $ref: `${prefix}toString${suffix}`, $global: true },
    }

    // Compare entries because the schema named `constructor` shadows the property used by deep equality.
    expect(Object.keys(result)).toStrictEqual(['schemas'])
    assert(result.schemas)
    expect(Object.entries(result.schemas)).toStrictEqual(Object.entries(expected))
    expect(Object.getPrototypeOf(result.schemas)).toBe(Object.prototype)
    expect(Object.entries(JSON.parse(JSON.stringify(result)).schemas)).toStrictEqual(Object.entries(expected))
  })

  it('should convert the components with refs correctly for ssr mode', () => {
    const result = externalizeComponentReferences(
      {
        info: {
          title: '',
          version: '',
        },
        openapi: '',
        components: {
          schemas: {
            'User': coerceValue(SchemaObjectSchema, {
              'type': 'object',
              'required': ['id', 'name', 'email'],
              'properties': {
                'id': {
                  'type': 'string',
                  'format': 'uuid',
                  'example': '123e4567-e89b-12d3-a456-426614174000',
                },
              },
            }),
          },
        },
        'x-scalar-original-document-hash': '',
      },
      {
        mode: 'ssr',
        name: 'name',
        baseUrl: 'https://example.com',
      },
    )

    expect(result).toEqual({
      schemas: { User: { '$ref': 'https://example.com/name/components/schemas/User#', $global: true } },
    })
  })

  it('should convert the components with refs correctly for ssg mode', () => {
    const result = externalizeComponentReferences(
      {
        info: {
          title: '',
          version: '',
        },
        openapi: '',
        components: {
          schemas: {
            'User': coerceValue(SchemaObjectSchema, {
              'type': 'object',
              'required': ['id', 'name', 'email'],
              'properties': {
                'id': {
                  'type': 'string',
                  'format': 'uuid',
                  'example': '123e4567-e89b-12d3-a456-426614174000',
                },
              },
            }),
          },
        },
        'x-scalar-original-document-hash': '',
      },
      {
        mode: 'static',
        name: 'name',
        directory: 'assets',
      },
    )

    expect(result).toEqual({
      schemas: { User: { '$ref': './chunks/name/components/schemas/User.json#', $global: true } },
    })
  })
})

describe('externalize-path-references', () => {
  it('should correctly replace the contents with a ref for ssr mode', () => {
    const result = externalizePathReferences(
      {
        info: {
          title: '',
          version: '',
        },
        openapi: '',
        paths: {
          '/test': {
            get: {
              description: 'string',
            },
          },
        },
        'x-scalar-original-document-hash': '',
      },
      {
        mode: 'ssr',
        baseUrl: 'https://example.com',
        name: 'name',
      },
    )

    expect(result).toEqual({
      '/test': { get: { '$ref': 'https://example.com/name/operations/~1test/get#', $global: true } },
    })
  })

  it('should replace the http methods with the reference while preserving other properties', () => {
    const result = externalizePathReferences(
      {
        paths: {
          '/test': {
            get: {
              description: 'string',
            },
            // @ts-expect-error
            otherProperty: {
              description: 'I should still be in the output',
            },
          },
        },
      },
      {
        mode: 'ssr',
        baseUrl: 'https://example.com',
        name: 'name',
      },
    )

    expect(result).toEqual({
      '/test': {
        get: { '$ref': 'https://example.com/name/operations/~1test/get#', $global: true },
        otherProperty: { description: 'I should still be in the output' },
      },
    })
  })

  it('should correctly replace the contents with a ref for ssg mode', () => {
    const result = externalizePathReferences(
      {
        info: {
          title: '',
          version: '',
        },
        openapi: '',
        paths: {
          '/test': {
            get: {
              description: 'string',
            },
          },
        },
        'x-scalar-original-document-hash': '',
      },
      {
        mode: 'static',
        directory: 'assets',
        name: 'name',
      },
    )

    expect(result).toEqual({
      '/test': { get: { '$ref': './chunks/name/operations/~1test/get.json#', $global: true } },
    })
  })

  it('externalizes operations of a $ref path item without emitting a hybrid component ref', () => {
    const result = externalizePathReferences(
      {
        info: {
          title: '',
          version: '',
        },
        openapi: '',
        'x-scalar-original-document-hash': '',
        paths: {
          '/test': {
            $ref: '#/components/pathItems/Test',
            // The bundled store keeps the resolved value alongside the $ref
            '$ref-value': {
              get: {
                description: 'string',
              },
            },
            // A path-level sibling declared next to the $ref should still survive
            parameters: [{ name: 'tenant', in: 'header' }],
          } as any,
        },
      },
      {
        mode: 'ssr',
        baseUrl: 'https://example.com',
        name: 'name',
      },
    )

    expect(result).toEqual({
      '/test': {
        get: { '$ref': 'https://example.com/name/operations/~1test/get#', $global: true },
        parameters: [{ name: 'tenant', in: 'header' }],
      },
    })
  })
})

describe('getResolvedDocument', () => {
  const galaxy = () => ({
    'openapi': '3.1.1',
    'info': { 'title': 'Scalar Galaxy', 'version': '0.3.2' },
    'paths': {
      '/planets': {
        get: {
          summary: 'List planets',
          responses: {
            '200': {
              description: 'The planets',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { '$ref': '#/components/schemas/Planet' } },
                },
              },
            },
          },
        },
      },
    },
    'components': {
      'schemas': {
        'Planet': { 'type': 'object', 'properties': { 'name': { 'type': 'string' } } },
      },
    },
  })

  const modes = [
    { mode: 'static', directory: randomUUID() },
    { mode: 'ssr', baseUrl: 'https://example.com' },
  ] as const

  it.each(modes)(
    'returns the whole document in $mode mode while the workspace keeps the chunk references',
    async (props) => {
      const store = await createServerWorkspaceStore({
        ...props,
        documents: [{ name: 'galaxy', document: galaxy(), meta: { 'x-scalar-selected-server': 'test' } }],
      })

      const resolved = store.getResolvedDocument('galaxy')
      assert(isOpenApiDocument(resolved))

      // Real content where the sparse document has references
      expect(getRaw(getPathItemOperation(resolved.paths?.['/planets'], 'get'))).toEqual(galaxy().paths['/planets'].get)
      expect(getRaw(resolved.components?.schemas?.['Planet'])).toEqual(galaxy().components.schemas.Planet)

      // The sparse document is untouched
      const sparse = getOpenApiServerDocument(store, 'galaxy')
      expect(getPathItemOperation(sparse?.paths?.['/planets'], 'get')).toHaveProperty('$global', true)
      expect(sparse?.components?.schemas?.['Planet']).toHaveProperty('$global', true)

      // Same metadata and navigation as the sparse document
      expect(resolved['x-scalar-selected-server']).toBe('test')
      expect(getRaw(resolved[extensions.document.navigation])).toEqual(getRaw(sparse?.[extensions.document.navigation]))
    },
  )

  it('resolves local references on the returned document without fetching', async () => {
    const store = await createServerWorkspaceStore({
      mode: 'static',
      directory: randomUUID(),
      documents: [{ name: 'galaxy', document: galaxy() }],
    })

    const resolved = store.getResolvedDocument('galaxy')
    assert(isOpenApiDocument(resolved))

    const operation = getResolvedRef(getPathItemOperation(resolved.paths?.['/planets'], 'get'))
    const response = getResolvedRef(operation?.responses?.['200'])
    const schema = getResolvedRef(response?.content?.['application/json']?.schema)
    assert(schema && 'items' in schema)
    const items = schema.items

    expect(items).toMatchObject({ $ref: '#/components/schemas/Planet' })
    expect(getRaw(getResolvedRef(items))).toEqual(galaxy().components.schemas.Planet)
  })

  it('serializes to plain references through getRaw', async () => {
    const store = await createServerWorkspaceStore({
      mode: 'static',
      directory: randomUUID(),
      documents: [{ name: 'galaxy', document: galaxy() }],
    })

    const resolved = store.getResolvedDocument('galaxy')
    assert(resolved)

    const serialized = JSON.stringify(getRaw(resolved))

    expect(serialized).not.toContain('$ref-value')
    expect(serialized).toContain('"$ref":"#/components/schemas/Planet"')
  })

  it('shares the components and operations the chunks are written from', async () => {
    const store = await createServerWorkspaceStore({
      mode: 'ssr',
      baseUrl: 'https://example.com',
      documents: [{ name: 'galaxy', document: galaxy() }],
    })

    const resolved = store.getResolvedDocument('galaxy')
    assert(isOpenApiDocument(resolved))

    expect(getRaw(resolved.components?.schemas?.['Planet'])).toBe(store.get('#/galaxy/components/schemas/Planet'))
    expect(getRaw(getPathItemOperation(resolved.paths?.['/planets'], 'get'))).toBe(
      store.get('#/galaxy/operations/~1planets/get'),
    )
  })

  it('returns undefined for a name that was never added', async () => {
    const store = await createServerWorkspaceStore({ mode: 'ssr', baseUrl: 'https://example.com', documents: [] })

    expect(store.getResolvedDocument('missing')).toBeUndefined()
  })

  it('returns an asyncapi document whole, with its references resolving', async () => {
    const store = await createServerWorkspaceStore({
      mode: 'ssr',
      baseUrl: 'https://example.com',
      documents: [
        {
          name: 'events',
          document: {
            'asyncapi': '3.0.0',
            'info': { 'title': 'Scalar Galaxy Events', 'version': '1.0.0' },
            'channels': {
              'planetEvents': {
                'address': 'planet/events',
                'messages': { 'planetCreated': { '$ref': '#/components/messages/PlanetCreated' } },
              },
            },
            'components': {
              'messages': { 'PlanetCreated': { 'name': 'PlanetCreated', 'title': 'Planet Created' } },
            },
          },
        },
      ],
    })

    const resolved = store.getResolvedDocument('events')
    assert(resolved && isAsyncApiDocument(resolved))

    expect(
      getResolvedRef(getResolvedRef(resolved.channels?.['planetEvents'])?.messages?.['planetCreated']),
    ).toMatchObject({
      title: 'Planet Created',
    })
    expect(resolved).not.toHaveProperty('openapi')
  })
})
