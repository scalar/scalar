import { once } from 'node:events'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it, vi } from 'vitest'

import { createMarkdownFromOpenApi as browserRender } from './browser'
import { createMarkdownFromOpenApi } from './create-markdown-from-openapi'
import { loadDocument } from './load-document'

const document = (operation: Record<string, unknown>): Record<string, unknown> => ({
  openapi: '3.1.0',
  info: { title: 'Samples', version: '1' },
  paths: { '/apis': { get: { responses: { '200': { description: 'OK' } }, ...operation } } },
})

describe('render-code-samples', () => {
  it('renders x-codeSamples as labelled code blocks', async () => {
    const markdown = await createMarkdownFromOpenApi(
      document({
        'x-codeSamples': [
          { lang: 'TypeScript', label: 'TypeScript SDK', source: 'await client.apis.list()' },
          { lang: 'shell', source: 'curl https://example.com/apis' },
        ],
      }),
    )
    expect(markdown).toContain('#### Request examples')
    expect(markdown).toContain('**TypeScript SDK:**\n\n```typescript\nawait client.apis.list()\n```')
    expect(markdown).toContain('**shell:**\n\n```shell\ncurl https://example.com/apis\n```')
  })

  it.each(['entry document', 'external path item', 'in-memory object', 'inline JSON'] as const)(
    'loads a referenced code file from the %s',
    async (location) => {
      const basePath = await mkdtemp(join(tmpdir(), 'markdown-code-samples-'))
      try {
        const codeSource = 'console.log("$ref stays literal")'
        const input = document({ 'x-codeSamples': [{ lang: 'javascript', source: { $ref: './list.js' } }] })
        const entry = join(basePath, 'openapi.json')
        if (location === 'external path item') {
          const pathItems = join(basePath, 'paths')
          await mkdir(pathItems)
          await writeFile(join(pathItems, 'list.js'), codeSource)
          await writeFile(
            join(pathItems, 'list.json'),
            JSON.stringify((input.paths as Record<string, unknown>)['/apis']),
          )
          input.paths = { '/apis': { $ref: './paths/list.json' } }
        } else {
          await writeFile(join(basePath, 'list.js'), codeSource)
        }
        await writeFile(entry, JSON.stringify(input))

        const inputs = {
          'entry document': entry,
          'external path item': entry,
          'in-memory object': input,
          'inline JSON': JSON.stringify(input),
        }
        const markdown = await createMarkdownFromOpenApi(inputs[location], {
          codeSamples: {},
          documentLoading: { basePath },
        })
        expect(markdown).toContain(['```javascript', codeSource, '```'].join('\n'))
      } finally {
        await rm(basePath, { recursive: true, force: true })
      }
    },
  )

  it('prefers SDK samples over generic ones, like the API reference', async () => {
    const markdown = await createMarkdownFromOpenApi(
      document({
        'x-scalar-examples': [{ lang: 'python', source: 'client.apis.list()' }],
        'x-codeSamples': [{ lang: 'shell', source: 'curl https://example.com/apis' }],
      }),
    )
    expect(markdown).toContain('#### Request example\n')
    expect(markdown).toContain('client.apis.list()')
    expect(markdown).not.toContain('curl https://example.com/apis')
  })

  it('skips samples with an empty source', async () => {
    const markdown = await createMarkdownFromOpenApi(
      document({
        'x-codeSamples': [
          { lang: 'js', source: '' },
          { lang: 'js', source: 'ok()' },
        ],
      }),
    )
    expect(markdown).toContain('#### Request example\n')
    expect(markdown).not.toContain('```js\n\n```')
  })

  it('renders Stainless snippets and falls back to the language when the label is empty', async () => {
    const markdown = await createMarkdownFromOpenApi(
      document({
        'x-stainless-snippets': { python: 'client.apis.list()' },
        'x-codeSamples': [{ lang: 'shell', label: '', source: 'curl https://example.com/apis' }],
      }),
    )
    expect(markdown).toContain('**python:**\n\n```python\nclient.apis.list()\n```')
    expect(markdown).not.toContain('curl https://example.com/apis')
    const labelled = await createMarkdownFromOpenApi(
      document({ 'x-codeSamples': [{ lang: 'shell', label: '', source: 'echo hi' }] }),
    )
    expect(labelled).toContain('**shell:**')
  })

  it('pairs each request example with its sample and prints static samples once', async () => {
    const input = {
      openapi: '3.1.0',
      info: { title: 'Pets', version: '1' },
      paths: {
        '/pets': {
          post: {
            operationId: 'create',
            requestBody: {
              content: {
                'application/json': {
                  examples: { cat: { value: { kind: 'cat' } }, dog: { value: { kind: 'dog' } } },
                },
              },
            },
            responses: {
              '201': {
                description: 'Created',
                content: { 'application/json': { examples: { dog: { value: {} } } } },
              },
            },
            'x-codeSamples': [
              { lang: 'python', source: 'create(kind="dog")', example: 'dog' },
              { lang: 'python', source: 'create(kind="cat")', example: 'cat' },
              { lang: 'python', source: 'create()' },
            ],
          },
        },
      },
    }
    const selection = { operation: { operationId: 'create' }, codeSamples: {} }
    for (const markdown of [
      await createMarkdownFromOpenApi(input),
      await createMarkdownFromOpenApi(input, selection),
      await browserRender(await loadDocument(input), selection),
    ]) {
      expect(markdown.match(/Example: (?:cat|dog)|create\(.*\)|curl/g)).toStrictEqual([
        'Example: cat',
        'create(kind="cat")',
        'Example: dog',
        'create(kind="dog")',
        'create()',
        'Example: dog',
      ])
    }
  })

  it.each([false, true])(
    'keeps a sample shared by a response and a path parameter once (body match: %s)',
    async (bodyMatch) => {
      const input = {
        openapi: '3.2.0',
        info: { title: 'Pets', version: '1' },
        paths: {
          '/pets': {
            parameters: [{ $ref: '#/components/parameters/filter' }],
            post: {
              operationId: 'find',
              tags: ['Pets'],
              requestBody: bodyMatch
                ? {
                    content: {
                      'application/json': { examples: { cat: { value: {} } } },
                      'text/plain': { $ref: '#/components/mediaTypes/kind' },
                    },
                  }
                : undefined,
              responses: {
                '200': {
                  description: 'Found',
                  content: { 'application/json': { examples: { dog: { value: {} } } } },
                },
              },
              'x-codeSamples': [
                { lang: 'python', source: 'findDog()', example: 'dog' },
                { lang: 'python', source: 'findBird()', example: 'bird' },
              ],
            },
          },
        },
        components: {
          parameters: {
            filter: { name: 'kind', in: 'query', content: { 'text/plain': { $ref: '#/components/mediaTypes/kind' } } },
          },
          mediaTypes: { kind: { examples: { dog: { dataValue: 'dog' } } } },
        },
      }
      for (const options of [{}, { tag: 'Pets' }, { operation: { operationId: 'find' } }] as const) {
        const markdown = await createMarkdownFromOpenApi(input, options)
        expect(markdown.match(/find\w+\(\)/g)).toStrictEqual(['findDog()'])
        expect(markdown.includes('Request example')).toBe(!bodyMatch)
      }
    },
  )

  it('keeps the linked sample beside a named example that fails XML serialization', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      const markdown = await createMarkdownFromOpenApi(
        document({
          requestBody: {
            content: {
              'application/xml': {
                schema: { type: 'object', xml: { name: '1invalid' } },
                examples: { dog: { value: { kind: 'dog' } } },
              },
            },
          },
          'x-codeSamples': [{ lang: 'python', example: 'dog', source: 'findDog()' }],
        }),
      )
      expect(markdown.match(/Example: dog|Unable to generate an XML example\.|findDog\(\)/g)).toStrictEqual([
        'Example: dog',
        'Unable to generate an XML example.',
        'findDog()',
      ])
    } finally {
      warning.mockRestore()
    }
  })

  it('prefers an exact media type for each linked sample and falls back to the shared version', async () => {
    const markdown = await createMarkdownFromOpenApi(
      document({
        requestBody: {
          content: {
            'application/json': { examples: { dog: { value: {} } } },
            'application/json; charset=utf-8': { examples: { dog: { externalValue: 'https://example.com/dog' } } },
          },
        },
        'x-scalar-examples': [
          { lang: 'python', example: 'dog', source: 'useShared()' },
          { lang: 'python', example: 'dog', source: 'useJson()', contentType: 'application/json' },
          { lang: 'python', example: 'dog', source: 'useXml()', contentType: 'application/xml' },
          { lang: 'python', example: 'dog', source: 'useOther()', label: 'Other' },
        ],
        'x-codeSamples': [{ lang: 'shell', source: 'useLowerPriority()', example: 'dog' }],
      }),
    )
    expect(markdown.match(/use\w+\(\)|External value:/g)).toStrictEqual([
      'useJson()',
      'useOther()',
      'External value:',
      'useShared()',
      'useOther()',
    ])
  })

  it('generates no sample when no request example matches the authored samples', async () => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.1.0',
        info: { title: 'Pets', version: '1' },
        servers: [{ url: 'https://api.example.com' }],
        paths: {
          '/pets': {
            post: {
              requestBody: { content: { 'application/json': { examples: { cat: { value: {} } } } } },
              responses: { '201': { description: 'Created' } },
              'x-codeSamples': [{ lang: 'python', source: 'bird()', example: 'bird' }],
            },
          },
        },
      },
      { codeSamples: {} },
    )
    expect(markdown).not.toContain('bird()')
    expect(markdown).not.toContain('curl')
  })

  it('lists samples under their group headings in the order the reference shows them', async () => {
    const markdown = await createMarkdownFromOpenApi(
      document({
        'x-codeSamples': [
          { lang: 'js', source: 'first-x', group: 'X' },
          { lang: 'go', source: 'only-y', group: 'Y' },
          { lang: 'py', source: 'second-x', group: 'X' },
        ],
      }),
    )
    expect(markdown.indexOf('second-x')).toBeLessThan(markdown.indexOf('only-y'))
  })

  it('keeps samples without a group under the default heading', async () => {
    const markdown = await createMarkdownFromOpenApi(
      document({
        'x-codeSamples': [
          { lang: 'js', source: 'ungrouped' },
          { lang: 'go', source: 'other', group: 'Other' },
          { lang: 'py', source: 'named-default', group: 'Code Examples' },
        ],
      }),
    )
    expect(markdown.indexOf('named-default')).toBeLessThan(markdown.indexOf('other'))
  })

  it('generates no sample when every authored sample is empty', async () => {
    const markdown = await createMarkdownFromOpenApi(
      {
        ...document({ 'x-codeSamples': [{ lang: 'js', source: '' }] }),
        servers: [{ url: 'https://api.example.com' }],
      },
      { codeSamples: {} },
    )
    expect(markdown).not.toContain('curl')
  })

  it('lengthens the fence around a sample that contains one', async () => {
    const markdown = await createMarkdownFromOpenApi(
      document({ 'x-codeSamples': [{ lang: 'markdown', source: '```js\nrun()\n```' }] }),
    )
    expect(markdown).toContain('````markdown\n```js\nrun()\n```\n````')
  })

  it('pretty-prints JSON sources like the API reference', async () => {
    const markdown = await createMarkdownFromOpenApi(
      document({ 'x-codeSamples': [{ lang: 'json', source: '{"name":"Ada","tags":["a"]}' }] }),
    )
    expect(markdown).toContain('```json\n{\n  "name": "Ada",\n  "tags": [\n    "a"\n  ]\n}\n```')
  })

  it('renders nothing without code samples', async () => {
    const markdown = await createMarkdownFromOpenApi(document({}))
    expect(markdown).not.toContain('Request example')
  })

  describe('generated samples', () => {
    const api = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
      openapi: '3.1.0',
      info: { title: 'Bookings', version: '1' },
      servers: [{ url: 'https://api.example.com/v1' }],
      security: [{ bearer: [] }],
      components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } } },
      paths: {
        '/bookings': {
          get: {
            parameters: [
              { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
              { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
      ...overrides,
    })

    it('prints the cURL request the reference shows when there are no authored samples', async () => {
      const markdown = await createMarkdownFromOpenApi(api(), { codeSamples: {} })
      expect(markdown).toContain('**cURL:**')
      expect(markdown).toContain("curl 'https://api.example.com/v1/bookings?page=1&limit=10' \\")
      expect(markdown).toContain("--header 'Authorization: Bearer YOUR_SECRET_TOKEN'")
    })

    it('generates nothing unless asked', async () => {
      expect(await createMarkdownFromOpenApi(api())).not.toContain('curl')
    })

    it('keeps authored samples in place of a generated one', async () => {
      const markdown = await createMarkdownFromOpenApi(
        document({ 'x-codeSamples': [{ lang: 'shell', source: 'scalar apis list' }] }),
        { codeSamples: {} },
      )
      expect(markdown).toContain('scalar apis list')
      expect(markdown).not.toContain('curl')
    })

    it('works with a page selector', async () => {
      const markdown = await createMarkdownFromOpenApi(api(), {
        operation: { path: '/bookings', method: 'get' },
        codeSamples: {},
      })
      expect(markdown).toContain("curl 'https://api.example.com/v1/bookings?page=1&limit=10'")
    })

    it('never prints credentials from the description', async () => {
      const schemes = {
        key: { type: 'apiKey', in: 'header', name: 'X-Key', 'x-scalar-secret-token': 'leaked-key' },
        bearer: { type: 'http', scheme: 'bearer', token: 'leaked-token' },
        basic: { type: 'http', scheme: 'basic', username: 'leaked-user', password: 'leaked-password' },
      }
      const tokens = await createMarkdownFromOpenApi(
        api({ security: [{ key: [], bearer: [] }], components: { securitySchemes: schemes } }),
        { codeSamples: {} },
      )
      expect(tokens).toContain("--header 'X-Key: YOUR_SECRET_TOKEN'")
      expect(tokens).toContain("--header 'Authorization: Bearer YOUR_SECRET_TOKEN'")
      const basic = await createMarkdownFromOpenApi(
        api({ security: [{ basic: [] }], components: { securitySchemes: schemes } }),
        { codeSamples: {} },
      )
      expect(basic).toContain("--user 'username:password'")
      expect(tokens + basic).not.toMatch(/leaked/)
    })

    it.each([{}, { operation: { path: '/bookings', method: 'get' } }, { tag: 'Reservations' }] as const)(
      'leaves inherited optional auth out with the selector %j',
      async (selector) => {
        const input = api({
          security: [{ bearer: [] }, {}],
          paths: {
            '/bookings': { get: { tags: ['Reservations'], responses: { '200': { description: 'OK' } } } },
          },
        })
        const markdown = await createMarkdownFromOpenApi(input, { ...selector, codeSamples: {} })
        expect(markdown).toContain('curl https://api.example.com/v1/bookings')
        expect(markdown).not.toContain('Authorization:')
      },
    )

    it('uses configured servers in place of operation servers, as the reference does', async () => {
      const withOperationServer = api()
      const paths = withOperationServer.paths as Record<string, Record<string, Record<string, unknown>>>
      paths['/bookings']!.get!.servers = [{ url: 'https://operation.example.com' }]
      expect(await createMarkdownFromOpenApi(withOperationServer, { codeSamples: {} })).toContain(
        "curl 'https://operation.example.com/bookings",
      )
      expect(
        await createMarkdownFromOpenApi(withOperationServer, {
          codeSamples: { servers: [{ url: 'https://configured.example.com' }] },
        }),
      ).toContain("curl 'https://configured.example.com/bookings")
    })

    it('resolves relative servers against the base server URL', async () => {
      const markdown = await createMarkdownFromOpenApi(api({ servers: [{ url: '/v2' }] }), {
        codeSamples: { baseServerUrl: 'https://base.example.com' },
      })
      expect(markdown).toContain("curl 'https://base.example.com/v2/bookings")
    })

    it('resolves a relative server against the URL used to load the description', async () => {
      const input = api({ openapi: '3.2.0', $self: 'https://docs.example.com/spec.json', servers: [{ url: '/v2' }] })
      const server = createServer((_request, response) => {
        response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(input))
      })
      try {
        server.listen(0, '127.0.0.1')
        await once(server, 'listening')
        const address = server.address()
        if (!address || typeof address === 'string') {
          throw new Error('Expected an HTTP address')
        }

        const origin = 'http://127.0.0.1:' + address.port
        const markdown = await createMarkdownFromOpenApi(origin + '/openapi.json', {
          codeSamples: {},
          documentLoading: { allowPrivateNetworks: true },
        })
        expect(markdown).toContain("curl '" + origin + "/v2/bookings?page=1&limit=10'")
      } finally {
        await new Promise<void>((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()))
        })
      }
    })

    it('keeps configured servers that are bare hosts', async () => {
      const markdown = await createMarkdownFromOpenApi(api(), {
        codeSamples: { servers: [{ url: 'api.example.com' }], baseServerUrl: 'https://docs.example.com' },
      })
      expect(markdown).toContain("curl 'http://api.example.com/bookings?page=1&limit=10'")
    })

    it('ignores response keys that are not status codes when picking the example', async () => {
      const markdown = await createMarkdownFromOpenApi(
        {
          openapi: '3.1.0',
          info: { title: 'Pets', version: '1' },
          servers: [{ url: 'https://api.example.com' }],
          paths: {
            '/pets': {
              post: {
                requestBody: {
                  content: {
                    'application/json': {
                      examples: { cat: { value: { kind: 'cat' } }, dog: { value: { kind: 'dog' } } },
                    },
                  },
                },
                responses: {
                  // Sorts before `default`, so only the status-code filter keeps it from being picked.
                  'X-extra': { content: { 'application/json': { examples: { dog: { value: {} } } } } },
                  default: {
                    description: 'Error',
                    content: { 'application/json': { examples: { cat: { value: {} } } } },
                  },
                },
              },
            },
          },
        },
        { codeSamples: {} },
      )
      expect(markdown).toContain('"kind": "cat"')
    })

    it('prints nothing when the selected example comes from an external parameter value', async () => {
      const withExternal = api()
      const paths = withExternal.paths as Record<string, Record<string, Record<string, unknown>>>
      paths['/bookings']!.get!.parameters = [
        { name: 'q', in: 'query', required: true, examples: { remote: { externalValue: 'https://example.com/q' } } },
      ]
      paths['/bookings']!.get!.responses = {
        '200': { description: 'OK', content: { 'application/json': { examples: { remote: { value: [] } } } } },
      }
      expect(await createMarkdownFromOpenApi(withExternal, { codeSamples: {} })).not.toContain('curl')
    })

    it('prints cURL when the external parameter example is explicitly disabled', async () => {
      const input = api({
        security: [],
        paths: {
          '/bookings': {
            get: {
              parameters: [
                {
                  name: 'filter',
                  in: 'query',
                  schema: { type: 'string' },
                  examples: { remote: { externalValue: 'https://example.com/filter.txt', 'x-disabled': true } },
                },
              ],
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      })
      const markdown = await createMarkdownFromOpenApi(input, { codeSamples: {} })
      expect(markdown).toContain('curl https://api.example.com/v1/bookings\n')
    })

    it('follows the selected server, also on a single operation page', async () => {
      const document = api({
        servers: [{ url: 'https://a.example.com' }, { url: 'https://b.example.com' }],
        'x-scalar-selected-server': 'https://b.example.com',
      })
      expect(await createMarkdownFromOpenApi(document, { codeSamples: {} })).toContain(
        "curl 'https://b.example.com/bookings",
      )
      expect(
        await createMarkdownFromOpenApi(document, { operation: { path: '/bookings', method: 'get' }, codeSamples: {} }),
      ).toContain("curl 'https://b.example.com/bookings")
    })

    it('ignores a stale operation selection when the server list belongs to the document', async () => {
      const input = api({
        servers: [{ url: 'https://api.example.com' }, { url: 'https://backup.example.com' }],
        paths: {
          '/bookings': {
            get: {
              'x-scalar-selected-server': 'https://backup.example.com',
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      })
      const markdown = await createMarkdownFromOpenApi(input, {
        codeSamples: {},
        operation: { path: '/bookings', method: 'get' },
      })
      expect(markdown).toContain('curl https://api.example.com/bookings')
      expect(markdown).not.toContain('https://backup.example.com/bookings')
    })

    it.each([{}, { operation: { path: '/bookings', method: 'get' } }] as const)(
      'uses the selection on the referenced path item that owns the servers with selector %j',
      async (selector) => {
        const input = api({
          openapi: '3.2.0',
          security: [],
          paths: {
            '/bookings': {
              $ref: '#/components/pathItems/Bookings',
              'x-scalar-selected-server': 'https://backup.example.com',
            },
          },
          components: {
            pathItems: {
              Bookings: {
                servers: [
                  { url: 'https://default.example.com' },
                  { url: 'https://selected.example.com' },
                  { url: 'https://backup.example.com' },
                ],
                'x-scalar-selected-server': 'https://selected.example.com',
                get: { responses: { '200': { description: 'OK' } } },
              },
            },
          },
        })
        const markdown = await createMarkdownFromOpenApi(input, { ...selector, codeSamples: {} })
        expect(markdown).toContain('curl https://selected.example.com/bookings\n')
      },
    )

    it.each([
      { samples: {}, line: "--data 'target-payload'" },
      {
        samples: {
          'x-codeSamples': [{ lang: 'javascript', example: 'primary', source: 'await client.sendPrimary()' }],
        },
        line: 'await client.sendPrimary()',
      },
    ])('uses the named request example from a reusable media type for $line', async ({ samples, line }) => {
      const input = {
        openapi: '3.2.0',
        info: { title: 'Bookings', version: '1' },
        servers: [{ url: 'https://api.example.com' }],
        paths: {
          '/bookings': {
            post: {
              requestBody: {
                content: { 'text/plain': { $ref: '#/components/mediaTypes/Payload' } },
              },
              responses: { '200': { description: 'OK' } },
              ...samples,
            },
          },
        },
        components: {
          mediaTypes: {
            Payload: { $ref: '#/components/mediaTypes/Text', description: 'Booking payload' },
            Text: { examples: { primary: { dataValue: 'target-payload' } } },
          },
        },
      }
      const markdown = await createMarkdownFromOpenApi(input, { codeSamples: {} })
      expect(markdown).toContain(line)
    })

    it('prints a required query parameter whose content references a reusable media type', async () => {
      const input = api({
        openapi: '3.2.0',
        security: [],
        paths: {
          '/bookings': {
            get: {
              parameters: [{ $ref: '#/components/parameters/Filter' }],
              responses: { '200': { description: 'OK' } },
            },
          },
        },
        components: {
          parameters: {
            Filter: {
              name: 'filter',
              in: 'query',
              required: true,
              content: { 'text/plain': { $ref: '#/components/mediaTypes/Filter' } },
            },
          },
          mediaTypes: {
            Filter: { examples: { exact: { dataValue: 'somewhere' } } },
          },
        },
      })
      const markdown = await createMarkdownFromOpenApi(input, { codeSamples: {} })
      expect(markdown).toContain("curl 'https://api.example.com/v1/bookings?filter=somewhere'\n")
    })

    it('includes path item parameters', async () => {
      const markdown = await createMarkdownFromOpenApi(
        {
          openapi: '3.1.0',
          info: { title: 'Pets', version: '1' },
          servers: [{ url: 'https://api.example.com' }],
          paths: {
            '/pets/{id}': {
              parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', example: 'rex' } }],
              get: { responses: { '200': { description: 'OK' } } },
            },
          },
        },
        { codeSamples: {} },
      )
      expect(markdown).toContain('curl https://api.example.com/pets/rex')
    })

    it('starts with the request example that matches the first response example', async () => {
      const markdown = await createMarkdownFromOpenApi(
        {
          openapi: '3.1.0',
          info: { title: 'Pets', version: '1' },
          servers: [{ url: 'https://api.example.com' }],
          paths: {
            '/pets': {
              post: {
                requestBody: {
                  content: {
                    'application/json': {
                      examples: { cat: { value: { kind: 'cat' } }, dog: { value: { kind: 'dog' } } },
                    },
                  },
                },
                responses: {
                  '201': {
                    description: 'Created',
                    content: { 'application/json': { examples: { dog: { value: { id: 1 } } } } },
                  },
                },
              },
            },
          },
        },
        { codeSamples: {} },
      )
      expect(markdown).toContain('"kind": "dog"')
    })

    it('prints nothing for an external request example it cannot fetch', async () => {
      const markdown = await createMarkdownFromOpenApi(
        {
          openapi: '3.1.0',
          info: { title: 'Pets', version: '1' },
          servers: [{ url: 'https://api.example.com' }],
          paths: {
            '/pets': {
              post: {
                requestBody: {
                  content: {
                    'application/json': {
                      schema: { type: 'object', properties: { name: { type: 'string' } } },
                      examples: { remote: { externalValue: 'https://example.com/pet.json' } },
                    },
                  },
                },
                responses: { '201': { description: 'Created' } },
              },
            },
          },
        },
        { codeSamples: {} },
      )
      expect(markdown).not.toContain('curl')
    })

    it('never prints OAuth credentials from the description', async () => {
      const markdown = await createMarkdownFromOpenApi(
        api({
          security: [{ oauth: [] }],
          components: {
            securitySchemes: {
              oauth: {
                type: 'oauth2',
                flows: {
                  clientCredentials: {
                    tokenUrl: 'https://auth.example.com/token',
                    scopes: {},
                    token: 'leaked-token',
                    'x-scalar-secret-token': 'leaked-secret',
                    'x-scalar-client-id': 'leaked-client',
                  },
                },
              },
            },
          },
        }),
        { codeSamples: {} },
      )
      expect(markdown).toContain('curl')
      expect(markdown).not.toMatch(/leaked/)
    })

    it('prints no sample for webhooks', async () => {
      const markdown = await createMarkdownFromOpenApi(
        {
          openapi: '3.1.0',
          info: { title: 'Hooks', version: '1' },
          webhooks: { changed: { post: { responses: { '200': { description: 'OK' } } } } },
        },
        { codeSamples: {} },
      )
      expect(markdown).not.toContain('curl')
    })
  })
})
