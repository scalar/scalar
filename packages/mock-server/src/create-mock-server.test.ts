import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { validate } from '@scalar/json-schema-validator'
import { HTTPException } from 'hono/http-exception'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { parse, stringify } from 'yaml'

import { createMockServer } from './create-mock-server'

/**
 * A document with a single operation. Pass an `operationId` to have the document declare one; leave
 * it off to cover the case where it does not.
 */
const documentWithOnePet = (operationId?: string): Record<string, unknown> => ({
  openapi: '3.1.0',
  info: {
    title: 'Hello World',
    version: '1.0.0',
  },
  paths: {
    '/pets/{petId}': {
      get: {
        ...(operationId ? { operationId } : {}),
        responses: {
          '200': {
            description: 'OK',
          },
        },
      },
    },
  },
})

/**
 * Invalid declared headers must not prevent the operation from returning its response.
 */
const documentWithBrokenResponseHeader: Record<string, unknown> = {
  openapi: '3.1.0',
  info: {
    title: 'Hello World',
    version: '1.0.0',
  },
  paths: {
    '/pets/{petId}': {
      get: {
        operationId: 'getPet',
        responses: {
          '200': {
            description: 'OK',
            headers: {
              'X Invalid Name': {
                schema: {
                  type: 'string',
                  example: 'nope',
                },
              },
            },
          },
        },
      },
    },
  },
}

describe('createMockServer', () => {
  it.each(['3.0.4', '3.1.2', '3.2.1'])('omits forbidden fields from OpenAPI %s mock responses', async (openapi) => {
    const app = await createMockServer({
      document: {
        openapi,
        info: { title: 'Modes', version: '1' },
        paths: {
          '/mode': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        required: ['mode'],
                        properties: {
                          mode: { type: 'string', enum: ['basic'] },
                          extra: { type: 'string', enum: ['generated'] },
                        },
                        not: { required: ['extra'] },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      logger: false,
    })

    const response = await app.request('/mode')
    expect(response.status).toBe(200)
    expect(await response.json()).toStrictEqual({ mode: 'basic' })
  })

  it.each(
    ['3.0.4', '3.1.0'].flatMap((openapi) =>
      [undefined, 'return res[200];', 'return undefined;'].map((handler) => ({ openapi, handler })),
    ),
  )('keeps declared array semantics after upgrading $openapi ($handler)', async ({ openapi, handler }) => {
    const app = await createMockServer({
      document: {
        openapi,
        info: { title: 'Numbers', version: '1' },
        paths: {
          '/numbers': {
            get: {
              ...(handler ? { 'x-handler': handler } : {}),
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'array',
                        items: { type: 'integer' },
                        minItems: 3,
                        maxItems: 3,
                        contains: { const: 2 },
                        minContains: 1,
                        maxContains: 1,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      logger: false,
    })
    expect(await (await app.request('/numbers')).json()).toStrictEqual(openapi === '3.0.4' ? [1, 1, 1] : [2, 1, 1])
  })

  it('mocks a response with the value shared by allOf enum branches', async () => {
    const schema = {
      allOf: [
        ['red', 'blue'],
        ['green', 'blue'],
      ].map((values) => ({
        type: 'object',
        required: ['color'],
        properties: { color: { type: 'string', enum: values } },
      })),
    }
    const app = await createMockServer({
      document: {
        openapi: '3.1.0',
        info: { title: 'Colors', version: '1' },
        paths: {
          '/color': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': { schema },
                  },
                },
              },
            },
          },
        },
      },
      logger: false,
    })

    const response = await app.request('/color')
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toStrictEqual({ color: 'blue' })
    expect(validate(body, schema)).toStrictEqual({ valid: true, errors: [] })
  })

  it('keeps upgraded XML metadata while ignoring newer assertions from OpenAPI 3.0', async () => {
    const app = await createMockServer({
      document: {
        openapi: '3.0.4',
        info: { title: 'Numbers', version: '1' },
        paths: {
          '/numbers': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/xml': {
                      schema: {
                        type: 'array',
                        xml: { name: 'numbers', wrapped: true },
                        items: { type: 'integer', xml: { name: 'number' } },
                        minItems: 3,
                        maxItems: 3,
                        contains: { const: 2 },
                        maxContains: 1,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      logger: false,
    })
    const response = await app.request('/numbers')
    expect(response.headers.get('X-Scalar-XML-Error')).toBeNull()
    expect((await response.text()).replace(/>\s+</g, '><')).toContain(
      '<numbers><number>1</number><number>1</number><number>1</number></numbers>',
    )
  })

  describe('document sources', () => {
    const document = {
      openapi: '3.1.0',
      info: { title: 'Pets', version: '1.0.0' },
      paths: { '/pets': { $ref: './pets.json' } },
      components: {
        schemas: { Pet: { type: 'object', properties: { friend: { $ref: '#/components/schemas/Pet' } } } },
      },
    }
    const pathItem = {
      get: {
        responses: { '200': { description: 'Pets', content: { 'application/json': { example: { name: 'Fido' } } } } },
      },
    }

    const assertExports = async (app: Awaited<ReturnType<typeof createMockServer>>): Promise<void> => {
      const response = await app.request('/pets')
      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({ name: 'Fido' })
      for (const format of ['json', 'yaml']) {
        const exported = await app.request(`/openapi.${format}`)
        expect(exported.status).toBe(200)
        expect(exported.headers.get('content-type')).toContain(format)
        const content = parse(await exported.text())
        expect(content).toMatchObject({ info: document.info, 'x-ext': expect.any(Object) })
        expect(JSON.stringify(content)).toContain('Fido')
        expect(JSON.stringify(content)).not.toContain('$ref-value')
      }
    }

    it.each([false, true])('exports a file document and its relative references (preloaded: %s)', async (preloaded) => {
      const directory = await mkdtemp(join(tmpdir(), 'mock-exports-'))
      const file = join(directory, 'openapi.json')
      try {
        await writeFile(file, JSON.stringify(document))
        await writeFile(join(directory, 'pets.json'), JSON.stringify(pathItem))
        const app = await createMockServer({
          document: preloaded ? structuredClone(document) : file,
          ...(preloaded ? { origin: file } : {}),
          logger: false,
        })
        await assertExports(app)
      } finally {
        await rm(directory, { recursive: true, force: true })
      }
    })

    it.each([false, true])('exports a URL document without refetching (preloaded: %s)', async (preloaded) => {
      // Guarded URL loading uses the bundler's Undici transport rather than global fetch.
      const bundlerRequire = createRequire(import.meta.resolve('@scalar/json-magic/bundle'))
      const { Agent, MockAgent } = bundlerRequire('undici') as typeof import('undici')
      const transport = new MockAgent()
      transport.disableNetConnect()
      const pool = transport.get('https://203.0.113.1')
      if (!preloaded) {
        pool.intercept({ path: '/openapi.json', method: 'GET' }).reply(200, document)
      }
      pool.intercept({ path: '/pets.json', method: 'GET' }).reply(200, pathItem)
      const dispatch = vi
        .spyOn(Agent.prototype, 'dispatch')
        .mockImplementation((options, handler) => pool.dispatch(options, handler))
      try {
        const app = await createMockServer({
          document: preloaded ? structuredClone(document) : 'https://203.0.113.1/openapi.json',
          ...(preloaded ? { origin: 'https://203.0.113.1/openapi.json' } : {}),
          logger: false,
        })
        await assertExports(app)
        expect(dispatch).toHaveBeenCalledTimes(preloaded ? 1 : 2)
        transport.assertNoPendingInterceptors()
      } finally {
        dispatch.mockRestore()
        await transport.close()
      }
    })

    /** Freeze a value and everything inside it, so any write to it throws in strict mode. */
    const deepFreeze = <T>(value: T): T => {
      if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
        Object.freeze(value)
        Object.values(value).forEach(deepFreeze)
      }
      return value
    }

    it.each([false, true])(
      'leaves a preloaded document with external references unchanged (frozen: %s)',
      async (frozen) => {
        const directory = await mkdtemp(join(tmpdir(), 'mock-unchanged-'))
        const file = join(directory, 'openapi.json')
        try {
          await writeFile(file, JSON.stringify(document))
          await writeFile(join(directory, 'pets.json'), JSON.stringify(pathItem))
          const input = {
            ...structuredClone(document),
            // Bundling reads these mappings and removes them from the document it is handed.
            'x-ext-urls': { abc1234: 'https://example.com/unused.json' },
          }
          const original = structuredClone(input)
          if (frozen) {
            deepFreeze(input)
          }

          const app = await createMockServer({ document: input, origin: file, logger: false })

          expect(input).toStrictEqual(original)
          expect(input).not.toHaveProperty('x-ext')
          expect(input.paths['/pets']).toStrictEqual({ $ref: './pets.json' })
          await assertExports(app)
        } finally {
          await rm(directory, { recursive: true, force: true })
        }
      },
    )

    it.each([false, true])('leaves an OpenAPI 3.0 object document unchanged (frozen: %s)', async (frozen) => {
      const input = {
        openapi: '3.0.3',
        info: { title: 'Pets', version: '1.0.0' },
        'x-ext-urls': { abc1234: 'https://example.com/unused.json' },
        paths: {
          '/pets': {
            get: {
              responses: {
                '200': {
                  description: 'Pets',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        nullable: true,
                        properties: { name: { type: 'string', example: 'Fido' } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }
      const original = structuredClone(input)
      if (frozen) {
        deepFreeze(input)
      }

      const app = await createMockServer({ document: input, logger: false })

      expect(input).toStrictEqual(original)
      const response = await app.request('/pets')
      expect(response.status).toBe(200)
      expect(await response.json()).toStrictEqual({ name: 'Fido' })
      // The export serves the document as it was passed, 3.0 version and `x-ext-urls` included.
      expect(await (await app.request('/openapi.json')).json()).toStrictEqual(original)
    })

    it.each(['object', 'json', 'yaml'])(
      'preserves the original OpenAPI version for inline %s input',
      async (format) => {
        const document = { openapi: '3.0.4', info: { title: 'Inline API', version: '1.0.0' }, paths: {} }
        const inputs = { object: document, json: JSON.stringify(document), yaml: stringify(document) }
        const input = inputs[format as keyof typeof inputs]
        const app = await createMockServer({ document: input, logger: false })
        for (const extension of ['json', 'yaml']) {
          const response = await app.request(`/openapi.${extension}`)
          expect(response.status).toBe(200)
          expect(parse(await response.text())).toEqual(document)
        }
      },
    )
  })

  it.each([
    ['application/jsonl', '{"message":"hello"}\n'],
    ['application/x-ndjson', '{"message":"hello"}\n'],
    ['application/json-seq', '\u001e{"message":"hello"}\n'],
    ['text/event-stream', 'event: update\ndata: hello\n\n'],
  ])('streams referenced OpenAPI 3.2 item schemas as %s', async (contentType, chunk) => {
    const item =
      contentType === 'text/event-stream'
        ? { type: 'object', properties: { event: { const: 'update' }, data: { const: 'hello' } } }
        : { type: 'object', properties: { message: { $ref: '#/components/schemas/Message' } } }
    const server = await createMockServer({
      logger: false,
      document: {
        openapi: '3.2.1',
        info: { title: 'Stream', version: '1' },
        components: { schemas: { Item: item, Message: { type: 'string', const: 'hello' } } },
        paths: {
          '/events': {
            get: {
              responses: {
                '200': {
                  description: 'Items',
                  content: {
                    [contentType]: { itemSchema: { $ref: '#/components/schemas/Item' } },
                  },
                },
              },
            },
          },
        },
      },
    })
    const response = await server.request('/events')
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe(contentType)
    expect(await response.text()).toBe(chunk.repeat(3))
  })

  it('passes the parameters of a segment with literal text to a custom handler', async () => {
    const server = await createMockServer({
      logger: false,
      document: {
        openapi: '3.1.0',
        info: { title: 'Files', version: '1' },
        paths: {
          '/files/{name}.{ext}': {
            get: {
              'x-handler': 'return req.params',
              responses: { '200': { description: 'OK', content: { 'application/json': {} } } },
            },
          },
        },
      },
    })

    const response = await server.request('/files/report.pdf')

    expect(response.status).toBe(200)
    expect(await response.json()).toStrictEqual({ name: 'report', ext: 'pdf' })
  })

  it.each(['return undefined', "return res['200']", 'return [{ data: "handler" }]'])(
    'streams custom handler responses with itemSchema: %s',
    async (handler) => {
      const server = await createMockServer({
        logger: false,
        document: {
          openapi: '3.2.1',
          info: { title: 'Stream', version: '1' },
          paths: {
            '/events': {
              get: {
                'x-handler': handler,
                responses: {
                  '200': {
                    description: 'Events',
                    content: {
                      'text/event-stream': {
                        itemSchema: { type: 'object', properties: { data: { type: 'string', const: 'generated' } } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      })
      const response = await server.request('/events')
      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toBe('text/event-stream')
      expect(await response.text()).toBe(
        handler.includes('handler') ? 'data: handler\n\n' : 'data: generated\n\n'.repeat(3),
      )
    },
  )

  it.each([
    { example: [{ unknown: true }], expected: '' },
    { example: [{ id: 'bad\0id', retry: -1 }, { data: 'kept' }], expected: 'data: kept\n\n' },
  ])('reports omitted SSE records without corrupting the HTTP stream: $expected', async ({ example, expected }) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      const server = await createMockServer({
        logger: false,
        document: {
          openapi: '3.2.0',
          info: { title: 'Stream', version: '1' },
          paths: {
            '/events': {
              get: {
                responses: {
                  '200': {
                    description: 'Events',
                    content: { 'text/event-stream': { itemSchema: {}, example } },
                  },
                },
              },
            },
          },
        },
      })
      const response = await server.request('/events')
      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toBe('text/event-stream')
      expect(response.headers.get('x-accel-buffering')).toBe('no')
      expect(await response.text()).toBe(expected)
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        'Skipped 1 SSE example item(s) with no valid event, id, retry, or data fields.',
      )
    } finally {
      warn.mockRestore()
    }
  })

  it('preserves the created status for custom handler streams', async () => {
    const server = await createMockServer({
      logger: false,
      document: {
        openapi: '3.2.1',
        info: { title: 'Stream', version: '1' },
        paths: {
          '/events': {
            post: {
              'x-handler': "store.create('events', { id: 'created' }); return [{ data: 'created' }]",
              responses: {
                '201': {
                  description: 'Created events',
                  content: {
                    'text/event-stream': {
                      itemSchema: { type: 'object', properties: { data: { type: 'string' } } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
    const response = await server.request('/events', { method: 'POST' })
    expect(response.status).toBe(201)
    expect(response.headers.get('content-type')).toBe('text/event-stream')
    expect(await response.text()).toBe('data: created\n\n')
  })

  it.each([
    ['application/jsonl', '1\n', '2\n'],
    ['text/event-stream', 'data: first\n\n', 'data: second\n\n'],
  ])('honors named stream examples returned by custom handlers as %s', async (contentType, first, second) => {
    const server = await createMockServer({
      logger: false,
      document: {
        openapi: '3.2.1',
        info: { title: 'Stream', version: '1' },
        paths: {
          '/events': {
            get: {
              'x-handler': "return res['200']",
              responses: {
                '200': {
                  description: 'Events',
                  content: {
                    [contentType]: {
                      itemSchema: {},
                      examples: { first: { value: first }, second: { value: second } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
    const response = await server.request('/events', { headers: { Prefer: 'example=second' } })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe(contentType)
    expect(await response.text()).toBe(second)
  })

  it('keeps explicit examples and response headers for itemSchema streams', async () => {
    const server = await createMockServer({
      logger: false,
      document: {
        openapi: '3.2.1',
        info: { title: 'Stream', version: '1' },
        paths: {
          '/events': {
            get: {
              responses: {
                '201': {
                  description: 'Events',
                  headers: { 'X-Stream': { schema: { type: 'string', const: 'yes' } } },
                  content: {
                    'application/jsonl': {
                      itemSchema: { type: 'integer', const: 7 },
                      examples: { first: { value: '1\n' }, second: { value: '2\n3\n' } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
    const response = await server.request('/events', { headers: { Prefer: 'code=201, example=second' } })
    expect(response.status).toBe(201)
    expect(response.headers.get('X-Stream')).toBe('yes')
    expect(await response.text()).toBe('2\n3\n')
  })

  it('serves existing routes when an XML schema requires a 3.2 migration decision', async () => {
    const document = {
      openapi: '3.1.0',
      info: { title: 'Pets', version: '1.0.0' },
      paths: {
        '/pets': {
          get: {
            responses: {
              '200': {
                description: 'Pets',
                content: {
                  'application/json': { example: { id: 7 } },
                  'application/xml': { schema: { type: 'object', properties: { id: { type: 'integer' } } } },
                },
              },
            },
          },
        },
      },
    }
    const server = await createMockServer({ document })
    const response = await server.request('/pets', { headers: { Accept: 'application/json' } })

    expect(response.status).toBe(200)
    expect(await response.json()).toStrictEqual({ id: 7 })
  })

  // The error-handling tests below silence the log the server writes. Restoring through a hook
  // rather than inline keeps a failing assertion from leaving `console.error` mocked for the rest
  // of the file.
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each(['oneOf', 'anyOf'] as const)(
    'serves generated root primitive and array %s responses',
    async (composition) => {
      const cases = [
        { schema: { type: 'string', [composition]: [{ const: 'first' }, { const: 'second' }] }, expected: 'first' },
        {
          schema: {
            type: 'array',
            [composition]: [
              { items: { type: 'string', const: 'first' } },
              { items: { type: 'string', const: 'second' } },
            ],
          },
          expected: ['first'],
        },
        {
          schema: {
            properties: { ignored: { const: true } },
            items: { type: 'string', const: 'ignored' },
            [composition]: [{ type: 'string', minLength: 3 }, { type: 'number' }],
          },
          expected: 'string',
        },
        {
          schema: {
            properties: { ignored: { const: true } },
            [composition]: [{ type: 'array', items: { type: 'string', const: 'selected' } }, { type: 'string' }],
          },
          expected: ['selected'],
        },
        {
          schema: {
            type: 'string',
            [composition]: [
              { [composition]: [{ const: 'nested first' }, { const: 'nested second' }] },
              { const: 'outer second' },
            ],
          },
          expected: 'nested first',
        },
      ]
      for (const { schema, expected } of cases) {
        const document = {
          openapi: '3.1.0',
          info: { title: 'Root unions', version: '1' },
          paths: {
            '/union': {
              get: { responses: { '200': { description: 'OK', content: { 'application/json': { schema } } } } },
            },
          },
        }
        const server = await createMockServer({ document })
        const response = await server.request('/union')
        expect(response.status).toBe(200)
        expect(response.headers.get('content-type')).toContain('application/json')
        expect(await response.json()).toStrictEqual(expected)
      }
    },
  )

  it('supports deprecated specification key', async () => {
    const specification = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      foo: 'bar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ specification })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      foo: 'bar',
    })
  })

  it.each([
    ['3.0.4', { type: 'string', format: 'byte' }],
    ['3.1.2', { type: 'string', contentEncoding: 'base64' }],
    ['3.1.2', { type: 'string', contentEncoding: 'base64url' }],
  ])('serves valid base64 for encoded strings in OpenAPI %s %j', async (openapi, encoded) => {
    const app = await createMockServer({
      document: {
        openapi,
        info: { title: 'Files', version: '1.0.0' },
        paths: {
          '/files/{id}': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        properties: {
                          content: encoded,
                          thumbnail: { ...encoded, example: 'aGVsbG8=' },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    const response = await app.request('/files/1')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ content: 'c2NhbGFy', thumbnail: 'aGVsbG8=' })
  })

  it('GET /foobar -> example JSON', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      foo: 'bar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/json')
    expect(await response.text()).toBe('{"foo":"bar"}')
  })

  it('GET /foobar -> compact NDJSON example', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/x-ndjson': {
                    example: {
                      foo: 'bar',
                      count: 1,
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/x-ndjson')
    expect(await response.text()).toBe('{"foo":"bar","count":1}')
  })

  it('GET /foobar -> compact JSONL schema-generated body', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/jsonl': {
                    schema: {
                      type: 'object',
                      properties: {
                        foo: {
                          type: 'string',
                          example: 'bar',
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/jsonl')
    expect(await response.text()).toBe('{"foo":"bar"}')
  })

  it('GET /events -> frames a schema-generated text/event-stream response', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/events': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'text/event-stream': {
                    schema: {
                      type: 'object',
                      properties: {
                        type: {
                          type: 'string',
                          example: 'edit',
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/events')

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('text/event-stream')
    expect(await response.text()).toBe('data: {"type":"edit"}\n\ndata: {"type":"edit"}\n\ndata: {"type":"edit"}\n\n')
  })

  it('GET /events -> emits one event per named example', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/events': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'text/event-stream': {
                    examples: {
                      summary: { value: { total_rows: 2 } },
                      row: { value: { count: 42 } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/events')

    expect(response.status).toBe(200)
    expect(await response.text()).toBe('data: {"total_rows":2}\n\ndata: {"count":42}\n\n')
  })

  it('GET /events -> picks a single event with Prefer: example', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/events': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'text/event-stream': {
                    examples: {
                      summary: { value: { total_rows: 2 } },
                      row: { value: { count: 42 } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/events', {
      headers: { Prefer: 'example=row' },
    })

    expect(await response.text()).toBe('data: {"count":42}\n\n')
  })

  it('GET /events -> writes an already framed example verbatim', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/events': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'text/event-stream': {
                    schema: {
                      type: 'object',
                      properties: { type: { type: 'string' } },
                    },
                    example: 'data: {"type":"edit"}\n\n',
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/events')

    expect(await response.text()).toBe('data: {"type":"edit"}\n\n')
  })

  it('GET /events -> frames a multi-item array schema as its own sequence', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/events': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'text/event-stream': {
                    schema: {
                      type: 'array',
                      example: [{ type: 'edit' }, { type: 'delete' }],
                      items: {
                        type: 'object',
                        properties: { type: { type: 'string' } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/events')

    expect(await response.text()).toBe('data: {"type":"edit"}\n\ndata: {"type":"delete"}\n\n')
  })

  it('GET /events -> splits a multi-line payload across data lines', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/events': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'text/event-stream': { example: 'user created\nid: 42' },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/events')

    expect(await response.text()).toBe('data: user created\ndata: id: 42\n\n')
  })

  it('GET /events -> keeps the status code and declared headers of the streamed response', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/events': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'text/event-stream': { example: { from: '200' } },
                },
              },
              '201': {
                description: 'Created',
                headers: {
                  'X-Stream-Id': {
                    schema: {
                      type: 'string',
                      example: 'stream-1',
                    },
                  },
                },
                content: {
                  'text/event-stream': { example: { from: '201' } },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/events', {
      headers: { Prefer: 'code=201' },
    })

    expect(response.status).toBe(201)
    expect(response.headers.get('X-Stream-Id')).toBe('stream-1')
    expect(await response.text()).toBe('data: {"from":"201"}\n\n')
  })

  it('GET /events -> keeps returning a buffered body for the JSON variant', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/events': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: { type: 'edit' },
                  },
                  'text/event-stream': {
                    example: { type: 'edit' },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const json = await server.request('/events', { headers: { Accept: 'application/json' } })
    expect(json.headers.get('Content-Type')).toBe('application/json')
    expect(await json.text()).toBe('{"type":"edit"}')

    const stream = await server.request('/events', { headers: { Accept: 'text/event-stream' } })
    expect(stream.headers.get('Content-Type')).toBe('text/event-stream')
    expect(await stream.text()).toBe('data: {"type":"edit"}\n\n')
  })

  it('GET /foobar -> omits writeOnly properties in responses', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        id: {
                          type: 'integer',
                          format: 'int64',
                          readOnly: true,
                          example: 1,
                        },
                        visible: {
                          type: 'boolean',
                          example: true,
                        },
                        password: {
                          type: 'string',
                          writeOnly: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)

    const data = await response.json()

    expect(data).not.toHaveProperty('password')
    expect(data).toStrictEqual({
      id: 1,
      visible: true,
    })
  })

  it('GET /foobar -> return HTML if accepted', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      foo: 'bar',
                    },
                  },
                  'text/html': {
                    example: 'foobar',
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar', {
      headers: {
        Accept: 'text/html',
      },
    })

    expect(response.status).toBe(200)
    expect(await response.text()).toBe('foobar')
  })

  it('GET /foobar -> fall back to JSON', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      foo: 'bar',
                    },
                  },
                  'text/html': {
                    example: 'foobar',
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      foo: 'bar',
    })
  })

  it('GET /foobar -> XML', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/xml': {
                    example: {
                      foo: 'bar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.text()).toContain('<foo>bar</foo>')
  })

  it('GET /foobar -> JSON-encodes a string schema body', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: {
                      type: 'string',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.text()).toBe('"string"')
  })

  it('GET /foobar -> JSON-encodes a string enum body', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: {
                      type: 'string',
                      enum: ['available', 'pending', 'sold'],
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.text()).toBe('"available"')
  })

  it('GET /foobar -> JSON-encodes a formatted string body', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: {
                      type: 'string',
                      format: 'date-time',
                      example: '2024-01-01T00:00:00Z',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.text()).toBe('"2024-01-01T00:00:00Z"')
  })

  it('GET /foobar -> JSON-encodes a string body for a suffixed JSON media type', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '400': {
                description: 'Bad Request',
                content: {
                  'application/problem+json': {
                    example: 'something went wrong',
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(400)
    expect(response.headers.get('Content-Type')).toBe('application/problem+json')
    expect(await response.text()).toBe('"something went wrong"')
  })

  it('GET /foobar -> keeps a pre-serialized JSON example raw', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        foo: {
                          type: 'string',
                        },
                      },
                    },
                    example: '{"foo":"bar"}',
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.json()).toStrictEqual({ foo: 'bar' })
  })

  it('GET /foobar -> keeps a line-delimited JSON string body raw', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/x-ndjson': {
                    example: '{"foo":"bar"}\n{"foo":"baz"}',
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/x-ndjson')
    expect(await response.text()).toBe('{"foo":"bar"}\n{"foo":"baz"}')
  })

  it('GET /foobar -> keeps a plain text string body raw', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'text/plain': {
                    schema: {
                      type: 'string',
                      example: 'foobar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.text()).toBe('foobar')
  })

  it('uses http verbs only to register routes', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          summary: '',
          description: '',
          parameters: {},
          servers: {},
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      foo: 'bar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      foo: 'bar',
    })
  })

  it('POST /foobar -> example JSON', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          post: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      foo: 'bar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar', {
      method: 'POST',
    })

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      foo: 'bar',
    })
  })

  it('POST /foobar -> return 201', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          post: {
            responses: {
              '201': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      foo: 'bar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar', {
      method: 'POST',
    })

    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({
      foo: 'bar',
    })
  })

  it('POST /foobar/{id} -> example JSON', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar/{id}': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      foo: 'bar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar/123')

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      foo: 'bar',
    })
  })

  it('POST /foobar/{id} -> uses dynamic ID', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar/{id}': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        id: {
                          'type': 'number',
                          'example': 'bar',
                          'x-variable': 'id',
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar/123')

    expect(await response.json()).toMatchObject({
      id: 123,
    })
    expect(response.status).toBe(200)
  })

  it('fills x-variable from a path parameter that shares its segment with literal text', async () => {
    const server = await createMockServer({
      document: {
        openapi: '3.1.0',
        info: { title: 'Hello World', version: '1.0.0' },
        paths: {
          '/foobar/{id}.json': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        properties: { id: { 'type': 'number', 'example': 1, 'x-variable': 'id' } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    const response = await server.request('/foobar/123.json')

    expect(response.status).toBe(200)
    expect(await response.json()).toStrictEqual({ id: 123 })
  })

  it('GET /foobar -> example from schema', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        foo: {
                          type: 'string',
                          example: 'bar',
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      foo: 'bar',
    })
  })

  it.each(['example', 'examples'] as const)('GET /foobar -> wraps schema %s for array responses', async (keyword) => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          foo: {
                            type: 'string',
                          },
                        },
                      },
                      [keyword]: keyword === 'example' ? { foo: 'bar' } : [{ foo: 'bar' }],
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.json()).toStrictEqual([
      {
        foo: 'bar',
      },
    ])
  })

  it('GET /foobar -> wraps media type examples for array responses', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          foo: {
                            type: 'string',
                          },
                        },
                      },
                    },
                    example: {
                      foo: 'bar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(await response.json()).toStrictEqual([
      {
        foo: 'bar',
      },
    ])
  })

  it('GET /foobar/{id} -> example from schema', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar/{id}': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        foo: {
                          type: 'string',
                          example: 'bar',
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar/123')

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      foo: 'bar',
    })
  })

  it('DELETE /foobar -> return 204', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          delete: {
            responses: {
              '204': {
                description: 'OK',
                content: {
                  'application/json': {},
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar', {
      method: 'DELETE',
    })

    expect(response.status).toBe(204)
  })

  it('has CORS headers', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      foo: 'bar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Options request
    let response = await server.request('/foobar', {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://example.com',
        'Access-Control-Request-Method': 'QUERY',
        'Access-Control-Request-Headers': 'content-type',
      },
    })

    expect(response.status).toBe(204)
    expect(response.headers.get('Access-Control-Allow-Headers')).toBe('content-type')

    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')

    const allowMethodsHeader = response.headers.get('Access-Control-Allow-Methods')
    expect(allowMethodsHeader).toBeTypeOf('string')
    expect(allowMethodsHeader?.split(',').sort()).toStrictEqual(
      ['GET', 'HEAD', 'PUT', 'POST', 'DELETE', 'PATCH', 'QUERY'].sort(),
    )

    // Get request
    response = await server.request('/foobar', {
      headers: {
        origin: 'https://example.com',
      },
    })

    expect(response.status).toBe(200)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    expect(response.headers.get('Access-Control-Expose-Headers')).toBe('X-Scalar-XML-Error')

    expect(await response.json()).toMatchObject({
      foo: 'bar',
    })
  })

  it('adds headers', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                headers: {
                  'X-Custom': {
                    schema: {
                      type: 'string',
                      example: 'foobar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/foobar')

    expect(response.status).toBe(200)
    expect(response.headers.get('X-Custom')).toBe('foobar')
  })

  it('returns implicit flow redirect URL with token fragment', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      components: {
        securitySchemes: {
          oAuth2Implicit: {
            type: 'oauth2',
            flows: {
              implicit: {
                authorizationUrl: '/oauth/authorize',
                scopes: {
                  read: 'Read access',
                },
              },
            },
          },
        },
      },
      paths: {},
    }

    const server = await createMockServer({ document })
    const redirectUri = 'https://example.com/callback'
    const response = await server.request(
      `/oauth/authorize?response_type=token&redirect_uri=${encodeURIComponent(redirectUri)}&scope=read&state=abc123`,
    )
    const html = await response.text()

    expect(response.status).toBe(200)
    expect(html).toContain(
      'href="https://example.com/callback#access_token=super-secret-access-token&amp;token_type=Bearer&amp;expires_in=3600&amp;scope=read&amp;state=abc123"',
    )
    expect(html).toContain(
      'href="https://example.com/callback#error=access_denied&amp;error_description=User+has+denied+the+authorization+request&amp;state=abc123"',
    )
  })

  it('returns authorization code redirect URL for auth code flow', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      components: {
        securitySchemes: {
          oAuth2AuthCode: {
            type: 'oauth2',
            flows: {
              authorizationCode: {
                authorizationUrl: '/oauth/authorize',
                tokenUrl: '/oauth/token',
                scopes: {
                  read: 'Read access',
                },
              },
            },
          },
        },
      },
      paths: {},
    }

    const server = await createMockServer({ document })
    const redirectUri = 'https://example.com/callback'
    const response = await server.request(
      `/oauth/authorize?redirect_uri=${encodeURIComponent(redirectUri)}&state=abc123`,
    )
    const html = await response.text()

    expect(response.status).toBe(200)
    expect(html).toContain('href="https://example.com/callback?code=super-secret-token&amp;state=abc123"')
    expect(html).toContain(
      'href="https://example.com/callback?state=abc123&amp;error=access_denied&amp;error_description=User+has+denied+the+authorization+request"',
    )
  })

  it('supports oauth2 refresh token endpoint via refreshUrl', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      components: {
        securitySchemes: {
          oAuth2AuthCode: {
            type: 'oauth2',
            flows: {
              authorizationCode: {
                authorizationUrl: '/oauth/authorize',
                tokenUrl: '/oauth/token',
                refreshUrl: '/oauth/refresh',
                scopes: {
                  read: 'Read access',
                },
              },
            },
          },
        },
      },
      paths: {},
    }

    const server = await createMockServer({ document })
    const response = await server.request('/oauth/refresh?grant_type=refresh_token', { method: 'POST' })

    expect(response.status).toBe(200)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(await response.json()).toStrictEqual({
      access_token: 'super-secret-access-token',
      token_type: 'Bearer',
      expires_in: 3600,
      refresh_token: 'example-refresh-token',
    })
  })

  it('handles redirect headers', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {
        '/redirect': {
          get: {
            responses: {
              '301': {
                description: 'Moved Permanently',
                headers: {
                  Location: {
                    schema: {
                      type: 'string',
                      example: '/new-location',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/redirect')

    expect(response.status).toBe(301)
    expect(response.headers.get('Location')).toBe('/new-location')
  })

  it('returns a structured JSON 500 naming the operation that failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const server = await createMockServer({
      document: documentWithOnePet('getPet'),
      onRequest: () => {
        throw new Error('Boom')
      },
    })

    const response = await server.request('/pets/1')

    expect(response.status).toBe(500)
    expect(response.headers.get('Content-Type')).toBe('application/json')
    expect(await response.json()).toStrictEqual({
      error: 'Internal Server Error',
      message: 'Boom',
      operation: {
        method: 'GET',
        path: '/pets/{petId}',
        operationId: 'getPet',
      },
    })
  })

  it('omits the operationId when the operation does not declare one', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const server = await createMockServer({
      document: documentWithOnePet(),
      onRequest: () => {
        throw new Error('Boom')
      },
    })

    const response = await server.request('/pets/1')

    expect(response.status).toBe(500)
    expect(await response.json()).toStrictEqual({
      error: 'Internal Server Error',
      message: 'Boom',
      operation: {
        method: 'GET',
        path: '/pets/{petId}',
      },
    })
  })

  it('logs the operation alongside the error', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const server = await createMockServer({
      document: documentWithOnePet('getPet'),
      onRequest: () => {
        throw new Error('Boom')
      },
    })

    await server.request('/pets/1')

    expect(consoleErrorSpy.mock.calls[0]?.[0]).toBe('Error while mocking GET /pets/{petId}:')
    expect(consoleErrorSpy.mock.calls[0]?.[1]).toStrictEqual(new Error('Boom'))
  })

  it('skips an invalid declared header and explains why', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const server = await createMockServer({ document: documentWithBrokenResponseHeader })
    const response = await server.request('/pets/1')

    expect(response.status).toBe(200)
    expect(await response.text()).toBe('')
    expect([...response.headers.keys()]).not.toContain('X Invalid Name')
    expect(warn).toHaveBeenCalledWith('Skipping invalid response header "X Invalid Name" from the API description.')
  })

  it('omits the operation when the failing route is not a mocked operation', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const server = await createMockServer({
      document: {
        openapi: '3.1.0',
        info: {
          title: 'Hello World',
          version: '1.0.0',
        },
        paths: {},
      },
    })

    // Routes added to the returned app mock no operation, so there is nothing to name.
    server.get('/custom', () => {
      throw new Error('Boom')
    })

    const response = await server.request('/custom')

    expect(response.status).toBe(500)
    expect(await response.json()).toStrictEqual({
      error: 'Internal Server Error',
      message: 'Boom',
    })
    expect(consoleErrorSpy.mock.calls[0]?.[0]).toBe('Error handling GET /custom:')
  })

  it('keeps the status and body of an error that carries its own response', async () => {
    const server = await createMockServer({
      document: documentWithOnePet(),
      onRequest: () => {
        throw new HTTPException(418, { message: 'I am a teapot' })
      },
    })

    const response = await server.request('/pets/1')

    expect(response.status).toBe(418)
    expect(await response.text()).toBe('I am a teapot')
  })

  it('routes a path key whose segment mixes a parameter with literal text', async () => {
    const document = {
      openapi: '3.1.0',
      info: { title: 'Hello World', version: '1.0.0' },
      paths: {
        '/v1/jobs/{jobId}:cancel': {
          post: {
            responses: { '200': { description: 'OK', content: { 'application/json': { example: { ok: true } } } } },
          },
        },
        '/v1/jobs/{jobId}': {
          get: {
            responses: { '200': { description: 'OK', content: { 'application/json': { example: { ok: false } } } } },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    expect(await (await server.request('/v1/jobs/42:cancel', { method: 'POST' })).json()).toStrictEqual({ ok: true })

    // Before the literal text was escaped this route was a plain parameter, so it answered any
    // single segment — including one without the `:cancel` the operation is named for.
    // `/v1/jobs/{jobId}` only describes GET, so POST there is not allowed.
    expect((await server.request('/v1/jobs/42', { method: 'POST' })).status).toBe(405)
  })

  // `deprecated` marks a field as discouraged, not as absent from the wire, so a mocked response has
  // to keep it: without these the mock answered a declared `application/json` response with zero
  // bytes, and a generated client that decodes the declared body raised on it.
  describe('deprecated response schemas', () => {
    it('serves a generated body for a response whose whole schema is deprecated', async () => {
      // Regression: an API deprecated end to end (cohere's finetuning endpoints) came back `200`
      // with an empty body, because the annotation is tested on the root schema too.
      const document = {
        openapi: '3.1.0',
        info: { title: 'Finetuning API', version: '1.0.0' },
        paths: {
          '/finetuning': {
            post: {
              responses: {
                '200': {
                  description: 'Created',
                  // Reached through a `$ref`, the way the failing responses reach theirs.
                  content: { 'application/json': { schema: { $ref: '#/components/schemas/FinetunedModel' } } },
                },
              },
            },
          },
        },
        components: {
          schemas: {
            FinetunedModel: {
              deprecated: true,
              type: 'object',
              required: ['id'],
              properties: { id: { type: 'string' } },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/finetuning', { method: 'POST' })

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('application/json')

      // Asserted as text, not parsed JSON: the bug under test is a zero-byte body, which shows up
      // here as a clean diff against `''` where `.json()` would throw before reporting anything.
      expect(await response.text()).toBe('{"id":"string"}')
    })

    it('includes a required deprecated property in the generated body', async () => {
      // A deprecated server still returns the field, so dropping a required one made the generated
      // body violate the very schema it was generated from.
      const document = {
        openapi: '3.1.0',
        info: { title: 'Model API', version: '1.0.0' },
        paths: {
          '/models': {
            get: {
              responses: {
                '200': {
                  description: 'Model',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        required: ['name', 'legacyName'],
                        properties: { name: { type: 'string' }, legacyName: { type: 'string', deprecated: true } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/models')

      expect(response.status).toBe(200)

      expect(await response.text()).toBe('{"name":"string","legacyName":"string"}')
    })

    it('serves a generated XML body for a response whose schema is deprecated', async () => {
      const document = {
        openapi: '3.1.0',
        info: { title: 'Finetuning API', version: '1.0.0' },
        paths: {
          '/finetuning': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  content: { 'application/xml': { schema: { $ref: '#/components/schemas/FinetunedModel' } } },
                },
              },
            },
          },
        },
        components: {
          schemas: {
            FinetunedModel: {
              deprecated: true,
              type: 'object',
              required: ['id', 'legacyName'],
              properties: {
                id: { type: 'string', example: 'ft-1' },
                legacyName: { type: 'string', example: 'old', deprecated: true },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/finetuning')

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('application/xml')
      expect(response.headers.get('X-Scalar-XML-Error')).toBeNull()
      expect(await response.text()).toBe(
        [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<FinetunedModel>',
          '  <id>ft-1</id>',
          '  <legacyName>old</legacyName>',
          '</FinetunedModel>',
        ].join('\n'),
      )
    })

    it('sets a response header whose schema is deprecated', async () => {
      // A header value is generated from its schema like any other, so the annotation suppressed it
      // there too and the declared header went out missing rather than merely empty.
      const document = {
        openapi: '3.1.0',
        info: { title: 'Header API', version: '1.0.0' },
        paths: {
          '/things': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  headers: {
                    'X-Legacy-Id': { schema: { type: 'string', deprecated: true, example: 'legacy-1' } },
                  },
                  content: { 'application/json': { example: { ok: true } } },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/things')

      expect(response.status).toBe(200)
      expect(response.headers.get('X-Legacy-Id')).toBe('legacy-1')
    })
  })

  describe('response headers', () => {
    it('does not delete an already-set header when a declared header schema generates nothing', async () => {
      // Hono treats `undefined` as a delete, so a header value that generates nothing has to be
      // skipped rather than passed to `c.header()`. This loop is the first thing to set the declared
      // headers, so what a delete actually removes is a header set earlier by middleware.
      const document = {
        openapi: '3.1.0',
        info: { title: 'Header API', version: '1.0.0' },
        paths: {
          '/things': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  // An unresolvable `$ref` resolves to `undefined`, so nothing is generated for it.
                  // Note an empty schema would not do: that generates `null`, which the guard has
                  // always skipped, so it could not tell the two guards apart.
                  headers: { 'Access-Control-Allow-Origin': { schema: { $ref: '#/components/schemas/Missing' } } },
                  content: { 'application/json': { example: { ok: true } } },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/things')

      expect(response.status).toBe(200)
      // The wildcard `cors()` sets by default, not an echoed request origin.
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    })
  })

  describe('path keys with a query string', () => {
    /** Build a document with a plain path key and a variant that pins `beta=true`. */
    const documentWithBetaVariant = (paths: string[]) => ({
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: Object.fromEntries(
        paths.map((path) => [
          path,
          {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  content: { 'application/json': { example: { path } } },
                },
              },
            },
          },
        ]),
      ),
    })

    it('routes the variant and the plain sibling independently', async () => {
      const server = await createMockServer({
        document: documentWithBetaVariant(['/v1/messages?beta=true', '/v1/messages']),
      })

      expect(await (await server.request('/v1/messages?beta=true')).json()).toStrictEqual({
        path: '/v1/messages?beta=true',
      })
      expect(await (await server.request('/v1/messages')).json()).toStrictEqual({ path: '/v1/messages' })
    })

    it('routes the variant even when the plain sibling comes first in the document', async () => {
      const server = await createMockServer({
        document: documentWithBetaVariant(['/v1/messages', '/v1/messages?beta=true']),
      })

      expect(await (await server.request('/v1/messages?beta=true')).json()).toStrictEqual({
        path: '/v1/messages?beta=true',
      })
    })

    it('ignores a request that does not carry the pinned value', async () => {
      const server = await createMockServer({ document: documentWithBetaVariant(['/v1/messages?beta=true']) })

      expect((await server.request('/v1/messages?beta=false')).status).toBe(404)
      expect((await server.request('/v1/messages')).status).toBe(404)
      expect((await server.request('/v1/messages?beta=true')).status).toBe(200)
    })

    it('keeps the path parameters of a variant', async () => {
      const document = {
        openapi: '3.1.0',
        info: { title: 'Hello World', version: '1.0.0' },
        paths: {
          '/v1/models/{model_id}?beta=true': {
            get: {
              parameters: [{ name: 'model_id', in: 'path', required: true, schema: { type: 'string' } }],
              responses: {
                '200': {
                  description: 'OK',
                  content: { 'application/json': { example: { beta: true } } },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      expect((await server.request('/v1/models/claude?beta=true')).status).toBe(200)
    })

    it('leaves a literal path ahead of a parameterized one that pins a query', async () => {
      const document = {
        openapi: '3.1.0',
        info: { title: 'Hello World', version: '1.0.0' },
        paths: {
          '/v1/messages': {
            get: {
              responses: {
                '200': { description: 'OK', content: { 'application/json': { example: { via: 'literal' } } } },
              },
            },
          },
          '/v1/{anything}?beta=true': {
            get: {
              responses: {
                '200': { description: 'OK', content: { 'application/json': { example: { via: 'catch-all' } } } },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      expect(await (await server.request('/v1/messages?beta=true')).json()).toStrictEqual({ via: 'literal' })
    })

    it('still runs authentication and validation for a variant', async () => {
      const document = {
        openapi: '3.1.0',
        info: { title: 'Hello World', version: '1.0.0' },
        components: {
          securitySchemes: {
            bearerAuth: { type: 'http', scheme: 'bearer' },
          },
        },
        paths: {
          '/v1/messages?beta=true': {
            get: {
              security: [{ bearerAuth: [] }],
              parameters: [{ name: 'limit', in: 'query', required: true, schema: { type: 'integer' } }],
              responses: {
                '200': {
                  description: 'OK',
                  content: { 'application/json': { example: { beta: true } } },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      expect((await server.request('/v1/messages?beta=true&limit=1')).status).toBe(401)

      const headers = { Authorization: 'Bearer super-secret-token' }

      expect((await server.request('/v1/messages?beta=true', { headers })).status).toBe(422)
      expect((await server.request('/v1/messages?beta=true&limit=1', { headers })).status).toBe(200)
    })

    it('answers requests for a document whose parameterized path keys carry a query string', async () => {
      // Path keys like these used to make Hono compile an invalid regular expression, so every
      // single request failed with an empty `500`.
      const server = await createMockServer({
        document: documentWithBetaVariant(['/a/{x}/b?q=1', '/a/{x}/b/{y}?q=1']),
      })

      expect((await server.request('/a/1/b?q=1')).status).toBe(200)
      expect((await server.request('/a/1/b/2?q=1')).status).toBe(200)
    })
  })

  describe('path precedence', () => {
    /** Build a document whose operations each answer with the path key they were declared under. */
    const documentWithPaths = (paths: string[]) => ({
      openapi: '3.1.0',
      info: { title: 'Hello World', version: '1.0.0' },
      paths: Object.fromEntries(
        paths.map((path) => [
          path,
          {
            get: {
              responses: {
                '200': { description: 'OK', content: { 'application/json': { example: { path } } } },
              },
            },
          },
        ]),
      ),
    })

    /** Request a path and read back which path key answered it. */
    const answeredBy = async (server: { request: (path: string) => Response | Promise<Response> }, path: string) =>
      ((await (await server.request(path)).json()) as { path: string }).path

    it('matches a concrete path before a templated one the document declares first', async () => {
      const server = await createMockServer({
        document: documentWithPaths(['/profiles/{profileId}', '/profiles/legacy-search']),
      })

      expect(await answeredBy(server, '/profiles/legacy-search')).toBe('/profiles/legacy-search')
      expect(await answeredBy(server, '/profiles/42')).toBe('/profiles/{profileId}')
    })

    it('matches a concrete path before a templated one the document declares after it', async () => {
      const server = await createMockServer({
        document: documentWithPaths(['/profiles/legacy-search', '/profiles/{profileId}']),
      })

      expect(await answeredBy(server, '/profiles/legacy-search')).toBe('/profiles/legacy-search')
      expect(await answeredBy(server, '/profiles/42')).toBe('/profiles/{profileId}')
    })

    it('lets the first segment that differs decide between nested paths', async () => {
      for (const paths of [
        ['/a/{x}/b', '/a/literal/{y}'],
        ['/a/literal/{y}', '/a/{x}/b'],
      ]) {
        const server = await createMockServer({ document: documentWithPaths(paths) })

        expect(await answeredBy(server, '/a/literal/b')).toBe('/a/literal/{y}')
        expect(await answeredBy(server, '/a/literal/c')).toBe('/a/literal/{y}')
        expect(await answeredBy(server, '/a/other/b')).toBe('/a/{x}/b')
      }
    })

    it('ranks a segment mixing a template with literal text between a literal and a bare template', async () => {
      const server = await createMockServer({
        document: documentWithPaths(['/jobs/{jobId}', '/jobs/{jobId}:cancel', '/jobs/batch:cancel']),
      })

      expect(await answeredBy(server, '/jobs/batch:cancel')).toBe('/jobs/batch:cancel')
      expect(await answeredBy(server, '/jobs/1:cancel')).toBe('/jobs/{jobId}:cancel')
      expect(await answeredBy(server, '/jobs/1')).toBe('/jobs/{jobId}')
    })

    it('matches a segment with literal text behind a template only when the request carries it', async () => {
      for (const paths of [
        ['/files/{id}', '/files/{name}.json'],
        ['/files/{name}.json', '/files/{id}'],
      ]) {
        const server = await createMockServer({ document: documentWithPaths(paths) })

        expect(await answeredBy(server, '/files/1.json')).toBe('/files/{name}.json')
        expect(await answeredBy(server, '/files/1.xml')).toBe('/files/{id}')
        expect(await answeredBy(server, '/files/1')).toBe('/files/{id}')
      }
    })

    it('does not answer a request that lacks the literal text of a mixed segment', async () => {
      const server = await createMockServer({ document: documentWithPaths(['/files/{name}.json']) })

      expect((await server.request('/files/1.xml')).status).toBe(404)
    })

    it('matches a segment with literal text in front of a template', async () => {
      const server = await createMockServer({ document: documentWithPaths(['/api/v{version}/status']) })

      expect(await answeredBy(server, '/api/v2/status')).toBe('/api/v{version}/status')
      expect((await server.request('/api/2/status')).status).toBe(404)
    })

    it('keeps query-pinned variants with their path while concrete paths go first', async () => {
      const server = await createMockServer({
        document: documentWithPaths(['/things/{id}', '/things/{id}?beta=true', '/things/latest']),
      })

      expect(await answeredBy(server, '/things/latest')).toBe('/things/latest')
      expect(await answeredBy(server, '/things/latest?beta=true')).toBe('/things/latest')
      expect(await answeredBy(server, '/things/1?beta=true')).toBe('/things/{id}?beta=true')
      expect(await answeredBy(server, '/things/1')).toBe('/things/{id}')
    })

    it('matches a concrete query-pinned variant before a templated path the document declares first', async () => {
      const server = await createMockServer({
        document: documentWithPaths(['/things/{id}', '/things/latest', '/things/latest?beta=true']),
      })

      expect(await answeredBy(server, '/things/latest?beta=true')).toBe('/things/latest?beta=true')
      expect(await answeredBy(server, '/things/latest')).toBe('/things/latest')
      expect(await answeredBy(server, '/things/1?beta=true')).toBe('/things/{id}')
    })

    it('orders path items that are references and keeps HEAD and method case working', async () => {
      // Each operation answers with its own status, so a HEAD request without a body still shows
      // which operation served it.
      const operation = (status: string, value: string): Record<string, unknown> => ({
        responses: { [status]: { description: 'OK', content: { 'application/json': { example: value } } } },
      })

      const server = await createMockServer({
        document: {
          openapi: '3.2.1',
          info: { title: 'Hello World', version: '1.0.0' },
          paths: {
            '/items/{id}': {
              get: operation('200', 'templated'),
              additionalOperations: { copy: operation('200', 'x') },
            },
            '/items/latest': { $ref: '#/components/pathItems/latest' },
          },
          components: {
            pathItems: {
              latest: {
                get: operation('201', 'literal'),
                additionalOperations: { copy: operation('201', 'copy'), COPY: operation('202', 'COPY') },
              },
            },
          },
        },
      })

      expect(await (await server.request('/items/latest')).json()).toBe('literal')
      expect((await server.request('/items/latest', { method: 'HEAD' })).status).toBe(201)
      expect((await server.request('/items/latest', { method: 'copy' })).status).toBe(201)
      expect((await server.request('/items/latest', { method: 'COPY' })).status).toBe(202)
      expect(await (await server.request('/items/1')).json()).toBe('templated')
      expect((await server.request('/items/1', { method: 'HEAD' })).status).toBe(200)
      expect((await server.request('/items/1', { method: 'copy' })).status).toBe(200)
      expect((await server.request('/items/1', { method: 'COPY' })).status).toBe(405)
    })
  })

  describe('method not allowed', () => {
    it('answers an undescribed method on a described path with 405 and Allow', async () => {
      const server = await createMockServer({
        document: {
          openapi: '3.1.1',
          info: { title: 'Files', version: '1.0.0' },
          paths: {
            '/files': {
              get: { responses: { '200': { description: 'OK' } } },
              post: { responses: { '201': { description: 'Created' } } },
            },
          },
        },
      })

      const response = await server.request('/files', { method: 'PUT' })
      expect(response.status).toBe(405)
      expect(response.headers.get('Allow')).toBe('GET, HEAD, POST')
      expect((await server.request('/files', { method: 'POST' })).status).toBe(201)
      expect((await server.request('/unknown', { method: 'PUT' })).status).toBe(404)
    })

    it('keeps a 404 when a query variant of a described method does not match', async () => {
      const server = await createMockServer({
        document: {
          openapi: '3.1.1',
          info: { title: 'Messages', version: '1.0.0' },
          paths: { '/messages?beta=true': { get: { responses: { '200': { description: 'OK' } } } } },
        },
      })

      expect((await server.request('/messages?beta=true')).status).toBe(200)
      expect((await server.request('/messages')).status).toBe(404)
    })
  })

  describe('logger', () => {
    /**
     * A document with a security scheme, so the server has authentication instructions to print.
     *
     * Built per test, because `createMockServer` bundles and upgrades the object it is handed.
     */
    const authenticatedDocument = () => ({
      openapi: '3.1.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      security: [{ apiKey: [] }],
      components: {
        securitySchemes: {
          apiKey: {
            type: 'apiKey',
            name: 'X-API-Key',
            in: 'header',
          },
        },
      },
      paths: {
        '/foobar': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      foo: 'bar',
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    // The spies replace the global console, so restore them even when an assertion throws first.
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('prints the authentication instructions by default', async () => {
      const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined)

      await createMockServer({ document: authenticatedDocument() })

      expect(consoleLogSpy).toHaveBeenCalledWith('Authentication:')
    })

    it('prints no authentication instructions when logging is disabled', async () => {
      const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined)

      await createMockServer({ document: authenticatedDocument(), logger: false })

      expect(consoleLogSpy).not.toHaveBeenCalled()
    })

    it('routes the instructions through a custom logger', async () => {
      const logger = vi.fn()

      await createMockServer({ document: authenticatedDocument(), logger })

      expect(logger).toHaveBeenCalledWith('Authentication:')
    })

    it('warns about unsupported security schemes even when logging is disabled', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await createMockServer({
        document: {
          ...authenticatedDocument(),
          security: [{ mutualTls: [] }],
          components: { securitySchemes: { mutualTls: { type: 'unknownScheme' } } },
        },
        logger: false,
      })

      expect(consoleWarnSpy).toHaveBeenCalledWith('Unsupported security scheme type: unknownScheme')
    })

    it('answers requests as usual when logging is disabled', async () => {
      const server = await createMockServer({ document: authenticatedDocument(), logger: false })

      const response = await server.request('/foobar', {
        headers: { 'X-API-Key': 'super-secret' },
      })

      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({ foo: 'bar' })
    })
  })
})
