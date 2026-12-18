import { describe, expect, it } from 'vitest'

import { createMarkdownFromOpenApi } from './create-markdown-from-openapi'
import type { OpenApiRenderOptions } from './select-document'

const error = { $ref: '#/components/schemas/Error' }
const errorResponse = (description: string): Record<string, unknown> => ({
  description,
  content: { 'application/json': { schema: error } },
})

const document = {
  openapi: '3.1.1',
  info: { title: 'Tunnels', version: '1' },
  paths: {
    '/tunnels': {
      get: {
        summary: 'List tunnels',
        parameters: [
          { name: 'limit', in: 'query', description: 'Page size.', schema: { type: 'integer', format: 'int32' } },
          { name: 'tunnel_id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'x-trace', in: 'header', schema: { type: 'string', description: 'Trace the request.' } },
        ],
        responses: {
          '200': {
            description: 'Tunnels',
            content: { 'application/json': { schema: { type: 'array', items: { type: 'string' } } } },
          },
          '400': errorResponse('Invalid argument'),
          '401': errorResponse('Unauthenticated'),
          '429': {
            ...errorResponse('Rate limited'),
            headers: { 'retry-after': { schema: { type: 'integer' } } },
          },
          '500': errorResponse('Internal error'),
          '503': { description: 'Unavailable', content: { 'text/plain': { schema: error } } },
        },
      },
    },
  },
  components: {
    schemas: {
      Error: { type: 'object', required: ['message'], properties: { message: { type: 'string' } } },
    },
  },
}

const page = async (options: OpenApiRenderOptions = { operation: { path: '/tunnels', method: 'get' } }) =>
  await createMarkdownFromOpenApi(document, options)

describe('render-operation', () => {
  it('places badges around operation and webhook titles in author order', async () => {
    const operation = {
      summary: 'List events',
      'x-badges': [{ name: 'Beta' }, { name: 'SDK', position: 'before' }, { name: 'New', color: '#ffcc00' }],
      responses: { '200': { description: 'OK' } },
    }
    const input = {
      openapi: '3.1.1',
      info: { title: 'Events', version: '1' },
      paths: { '/events': { get: operation } },
      webhooks: { event: { post: operation } },
    }
    const title = '`SDK` List events `Beta` `New (color: #ffcc00)`'
    const full = await createMarkdownFromOpenApi(input)
    expect(full.match(/^### .+$/gm)).toStrictEqual([`### ${title}`, `### ${title}`])
    const page = await createMarkdownFromOpenApi(input, { operation: { path: '/events', method: 'get' } })
    expect(page.split('\n')[0]).toBe(`# ${title}`)
  })

  it('places schema badges around parameter names and flags for schema and content parameters', async () => {
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.2.0',
      info: { title: 'Search', version: '1' },
      paths: {
        '/search': {
          get: {
            parameters: [
              { name: 'term', in: 'query', required: true, schema: { $ref: '#/components/schemas/Term' } },
              {
                name: 'filter',
                in: 'query',
                content: { 'application/json': { schema: { type: 'object', 'x-badges': [{ name: 'Preview' }] } } },
              },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
      components: { schemas: { Term: { type: 'string', 'x-badges': [{ name: 'New', position: 'before' }] } } },
    })
    expect(markdown).toContain('`New` **`term` (required)**: `string`')
    expect(markdown).toContain('**`filter`** `Preview`')
  })

  it.each(['inline', 'reference'])('renders the schema for each item in a streaming request (%s)', async (source) => {
    const stream = { itemSchema: { type: 'object', properties: { eventId: { type: 'string' } } } }
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.2.0',
      info: { title: 'Events', version: '1' },
      paths: {
        '/events': {
          post: {
            requestBody: {
              content: {
                'application/x-ndjson': source === 'inline' ? stream : { $ref: '#/components/mediaTypes/EventStream' },
              },
            },
            responses: { 204: { description: 'Accepted' } },
          },
        },
      },
      components: {
        mediaTypes: {
          EventStream: { $ref: '#/components/mediaTypes/Events', description: 'Incoming events' },
          Events: stream,
        },
      },
    })

    expect(markdown).toContain('**Item schema:**')
    expect(markdown).toContain('`eventId`')
  })

  it.each(['inline', 'reference'])(
    'keeps streaming responses with different item schemas separate (%s)',
    async (source) => {
      const stream = (property: string) => ({
        schema: { $ref: '#/components/schemas/EventStream' },
        itemSchema: { type: 'object', properties: { [property]: { type: 'string' } } },
      })
      const mediaTypes = { Updates: stream('message'), Unavailable: stream('errorCode') }
      const response = (name: keyof typeof mediaTypes) => ({
        content: {
          'text/event-stream': source === 'inline' ? mediaTypes[name] : { $ref: `#/components/mediaTypes/${name}` },
        },
      })
      const markdown = await createMarkdownFromOpenApi(
        {
          openapi: '3.2.0',
          info: { title: 'Events', version: '1' },
          paths: {
            '/events': {
              get: {
                responses: {
                  200: { description: 'Updates', ...response('Updates') },
                  503: { description: 'Service unavailable', ...response('Unavailable') },
                },
              },
            },
          },
          components: { mediaTypes, schemas: { EventStream: { type: 'array', items: { type: 'object' } } } },
        },
        { operation: { path: '/events', method: 'get' } },
      )

      const [, updates, unavailable] = markdown.split(/^### /m)
      expect(updates).toMatch(/^200 Updates\n[\s\S]*`array of object`[\s\S]*\*\*Item schema:\*\*[\s\S]*`message`/)
      expect(updates).not.toContain('`errorCode`')
      expect(unavailable).toMatch(/^503 Service unavailable\n[\s\S]*\*\*Item schema:\*\*[\s\S]*`errorCode`/)
      expect(unavailable).not.toContain('`message`')
    },
  )

  it.each([
    { openapi: '3.2.0', hasPrefix: true },
    { openapi: '3.2.0', hasPrefix: false },
    { openapi: '3.1.2', hasPrefix: true },
  ])('renders positional multipart encoding in $openapi with prefix $hasPrefix', async ({ openapi, hasPrefix }) => {
    const markdown = await createMarkdownFromOpenApi({
      openapi,
      info: { title: 'Reports', version: '1' },
      paths: {
        '/reports': {
          post: {
            requestBody: {
              content: {
                'multipart/mixed': {
                  schema: {
                    type: 'array',
                    ...(hasPrefix ? { prefixItems: [{ type: 'object' }] } : {}),
                    items: { type: 'string' },
                  },
                  ...(hasPrefix
                    ? {
                        prefixEncoding: [
                          {
                            contentType: 'application/json',
                            headers: { 'X-Report-Version': { schema: { type: 'string' }, example: '1' } },
                          },
                        ],
                      }
                    : {}),
                  itemEncoding: { contentType: 'text/csv' },
                },
              },
            },
            responses: { 204: { description: 'Saved' } },
          },
        },
      },
    })

    if (openapi === '3.1.2') {
      expect(markdown).not.toContain('**Encoding:**')
    } else if (hasPrefix) {
      expect(markdown).toMatch(/`Part 1`[\s\S]*Content-Type: `application\/json`[\s\S]*`X-Report-Version`/)
      expect(markdown).toMatch(/`Remaining parts`[\s\S]*Content-Type: `text\/csv`/)
    } else {
      expect(markdown).toMatch(/`Each part`[\s\S]*Content-Type: `text\/csv`/)
    }
  })

  it.each(['3.0.4', '3.1.2', '3.2.1'])('retains empty server overrides on selected pages in %s', async (openapi) => {
    const input = {
      openapi,
      info: { title: 'Servers', version: '1' },
      servers: [{ url: 'https://global.example.com' }],
      paths: { '/items': { get: { servers: [], responses: {} } } },
      webhooks: { changed: { post: { servers: [], responses: {} } } },
    }
    const operation = await createMarkdownFromOpenApi(input, { operation: { path: '/items', method: 'get' } })
    expect(operation).toContain('## Effective servers\n\n- `/`\n')
    expect(operation).not.toContain('https://global.example.com')
    if (openapi !== '3.0.4') {
      const webhook = await createMarkdownFromOpenApi(input, { webhook: { name: 'changed', method: 'post' } })
      expect(webhook).toContain('## Effective servers\n\n- `/`\n')
      expect(webhook).not.toContain('https://global.example.com')
    }
  })

  it('retains server variable choices and descriptions on a selected page', async () => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.1.2',
        info: { title: 'Servers', version: '1' },
        servers: [
          {
            url: 'https://{region}.example.com',
            variables: { region: { default: 'us', enum: ['us', 'eu'], description: 'Choose a **region**.' } },
          },
        ],
        paths: { '/items': { get: { responses: {} } } },
      },
      { operation: { path: '/items', method: 'get' } },
    )
    expect(markdown).toContain('region: `us`, possible values: `us, eu`')
    expect(markdown).toContain('Choose a **region**.')
  })

  it('starts a single operation page with the operation and uses second-level sections', async () => {
    const markdown = await page()
    expect(markdown.startsWith('# List tunnels\n')).toBe(true)
    expect(markdown).not.toContain('# Tunnels')
    expect(markdown).not.toContain('OpenAPI Version')
    expect(markdown).not.toContain('## Operations')
    for (const heading of ['## Path parameters', '## Query parameters', '## Header parameters', '## Responses']) {
      expect(markdown).toContain(`\n${heading}\n`)
    }
  })

  it('keeps document-level headings when rendering the whole document', async () => {
    const markdown = await page({})
    expect(markdown).toContain('# Tunnels\n')
    expect(markdown).toContain('## Operations\n\n<a id="scalar-operation-get-tunnels"></a>\n\n### List tunnels\n')
    expect(markdown).toContain('\n#### Responses\n')
  })

  it('renders the external docs link of an operation', async () => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.1.1',
        info: { title: 'Items', version: '1' },
        paths: {
          '/items': {
            get: {
              summary: 'List items',
              description: 'All the items.',
              externalDocs: { url: 'https://docs.example.com/items', description: 'Item guide' },
              responses: {},
            },
          },
        },
      },
      { operation: { path: '/items', method: 'get' } },
    )
    expect(markdown).toContain('All the items.\n\n[Item guide](https://docs.example.com/items)\n')
  })

  it('resolves an operation documentation URL against the OpenAPI 3.2 document identity', async () => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.2.1',
        $self: 'https://api.example.com/v2/openapi.yaml',
        info: { title: 'Items', version: '1' },
        paths: {
          '/items': {
            get: {
              externalDocs: { url: './items.html', description: 'Item guide' },
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      },
      { operation: { path: '/items', method: 'get' } },
    )

    expect(markdown).toContain('[Item guide](https://api.example.com/v2/items.html)')
  })

  it('lists the callbacks of an operation', async () => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.1.1',
        info: { title: 'Hooks', version: '1' },
        paths: {
          '/subscriptions': {
            post: {
              summary: 'Subscribe',
              callbacks: {
                'x-onEvent': {
                  '{$request.body#/callbackUrl}': {
                    post: {
                      summary: 'Event happened',
                      description: 'Sent for every event.',
                      responses: { '200': { description: 'OK' } },
                    },
                  },
                  'x-metadata': { get: { responses: { '204': { description: 'Extension only' } } } },
                },
                onDone: { $ref: '#/components/callbacks/Done' },
              },
              responses: { '201': { description: 'Created' } },
            },
          },
        },
        components: {
          callbacks: {
            Done: { '{$request.body#/doneUrl}': { put: { responses: { '204': { description: 'Received' } } } } },
          },
        },
      },
      { operation: { path: '/subscriptions', method: 'post' } },
    )
    expect(markdown).toContain(
      '## Callbacks\n\n### x-onEvent\n\n- `POST` `{$request.body#/callbackUrl}`: Event happened\n\n  Sent for every event.\n',
    )
    expect(markdown).not.toContain('x-metadata')
    expect(markdown).toContain('### onDone\n\n- `PUT` `{$request.body#/doneUrl}`\n')
  })

  it('resolves callback references through annotated aliases', async () => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.1.1',
        info: { title: 'Hooks', version: '1' },
        paths: {
          '/subscriptions': {
            post: {
              callbacks: { onDone: { $ref: '#/components/callbacks/Alias' } },
              responses: { '201': { description: 'Created' } },
            },
          },
        },
        components: {
          callbacks: {
            Alias: { $ref: '#/components/callbacks/Done', description: 'Reusable callback alias' },
            Done: { '{$request.body#/doneUrl}': { put: { responses: { '204': { description: 'Received' } } } } },
          },
        },
      },
      { operation: { path: '/subscriptions', method: 'post' } },
    )

    expect(markdown).toContain('### onDone\n\n- `PUT` `{$request.body#/doneUrl}`\n')
  })

  it('lists parameters by location with their type on one line', async () => {
    const markdown = await page()
    expect(markdown).toContain('## Path parameters\n\n- **`tunnel_id` (required)**: `string`\n')
    expect(markdown).toContain('## Query parameters\n\n- **`limit`**: `integer`, format: `int32`\n\n  Page size.\n')
    // A description on the parameter schema is kept when the parameter has none.
    expect(markdown).toContain('- **`x-trace`**: `string`\n\n  Trace the request.\n')
  })

  it('keeps a deprecated operation deprecated when it also has a stability', async () => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.1.1',
        info: { title: 'Items', version: '1' },
        paths: {
          '/items': {
            get: { summary: 'List items', deprecated: true, 'x-scalar-stability': 'stable', responses: {} },
          },
        },
      },
      { operation: { path: '/items', method: 'get' } },
    )
    expect(markdown).toContain('# List items (deprecated)\n')
    expect(markdown).toMatch(/\*\*Stability:\*\*\sdeprecated\n/)
    expect(markdown).not.toContain('stable')
  })

  it('does not repeat a parameter description that its schema repeats', async () => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.1.1',
        info: { title: 'API', version: '1' },
        paths: {
          '/items': {
            get: {
              parameters: [
                { name: 'q', in: 'query', description: 'Search.', schema: { type: 'string', description: 'Search.' } },
              ],
              responses: {},
            },
          },
        },
      },
      { operation: { path: '/items', method: 'get' } },
    )
    expect(markdown.match(/Search\./g)).toHaveLength(1)
  })

  it('groups responses that share a schema and media type into one entry', async () => {
    const markdown = await page()
    expect(markdown).toContain(
      '### 400, 401, 500\n\n- `400` Invalid argument\n- `401` Unauthenticated\n- `500` Internal error\n\n**Content type:** `application/json`\n',
    )
    // The shared schema is described once.
    expect(markdown.match(/`message` \(required\)/g)).toHaveLength(1)
    // Response headers and a different media type keep their own entries.
    expect(markdown).toContain('### 429 Rate limited\n')
    expect(markdown).toContain('### 503 Unavailable\n')
    expect(markdown).toContain('### 200 Tunnels\n\n**Content type:** `application/json`\n\n`array of string`\n')
  })

  it('marks deprecated response headers', async () => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.1.1',
        info: { title: 'Items', version: '1' },
        paths: {
          '/items': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  headers: {
                    'X-Old-Limit': { deprecated: true, schema: { type: 'integer' } },
                    'X-Limit': { required: true, deprecated: true, schema: { type: 'integer' } },
                  },
                },
              },
            },
          },
        },
      },
      { operation: { path: '/items', method: 'get' } },
    )
    expect(markdown).toContain('**`X-Old-Limit`** (deprecated)')
    expect(markdown).toContain('**`X-Limit`** (required, deprecated)')
  })

  it.each(['3.1.1', '3.2.0'])('keeps header flags through annotated aliases in OpenAPI %s', async (openapi) => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi,
        info: { title: 'Items', version: '1' },
        paths: {
          '/items': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  headers: {
                    'X-Old-Limit': { $ref: '#/components/headers/Alias' },
                    'X-Limit': { $ref: '#/components/headers/Alias', description: 'Response description.' },
                  },
                },
              },
            },
          },
        },
        components: {
          headers: {
            Alias: { $ref: '#/components/headers/Legacy', description: 'Alias description.' },
            Legacy: {
              description: 'Component description.',
              required: true,
              deprecated: true,
              schema: { type: 'integer' },
            },
          },
        },
      },
      { operation: { path: '/items', method: 'get' } },
    )

    expect(markdown).toContain('**`X-Old-Limit`** (required, deprecated)\n\n  Alias description.\n\n  `integer`')
    expect(markdown).toContain('**`X-Limit`** (required, deprecated)\n\n  Response description.\n\n  `integer`')
  })

  it('groups responses in linked mode as well', async () => {
    const markdown = await page({
      operation: { path: '/tunnels', method: 'get' },
      schemaReferences: { mode: 'linked', resolveUrl: ({ name }) => `/models/${name}` },
    })
    expect(markdown).toContain('### 400, 401, 500\n')
    expect(markdown).toContain('schema: [Error](/models/Error)')
  })
})
