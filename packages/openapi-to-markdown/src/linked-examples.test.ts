import { describe, expect, it } from 'vitest'

import { type OpenApiRenderOptions, createOpenApiMarkdownRenderer } from './index'
import { createLinkedExampleBudget, getLinkedExample } from './linked-examples'

const reference = (name: string): { $ref: string } => ({ $ref: `#/components/schemas/${name}` })
const json = (schema: unknown): Record<string, unknown> => ({ 'application/json': { schema } })

const generated = {
  mode: 'linked',
  examples: 'generated',
  resolveUrl: ({ name }) => `/models/${name}`,
} satisfies OpenApiRenderOptions['schemaReferences']

const document = (paths: Record<string, unknown>, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  openapi: '3.1.0',
  info: { title: 'Examples', version: '1' },
  paths,
  components: {
    schemas: {
      User: {
        type: 'object',
        properties: { name: { type: 'string' }, id: { type: 'integer' }, secret: { type: 'string', writeOnly: true } },
      },
      Error: { type: 'object', properties: { message: { type: 'string', example: 'Not found' } } },
    },
  },
  ...extra,
})

const usersApi = document(
  {
    '/users': {
      post: {
        requestBody: { content: json(reference('User')) },
        responses: {
          '404': { description: 'Missing', content: json(reference('Error')) },
          '201': {
            description: 'Created',
            headers: { 'X-Rate': { schema: { type: 'integer' } } },
            content: json(reference('User')),
          },
        },
      },
    },
  },
  {
    webhooks: {
      created: {
        post: { requestBody: { content: json(reference('User')) }, responses: { '200': { description: 'OK' } } },
      },
    },
  },
)
const usersPage = { operation: { path: '/users', method: 'post' } } as const

describe('linked-examples', () => {
  it('generates the HTML response example only when opted in', async () => {
    const renderer = await createOpenApiMarkdownRenderer(usersApi)
    const authored = await renderer.render({ ...usersPage, schemaReferences: { ...generated, examples: 'authored' } })
    expect(authored).toBe(
      await renderer.render({ ...usersPage, schemaReferences: { mode: 'linked', resolveUrl: generated.resolveUrl } }),
    )
    expect(authored).not.toContain('"name"')

    const page = await renderer.render({ ...usersPage, schemaReferences: generated })
    // Response examples use the HTML's options: read mode, and "string" for empty strings.
    expect(page).toContain('```json\n{\n  "name": "string",\n  "id": 1\n}\n```')
    expect(page).toContain('"message": "Not found"')
    expect(page).not.toContain('"secret"')
    // Generated examples are labeled, so readers can tell them from authored ones.
    expect(page).toContain('**Generated example:**\n\n```json\n{\n  "name": "string"')
  })

  it('leaves operation request bodies, headers and parameters authored-only', async () => {
    const api = document({
      '/users/{id}': {
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        put: {
          requestBody: { content: json({ type: 'object', properties: { nickname: { type: 'string' } } }) },
          responses: {
            '204': { description: 'Saved', headers: { 'X-Trace': { schema: { type: 'string', format: 'uuid' } } } },
          },
        },
      },
    })
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({
      operation: { path: '/users/{id}', method: 'put' },
      schemaReferences: generated,
    })
    expect(page).not.toContain('**Generated example:**')
    expect(page).not.toContain('"nickname"')
  })

  it('formats a webhook payload as the HTML shows it, in write mode and without the empty-string fallback', async () => {
    const renderer = await createOpenApiMarkdownRenderer(usersApi)
    const page = await renderer.render({ webhook: { name: 'created', method: 'post' }, schemaReferences: generated })
    expect(page).toContain('```json\n{\n  "name": "",\n  "id": 1,\n  "secret": ""\n}\n```')
  })

  it('shows a binary webhook payload as a file reference', async () => {
    const api = document(
      {},
      {
        webhooks: {
          upload: {
            post: {
              requestBody: {
                content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } },
              },
            },
          },
        },
      },
    )
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ webhook: { name: 'upload', method: 'post' }, schemaReferences: generated })
    expect(page).toContain('```json\n@filename\n```')
    expect(page).not.toContain('{}')
  })

  it('leaves a nullable payload union unseeded, as the HTML renders it without a selector', async () => {
    const api = document(
      {},
      {
        webhooks: {
          event: {
            post: {
              requestBody: {
                content: json({
                  type: 'object',
                  properties: { value: { anyOf: [{ type: 'null' }, { type: 'string', example: 'set' }] } },
                }),
              },
            },
          },
        },
      },
    )
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ webhook: { name: 'event', method: 'post' }, schemaReferences: generated })
    expect(page).toContain('"value": "set"')
  })

  it('seeds index 0 for a payload union the HTML renders with a selector', async () => {
    const api = document(
      {},
      {
        webhooks: {
          event: {
            post: {
              requestBody: {
                content: json({
                  type: 'object',
                  properties: {
                    kind: {
                      oneOf: [{ type: 'null' }, { type: 'string', example: 'text' }, { type: 'integer', example: 5 }],
                    },
                  },
                }),
              },
            },
          },
        },
      },
    )
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ webhook: { name: 'event', method: 'post' }, schemaReferences: generated })
    // Without the seed, the generator would start from the first variant that is not null.
    expect(page).toContain('"kind": null')
  })

  it('seeds the indexed webhook selector for a choice inside allOf', async () => {
    const schema = {
      allOf: [
        { description: 'Event payload' },
        {
          oneOf: [{ type: 'null' }, { type: 'object', properties: { id: { type: 'integer' } } }, { type: 'string' }],
        },
      ],
    }
    const api = document({}, { webhooks: { event: { post: { requestBody: { content: json(schema) } } } } })
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ webhook: { name: 'event', method: 'post' }, schemaReferences: generated })
    expect(page).toContain('```json\nnull\n```')
  })

  it('generates the webhook payload when a named example has only metadata', async () => {
    const api = document(
      {},
      {
        webhooks: {
          event: {
            post: {
              requestBody: {
                content: {
                  'application/json': {
                    schema: { type: 'object', properties: { id: { type: 'integer' } } },
                    examples: { first: { summary: 'An event' }, second: { value: false } },
                  },
                },
              },
            },
          },
        },
      },
    )
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ webhook: { name: 'event', method: 'post' }, schemaReferences: generated })
    expect(page).toContain('```json\n{\n  "id": 1\n}\n```')
    expect(page).toContain('```json\nfalse\n```')
  })

  it('shows a webhook payload for its first media type only, as the HTML does', async () => {
    const schema = { type: 'object', properties: { id: { type: 'integer' } } }
    const api = document(
      {},
      {
        webhooks: {
          event: {
            post: {
              requestBody: { content: { 'application/json': { schema }, 'application/xml': { schema } } },
            },
          },
        },
      },
    )
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ webhook: { name: 'event', method: 'post' }, schemaReferences: generated })
    expect(page).toContain('"id": 1')
    expect(page).not.toContain('```xml')
  })

  it.each([false, true])('picks the first non-null variant of a root response union (via alias: %s)', async (alias) => {
    // An object-typed union would otherwise start from its first, null, variant.
    const union = {
      type: 'object',
      anyOf: [{ type: 'null' }, { type: 'object', properties: { id: { type: 'integer' } } }],
    }
    const api = document(
      {
        '/value': {
          get: { responses: { '200': { description: 'OK', content: json(alias ? reference('Alias') : union) } } },
        },
      },
      {
        components: { schemas: { Alias: { ...reference('Union'), description: 'An annotated alias' }, Union: union } },
      },
    )
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ operation: { path: '/value', method: 'get' }, schemaReferences: generated })
    expect(page).toContain('{\n  "id": 1\n}')
  })

  it('generates XML when a named response example has only metadata', async () => {
    const api = document({
      '/xml': {
        get: {
          responses: {
            '200': {
              description: 'OK',
              content: {
                'application/xml': {
                  schema: { type: 'object', xml: { name: 'result' }, properties: { count: { type: 'integer' } } },
                  examples: { preview: { summary: 'Preview' } },
                },
                'text/xml': {
                  schema: {
                    type: 'object',
                    xml: { name: 'unselected' },
                    oneOf: [{ type: 'null' }, { type: 'object', properties: { fromPicker: { type: 'integer' } } }],
                  },
                  examples: { preview: { summary: 'Preview' } },
                },
                'application/json': {
                  schema: { type: 'object', properties: { count: { type: 'integer' } } },
                  examples: { preview: { summary: 'Preview' } },
                },
              },
            },
          },
        },
      },
    })
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ operation: { path: '/xml', method: 'get' }, schemaReferences: generated })
    expect(page).toContain('<result>\n  <count>1</count>\n</result>')
    expect(page).toContain('<unselected/>')
    expect(page).not.toContain('```json')
  })

  it('cuts a long example to the rows the HTML server-renders', async () => {
    const wide = {
      type: 'object',
      properties: Object.fromEntries(Array.from({ length: 150 }, (_, index) => [`field${index}`, { type: 'integer' }])),
    }
    const api = document({ '/wide': { get: { responses: { '200': { description: 'OK', content: json(wide) } } } } })
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ operation: { path: '/wide', method: 'get' }, schemaReferences: generated })
    expect(page).toContain('  "field27": 1,\n```')
    expect(page).not.toContain('"field28"')
    expect(page).toContain('*Example truncated to its first 29 lines.*')
  })

  it('keeps the default response example but stops at the page budget for the rest', async () => {
    const big = (prefix: string): unknown => ({
      type: 'object',
      properties: Object.fromEntries(
        Array.from({ length: 90 }, (_, index) => [`${prefix}${index}`, { type: 'string', example: 'x'.repeat(80) }]),
      ),
    })
    const responses = Object.fromEntries(
      Array.from({ length: 20 }, (_, index) => [
        `${400 + index}`,
        { description: 'Error', content: json(big(`e${index}_`)) },
      ]),
    )
    responses['200'] = { description: 'OK', content: json(big('ok')) }
    const api = document({ '/big': { get: { responses } } })
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ operation: { path: '/big', method: 'get' }, schemaReferences: generated })
    expect(page).toContain('"ok0"')
    expect(page).toContain('"e0_0"')
    expect(page).not.toContain('"e19_0"')
    expect(page).not.toContain('omitted')
    // About 2,700 characters each: the default, then nine more within the 25,000-character budget.
    expect(page.split('**Generated example:**').length - 1).toBe(10)
  })

  it('keeps the default response example when the page budget is already spent', async () => {
    const big = (prefix: string): unknown => ({
      type: 'object',
      properties: Object.fromEntries(
        Array.from({ length: 90 }, (_, index) => [`${prefix}${index}`, { type: 'string', example: 'x'.repeat(80) }]),
      ),
    })
    // Integer keys are listed, and rendered, first. `1XX` sorts first, so the HTML opens on it,
    // but it is rendered after ten other examples have used up the page budget.
    const responses: Record<string, unknown> = {}
    for (let index = 0; index < 10; index++) {
      responses[`${200 + index}`] = { description: 'OK', content: json(big(`ok${index}_`)) }
    }
    responses['1XX'] = { description: 'Informational', content: json(big('info_')) }
    const api = document({ '/late': { get: { responses } } })
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ operation: { path: '/late', method: 'get' }, schemaReferences: generated })
    expect(page).not.toContain('"ok9_0"')
    expect(page).toContain('"info_0"')
  })

  it('shares one budget across the operations of a tag page', async () => {
    const big = (prefix: string): unknown => ({
      type: 'object',
      properties: Object.fromEntries(
        Array.from({ length: 90 }, (_, index) => [`${prefix}${index}`, { type: 'string', example: 'x'.repeat(80) }]),
      ),
    })
    const paths = Object.fromEntries(
      Array.from({ length: 6 }, (_, operation) => [
        `/items/${operation}`,
        {
          get: {
            tags: ['Items'],
            responses: Object.fromEntries(
              Array.from({ length: 4 }, (_, index) => [
                `${200 + index}`,
                { description: 'OK', content: json(big(`o${operation}r${index}_`)) },
              ]),
            ),
          },
        },
      ]),
    )
    const renderer = await createOpenApiMarkdownRenderer(document(paths, { tags: [{ name: 'Items' }] }))
    const page = await renderer.render({ tag: 'Items', schemaReferences: generated })
    // Six default examples, then nine more of about 2,700 characters before the shared budget runs out.
    expect(page.split('**Generated example:**').length - 1).toBe(15)
  })

  it('generates only for responses the HTML lists as tabs', async () => {
    const api = document({
      '/keys': {
        get: {
          responses: {
            '200': { description: 'OK', content: json(reference('User')) },
            '2xx': { description: 'Lowercase', content: json(reference('Error')) },
          },
        },
      },
    })
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ operation: { path: '/keys', method: 'get' }, schemaReferences: generated })
    expect(page).toContain('"name": "string"')
    expect(page).toContain('Lowercase')
    expect(page).not.toContain('"message": "Not found"')
  })

  it('generates when the first named example cannot be resolved, as the HTML does', async () => {
    const api = document({
      '/missing': {
        get: {
          responses: {
            '200': {
              description: 'OK',
              content: {
                'application/json': {
                  schema: reference('User'),
                  examples: {
                    first: { $ref: '#/components/examples/Missing' },
                    second: { summary: 'Second', value: { name: 'authored-second' } },
                  },
                },
              },
            },
          },
        },
      },
    })
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ operation: { path: '/missing', method: 'get' }, schemaReferences: generated })
    expect(page).toContain('"name": "string"')
    // The picker still offers the other examples, so they stay too.
    expect(page).toContain('authored-second')
    const authored = await renderer.render({
      operation: { path: '/missing', method: 'get' },
      schemaReferences: { ...generated, examples: 'authored' },
    })
    expect(authored).toContain('authored-second')
    expect(authored).not.toContain('"name": "string"')
  })

  it('getLinkedExample reads boolean schemas the way the workspace store normalizes them', () => {
    const payload = getLinkedExample({ schema: true } as never, 'application/octet-stream', {
      kind: 'payload',
      openapiVersion: '3.1.0',
    })
    expect(payload?.value).toBe('@filename')
    // The HTML generates from the store's `{ not: {} }` object for `false`, which gives `null`.
    expect(
      getLinkedExample({ schema: false } as never, 'application/json', { kind: 'response', openapiVersion: '3.1.0' }),
    ).toStrictEqual({ value: 'null', lang: 'json' })
  })

  it('follows a long chain of aliases to a boolean webhook schema', async () => {
    const api = document(
      {},
      {
        webhooks: {
          upload: { post: { requestBody: { content: { 'application/octet-stream': { schema: reference('Any') } } } } },
        },
        components: {
          schemas: {
            Any: reference('Alias0'),
            ...Object.fromEntries(
              Array.from({ length: 32 }, (_, index) => [`Alias${index}`, reference(`Alias${index + 1}`)]),
            ),
            Alias32: true,
          },
        },
      },
    )
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ webhook: { name: 'upload', method: 'post' }, schemaReferences: generated })
    expect(page).toContain('@filename')
  })

  it('getLinkedExample keeps reference keywords on a boolean target for responses only, as the HTML does', () => {
    const target = { $ref: '#/components/schemas/Any', type: 'string' }
    Object.defineProperty(target, '$ref-value', { value: true, enumerable: false })
    const settings = { openapiVersion: '3.1.0' }
    expect(
      getLinkedExample({ schema: target } as never, 'application/json', { ...settings, kind: 'response' })?.value,
    ).toBe('string')
    expect(
      getLinkedExample({ schema: target } as never, 'application/octet-stream', { ...settings, kind: 'payload' })
        ?.value,
    ).toBe('@filename')
  })

  it('keeps sibling constraints on intermediate aliases to a boolean response schema', async () => {
    const api = document(
      { '/count': { get: { responses: { '200': { description: 'OK', content: json(reference('Alias')) } } } } },
      { components: { schemas: { Alias: { ...reference('Any'), type: 'integer' }, Any: true } } },
    )
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ operation: { path: '/count', method: 'get' }, schemaReferences: generated })
    expect(page).toContain('```json\n1\n```')
  })

  it('normalizes boolean reference targets inside JSON and XML response schemas', async () => {
    const schema = {
      type: 'object',
      xml: { name: 'result' },
      properties: { value: reference('Alias'), approved: { type: 'boolean', example: false } },
    }
    const api = document(
      {
        '/count': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: { 'application/json': { schema }, 'application/xml': { schema } },
              },
            },
          },
        },
      },
      {
        openapi: '3.2.0',
        components: { schemas: { Alias: { ...reference('Any'), type: 'integer' }, Any: true } },
      },
    )
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ operation: { path: '/count', method: 'get' }, schemaReferences: generated })
    expect(page).toContain('"value": 1')
    expect(page).toContain('"approved": false')
    expect(page).toContain('<Any>1</Any>')
    expect(page).toContain('<approved>false</approved>')
  })

  it('charges variant inspections when an allOf reuses a wide choice', async () => {
    const schemas: Record<string, unknown> = {
      Choice: { oneOf: Array.from({ length: 64 }, (_, index) => ({ type: 'string', const: `variant ${index}` })) },
    }
    let next = reference('Choice')
    for (let index = 0; index < 8; index++) {
      const name = `Level${index}`
      schemas[name] = { allOf: [next, next] }
      next = reference(name)
    }
    const api = document(
      {},
      {
        webhooks: { event: { post: { requestBody: { content: json(next) } } } },
        components: { schemas },
      },
    )
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ webhook: { name: 'event', method: 'post' }, schemaReferences: generated })
    expect(page).toContain('## Request body')
    expect(page).not.toContain('**Generated example:**')
  })

  it('leaves out webhook examples when the allOf picker walk exceeds its budget', async () => {
    const schemas: Record<string, unknown> = { Leaf: { type: 'string' } }
    let next = reference('Leaf')
    for (let index = 0; index < 14; index++) {
      const name = `Level${index}`
      schemas[name] = { allOf: [next, next] }
      next = reference(name)
    }
    const api = document(
      {},
      {
        webhooks: { event: { post: { requestBody: { content: json(next) } } } },
        components: { schemas },
      },
    )
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ webhook: { name: 'event', method: 'post' }, schemaReferences: generated })
    expect(page).toContain('## Request body')
    expect(page).not.toContain('**Generated example:**')
  })

  it('quietly leaves out examples of a densely shared graph', async () => {
    const schemas: Record<string, unknown> = {}
    for (let level = 0; level < 12; level++) {
      const next = level < 11 ? reference(`Level${level + 1}`) : { type: 'string' }
      schemas[`Level${level}`] = { type: 'object', properties: { a: next, b: next, c: next, d: next } }
    }
    const api = {
      openapi: '3.1.0',
      info: { title: 'Dense', version: '1' },
      paths: { '/dense': { get: { responses: { '200': { description: 'OK', content: json(reference('Level0')) } } } } },
      components: { schemas },
    }
    const renderer = await createOpenApiMarkdownRenderer(api)
    const page = await renderer.render({ operation: { path: '/dense', method: 'get' }, schemaReferences: generated })
    expect(page).not.toContain('**Generated example:**')
    expect(page).not.toContain('omitted')
  })

  it('does not grow with graph depth beyond what the generator expands, and isolates concurrent pages', async () => {
    const wide = {
      type: 'object',
      properties: Object.fromEntries(
        Array.from({ length: 40 }, (_, index) => [`field${index}`, { type: 'string', example: 'y'.repeat(60) }]),
      ),
    }
    const chain = (depth: number): Record<string, unknown> => {
      const schemas: Record<string, unknown> = {}
      for (let index = 0; index < depth; index++) {
        schemas[`Node${index}`] = {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            next: index + 1 < depth ? reference(`Node${index + 1}`) : { type: 'string' },
          },
        }
      }
      return {
        openapi: '3.1.0',
        info: { title: 'Chain', version: '1' },
        paths: {
          '/a': { get: { responses: { '200': { description: 'OK', content: json(reference('Node0')) } } } },
          '/b': { get: { responses: { '200': { description: 'OK', content: json(reference('Node1')) } } } },
          // Many large error responses, so the page budget runs out partway through.
          '/c': {
            get: {
              responses: Object.fromEntries(
                Array.from({ length: 12 }, (_, index) => [
                  `${400 + index}`,
                  { description: 'Error', content: json(wide) },
                ]),
              ),
            },
          },
        },
        components: { schemas },
      }
    }
    const small = await createOpenApiMarkdownRenderer(chain(20))
    const large = await createOpenApiMarkdownRenderer(chain(200))
    const page = { operation: { path: '/a', method: 'get' }, schemaReferences: generated } as const
    expect(await large.render(page)).toBe(await small.render(page))
    const pages = ['/a', '/b', '/c', '/c'].map(
      (path) => ({ operation: { path, method: 'get' }, schemaReferences: generated }) as const,
    )
    const sequential = []
    for (const selection of pages) {
      sequential.push(await large.render(selection))
    }
    // A budget shared between pages would leave out more of the second /c page's examples.
    expect(sequential[2]).toBe(sequential[3])
    expect(sequential[2]!.split('**Generated example:**').length - 1).toBeLessThan(12)
    expect(await Promise.all(pages.map((selection) => large.render(selection)))).toStrictEqual(sequential)
  })

  it('labels and links repeated generated examples in a full-document export', async () => {
    const wide = {
      type: 'object',
      properties: Object.fromEntries(Array.from({ length: 150 }, (_, index) => [`field${index}`, { type: 'integer' }])),
    }
    const response = { responses: { '200': { description: 'OK', content: json(reference('Wide')) } } }
    const renderer = await createOpenApiMarkdownRenderer({
      openapi: '3.1.0',
      info: { title: 'Wide', version: '1' },
      paths: { '/a': { get: response }, '/b': { get: response } },
      components: { schemas: { Wide: wide } },
    })
    const markdown = await renderer.render({ schemaReferences: generated })
    expect(markdown).toContain('**Generated example:**')
    expect(markdown).toContain('[Generated example](#')
    // The note belongs to the printed example, not to the link that repeats it.
    expect(markdown.split('Example truncated to its first 29 lines.').length - 1).toBe(1)
  })

  it('getLinkedExample frames JSON Lines responses from the item schema', () => {
    const example = getLinkedExample(
      { itemSchema: { type: 'object', properties: { n: { type: 'integer' } } } },
      'application/jsonl',
      { kind: 'response', openapiVersion: '3.2.0' },
    )
    expect(example).toStrictEqual({ value: '{"n":1}\n', lang: 'json' })
  })

  it('getLinkedExample does not note a truncation when every line of a long example is kept', () => {
    const example = getLinkedExample(
      { schema: { type: 'object', properties: { text: { type: 'string', default: 'z'.repeat(9_000) } } } },
      'application/json',
      { kind: 'response', openapiVersion: '3.1.0' },
    )
    expect(example?.value).toContain('z'.repeat(9_000))
    expect(example?.truncatedTo).toBe(undefined)
  })

  it('getLinkedExample omits generated form and multipart payloads', () => {
    const media = { schema: { type: 'object', properties: { a: { type: 'string' } } } } as const
    expect(getLinkedExample(media, 'multipart/form-data', { kind: 'payload', openapiVersion: '3.1.0' })).toBe(undefined)
    expect(getLinkedExample(media, 'multipart/mixed', { kind: 'payload', openapiVersion: '3.1.0' })).toBe(undefined)
    expect(
      getLinkedExample(media, 'application/x-www-form-urlencoded', { kind: 'payload', openapiVersion: '3.1.0' }),
    ).toBe(undefined)
  })

  it('createLinkedExampleBudget fits default examples up to a ceiling and refunds unused room', () => {
    const budget = createLinkedExampleBudget(10)
    // A default example under the ceiling neither uses nor returns room.
    expect(budget.take(1_000, true)).toBe(true)
    budget.refund(1_000, true)
    expect(budget.take(8, false)).toBe(true)
    expect(budget.take(5, false)).toBe(false)
    expect(budget.take(2, false)).toBe(true)
    expect(budget.take(1_000, true)).toBe(true)
    expect(budget.take(20_000, true)).toBe(true)
    expect(budget.take(20_001, true)).toBe(false)
    budget.refund(8, false)
    expect(budget.take(8, false)).toBe(true)
    // A default example over the ceiling is charged, so it returns its room when it is not printed.
    const roomy = createLinkedExampleBudget(30_000)
    expect(roomy.take(20_001, true)).toBe(true)
    expect(roomy.take(10_000, false)).toBe(false)
    roomy.refund(20_001, true)
    expect(roomy.take(10_000, false)).toBe(true)
  })
})
