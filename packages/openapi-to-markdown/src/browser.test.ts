import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { getDocumentationUrl } from '@scalar/workspace-store/helpers/documentation-url'
import { getResolvedPathItem } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { createMarkdownFromOpenApi } from './browser'

const loadDocument = async (openapi = '3.1.1'): Promise<OpenApiDocument> => {
  const store = createWorkspaceStore()
  await store.addDocument({
    name: 'example',
    documentSource: 'https://api.example.com/v1/openapi.yaml',
    document: {
      openapi,
      info: { title: 'Example API', version: '1' },
      externalDocs: { url: './guide.html', description: 'Guide' },
      tags: [{ name: 'pets', externalDocs: { url: './pets.html', description: ' ' } }],
      servers: [{ url: 'https://api.example.com' }],
      security: [{ apiKey: [] }],
      paths: {
        '/pets': {
          parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer' } }],
          get: {
            summary: 'List pets',
            responses: {
              '200': {
                description: 'Found pets',
                content: { 'application/json': { schema: { $ref: '#/components/schemas/Pet' } } },
              },
            },
          },
          post: { summary: 'Create a pet', responses: { '201': { description: 'Created' } } },
        },
      },
      webhooks: {
        petCreated: { post: { summary: 'Pet created event', responses: { '200': { description: 'Received' } } } },
      },
      components: {
        schemas: {
          Pet: { type: 'object', properties: { petName: { type: 'string' } } },
          Unrelated: { type: 'object', properties: { unrelatedProperty: { type: 'string' } } },
        },
        securitySchemes: { apiKey: { type: 'apiKey', in: 'header', name: 'X-API-Key' } },
      },
    },
  })
  const document = store.workspace.documents.example
  if (!isOpenApiDocument(document)) {
    throw new Error('Expected an OpenAPI document')
  }
  return document
}

describe('browser', () => {
  it.each(['3.0.4', '3.1.1'])('resolves external docs against the workspace source for OpenAPI %s', async (openapi) => {
    const document = await loadDocument(openapi)
    const markdown = await createMarkdownFromOpenApi(document, { introduction: true })

    expect(markdown).toContain('[Guide](https://api.example.com/v1/guide.html)')
  })

  it.each(['3.0.4', '3.1.1'])(
    'resolves tag external docs against the workspace source for OpenAPI %s',
    async (openapi) => {
      const markdown = await createMarkdownFromOpenApi(await loadDocument(openapi))

      // A blank description falls back to the link as written.
      expect(markdown).toContain('### pets\n\n[./pets.html](https://api.example.com/v1/pets.html)\n')
    },
  )

  it('resolves OpenAPI 3.0 operation guides and preserves API link values', async () => {
    const pathItemUrl = 'https://api.example.com/v1/paths/pets.yaml'
    const pathItem = {
      get: {
        description: 'List pets.',
        externalDocs: { url: './guide.html', description: 'Pet guide' },
        responses: { '200': { description: 'Found pets' } },
      },
    }
    const store = createWorkspaceStore({
      fetch: (input) => {
        expect(String(input)).toBe(pathItemUrl)
        return Promise.resolve(Response.json(pathItem))
      },
    })
    await store.addDocument({
      name: 'pets',
      documentSource: 'https://api.example.com/v1/openapi.yaml',
      document: {
        openapi: '3.0.4',
        info: { title: 'Pets API', version: '1', termsOfService: './terms.html' },
        externalDocs: { url: './api-guide.html' },
        paths: { '/pets': { $ref: './paths/pets.yaml' } },
      },
    })
    const document = store.workspace.documents.pets
    if (!isOpenApiDocument(document)) {
      throw new Error('Expected an OpenAPI document')
    }

    const markdown = await createMarkdownFromOpenApi(document, { operation: { path: '/pets', method: 'get' } })

    expect(markdown).toContain('List pets.\n\n[Pet guide](https://api.example.com/v1/paths/guide.html)')
    expect(getDocumentationUrl(document.info.termsOfService, document.info)).toBe('./terms.html')
    expect(getDocumentationUrl(document.externalDocs?.url, document.externalDocs)).toBe('./api-guide.html')
  })

  it('copies one resolved operation with its parameters, schemas, server and security', async () => {
    const document = await loadDocument()
    const before = JSON.stringify(document)
    const markdown = await createMarkdownFromOpenApi(document, { operation: { path: '/pets', method: 'get' } })

    expect(markdown).toContain('# List pets')
    expect(markdown).toContain('limit')
    expect(markdown).toContain('petName')
    expect(markdown).toContain('https://api.example.com')
    expect(markdown).toContain('X-API-Key')
    expect(markdown).not.toContain('Create a pet')
    expect(markdown).not.toContain('Pet created event')
    expect(markdown).not.toContain('unrelatedProperty')
    expect(JSON.stringify(document)).toBe(before)
  })

  it('copies a selected webhook without unrelated operations', async () => {
    const markdown = await createMarkdownFromOpenApi(await loadDocument(), {
      webhook: { name: 'petCreated', method: 'post' },
    })
    expect(markdown).toContain('Pet created event')
    expect(markdown).not.toContain('List pets')
  })

  it('rejects a missing operation', async () => {
    await expect(
      createMarkdownFromOpenApi(await loadDocument(), { operation: { path: '/missing', method: 'get' } }),
    ).rejects.toThrow('Operation not found')
  })
  it('copies QUERY operations and excludes them when selecting a different method', async () => {
    const document = await loadDocument()
    document.openapi = '3.2.0'
    const pathItem = getResolvedPathItem(document.paths?.['/pets'])
    if (!pathItem) {
      throw new Error('Expected a path item')
    }
    pathItem.query = {
      summary: 'Search pets',
      responses: { '200': { description: 'Search results' } },
    }
    const query = await createMarkdownFromOpenApi(document, { operation: { path: '/pets', method: 'query' } })
    const get = await createMarkdownFromOpenApi(document, { operation: { path: '/pets', method: 'get' } })
    expect(query).toContain('# Search pets')
    expect(query).toContain('`QUERY`')
    expect(query).not.toContain('List pets')
    expect(get).not.toContain('Search pets')
  })
})
