import { describe, expect, it } from 'vitest'

import { upgradeFragment } from './upgrade-fragment'

describe('upgrade-fragment', () => {
  it('upgrades a bare schema without interpreting literal example data', async () => {
    const example = { type: 'string', nullable: true, $ref: './literal' }
    const input = { type: 'object', properties: { name: { type: 'string', nullable: true } }, example }
    const result = await upgradeFragment(input, { from: '3.0', to: '3.1', kind: 'schema' })
    expect(result.value).toStrictEqual({
      type: 'object',
      properties: { name: { type: ['string', 'null'] } },
      examples: [example],
    })
    expect(input.properties.name).toStrictEqual({ type: 'string', nullable: true })
  })

  it('normalizes parameter and schema examples to their respective shapes', async () => {
    const result = await upgradeFragment(
      { name: 'q', in: 'query', example: 'sample', schema: { type: 'string', example: 'sample', nullable: true } },
      { from: '3.0', to: '3.1', kind: 'parameter' },
    )
    expect(result.value).toStrictEqual({
      name: 'q',
      in: 'query',
      examples: { default: { value: 'sample' } },
      schema: { type: ['string', 'null'], examples: ['sample'] },
    })
  })

  it('maps a Swagger response schema to the media types that were converted', async () => {
    const result = await upgradeFragment(
      { description: 'Export', schema: { type: 'string' } },
      { from: '2.0', to: '3.1', kind: 'response', produces: ['invalid', 'text/csv'] },
    )

    expect(result.value).toStrictEqual({
      description: 'Export',
      content: { 'text/csv': { schema: { type: 'string' } } },
    })
    expect(result.locations).toStrictEqual([{ source: ['schema'], output: ['content', 'text/csv', 'schema'] }])
  })

  it.each([
    { kind: 'response', fields: { description: 'Export' }, outputFields: { description: 'Export' } },
    { kind: 'request-body', fields: { in: 'body', name: 'data' }, outputFields: {} },
  ] as const)(
    'maps a Swagger $kind schema to JSON when every declared media type is invalid',
    async ({ kind, fields, outputFields }) => {
      const schema = { type: 'string' }
      const result = await upgradeFragment(
        { ...fields, schema },
        { from: '2.0', to: '3.1', kind, consumes: ['invalid'], produces: ['invalid'] },
      )

      expect(result.value).toStrictEqual({ ...outputFields, content: { 'application/json': { schema } } })
      expect(result.locations).toStrictEqual([
        { source: ['schema'], output: ['content', 'application/json', 'schema'] },
      ])
    },
  )

  it('retains the response schema location for a valid declared media type without a schema', async () => {
    const result = await upgradeFragment(
      { description: 'Export' },
      { from: '2.0', to: '3.1', kind: 'response', produces: ['invalid', 'text/csv'] },
    )

    expect(result.value).toStrictEqual({ description: 'Export' })
    expect(result.locations).toStrictEqual([{ source: ['schema'], output: ['content', 'text/csv', 'schema'] }])
  })

  it('maps a Swagger body schema to the converted content in declared media type order', async () => {
    const schema = { type: 'string' }
    const result = await upgradeFragment(
      {
        name: 'data',
        in: 'body',
        schema,
        content: { 'text/plain': { example: 'existing' }, 'application/json': {} },
      },
      { from: '2.0', to: '3.1', kind: 'request-body', consumes: ['text/csv', 'application/json'] },
    )

    expect(result.value).toStrictEqual({
      content: {
        'text/plain': { examples: { default: { value: 'existing' } } },
        'application/json': { schema },
        'text/csv': { schema },
      },
    })
    expect(result.locations).toStrictEqual([{ source: ['schema'], output: ['content', 'text/csv', 'schema'] }])
  })

  it('records the new location of a 2.0 definition and its descendants', async () => {
    const result = await upgradeFragment(
      {
        swagger: '2.0',
        info: { title: 'Test', version: '1' },
        paths: {},
        definitions: { Pet: { type: 'object', properties: { name: { type: 'string', 'x-nullable': true } } } },
      },
      { from: '2.0', to: '3.1', kind: 'document' },
    )
    expect(result.value).toStrictEqual({
      openapi: '3.1.1',
      info: { title: 'Test', version: '1' },
      paths: {},
      components: { schemas: { Pet: { type: 'object', properties: { name: { type: ['string', 'null'] } } } } },
    })
    expect(result.locations.find(({ source }) => source.join('/') === 'definitions/Pet/properties/name')).toStrictEqual(
      {
        source: ['definitions', 'Pet', 'properties', 'name'],
        output: ['components', 'schemas', 'Pet', 'properties', 'name'],
      },
    )
  })

  const host = 'api.example.com'
  const httpsSource = { sourceUrl: 'https://docs.example.com/swagger.json' }
  const httpServer = 'http://api.example.com/v1'
  const httpsServer = 'https://api.example.com/v1'

  it.each([
    [httpsSource, { host }, [httpsServer]],
    [{ sourceUrl: 'HTTPS://docs.example.com/swagger.json' }, { host }, [httpsServer]],
    [{ sourceUrl: 'http://docs.example.com/swagger.json' }, { host }, [httpServer]],
    [{ sourceUrl: 'file:///docs/swagger.json' }, { host }, [httpServer]],
    [{ sourceUrl: '/docs/swagger.json' }, { host }, [httpServer]],
    [{}, { host }, [httpServer]],
    [httpsSource, {}, ['/v1']],
    [httpsSource, { host, schemes: ['http', 'wss'] }, [httpServer, 'wss://api.example.com/v1']],
    [httpsSource, { host, schemes: [] }, [httpServer]],
  ])('uses retrieval context %j and description fields %j to generate servers %j', async (retrieval, fields, urls) => {
    const info = { title: 'Test', version: '1' }
    const { value } = await upgradeFragment(
      { swagger: '2.0', info, paths: {}, basePath: '/v1', ...fields },
      { from: '2.0', to: '3.1', kind: 'document', ...retrieval },
    )

    expect(value).toStrictEqual({
      openapi: '3.1.1',
      info,
      paths: {},
      servers: urls.map((url) => ({ url })),
    })
  })

  it.each([
    [{}, ['wss'], httpServer, [{ url: 'wss://api.example.com/v1' }]],
    [{}, ['http'], httpServer, undefined],
    // The retrieval scheme becomes the root scheme, so an HTTPS operation needs no servers of its own
    [httpsSource, ['https'], httpsServer, undefined],
    [httpsSource, ['http'], httpsServer, [{ url: httpServer }]],
  ])(
    'upgrades operation schemes with retrieval context %j and schemes %j',
    async (retrieval, schemes, rootUrl, servers) => {
      const info = { title: 'Test', version: '1' }
      const responses = { '200': { description: 'OK' } }
      const { value } = await upgradeFragment(
        { swagger: '2.0', info, host, basePath: '/v1', paths: { '/events': { get: { schemes, responses } } } },
        { from: '2.0', to: '3.1', kind: 'document', ...retrieval },
      )

      expect(value).toStrictEqual({
        openapi: '3.1.1',
        info,
        servers: [{ url: rootUrl }],
        paths: { '/events': { get: servers ? { servers, responses } : { responses } } },
      })
    },
  )

  it('removes the schemes of a 2.0 operation fragment', async () => {
    const { value } = await upgradeFragment(
      { schemes: ['wss'], responses: { '200': { description: 'OK' } } },
      { from: '2.0', to: '3.1', kind: 'operation' },
    )

    expect(value).toStrictEqual({ responses: { '200': { description: 'OK' } } })
  })

  it('resolves each response alias only once when operations share the same chain', async () => {
    const references = Array.from({ length: 32 }, (_, index) => `#/paths/~1report-${index}/get/responses/200`)
    references.unshift('#/responses/Report')
    const filename = './api.json'
    const paths = Object.fromEntries(
      references
        .map((reference, index) => [
          `/report-${index}`,
          { get: { responses: { '200': { $ref: filename + reference } } } },
        ])
        .reverse(),
    )
    const lookups: string[] = []
    await upgradeFragment(
      { swagger: '2.0', responses: { Report: { description: 'Report' } }, paths },
      {
        from: '2.0',
        to: '3.1',
        kind: 'document',
        sourceUrl: 'https://example.com/api.json',
        resolveReferencePath: (base, path) => {
          lookups.push(path)
          return new URL(path, base).href
        },
      },
    )

    expect(lookups).toStrictEqual(references.map(() => filename))
  })

  it('upgrades a 2.0 path item including query, header and body parameters', async () => {
    const result = await upgradeFragment(
      {
        post: {
          consumes: ['application/json'],
          parameters: [
            { name: 'limit', in: 'query', type: 'integer' },
            { name: 'X-Trace', in: 'header', type: 'string' },
            { name: 'body', in: 'body', required: true, schema: { type: 'string' } },
          ],
          responses: { '201': { description: 'created' } },
        },
      },
      { from: '2.0', to: '3.1', kind: 'path-item' },
    )
    expect(result.value).toStrictEqual({
      post: {
        parameters: [
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
          { name: 'X-Trace', in: 'header', schema: { type: 'string' } },
        ],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'string' } } } },
        responses: { '201': { description: 'created' } },
      },
    })
  })
  it('upgrades callback request-body schemas', async () => {
    const input = {
      openapi: '3.0.3',
      paths: {
        '/subscribe': {
          post: {
            callbacks: {
              event: {
                '{$request.body.callbackUrl}': {
                  post: {
                    requestBody: { content: { 'application/json': { schema: { type: 'string', nullable: true } } } },
                    responses: { '200': { description: 'OK' } },
                  },
                },
              },
            },
          },
        },
      },
    }
    const result = await upgradeFragment(input, { from: '3.0', to: '3.1', kind: 'document' })
    const output = result.value as typeof input
    expect(
      output.paths['/subscribe'].post.callbacks.event['{$request.body.callbackUrl}'].post.requestBody.content[
        'application/json'
      ].schema,
    ).toStrictEqual({ type: ['string', 'null'] })
  })

  it('combines referenced reusable form parameters at their owning operation', async () => {
    const file = { name: 'file', in: 'formData', type: 'file', required: true }
    const input = {
      swagger: '2.0',
      parameters: { Upload: file },
      paths: {
        '/upload': {
          post: {
            consumes: ['multipart/form-data'],
            parameters: [{ $ref: '#/parameters/Upload' }],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    }
    const result = await upgradeFragment(input, {
      from: '2.0',
      to: '3.1',
      kind: 'document',
      resolveSource: () => Promise.resolve(file),
    })
    const output = result.value as { paths: Record<string, { post: { parameters?: unknown; requestBody: unknown } }> }
    expect(output.paths['/upload']?.post.parameters).toBeUndefined()
    expect(output.paths['/upload']?.post.requestBody).toStrictEqual({
      content: {
        'multipart/form-data': {
          schema: {
            type: 'object',
            properties: { file: { contentMediaType: 'application/octet-stream' } },
            required: ['file'],
          },
        },
      },
    })
  })
  it('converts response headers once and retains their validation fields', async () => {
    const result = await upgradeFragment(
      { description: 'OK', headers: { Count: { type: 'integer', minimum: 0 } } },
      { from: '2.0', to: '3.1', kind: 'response' },
    )
    expect(result.value).toStrictEqual({
      description: 'OK',
      headers: { Count: { schema: { type: 'integer', minimum: 0 } } },
    })
  })
  it('retains distinct inherited parameter refs and their original source paths', async () => {
    const lookup: Record<string, unknown> = {
      '#/parameters/Q': { name: 'q', in: 'query', type: 'string' },
      '#/parameters/H': { name: 'trace', in: 'header', type: 'string' },
    }
    const result = await upgradeFragment(
      {
        parameters: [{ $ref: '#/parameters/Q' }],
        get: { parameters: [{ $ref: '#/parameters/H' }], responses: { '200': { description: 'OK' } } },
      },
      { from: '2.0', to: '3.1', kind: 'path-item', resolveSource: (ref) => Promise.resolve(lookup[ref]) },
    )
    expect(result.value).toStrictEqual({
      get: {
        parameters: [{ $ref: '#/parameters/Q' }, { $ref: '#/parameters/H' }],
        responses: { '200': { description: 'OK' } },
      },
    })
    expect(result.locations).toContainEqual({ source: ['parameters', '0'], output: ['get', 'parameters', '0'] })
    expect(result.locations).toContainEqual({ source: ['get', 'parameters', '0'], output: ['get', 'parameters', '1'] })
  })

  it.each(['oneOf', 'anyOf'] as const)('records relocated members of a nullable %s', async (keyword) => {
    const result = await upgradeFragment(
      { nullable: true, [keyword]: [{ type: 'string' }] },
      { from: '3.0', to: '3.1', kind: 'schema' },
    )

    expect(result.value).toStrictEqual({ anyOf: [{ [keyword]: [{ type: 'string' }] }, { type: 'null' }] })
    expect(result.locations).toStrictEqual([{ source: [keyword, '0'], output: ['anyOf', '0', keyword, '0'] }])
  })

  it('retains the allOf segment when a nullable schema carries multiple compositions', async () => {
    const result = await upgradeFragment(
      { nullable: true, allOf: [{ minLength: 1 }], oneOf: [{ type: 'string' }] },
      { from: '3.0', to: '3.1', kind: 'schema' },
    )

    expect(result.value).toStrictEqual({
      anyOf: [{ allOf: [{ minLength: 1 }], oneOf: [{ type: 'string' }] }, { type: 'null' }],
    })
    expect(result.locations).toStrictEqual([
      { source: ['allOf', '0'], output: ['anyOf', '0', 'allOf', '0'] },
      { source: ['oneOf', '0'], output: ['anyOf', '0', 'oneOf', '0'] },
    ])
  })

  it('composes nested nullable schema relocations', async () => {
    const result = await upgradeFragment(
      { nullable: true, allOf: [{ nullable: true, allOf: [{ type: 'string' }] }] },
      { from: '3.0', to: '3.1', kind: 'schema' },
    )
    expect(result.value).toStrictEqual({ anyOf: [{ anyOf: [{ type: 'string' }, { type: 'null' }] }, { type: 'null' }] })
    expect(result.locations).toContainEqual({
      source: ['allOf', '0', 'allOf', '0'],
      output: ['anyOf', '0', 'anyOf', '0'],
    })
  })

  it.each([
    { consumes: ['multipart/form-data'], expected: 'multipart/form-data' },
    { consumes: undefined, expected: 'multipart/form-data' },
    {
      consumes: ['application/json', 'application/x-www-form-urlencoded'],
      expected: 'application/x-www-form-urlencoded',
    },
  ])('records form parameter descendants for $consumes', async ({ consumes, expected }) => {
    const form = { name: 'tags', in: 'formData', type: 'array', items: { type: 'string' } }
    const options = { from: '2.0', to: '3.1', consumes } as const
    const reusable = await upgradeFragment(form, { ...options, kind: 'request-body' })
    const combined = await upgradeFragment({ parameters: [form] }, { ...options, kind: 'operation' })
    const property = ['content', expected, 'schema', 'properties', 'tags', 'items']
    expect(reusable.locations.filter((location) => location.source.join('/') === 'items')).toStrictEqual([
      { source: ['items'], output: property },
    ])
    expect(combined.locations.filter((location) => location.source.join('/') === 'parameters/0/items')).toStrictEqual([
      { source: ['parameters', '0', 'items'], output: ['requestBody', ...property] },
    ])
  })
  it('normalizes parameter and media type examples without changing literal payloads', async () => {
    const example = { nullable: true, $ref: '#/literal' }
    const result = await upgradeFragment(
      {
        name: 'filter',
        in: 'query',
        example,
        content: { 'application/json': { example, schema: { type: 'string' } } },
      },
      { from: '3.0', to: '3.1', kind: 'parameter' },
    )
    expect(result.value).toStrictEqual({
      name: 'filter',
      in: 'query',
      examples: { default: { value: example } },
      content: { 'application/json': { examples: { default: { value: example } }, schema: { type: 'string' } } },
    })
  })

  it('upgrades encoding header schemas even when the media type has no schema', async () => {
    const result = await upgradeFragment(
      {
        content: {
          'multipart/form-data': {
            encoding: { file: { headers: { Checksum: { schema: { type: 'string', nullable: true } } } } },
          },
        },
      },
      { from: '3.0', to: '3.1', kind: 'request-body' },
    )
    expect(result.value).toStrictEqual({
      content: {
        'multipart/form-data': {
          encoding: { file: { headers: { Checksum: { schema: { type: ['string', 'null'] } } } } },
        },
      },
    })
    expect(result.locations).toStrictEqual([])
  })
  it.each(['2.0', '3.0'] as const)('upgrades inline legacy schemas carrying $schema in %s documents', async (from) => {
    const schema = {
      $schema: 'http://json-schema.org/draft-04/schema#',
      properties: {
        name: { type: 'string', ...(from === '2.0' ? { 'x-nullable': true } : { nullable: true }) },
        age: { type: 'integer', minimum: 0, exclusiveMinimum: true },
      },
    }
    const result = await upgradeFragment(
      from === '2.0'
        ? { swagger: '2.0', definitions: { Pet: schema } }
        : {
            openapi: '3.0.3',
            components: { schemas: { Pet: schema } },
          },
      { from, to: '3.1', kind: 'document' },
    )
    expect((result.value as { components: { schemas: { Pet: unknown } } }).components.schemas.Pet).toStrictEqual({
      $schema: schema.$schema,
      properties: { name: { type: ['string', 'null'] }, age: { type: 'integer', exclusiveMinimum: 0 } },
    })
  })

  it('retains the dialect of a standalone schema resource', async () => {
    const schema = { $schema: 'http://json-schema.org/draft-04/schema#', type: 'string', nullable: true }
    const result = await upgradeFragment(schema, { from: '3.0', to: '3.1', kind: 'schema' })
    expect(result.value).toStrictEqual(schema)
  })

  it('retains unresolved parameters when the source lookup rejects', async () => {
    const result = await upgradeFragment(
      { parameters: [{ $ref: './missing.yaml' }] },
      {
        from: '2.0',
        to: '3.1',
        kind: 'operation',
        resolveSource: () => Promise.reject(new Error('Not found')),
      },
    )
    expect(result.value).toStrictEqual({ parameters: [{ $ref: './missing.yaml' }] })
  })

  it.each([
    { nullable: true, $ref: '#/Pet', allOf: [{ type: 'string' }] },
    { nullable: true, type: 'string', format: 'binary', allOf: [{ type: 'string' }] },
  ])('does not relocate allOf when conversion retains it: %j', async (schema) => {
    const result = await upgradeFragment(schema, {
      from: '3.0',
      to: '3.1',
      kind: 'schema',
    })
    expect(result.locations).toStrictEqual([])
    expect((result.value as { allOf: unknown }).allOf).toStrictEqual([{ type: 'string' }])
  })

  it('converts 2.0 x-webhooks without dropping their contents', async () => {
    const result = await upgradeFragment(
      {
        swagger: '2.0',
        host,
        basePath: '/v1',
        'x-webhooks': {
          event: {
            post: {
              schemes: ['wss'],
              responses: { '200': { description: 'OK', schema: { type: 'string', 'x-nullable': true } } },
            },
          },
        },
      },
      { from: '2.0', to: '3.1', kind: 'document' },
    )
    expect((result.value as { webhooks: unknown }).webhooks).toStrictEqual({
      event: {
        post: {
          servers: [{ url: 'wss://api.example.com/v1' }],
          responses: {
            '200': { description: 'OK', content: { 'application/json': { schema: { type: ['string', 'null'] } } } },
          },
        },
      },
    })
  })

  it('uses operation media types over document defaults', async () => {
    const result = await upgradeFragment(
      {
        swagger: '2.0',
        produces: ['application/json'],
        paths: {
          '/pets': {
            get: {
              produces: ['application/xml'],
              responses: { '200': { description: 'OK', schema: { type: 'string' } } },
            },
          },
        },
      },
      { from: '2.0', to: '3.1', kind: 'document' },
    )
    expect(
      (result.value as { paths: Record<string, { get: { responses: unknown } }> }).paths['/pets']?.get.responses,
    ).toStrictEqual({
      '200': { description: 'OK', content: { 'application/xml': { schema: { type: 'string' } } } },
    })
  })

  it('inherits document media types in fragment contexts when operation declarations are invalid', async () => {
    const result = await upgradeFragment(
      {
        swagger: '2.0',
        consumes: ['text/csv'],
        produces: ['application/xml'],
        paths: {
          '/export': {
            post: {
              consumes: ['invalid'],
              produces: ['invalid'],
              parameters: [{ in: 'body', name: 'data', schema: { type: 'string' } }],
              responses: { '200': { description: 'Export', schema: { type: 'string' } } },
            },
          },
        },
      },
      { from: '2.0', to: '3.1', kind: 'document' },
    )

    expect(result.contexts).toStrictEqual([
      { path: [], consumes: ['text/csv'], produces: ['application/xml'] },
      { path: ['paths', '/export', 'post'], consumes: ['text/csv'], produces: ['application/xml'] },
    ])
    expect(result.locations).toContainEqual({
      source: ['paths', '/export', 'post', 'parameters', '0', 'schema'],
      output: ['paths', '/export', 'post', 'requestBody', 'content', 'text/csv', 'schema'],
    })
    expect(result.locations).toContainEqual({
      source: ['paths', '/export', 'post', 'responses', '200', 'schema'],
      output: ['paths', '/export', 'post', 'responses', '200', 'content', 'application/xml', 'schema'],
    })
  })

  it.each([
    { collectionFormat: 'multi', style: 'form', explode: true },
    { collectionFormat: 'pipes', style: 'pipeDelimited', explode: false },
  ])('preserves $collectionFormat parameter serialization', async ({ collectionFormat, style, explode }) => {
    const result = await upgradeFragment(
      { name: 'tags', in: 'query', type: 'array', items: { type: 'string' }, collectionFormat },
      {
        from: '2.0',
        to: '3.1',
        kind: 'parameter',
      },
    )
    expect(result.value).toStrictEqual({
      name: 'tags',
      in: 'query',
      schema: { type: 'array', items: { type: 'string' } },
      style,
      explode,
    })
  })

  it('uses the csv default for a form array without a collectionFormat', async () => {
    const result = await upgradeFragment(
      { parameters: [{ name: 'tags', in: 'formData', type: 'array', items: { type: 'string' } }] },
      { from: '2.0', to: '3.1', kind: 'operation', consumes: ['application/x-www-form-urlencoded'] },
    )
    expect(result.value).toStrictEqual({
      requestBody: {
        content: {
          'application/x-www-form-urlencoded': {
            schema: { type: 'object', properties: { tags: { type: 'array', items: { type: 'string' } } } },
            encoding: { tags: { style: 'form', explode: false } },
          },
        },
      },
    })
  })

  it('preserves extension data that shares nested parameter items', async () => {
    const items = {
      type: 'array',
      collectionFormat: 'csv',
      items: { type: 'array', collectionFormat: 'ssv', items: { type: 'number' } },
    }
    const result = await upgradeFragment(
      { name: 'coordinates', in: 'query', type: 'array', collectionFormat: 'pipes', items, 'x-fixture': items },
      { from: '2.0', to: '3.1', kind: 'parameter' },
    )

    expect(result.value).toStrictEqual({
      name: 'coordinates',
      in: 'query',
      style: 'pipeDelimited',
      explode: false,
      schema: { type: 'array', items: { type: 'array', items: { type: 'array', items: { type: 'number' } } } },
      'x-fixture': {
        type: 'array',
        collectionFormat: 'csv',
        items: { type: 'array', collectionFormat: 'ssv', items: { type: 'number' } },
      },
    })
  })

  it('rejects cyclic items in an OpenAPI 2.0 header fragment', async () => {
    const items: { type: 'array'; items?: unknown } = { type: 'array' }
    items.items = items

    await expect(upgradeFragment({ type: 'array', items }, { from: '2.0', to: '3.1', kind: 'header' })).rejects.toThrow(
      'Cannot upgrade OpenAPI 2.0 items with a cyclic reference.',
    )
  })

  it('omits location records for unchanged schema paths', async () => {
    const schema = {
      type: 'object',
      properties: Object.fromEntries(
        Array.from({ length: 200 }, (_, index) => [`field${index}`, { type: 'string', nullable: true }]),
      ),
    }
    const result = await upgradeFragment(schema, { from: '3.0', to: '3.1', kind: 'schema' })
    expect(result.locations).toStrictEqual([])
    expect((result.value as typeof schema).properties.field0).toStrictEqual({ type: ['string', 'null'] })
  })
  it('preserves own __proto__ path and response status keys without changing prototypes', async () => {
    const input = JSON.parse(
      '{"swagger":"2.0","paths":{"__proto__":{"post":{"responses":{"__proto__":{"description":"OK","schema":{"type":"string","x-nullable":true}}}}}}}',
    )
    const result = await upgradeFragment(input, { from: '2.0', to: '3.1', kind: 'document' })
    const output = result.value as { paths: Record<string, { post: { responses: Record<string, unknown> } }> }
    const path = output.paths.__proto__!
    expect(Object.getPrototypeOf(output.paths)).toBe(Object.prototype)
    expect(Object.hasOwn(output.paths, '__proto__')).toBe(true)
    expect(Object.getPrototypeOf(path.post.responses)).toBe(Object.prototype)
    expect(Object.hasOwn(path.post.responses, '__proto__')).toBe(true)
    expect(path.post.responses.__proto__).toStrictEqual({
      description: 'OK',
      content: { 'application/json': { schema: { type: ['string', 'null'] } } },
    })
    expect(Object.hasOwn(Object.prototype, 'post')).toBe(false)
    expect(Object.hasOwn(Object.prototype, 'description')).toBe(false)
  })
})
