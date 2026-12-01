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
                  },
                  example: { externalDocs },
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

    const editable = await client.getEditableDocument('api')
    assert(isOpenApiDocument(editable))
    expect(editable.externalDocs).toStrictEqual(externalDocs)
    expect(getValueAtPath(editable, [...response, 'properties', 'scoped', 'externalDocs'])).toStrictEqual(externalDocs)
    expect(JSON.stringify(editable)).not.toContain('__scalar_documentation_base_uri')
  })

  it('carries documentation bases through server preprocessing and lazy operation chunks', async () => {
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
      expect(request).toHaveBeenCalledTimes(1)

      const client = createWorkspaceStore({
        fetch: (input): Promise<Response> => {
          const url = new URL(String(input))
          return Promise.resolve(
            Response.json(
              url.hostname === 'docs.example.test' ? server.get('#' + url.pathname) : { type: 'string', externalDocs },
            ),
          )
        },
      })
      const { documents } = JSON.parse(JSON.stringify(server.getWorkspace()))
      client.loadWorkspace({ ...client.exportWorkspace(), documents })
      const active = client.workspace.documents.api
      assert(isOpenApiDocument(active))
      expect(destination(active.externalDocs)).toBe('https://api.example.test/v1/guide.html')
      await client.resolve(['paths', '/result', 'get'])
      const operation = getResolvedRef(getPathItemOperation(active.paths?.['/result'], 'get'))
      expect(destination(operation?.externalDocs)).toBe('https://api.example.test/v1/guide.html')
      expect(
        destination(getValueAtPath(operation, [...response.slice(3), 'properties', 'scoped', 'externalDocs'])),
      ).toBe('https://api.example.test/v1/scoped/guide.html')
    } finally {
      request.mockRestore()
    }
  })
})
