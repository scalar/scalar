import { getPathItemOperation, getResolvedPathItem } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { createMarkdownFromOpenApi } from './browser'
import { createOpenApiMarkdownRenderer } from './create-markdown-from-openapi'
import { type OpenApiRenderOptions, createDocumentLookup, selectDocument } from './select-document'

const custom = {
  operationId: 'purgeCache',
  tags: ['cache'],
  responses: { '204': { description: 'Purged' } },
}
const document = {
  'x-scalar-original-document-hash': '',
  openapi: '3.2.0',
  info: { title: 'Custom methods', version: '1' },
  security: [{ Token: [] }],
  servers: [{ url: 'https://example.com' }],
  paths: {
    '/cache': {
      parameters: [{ name: 'key', in: 'query', schema: { type: 'string' } }],
      get: { summary: 'Fixed read' },
      additionalOperations: {
        purge: custom,
        PURGE: { summary: 'Uppercase purge' },
        GET: { summary: 'Additional read' },
      },
    },
  },
  webhooks: { cache: { post: { summary: 'Fixed webhook' }, additionalOperations: { purge: custom } } },
  components: { securitySchemes: { Token: { type: 'http', scheme: 'bearer' } } },
} satisfies OpenApiDocument

describe('select-document', () => {
  it('omits hidden models from contents, schema sections, page dependencies and direct selectors', async () => {
    const renderer = await createOpenApiMarkdownRenderer({
      openapi: '3.1.1',
      info: { title: 'Models', version: '1' },
      components: {
        schemas: {
          Internal: { type: 'object', 'x-internal': true, properties: { id: { type: 'integer' } } },
          Alias: { $ref: '#/components/schemas/Internal' },
          Ignored: { $ref: '#/components/schemas/Public', 'x-scalar-ignore': true },
          Public: { type: 'object', properties: { details: { $ref: '#/components/schemas/Internal' } } },
        },
      },
    })
    for (const model of ['Internal', 'Alias', 'Ignored']) {
      await expect(renderer.render({ model })).rejects.toThrow(`Model "${model}" was not found`)
    }
    const full = await renderer.render()
    expect(full.match(/^### .+$/gm)).toStrictEqual(['### Public'])
    expect(full.match(/^- \[.+\]\(#scalar-schema-.+$/gm)).toStrictEqual(['- [Public](#scalar-schema-public)'])
    expect(await renderer.render({ model: 'Public' })).not.toContain('## Schemas')
    const linked = await renderer.render({
      model: 'Public',
      schemaReferences: { mode: 'linked', resolveUrl: ({ name }) => `/models/${name}` },
    })
    expect(linked).not.toContain('/models/Internal')
  })

  it('filters hidden parameters after overrides in pages, dependencies and generated requests', async () => {
    const hidden = {
      name: 'debug',
      in: 'query',
      required: true,
      'x-internal': true,
      example: 'private-value',
      schema: { $ref: '#/components/schemas/TraceOption' },
    }
    const renderer = await createOpenApiMarkdownRenderer({
      openapi: '3.1.1',
      info: { title: 'Parameters', version: '1' },
      servers: [{ url: 'https://example.com' }],
      components: { parameters: { Debug: hidden }, schemas: { TraceOption: { type: 'string' } } },
      paths: {
        '/items': {
          parameters: [
            { name: 'debug', in: 'query', description: 'Superseded', schema: { type: 'string' } },
            { name: 'ignored', in: 'header', 'x-scalar-ignore': true, schema: { type: 'string' } },
          ],
          get: {
            operationId: 'list',
            parameters: [
              { $ref: '#/components/parameters/Debug' },
              { name: 'limit', in: 'query', required: true, example: 5, schema: { type: 'integer' } },
            ],
          },
        },
      },
    })
    const page = await renderer.render({ operation: { operationId: 'list' }, codeSamples: {} })
    const full = await renderer.render({ codeSamples: {} })
    expect(full).toContain('### TraceOption')
    for (const output of [page, full]) {
      expect(output).toContain('limit=5')
      expect(output).not.toMatch(/debug|private-value|ignored|Superseded|Header parameters/)
    }
    expect(page).not.toContain('## Schemas')
  })

  it('bounds recursive callbacks on operations with mixed tag visibility', async () => {
    const renderer = await createOpenApiMarkdownRenderer({
      openapi: '3.1.1',
      info: { title: 'Events', version: '1' },
      tags: [{ name: 'private', 'x-internal': true }],
      paths: {
        '/events': {
          post: {
            summary: 'Forward event',
            tags: ['private', 'public'],
            callbacks: { next: { '{$request.body#/url}': { $ref: '#/paths/~1events' } } },
          },
        },
      },
    })
    const page = await renderer.render({ operation: { path: '/events', method: 'post' } })
    expect(page).toContain('### next')
    expect(page).not.toContain('private')
  })

  it('omits hidden callback requests and their model dependencies from operation pages', async () => {
    const callback = {
      summary: 'Secret event',
      tags: ['private'],
      requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Secret' } } } },
    }
    const renderer = await createOpenApiMarkdownRenderer({
      openapi: '3.1.1',
      info: { title: 'Events', version: '1' },
      tags: [{ name: 'private', 'x-internal': true }],
      paths: {
        '/events': {
          post: {
            operationId: 'subscribe',
            callbacks: {
              event: {
                '{$request.body#/url}': {
                  get: {
                    summary: 'Public event',
                    parameters: [
                      {
                        name: 'token',
                        in: 'header',
                        'x-internal': true,
                        schema: { $ref: '#/components/schemas/Token' },
                      },
                    ],
                  },
                  post: callback,
                },
              },
            },
          },
        },
      },
      components: { schemas: { Secret: { type: 'string' }, Token: { type: 'string' } } },
    })
    const page = await renderer.render({ operation: { operationId: 'subscribe' } })
    expect(page).toContain('Public event')
    expect(page).not.toMatch(/Secret|Token/)
  })

  it('omits hidden operations, webhooks and tags from the contents, the body and every selector', async () => {
    const input = {
      ...document,
      tags: [{ name: 'internal', 'x-internal': true }, { name: 'public' }],
      paths: {
        '/shared': {
          get: { operationId: 'read', tags: ['internal', 'public'], summary: 'Available' },
          post: { operationId: 'read', 'x-scalar-ignore': true, summary: 'Hidden write' },
          additionalOperations: { purge: { 'x-internal': true, operationId: 'purge' } },
        },
        '/private': { get: { tags: ['internal'], summary: 'Hidden read' } },
      },
      webhooks: { secret: { post: { 'x-internal': true, summary: 'Hidden webhook' } } },
    }
    const renderer = await createOpenApiMarkdownRenderer(input)
    for (const markdown of [
      await createMarkdownFromOpenApi(input),
      await renderer.render(),
      await renderer.render({ tag: 'public' }),
      await renderer.render({ operation: { operationId: 'read' } }),
    ]) {
      expect(markdown).toContain('Available')
      expect(markdown).toContain('public')
      expect(markdown).not.toMatch(/internal|private|Hidden|POST|purge|secret/)
    }
    expect(input.paths['/shared'].get.tags).toStrictEqual(['internal', 'public'])
    await expect(renderer.render({ tag: 'internal' })).rejects.toThrow('Tag "internal" was not found')
    await expect(renderer.render({ operation: { operationId: 'purge' } })).rejects.toThrow('was not found')
    await expect(renderer.render({ operation: { path: '/private', method: 'get' } })).rejects.toThrow(
      'Operation not found',
    )
    await expect(renderer.render({ operation: { pointer: '#/paths/~1shared/post' } })).rejects.toThrow(
      'Operation not found',
    )
    await expect(renderer.render({ webhook: { name: 'secret', method: 'post' } })).rejects.toThrow('was not found')
  })

  it.each<OpenApiRenderOptions>([
    { operation: { path: '/cache', method: 'purge' } },
    { operation: { operationId: 'purgeCache' } },
    { operation: { pointer: '#/paths/~1cache/additionalOperations/purge' } },
    { tag: 'cache' },
  ])('selects only the custom operation and preserves inherited context for %j', (options) => {
    const selected = selectDocument(document, options)
    const item = getResolvedPathItem(selected.paths?.['/cache'])
    expect(item?.get).toBeUndefined()
    expect(item?.additionalOperations).toStrictEqual({
      purge: {
        ...custom,
        parameters: document.paths?.['/cache']?.parameters,
        servers: document.servers,
        security: document.security,
      },
    })
    expect(selected.components?.securitySchemes).toStrictEqual(document.components?.securitySchemes)
    expect(document.paths?.['/cache']?.additionalOperations?.purge).toStrictEqual(custom)
  })

  it('keeps fixed and uppercase additional operations separate', () => {
    const fixed = selectDocument(document, { operation: { path: '/cache', method: 'get' } })
    const additional = selectDocument(document, { operation: { path: '/cache', method: 'GET' } })
    expect(getPathItemOperation(fixed.paths?.['/cache'], 'get')?.summary).toBe('Fixed read')
    expect(getResolvedPathItem(fixed.paths?.['/cache'])?.additionalOperations).toBeUndefined()
    expect(getPathItemOperation(additional.paths?.['/cache'], 'get')).toBeUndefined()
    expect(getPathItemOperation(additional.paths?.['/cache'], 'GET')?.summary).toBe('Additional read')
  })

  it('does not fall back from an absent additional-operation pointer to a fixed method', () => {
    expect(() =>
      selectDocument(document, { operation: { pointer: '#/paths/~1cache/additionalOperations/Get' } }),
    ).toThrow('Operation not found at JSON pointer')
    expect(() => selectDocument(document, { operation: { pointer: '#/paths/~1cache/GET' } })).toThrow(
      'must target an operation object',
    )
  })

  it.each<OpenApiRenderOptions>([
    { operation: { path: '/cache', method: 'purge' } },
    { webhook: { name: 'cache', method: 'purge' } },
  ])('renders custom method case and inherited security for %j', async (options) => {
    const markdown = await createMarkdownFromOpenApi(document, options)
    expect(markdown).toContain('**Method:**\u00a0`purge`')
    expect(markdown).toContain('https://example.com')
    expect(markdown).toContain('Token')
    expect(markdown).not.toContain('Uppercase purge')
    expect(markdown).not.toContain('Fixed read')
    expect(markdown).not.toContain('Fixed webhook')
  })

  describe('lookup', () => {
    const schema = (name: string): { $ref: string } => ({ $ref: `#/components/schemas/${name}` })
    const json = (reference: { $ref: string }) => ({
      '200': { description: 'OK', content: { 'application/json': { schema: reference } } },
    })
    const indexed = {
      'x-scalar-original-document-hash': '',
      openapi: '3.2.0',
      info: { title: 'Indexed', version: '1' },
      paths: {
        '/b': {
          get: { operationId: 'readB', tags: ['shared', 'shared'], responses: json(schema('Mango')) },
          post: { operationId: 'twice', tags: ['shared'], responses: json(schema('Zebra')) },
        },
        '/a': {
          get: { operationId: 'twice', tags: ['other'] },
          delete: { tags: ['shared'] },
        },
      },
      components: {
        schemas: {
          Zebra: { type: 'object', properties: { fruit: schema('Apple') } },
          Unused: { type: 'string' },
          Apple: { type: 'string' },
          Mango: { type: 'object', properties: { stripes: schema('Zebra') } },
        },
      },
    } satisfies OpenApiDocument

    it('keeps the document order of the schemas a selection needs', () => {
      // The walk reaches Mango, then Zebra, then Apple.
      const operation = selectDocument(indexed, { operation: { path: '/b', method: 'get' } })
      expect(Object.keys(operation.components?.schemas ?? {})).toStrictEqual(['Zebra', 'Apple', 'Mango'])

      const model = selectDocument(indexed, { model: 'Mango' })
      expect(Object.keys(model.components?.schemas ?? {})).toStrictEqual(['Zebra', 'Apple', 'Mango'])

      const linked = selectDocument(indexed, { model: 'Mango', schemaReferences: { mode: 'linked' } })
      expect(Object.keys(linked.components?.schemas ?? {})).toStrictEqual(['Mango'])
    })

    it('selects by operation ID through a shared lookup', () => {
      const lookup = createDocumentLookup(indexed)
      const selected = selectDocument(indexed, { operation: { operationId: 'readB' } }, lookup)
      expect(Object.keys(selected.paths ?? {})).toStrictEqual(['/b'])
      expect(getPathItemOperation(selected.paths?.['/b'], 'get')?.operationId).toBe('readB')
      expect(getPathItemOperation(selected.paths?.['/b'], 'post')).toBeUndefined()

      expect(() => selectDocument(indexed, { operation: { operationId: 'twice' } }, lookup)).toThrow(
        'Multiple operations found for operationId "twice". Use { path, method } instead. Matches: "POST /b", "GET /a"',
      )
      expect(() => selectDocument(indexed, { operation: { operationId: 'missing' } }, lookup)).toThrow(
        'Operation with operationId "missing" was not found',
      )
      expect(lookup.operationsById()).toBe(lookup.operationsById())
    })

    it('selects every operation that carries a tag, in document order', () => {
      const lookup = createDocumentLookup(indexed)
      const selected = selectDocument(indexed, { tag: 'shared' }, lookup)
      expect(Object.keys(selected.paths ?? {})).toStrictEqual(['/b', '/a'])
      expect(getPathItemOperation(selected.paths?.['/b'], 'get')?.operationId).toBe('readB')
      expect(getPathItemOperation(selected.paths?.['/b'], 'post')?.operationId).toBe('twice')
      expect(getPathItemOperation(selected.paths?.['/a'], 'get')).toBeUndefined()
      expect(getPathItemOperation(selected.paths?.['/a'], 'delete')?.tags).toStrictEqual(['shared'])

      expect(Object.keys(selectDocument(indexed, { tag: 'other' }, lookup).paths ?? {})).toStrictEqual(['/a'])
    })
  })
})
