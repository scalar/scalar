import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { getValueAtPath } from '@scalar/helpers/object/get-value-at-path'
import { assert, describe, expect, it, vi } from 'vitest'

import { createWorkspaceStore } from '@/client'
import { getDocumentationUrl } from '@/helpers/documentation-url'
import { getPathItemOperation } from '@/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@/helpers/get-resolved-ref'
import { isOpenApiDocument } from '@/schemas/type-guards'
import { createServerWorkspaceStore } from '@/server'

const source = 'https://api.example.test/v1/openapi.json'
const schemaSource = 'https://schemas.example.test/v2/result.json'
const externalDocs = { url: './guide.html' }
const example = { externalDocs, __scalar_documentation_base_uri: 'Authored example field' }
const document = {
  openapi: '3.1.2',
  info: {
    title: 'Documentation links',
    version: '1.0.0',
    termsOfService: './terms.html',
    contact: { name: 'Support', url: './support.html' },
    license: { name: 'Example license', url: './license.html' },
  },
  externalDocs,
  tags: [{ name: 'Results', externalDocs }],
  paths: {
    '/result': {
      get: {
        tags: ['Results'],
        externalDocs,
        responses: {
          200: {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    scoped: { $id: './scoped/result.json', type: 'string', externalDocs },
                    external: { $ref: schemaSource },
                    absolute: { type: 'string', externalDocs: { url: 'https://other.example.test/guide.html' } },
                    blank: { type: 'string', externalDocs: { url: ' \n\t ' } },
                  },
                  example,
                },
              },
            },
          },
        },
      },
    },
  },
}

const response = ['paths', '/result', 'get', 'responses', '200', 'content', 'application/json', 'schema']

const destination = (value: unknown): string | undefined => {
  assert(typeof value === 'object' && value !== null && 'url' in value && typeof value.url === 'string')
  return getDocumentationUrl(value.url, value)
}

describe('documentation-links', () => {
  it.each([
    ['3.1.2', {}, 'https://api.example.test/v1/'],
    ['3.2.1', { $self: '../canonical/openapi.json' }, 'https://api.example.test/canonical/'],
  ] as const)('uses the owning document and schema bases for OpenAPI %s', async (openapi, identity, base) => {
    const fetch = (input: RequestInfo | URL): Promise<Response> =>
      Promise.resolve(
        Response.json(
          String(input) === schemaSource ? { type: 'string', externalDocs } : { ...document, openapi, ...identity },
        ),
      )
    const client = createWorkspaceStore({ fetch })
    expect(await client.addDocument({ name: 'api', url: source })).toBe(true)
    const active = client.workspace.documents.api
    assert(isOpenApiDocument(active))

    expect(destination(active.externalDocs)).toBe(base + 'guide.html')
    expect(destination(active.tags?.[0]?.externalDocs)).toBe(base + 'guide.html')
    expect(destination(active.info.contact)).toBe(base + 'support.html')
    expect(destination(active.info.license)).toBe(base + 'license.html')
    expect(getDocumentationUrl(active.info.termsOfService, active.info)).toBe(base + 'terms.html')
    expect(destination(getValueAtPath(active, [...response, 'properties', 'scoped', 'externalDocs']))).toBe(
      base + 'scoped/guide.html',
    )
    const imported = getResolvedRef(getValueAtPath(active, [...response, 'properties', 'external']) as object)
    expect(destination(getValueAtPath(imported, ['externalDocs']))).toBe('https://schemas.example.test/v2/guide.html')
    expect(destination(getValueAtPath(active, [...response, 'properties', 'absolute', 'externalDocs']))).toBe(
      'https://other.example.test/guide.html',
    )
    expect(destination(getValueAtPath(active, [...response, 'example', 'externalDocs']))).toBe('./guide.html')
    expect(destination(getValueAtPath(active, [...response, 'properties', 'blank', 'externalDocs']))).toBeUndefined()

    const editable = await client.getEditableDocument('api')
    assert(isOpenApiDocument(editable))
    expect(editable.externalDocs).toStrictEqual(externalDocs)
    expect(getValueAtPath(editable, [...response, 'properties', 'scoped', 'externalDocs'])).toStrictEqual(externalDocs)
    expect(getValueAtPath(editable, [...response, 'example'])).toStrictEqual(example)
  })

  it('preserves operation guide bases when preparing OpenAPI 3.0 on the server', async () => {
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      Response.json({
        openapi: '3.0.4',
        info: document.info,
        externalDocs,
        paths: {
          '/result': { get: { externalDocs, responses: { '200': { description: 'OK' } } } },
        },
      }),
    )
    try {
      const server = await createServerWorkspaceStore({
        mode: 'ssr',
        baseUrl: 'https://docs.example.test',
        documents: [{ name: 'api', url: source }],
        documentLoading: { allowPrivateNetworks: true },
      })
      const rendered = server.getResolvedDocument('api')
      assert(isOpenApiDocument(rendered))
      const operation = getResolvedRef(getPathItemOperation(rendered.paths?.['/result'], 'get'))

      expect(destination(operation?.externalDocs)).toBe('https://api.example.test/v1/guide.html')
      expect(destination(rendered.externalDocs)).toBe('./guide.html')
      expect(getDocumentationUrl(rendered.info.termsOfService, rendered.info)).toBe('./terms.html')
    } finally {
      request.mockRestore()
    }
  })

  it('uses the final retrieval URL after a redirect', async () => {
    const result = Response.json(document)
    Object.defineProperties(result, {
      redirected: { value: true },
      url: { value: 'https://api.example.test/v2/openapi.json' },
    })
    const client = createWorkspaceStore({
      fetch: (input) => Promise.resolve(String(input) === schemaSource ? Response.json({ type: 'string' }) : result),
    })
    expect(await client.addDocument({ name: 'api', url: source })).toBe(true)
    const active = client.workspace.documents.api
    assert(isOpenApiDocument(active))
    expect(destination(active.externalDocs)).toBe('https://api.example.test/v2/guide.html')
  })

  it('only assigns documentation bases to OpenAPI descriptions in a mixed workspace', async () => {
    const client = createWorkspaceStore({
      fetch: () => Promise.resolve(Response.json({ type: 'string' })),
      documentTypes: [{ type: 'custom', detect: (value) => value.format === 'custom', traverse: () => [] }],
    })
    await client.addDocument({ name: 'openapi', document, documentSource: source })
    await client.addDocument({
      name: 'asyncapi',
      documentSource: source,
      document: { asyncapi: '3.0.0', info: { ...document.info, externalDocs } },
    })
    await client.addDocument({
      name: 'custom',
      documentSource: source,
      document: { format: 'custom', openapi: '3.1.2', paths: {}, info: document.info, externalDocs },
    })
    const restored = createWorkspaceStore()
    restored.loadWorkspace(client.exportWorkspace())
    expect(destination(getValueAtPath(restored.workspace.documents.openapi, ['externalDocs']))).toBe(
      'https://api.example.test/v1/guide.html',
    )
    expect(destination(getValueAtPath(restored.workspace.documents.asyncapi, ['info', 'externalDocs']))).toBe(
      './guide.html',
    )
    expect(destination(getValueAtPath(restored.workspace.documents.custom, ['externalDocs']))).toBe('./guide.html')
  })

  it.each([false, true])(
    'preserves server documentation bases and authored schema IDs (legacy snapshot: %s)',
    async (legacy) => {
      const request = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json(document))
      try {
        const server = await createServerWorkspaceStore({
          mode: 'ssr',
          baseUrl: 'https://docs.example.test',
          documents: [{ name: 'api', url: source }],
          documentLoading: { allowPrivateNetworks: true },
        })
        const rendered = server.getResolvedDocument('api')
        assert(isOpenApiDocument(rendered))
        expect(destination(rendered.externalDocs)).toBe('https://api.example.test/v1/guide.html')
        expect(destination(getValueAtPath(rendered, [...response, 'properties', 'scoped', 'externalDocs']))).toBe(
          'https://api.example.test/v1/scoped/guide.html',
        )
        expect(getValueAtPath(rendered, [...response, 'properties', 'scoped', '$id'])).toBe('./scoped/result.json')
        expect(request).toHaveBeenCalledTimes(1)

        const snapshotUrl = 'https://docs.example.test/api.json'
        const wire = <T>(value: T): T =>
          JSON.parse(
            JSON.stringify(value, (key, entry: unknown) =>
              legacy && key === '__scalar_documentation_base_uri' && entry !== example.__scalar_documentation_base_uri
                ? undefined
                : entry,
            ),
          )
        const { documents } = wire(server.getWorkspace())
        const stored = structuredClone(documents.api)
        const restored = createWorkspaceStore()
        restored.loadWorkspace({ ...restored.exportWorkspace(), documents })
        const restoredDocument = restored.workspace.documents.api
        assert(isOpenApiDocument(restoredDocument))
        expect(destination(restoredDocument.externalDocs)).toBe('https://api.example.test/v1/guide.html')

        const client = createWorkspaceStore({
          fetch: (input): Promise<Response> => {
            const url = new URL(String(input))
            if (url.href === snapshotUrl) {
              return Promise.resolve(Response.json(stored))
            }
            const chunk =
              url.hostname === 'docs.example.test'
                ? wire(server.get('#' + url.pathname))
                : { type: 'string', externalDocs }
            return Promise.resolve(Response.json(chunk))
          },
        })
        expect(await client.addDocument({ name: 'api', url: snapshotUrl })).toBe(true)
        const active = client.workspace.documents.api
        assert(isOpenApiDocument(active))
        expect(destination(active.externalDocs)).toBe('https://api.example.test/v1/guide.html')
        expect(JSON.parse(client.exportDocument('api', 'json') ?? '{}').externalDocs).toStrictEqual(externalDocs)
        await client.resolve(['paths', '/result', 'get'])
        const operation = getResolvedRef(getPathItemOperation(active.paths?.['/result'], 'get'))
        expect(destination(operation?.externalDocs)).toBe('https://api.example.test/v1/guide.html')
        expect(
          destination(getValueAtPath(operation, [...response.slice(3), 'properties', 'scoped', 'externalDocs'])),
        ).toBe('https://api.example.test/v1/scoped/guide.html')
      } finally {
        request.mockRestore()
      }
    },
  )

  it('keeps the document and schema bases when loading a static operation chunk from the docs host', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'scalar-documentation-links-'))
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json(document))

    try {
      const server = await createServerWorkspaceStore({
        mode: 'static',
        directory,
        documents: [{ name: 'api', url: source }],
        documentLoading: { allowPrivateNetworks: true },
      })
      await server.generateWorkspaceChunks()

      const snapshotUrl = 'https://docs.example.test/reference/api.json'
      const snapshot = JSON.parse(await readFile(join(directory, 'scalar-workspace.json'), 'utf8'))
      const fetch = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
        if (String(input) === snapshotUrl) {
          return Response.json(snapshot.documents.api)
        }
        if (String(input) === schemaSource) {
          return Response.json({ type: 'string', externalDocs })
        }
        const path = new URL(String(input)).pathname.slice('/reference/'.length)
        return new Response(await readFile(join(directory, path), 'utf8'))
      })
      const client = createWorkspaceStore({ fetch })
      expect(await client.addDocument({ name: 'api', url: snapshotUrl })).toBe(true)
      await client.resolve(['paths', '/result', 'get'])

      const active = client.workspace.documents.api
      assert(isOpenApiDocument(active))
      const operation = getResolvedRef(getPathItemOperation(active.paths?.['/result'], 'get'))
      expect(destination(operation?.externalDocs)).toBe('https://api.example.test/v1/guide.html')
      expect(
        destination(getValueAtPath(operation, [...response.slice(3), 'properties', 'scoped', 'externalDocs'])),
      ).toBe('https://api.example.test/v1/scoped/guide.html')
      expect(fetch.mock.calls.map(([url]) => url)).toContain(
        'https://docs.example.test/reference/chunks/api/operations/~1result/get.json',
      )
    } finally {
      request.mockRestore()
      await rm(directory, { recursive: true, force: true })
    }
  })
})
