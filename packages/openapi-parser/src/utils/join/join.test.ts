import { describe, expect, it } from 'vitest'

import { join } from '@/utils/join/join'

describe('join', () => {
  it('preserves literal schema property names in components and inline responses', async () => {
    const schema = {
      type: 'object',
      properties: JSON.parse(
        '{"constructor":{"type":"string"},"prototype":{"type":"number"},"__proto__":{"type":"boolean"}}',
      ),
      required: ['constructor'],
    }
    const document = {
      openapi: '3.1.0',
      info: { title: 'Example', version: '1.0.0' },
      components: { schemas: { Thing: schema } },
      paths: {
        '/things': {
          get: { responses: { '200': { description: 'OK', content: { 'application/json': { schema } } } } },
        },
      },
    }
    // Comparing serialized data avoids treating the literal constructor property as a type identity.
    expect(JSON.stringify(await join([document]))).toBe(JSON.stringify({ ok: true, document }))
    expect(Object.hasOwn(Object.prototype, 'type')).toBe(false)
  })

  it('preserves index merging for info extension arrays', async () => {
    expect(
      await join([
        { info: { title: 'First', 'x-list': [{ name: 'First' }] } },
        { info: { title: 'Second', 'x-list': [{ other: true }, { name: 'Second' }] } },
      ]),
    ).toStrictEqual({
      ok: true,
      document: {
        info: { title: 'First', 'x-list': [{ other: true, name: 'First' }, { name: 'Second' }] },
        paths: {},
        components: undefined,
        servers: undefined,
        tags: undefined,
        webhooks: undefined,
      },
    })
  })

  it('preserves metadata precedence, list deduplication, and shallow merging of other fields', async () => {
    const result = await join([
      {
        info: { title: 'First', contact: { name: 'First' } },
        tags: [{ name: 'shared', description: 'First' }],
        servers: [{ url: 'https://example.com', description: 'First' }],
        'x-settings': { first: true },
      },
      {
        info: { title: 'Last', contact: { email: 'hello@example.com' } },
        tags: [{ name: 'shared', description: 'Last' }],
        servers: [{ url: 'https://example.com', description: 'Last' }],
        'x-settings': { last: true },
      },
    ])

    expect(result).toStrictEqual({
      ok: true,
      document: {
        info: { title: 'First', contact: { name: 'First', email: 'hello@example.com' } },
        paths: {},
        webhooks: undefined,
        components: undefined,
        tags: [{ name: 'shared', description: 'Last' }],
        servers: [{ url: 'https://example.com', description: 'Last' }],
        'x-settings': { first: true },
      },
    })
  })

  it('preserves the public shape and category order of conflicts', async () => {
    const document = {
      components: { schemas: { Shared: { type: 'string' } } },
      webhooks: { event: { post: {} } },
      paths: { '/a/b': { get: {} } },
    }

    expect(await join([document, document])).toStrictEqual({
      ok: false,
      conflicts: [
        { type: 'path', path: '/a/b', method: 'get' },
        { type: 'webhook', path: 'event', method: 'post' },
        { type: 'component', componentType: 'schemas', name: 'Shared' },
      ],
    })
  })

  it.each([null, undefined, false, 0, ''])('replaces lower-precedence falsy path items (%s)', async (value) => {
    for (const field of ['paths', 'webhooks']) {
      const result = await join([{ [field]: { '/a': { get: {} } } }, { [field]: { '/a': value } }])

      expect(result).toStrictEqual({
        ok: true,
        document: {
          info: {},
          paths: {},
          components: undefined,
          servers: undefined,
          tags: undefined,
          webhooks: undefined,
          [field]: { '/a': { get: {} } },
        },
      })
    }
  })

  it.each([null, undefined, false, 0, ''])('replaces lower-precedence falsy components (%s)', async (value) => {
    const result = await join([
      { components: { schemas: { Example: { type: 'string' } } } },
      { components: { schemas: { Example: value } } },
    ])

    expect(result).toStrictEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        components: { schemas: { Example: { type: 'string' } } },
        servers: undefined,
        tags: undefined,
        webhooks: undefined,
      },
    })
  })

  it.each(['__proto__', 'constructor', 'prototype'])('ignores unsafe component type %s', async (key) => {
    const input = JSON.parse(`{"components":{"${key}":{"scalarJoinMarker":{"type":"string"}}}}`)

    const result = await join([input])

    expect(result).toStrictEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        components: undefined,
        servers: undefined,
        tags: undefined,
        webhooks: undefined,
      },
    })
    expect(Object.hasOwn(Object.prototype, 'scalarJoinMarker')).toBe(false)
    expect(Reflect.get({}, 'scalarJoinMarker')).toBeUndefined()
  })

  it('keeps inherited-looking component names as own data without false conflicts', async () => {
    const result = await join([{ components: { schemas: { toString: { type: 'string' } } } }])

    expect(result).toStrictEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        servers: undefined,
        tags: undefined,
        webhooks: undefined,
        components: { schemas: { toString: { type: 'string' } } },
      },
    })
  })

  it.each(['__proto__', 'constructor', 'prototype'])('ignores unsafe component name %s', async (key) => {
    const input = JSON.parse(`{"components":{"schemas":{"${key}":{"type":"string"},"Safe":{"type":"number"}}}}`)
    const result = await join([input])

    expect(result).toStrictEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        servers: undefined,
        tags: undefined,
        webhooks: undefined,
        components: { schemas: { Safe: { type: 'number' } } },
      },
    })
  })

  it('should handle joining info objects, prioritizing the first input document', async () => {
    const result = await join([
      {
        info: {
          title: 'Main title',
          version: '1.1.1',
        },
      },
      {
        info: {
          title: 'Second title',
          version: '1.43.1',
          summary: 'Some extra information about the API',
        },
      },
      {
        info: {
          title: 'Third title',
          version: '1.3.1',
          summary: 'This will be overridden',
        },
      },
    ])

    expect(result).toEqual({
      ok: true,
      document: {
        info: {
          title: 'Main title',
          version: '1.1.1',
          summary: 'Some extra information about the API',
        },
        paths: {},
      },
    })
  })

  it('should merge path operations correctly', async () => {
    const result = await join([
      {
        paths: {
          '/': {
            get: {
              description: 'Get your feed',
            },
          },
        },
      },
      {
        paths: {
          '/': {
            post: {
              description: 'create a new post',
            },
          },
          '/users': {
            post: {
              description: 'create a new user',
            },
          },
        },
      },
    ])

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {
          '/': {
            get: {
              description: 'Get your feed',
            },
            post: {
              description: 'create a new post',
            },
          },
          '/users': {
            post: {
              description: 'create a new user',
            },
          },
        },
      },
    })
  })

  it('should return conflicts when there is conflicts on the paths', async () => {
    const result = await join([
      {
        paths: {
          '/': {
            get: {
              description: 'Get your feed',
            },
          },
        },
      },
      {
        paths: {
          '/': {
            get: {
              description: 'Get the list of all post',
            },
            post: {
              description: 'create a new post',
            },
          },
          '/users': {
            post: {
              description: 'create a new user',
            },
          },
        },
        webhooks: {},
      },
    ])

    expect(result).toEqual({
      ok: false,
      conflicts: [
        {
          type: 'path',
          method: 'get',
          path: '/',
        },
      ],
    })
  })

  it('should merge webhooks correctly', async () => {
    const result = await join([
      {
        webhooks: {
          '/': {
            get: {
              description: 'Get your feed',
            },
          },
        },
      },
      {
        webhooks: {
          '/': {
            post: {
              description: 'create a new post',
            },
          },
          '/users': {
            post: {
              description: 'create a new user',
            },
          },
        },
      },
    ])

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        webhooks: {
          '/': {
            get: {
              description: 'Get your feed',
            },
            post: {
              description: 'create a new post',
            },
          },
          '/users': {
            post: {
              description: 'create a new user',
            },
          },
        },
      },
    })
  })

  it('should return conflicts when there are conflicts on webhooks', async () => {
    const result = await join([
      {
        webhooks: {
          '/': {
            get: {
              description: 'Get your feed',
            },
          },
        },
      },
      {
        webhooks: {
          '/': {
            get: {
              description: 'Get the list of all post',
            },
            post: {
              description: 'create a new post',
            },
          },
          '/users': {
            post: {
              description: 'create a new user',
            },
          },
        },
      },
    ])

    expect(result).toEqual({
      ok: false,
      conflicts: [
        {
          type: 'webhook',
          method: 'get',
          path: '/',
        },
      ],
    })
  })

  it('should merge tags', async () => {
    const result = await join([
      {
        tags: [
          {
            name: 'tag-1',
            description: 'some tag1 description',
          },
          {
            name: 'tag-2',
            description: 'some tag2 description',
          },
        ],
      },
      {
        tags: [
          {
            name: 'tag-1',
            description: 'some tag1 description',
          },
          {
            name: 'tag-3',
            description: 'some tag3 description',
          },
        ],
      },
      {
        tags: [
          {
            name: 'tag-4',
            description: 'some tag4 description',
          },
          {
            name: 'tag-3',
            description: 'some tag3 description',
          },
        ],
      },
    ])

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        tags: [
          {
            description: 'some tag4 description',
            name: 'tag-4',
          },
          {
            description: 'some tag3 description',
            name: 'tag-3',
          },
          {
            description: 'some tag1 description',
            name: 'tag-1',
          },
          {
            description: 'some tag2 description',
            name: 'tag-2',
          },
        ],
      },
    })
  })

  it('should merge servers', async () => {
    const result = await join([
      {
        servers: [
          {
            url: 'server-1',
            description: 'some server1 description',
          },
          {
            url: 'server-2',
            description: 'some server2 description',
          },
        ],
      },
      {
        servers: [
          {
            url: 'server-1',
            description: 'some server1 description',
          },
          {
            url: 'server-3',
            description: 'some server3 description',
          },
        ],
      },
      {
        servers: [
          {
            url: 'server-4',
            description: 'some server4 description',
          },
          {
            url: 'server-3',
            description: 'some server3 description',
          },
        ],
      },
    ])

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        servers: [
          {
            description: 'some server4 description',
            url: 'server-4',
          },
          {
            description: 'some server3 description',
            url: 'server-3',
          },
          {
            description: 'some server1 description',
            url: 'server-1',
          },
          {
            description: 'some server2 description',
            url: 'server-2',
          },
        ],
      },
    })
  })

  it('should merge all component types correctly', async () => {
    const result = await join([
      {
        components: {
          schemas: {
            User: { type: 'object', properties: { name: { type: 'string' } } },
          },
          responses: {
            UserResponse: { description: 'User response' },
          },
          parameters: {
            UserId: { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          },
          examples: {
            UserExample: { summary: 'User example' },
          },
          requestBodies: {
            UserRequest: { content: { 'application/json': { schema: { type: 'object' } } } },
          },
          headers: {
            UserHeader: { description: 'User header' },
          },
          securitySchemes: {
            ApiKey: { type: 'apiKey', in: 'header', name: 'X-API-Key' },
          },
          links: {
            UserLink: { operationId: 'getUser' },
          },
          callbacks: {
            UserCallback: { '{$request.body#/url}': { post: { summary: 'Callback' } } },
          },
          pathItems: {
            UserPath: { get: { summary: 'Get user' } },
          },
        },
      },
      {
        components: {
          schemas: {
            Product: { type: 'object', properties: { title: { type: 'string' } } },
          },
          responses: {
            ProductResponse: { description: 'Product response' },
          },
          parameters: {
            ProductId: { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          },
        },
      },
    ])

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        components: {
          schemas: {
            User: { type: 'object', properties: { name: { type: 'string' } } },
            Product: { type: 'object', properties: { title: { type: 'string' } } },
          },
          responses: {
            UserResponse: { description: 'User response' },
            ProductResponse: { description: 'Product response' },
          },
          parameters: {
            UserId: { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            ProductId: { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          },
          examples: {
            UserExample: { summary: 'User example' },
          },
          requestBodies: {
            UserRequest: { content: { 'application/json': { schema: { type: 'object' } } } },
          },
          headers: {
            UserHeader: { description: 'User header' },
          },
          securitySchemes: {
            ApiKey: { type: 'apiKey', in: 'header', name: 'X-API-Key' },
          },
          links: {
            UserLink: { operationId: 'getUser' },
          },
          callbacks: {
            UserCallback: { '{$request.body#/url}': { post: { summary: 'Callback' } } },
          },
          pathItems: {
            UserPath: { get: { summary: 'Get user' } },
          },
        },
      },
    })
  })

  it('should handle conflicts in components', async () => {
    const result = await join([
      {
        components: {
          schemas: {
            Schema1: {
              type: 'object',
              properties: {
                prop1: { type: 'string' },
              },
            },
          },
        },
      },
      {
        components: {
          schemas: {
            Schema1: {
              type: 'object',
              properties: {
                prop2: { type: 'string' },
              },
            },
          },
        },
      },
    ])

    expect(result).toEqual({
      ok: false,
      conflicts: [
        {
          componentType: 'schemas',
          name: 'Schema1',
          type: 'component',
        },
      ],
    })
  })

  it('should prefix schemas so there are no conflicts', async () => {
    const result = await join(
      [
        {
          components: {
            schemas: {
              Schema1: {
                type: 'object',
                properties: {
                  prop1: { type: 'string' },
                },
              },
              Schema2: {
                type: 'object',
                properties: {
                  prop1: { type: 'string' },
                },
              },
              Schema3: {
                type: 'object',
                properties: {
                  prop1: { type: 'string' },
                },
              },
            },
          },
        },
        {
          components: {
            schemas: {
              Schema1: {
                type: 'object',
                properties: {
                  prop2: { type: 'string' },
                },
              },
            },
          },
        },
      ],
      { prefixComponents: ['prefix1-', 'prefix2-'] },
    )

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        components: {
          schemas: {
            'prefix1-Schema1': {
              type: 'object',
              properties: {
                prop1: { type: 'string' },
              },
            },
            'prefix1-Schema2': {
              type: 'object',
              properties: {
                prop1: { type: 'string' },
              },
            },
            'prefix1-Schema3': {
              type: 'object',
              properties: {
                prop1: { type: 'string' },
              },
            },
            'prefix2-Schema1': {
              type: 'object',
              properties: {
                prop2: { type: 'string' },
              },
            },
          },
        },
      },
    })
  })

  it('should update the references to the prefixed schemas', async () => {
    const result = await join(
      [
        {
          $defs: {
            someKey: { $ref: '#/components/schemas/Schema1' },
          },
          components: {
            schemas: {
              Schema1: {
                type: 'object',
                properties: {
                  prop1: { type: 'string' },
                },
              },
            },
          },
        },
        {
          paths: {
            '/example': {
              get: {
                responses: {
                  '200': {
                    description: 'Success',
                    content: {
                      'application/json': {
                        schema: { $ref: '#/components/schemas/Schema2' },
                      },
                    },
                  },
                },
              },
            },
          },
          components: {
            schemas: {
              Schema2: {
                type: 'object',
                properties: {
                  prop2: { type: 'string' },
                },
              },
            },
          },
        },
      ],
      { prefixComponents: ['prefix1-', 'prefix2-'] },
    )

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {
          '/example': {
            get: {
              responses: {
                200: {
                  content: {
                    'application/json': {
                      schema: {
                        '$ref': '#/components/schemas/prefix2-Schema2',
                      },
                    },
                  },
                  description: 'Success',
                },
              },
            },
          },
        },
        components: {
          schemas: {
            'prefix1-Schema1': {
              type: 'object',
              properties: {
                prop1: { type: 'string' },
              },
            },
            'prefix2-Schema2': {
              type: 'object',
              properties: {
                prop2: { type: 'string' },
              },
            },
          },
        },
        '$defs': {
          someKey: {
            '$ref': '#/components/schemas/prefix1-Schema1',
          },
        },
      },
    })
  })

  it('prefixes security requirements together with the security schemes', async () => {
    const createDocument = (path: string, header: string) => ({
      security: [{ apiKey: [] }],
      paths: {
        [path]: {
          get: { security: [{ apiKey: [], oauth: ['read', 'write'] }, {}] },
          post: { security: [] },
        },
      },
      components: {
        securitySchemes: {
          apiKey: { type: 'apiKey', in: 'header', name: header },
          oauth: { type: 'oauth2', flows: {} },
        },
      },
    })

    const result = await join([createDocument('/users', 'X-Users-Key'), createDocument('/invoices', 'X-Billing-Key')], {
      prefixComponents: ['users-', 'billing-'],
    })

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        security: [{ 'users-apiKey': [] }],
        paths: {
          '/users': {
            get: { security: [{ 'users-apiKey': [], 'users-oauth': ['read', 'write'] }, {}] },
            post: { security: [] },
          },
          '/invoices': {
            get: { security: [{ 'billing-apiKey': [], 'billing-oauth': ['read', 'write'] }, {}] },
            post: { security: [] },
          },
        },
        components: {
          securitySchemes: {
            'users-apiKey': { type: 'apiKey', in: 'header', name: 'X-Users-Key' },
            'users-oauth': { type: 'oauth2', flows: {} },
            'billing-apiKey': { type: 'apiKey', in: 'header', name: 'X-Billing-Key' },
            'billing-oauth': { type: 'oauth2', flows: {} },
          },
        },
      },
    })
  })

  it('prefixes security requirements of webhooks, callbacks, path item components and additional operations', async () => {
    const createDocument = (prefix = '') => {
      const createOperation = () => ({ security: [{ [`${prefix}apiKey`]: [] }] })

      return {
        openapi: '3.2.0',
        paths: {
          '/jobs': {
            post: {
              ...createOperation(),
              callbacks: { done: { '{$request.body#/url}': { post: createOperation() } } },
            },
            additionalOperations: { PURGE: createOperation() },
          },
        },
        webhooks: { finished: { post: createOperation() } },
        components: {
          securitySchemes: { [`${prefix}apiKey`]: { type: 'http', scheme: 'bearer' } },
          pathItems: { [`${prefix}Shared`]: { get: createOperation() } },
          callbacks: { [`${prefix}Done`]: { '{$request.body#/url}': { put: createOperation() } } },
        },
      }
    }

    const result = await join([createDocument()], { prefixComponents: ['jobs-'] })

    expect(result).toEqual({ ok: true, document: { ...createDocument('jobs-'), info: {} } })
  })

  it('prefixes security requirements of path items and operations behind local references', async () => {
    // Bundling a split description moves its files to x-ext.
    const createDocument = (name: string) => ({
      paths: {
        '/users': { $ref: '#/x-ext/path-item' },
        '/teams': { get: { $ref: '#/x-ext/operation' } },
        '/malformed': { $ref: '#/x-ext/%' },
        '/circular': { $ref: '#/paths/~1circular' },
      },
      components: { securitySchemes: { [name]: { type: 'http', scheme: 'bearer' } } },
      'x-ext': {
        'path-item': { get: { security: [{ [name]: [] }] } },
        operation: { security: [{ [name]: [] }] },
      },
    })

    const result = await join([createDocument('apiKey')], { prefixComponents: ['users-'] })

    expect(result).toEqual({ ok: true, document: { ...createDocument('users-apiKey'), info: {} } })
  })

  it('only prefixes security requirements that name a security scheme of the same document', async () => {
    const example = { paths: { '/users': { get: { security: [{ apiKey: [] }] } } } }
    const documents = [
      {
        paths: {
          '/users': {
            get: {
              security: [{ apiKey: [], shared: [] }],
              requestBody: { content: { 'application/json': { example } } },
            },
          },
        },
        components: { securitySchemes: { apiKey: { type: 'http', scheme: 'bearer' } } },
      },
    ]

    const result = await join(documents, { prefixComponents: ['users-'] })

    expect(result).toMatchObject({
      document: {
        paths: {
          '/users': {
            get: {
              security: [{ 'users-apiKey': [], shared: [] }],
              requestBody: { content: { 'application/json': { example: structuredClone(example) } } },
            },
          },
        },
      },
    })
  })

  it('keeps security requirements of documents without a prefix', async () => {
    const document = {
      paths: { '/users': { get: { security: [{ apiKey: [] }] } } },
      components: { securitySchemes: { apiKey: { type: 'http', scheme: 'bearer' } } },
    }

    const result = await join([structuredClone(document)], { prefixComponents: [] })

    expect(result).toEqual({ ok: true, document: { ...document, info: {} } })
  })

  it('prefixes security requirements once when operations share them', async () => {
    // YAML aliases parse to the same object instance.
    const security = [{ apiKey: [] }]
    const shared = { get: { security } }

    const result = await join(
      [
        {
          security,
          paths: { '/a': shared, '/b': shared, '/c': { get: { security } } },
          components: { securitySchemes: { apiKey: { type: 'http', scheme: 'bearer' } } },
        },
      ],
      { prefixComponents: ['users-'] },
    )

    const prefixed = { security: [{ 'users-apiKey': [] }] }
    expect(result).toMatchObject({
      document: { ...prefixed, paths: { '/a': { get: prefixed }, '/b': { get: prefixed }, '/c': { get: prefixed } } },
    })
  })

  it('should handle components with undefined or null values', async () => {
    const result = await join([
      {
        components: {
          schemas: {
            Schema1: { type: 'object' },
          },
        },
      },
      {
        components: undefined,
      },
      {
        components: null,
      },
      {
        components: {
          schemas: {
            Schema2: { type: 'string' },
          },
        },
      },
    ])

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        components: {
          schemas: {
            Schema1: { type: 'object' },
            Schema2: { type: 'string' },
          },
        },
      },
    })
  })

  it('should handle prefix array smaller than input documents array', async () => {
    const result = await join(
      [
        {
          components: {
            schemas: {
              Schema1: { type: 'object', properties: { prop1: { type: 'string' } } },
            },
          },
        },
        {
          components: {
            schemas: {
              Schema2: { type: 'object', properties: { prop2: { type: 'string' } } },
            },
          },
        },
        {
          components: {
            schemas: {
              Schema3: { type: 'object', properties: { prop3: { type: 'string' } } },
            },
          },
        },
      ],
      { prefixComponents: ['prefix1-', 'prefix2-'] }, // Only 2 prefixes for 3 documents
    )

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        components: {
          schemas: {
            'prefix1-Schema1': { type: 'object', properties: { prop1: { type: 'string' } } },
            'prefix2-Schema2': { type: 'object', properties: { prop2: { type: 'string' } } },
            Schema3: { type: 'object', properties: { prop3: { type: 'string' } } }, // No prefix applied
          },
        },
      },
    })
  })

  it('should handle prefix array larger than input documents array', async () => {
    const result = await join(
      [
        {
          components: {
            schemas: {
              Schema1: { type: 'object', properties: { prop1: { type: 'string' } } },
            },
          },
        },
        {
          components: {
            schemas: {
              Schema2: { type: 'object', properties: { prop2: { type: 'string' } } },
            },
          },
        },
      ],
      { prefixComponents: ['prefix1-', 'prefix2-', 'prefix3-', 'prefix4-'] }, // 4 prefixes for 2 documents
    )

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        components: {
          schemas: {
            'prefix1-Schema1': { type: 'object', properties: { prop1: { type: 'string' } } },
            'prefix2-Schema2': { type: 'object', properties: { prop2: { type: 'string' } } },
          },
        },
      },
    })
  })

  it('should handle empty prefix array', async () => {
    const result = await join(
      [
        {
          components: {
            schemas: {
              Schema1: { type: 'object', properties: { prop1: { type: 'string' } } },
            },
          },
        },
        {
          components: {
            schemas: {
              Schema2: { type: 'object', properties: { prop2: { type: 'string' } } },
            },
          },
        },
      ],
      { prefixComponents: [] }, // Empty prefix array
    )

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {},
        components: {
          schemas: {
            Schema1: { type: 'object', properties: { prop1: { type: 'string' } } },
            Schema2: { type: 'object', properties: { prop2: { type: 'string' } } },
          },
        },
      },
    })
  })

  it('should handle components with mixed component types and conflicts', async () => {
    const result = await join([
      {
        components: {
          schemas: {
            User: { type: 'object', properties: { name: { type: 'string' } } },
          },
          responses: {
            Error: { description: 'Error response' },
          },
        },
      },
      {
        components: {
          schemas: {
            User: { type: 'object', properties: { email: { type: 'string' } } }, // Conflict with User schema
          },
          responses: {
            Success: { description: 'Success response' },
          },
        },
      },
    ])

    expect(result).toEqual({
      ok: false,
      conflicts: [
        {
          type: 'component',
          componentType: 'schemas',
          name: 'User',
        },
      ],
    })
  })

  it('should merge components with deep nested structures', async () => {
    const result = await join([
      {
        components: {
          schemas: {
            User: {
              type: 'object',
              properties: {
                profile: {
                  type: 'object',
                  properties: {
                    firstName: { type: 'string' },
                    lastName: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
      {
        components: {
          schemas: {
            Product: {
              type: 'object',
              properties: {
                details: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    price: { type: 'number' },
                  },
                },
              },
            },
          },
        },
      },
    ])

    expect(result).toEqual({
      ok: true,
      document: {
        info: {},
        paths: {},

        components: {
          schemas: {
            User: {
              type: 'object',
              properties: {
                profile: {
                  type: 'object',
                  properties: {
                    firstName: { type: 'string' },
                    lastName: { type: 'string' },
                  },
                },
              },
            },
            Product: {
              type: 'object',
              properties: {
                details: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    price: { type: 'number' },
                  },
                },
              },
            },
          },
        },
      },
    })
  })
})
