import type { OpenAPIV3 } from '@scalar/openapi-types'
import { describe, expect, it } from 'vitest'

import { upgradeFromTwoToThree } from './upgrade-from-two-to-three'

describe('upgradeFromTwoToThree', () => {
  it('changes the version to from 3.0.0 to 3.1.0', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: {
        title: 'Hello World',
        version: '1.0.0',
      },
      paths: {},
    })

    expect(result.openapi).toBe('3.0.4')
    expect(result.swagger).toBeUndefined()
  })

  // Keep the converter a one-argument callback so collection indexes and keys cannot become retrieval context.
  it('upgrades descriptions when passed directly to Array.map', () => {
    const descriptions = [
      { swagger: '2.0', host: 'api.example.com', basePath: '/v1' },
      { swagger: '2.0', host: 'api.example.com', basePath: '/v2' },
    ]

    const upgraded = descriptions.map(upgradeFromTwoToThree)

    expect(upgraded.map((document) => document.servers)).toStrictEqual([
      [{ url: 'http://api.example.com/v1' }],
      [{ url: 'http://api.example.com/v2' }],
    ])
    expect(upgradeFromTwoToThree.length).toBe(1)
  })

  it('uses the default HTTP scheme when passed directly to Map.forEach', () => {
    const description: Record<string, unknown> = { swagger: '2.0', host: 'api.example.com', basePath: '/v1' }
    const descriptions = new Map([['https://docs.example.com/swagger.json', description]])

    descriptions.forEach(upgradeFromTwoToThree)

    expect(description.servers).toStrictEqual([{ url: 'http://api.example.com/v1' }])
  })

  it('upgrades URLs to new server syntax', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      basePath: '/v1',
      schemes: ['http'],
      host: 'api.example.com',
    })

    expect(result.servers).toStrictEqual([
      {
        url: 'http://api.example.com/v1',
      },
    ])

    expect(result.basePath).toBeUndefined()
    expect(result.schemes).toBeUndefined()
    expect(result.host).toBeUndefined()
  })

  it('upgrades basePath to new server syntax', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      basePath: '/v2',
    })

    expect(result.servers).toStrictEqual([
      {
        url: '/v2',
      },
    ])

    expect(result.basePath).toBeUndefined()
    expect(result.schemes).toBeUndefined()
    expect(result.host).toBeUndefined()
  })

  it('upgrades host to new server syntax', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      host: 'api.example.com',
    })

    expect(result.servers).toStrictEqual([
      {
        url: 'http://api.example.com',
      },
    ])

    expect(result.basePath).toBeUndefined()
    expect(result.schemes).toBeUndefined()
    expect(result.host).toBeUndefined()
  })

  it('removes schemes when there is no host to build a server URL from', () => {
    const withBasePath: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      basePath: '/v2',
      schemes: ['https'],
    })
    const withoutBasePath: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      schemes: ['https'],
      paths: {},
    })

    expect(withBasePath.servers).toStrictEqual([{ url: '/v2' }])
    expect(withBasePath.schemes).toBeUndefined()
    expect(withoutBasePath.servers).toBeUndefined()
    expect(withoutBasePath.schemes).toBeUndefined()
  })

  it('upgrades operation schemes that differ from the root to operation servers', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      host: 'api.example.com',
      basePath: '/v1',
      schemes: ['https'],
      paths: {
        '/events': {
          get: {
            schemes: ['ws', 'wss'],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    })

    expect(result.servers).toStrictEqual([{ url: 'https://api.example.com/v1' }])
    expect(result.paths?.['/events']?.get).toStrictEqual({
      servers: [{ url: 'ws://api.example.com/v1' }, { url: 'wss://api.example.com/v1' }],
      responses: { '200': { description: 'OK' } },
    })
  })

  it('keeps an HTTPS-only operation when the root allows both HTTP and HTTPS', () => {
    const responses = { '200': { description: 'OK' } }
    const result = upgradeFromTwoToThree({
      swagger: '2.0',
      host: 'api.example.com',
      schemes: ['http', 'https'],
      paths: { '/events': { get: { schemes: ['https'], responses } } },
    })

    expect(result.servers).toStrictEqual([{ url: 'http://api.example.com' }, { url: 'https://api.example.com' }])
    expect(result.paths).toStrictEqual({
      '/events': { get: { servers: [{ url: 'https://api.example.com' }], responses } },
    })
  })

  it('removes operation schemes that match the root schemes', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      host: 'api.example.com',
      paths: {
        '/planets': {
          get: {
            // The root has no schemes, so its servers use HTTP
            schemes: ['http'],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    })

    expect(result.servers).toStrictEqual([{ url: 'http://api.example.com' }])
    expect(result.paths?.['/planets']?.get).toStrictEqual({
      responses: { '200': { description: 'OK' } },
    })
  })

  it('removes operation schemes when there is no host', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      basePath: '/v1',
      paths: {
        '/planets': {
          get: {
            schemes: ['wss'],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get).toStrictEqual({
      responses: { '200': { description: 'OK' } },
    })
  })

  it('moves definitions to components', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      definitions: {
        Category: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              format: 'int64',
            },
          },
        },
      },
    })

    expect(result.components?.schemas).toStrictEqual({
      Category: {
        type: 'object',
        properties: {
          id: {
            type: 'integer',
            format: 'int64',
          },
        },
      },
    })

    expect(result.definitions).toBeUndefined()
  })

  it('rewrites $refs to definitions', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/planets': {
          get: {
            responses: {
              '200': {
                schema: {
                  $ref: '#/definitions/Planet',
                },
              },
            },
          },
        },
      },
      definitions: {
        Planet: {
          type: 'object',
          properties: {
            name: { type: 'string' },
          },
        },
      },
    })
    expect(result.paths?.['/planets']?.get?.responses?.['200']?.content['application/json'].schema.$ref).toBe(
      '#/components/schemas/Planet',
    )
  })

  it('transforms responses', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/planets': {
          get: {
            description: 'Returns all planets from the system that the user has access to',
            produces: ['application/json', 'application/xml'],
            responses: {
              '200': {
                description: 'A list of planets.',
                schema: {
                  type: 'array',
                  items: {
                    $ref: '#/definitions/planet',
                  },
                },
              },
            },
          },
        },
      },
    })

    expect(result.paths).toStrictEqual({
      '/planets': {
        get: {
          description: 'Returns all planets from the system that the user has access to',
          responses: {
            '200': {
              description: 'A list of planets.',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: {
                      $ref: '#/definitions/planet',
                    },
                  },
                },
                'application/xml': {
                  schema: {
                    type: 'array',
                    items: {
                      $ref: '#/definitions/planet',
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get?.produces).toBeUndefined()
  })

  it('prefers operation produces over global produces for responses', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json'],
      paths: {
        '/reports/{id}/export': {
          get: {
            produces: ['text/csv'],
            responses: {
              '200': {
                description: 'CSV export',
                schema: {
                  type: 'string',
                },
                examples: {
                  Mars: 'id,name\n1,Mars',
                },
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/reports/{id}/export']?.get?.responses).toStrictEqual({
      '200': {
        description: 'CSV export',
        content: {
          'text/csv': {
            schema: {
              type: 'string',
            },
            examples: {
              Mars: {
                value: 'id,name\n1,Mars',
              },
            },
          },
        },
      },
    })
  })

  it('replaces global produces with all operation media types', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Reports', version: '1.0' },
      produces: ['application/json'],
      paths: {
        '/reports': {
          get: {
            produces: ['text/csv', 'application/pdf'],
            responses: {
              '200': { description: 'Report export', schema: { type: 'string' } },
            },
          },
        },
      },
    })

    expect(result.paths?.['/reports']?.get?.responses).toStrictEqual({
      '200': {
        description: 'Report export',
        content: {
          'text/csv': { schema: { type: 'string' } },
          'application/pdf': { schema: { type: 'string' } },
        },
      },
    })
  })

  it('keeps operation produces overrides isolated from sibling operations', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Reports', version: '1.0' },
      produces: ['application/json'],
      paths: {
        '/reports': {
          get: {
            produces: ['text/csv'],
            responses: {
              '200': { description: 'CSV export', schema: { type: 'string' } },
            },
          },
          post: {
            responses: {
              '200': { description: 'Created report', schema: { type: 'string' } },
            },
          },
        },
      },
    })

    expect(result.paths?.['/reports']).toStrictEqual({
      get: {
        responses: {
          '200': {
            description: 'CSV export',
            content: { 'text/csv': { schema: { type: 'string' } } },
          },
        },
      },
      post: {
        responses: {
          '200': {
            description: 'Created report',
            content: { 'application/json': { schema: { type: 'string' } } },
          },
        },
      },
    })
  })

  it('keeps media-type-keyed examples with the operation response schema', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Reports', version: '1.0' },
      produces: ['application/json'],
      paths: {
        '/reports': {
          get: {
            produces: ['text/csv'],
            responses: {
              '200': {
                description: 'CSV export',
                schema: { type: 'string' },
                examples: { 'text/csv': 'id,name\n1,Mars' },
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/reports']?.get?.responses).toStrictEqual({
      '200': {
        description: 'CSV export',
        content: {
          'text/csv': {
            schema: { type: 'string' },
            example: 'id,name\n1,Mars',
          },
        },
      },
    })
  })

  it('shares a response variant between operations with matching produces overrides', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Reports', version: '1.0' },
      produces: ['application/json'],
      responses: {
        Export: { description: 'CSV export', schema: { type: 'string' } },
        'Export-variant-1': { description: 'Existing component' },
      },
      paths: {
        '/export': {
          get: {
            produces: ['text/csv'],
            responses: { '200': { $ref: '#/responses/Export' } },
          },
          post: {
            responses: { '200': { $ref: '#/responses/Export' } },
          },
        },
        '/report': {
          get: {
            produces: ['text/csv'],
            responses: { '200': { $ref: '#/paths/~1export/get/responses/200' } },
          },
        },
      },
    })

    const variant = { $ref: '#/components/responses/Export-variant-2' }
    expect(result.paths?.['/export']?.get?.responses?.['200']).toStrictEqual(variant)
    expect(result.paths?.['/report']?.get?.responses?.['200']).toStrictEqual(variant)
    expect(result.paths?.['/export']?.post?.responses?.['200']).toStrictEqual({
      $ref: '#/components/responses/Export',
    })
    expect(result.components?.responses).toStrictEqual({
      Export: { description: 'CSV export', content: { 'application/json': { schema: { type: 'string' } } } },
      'Export-variant-1': { description: 'Existing component' },
      'Export-variant-2': { description: 'CSV export', content: { 'text/csv': { schema: { type: 'string' } } } },
    })
  })

  it('keeps the global media types when an alias points to an operation with an override', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json'],
      responses: { Export: { description: 'Export', schema: { type: 'string' } } },
      paths: {
        '/export': { get: { produces: ['text/csv'], responses: { '200': { $ref: '#/responses/Export' } } } },
        '/report': { get: { responses: { '200': { $ref: '#/paths/~1export/get/responses/200' } } } },
      },
    })

    expect(result.paths?.['/report']?.get?.responses?.['200']).toStrictEqual({
      $ref: '#/components/responses/Export',
    })
    expect(result.components?.responses?.Export).toStrictEqual({
      description: 'Export',
      content: { 'application/json': { schema: { type: 'string' } } },
    })
  })

  it('preserves a cyclic response alias', () => {
    const response = { $ref: '#/paths/~1export/get/responses/200' }
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      responses: { Export: { description: 'Export' } },
      paths: { '/export': { get: { produces: ['text/csv'], responses: { '200': response } } } },
    })

    expect(result.paths?.['/export']?.get?.responses?.['200']).toStrictEqual(response)
  })

  it.each(['#/responses/Export%23', '#%2Fresponses%2FExport%23'])(
    'decodes the shared response pointer %s before selecting the source',
    ($ref) => {
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        produces: ['application/json'],
        responses: {
          'Export#': { description: 'Export', schema: { type: 'string' } },
          'Export%23': { description: 'Other response', schema: { type: 'integer' } },
        },
        paths: {
          '/export': {
            get: { produces: ['text/csv'], responses: { '200': { $ref } } },
            post: { responses: { '200': { $ref } } },
          },
        },
      })

      expect(result.paths?.['/export']?.get?.responses?.['200']).toStrictEqual({
        $ref: '#/components/responses/Export_-variant-1',
      })
      expect(result.components?.responses?.['Export_-variant-1']).toStrictEqual({
        description: 'Export',
        content: { 'text/csv': { schema: { type: 'string' } } },
      })
      expect(result.paths?.['/export']?.post?.responses?.['200']).toStrictEqual({
        $ref: '#/components/responses/Export%23',
      })
    },
  )

  it('uses the first valid produced media type for named response examples', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: [['text/plain'], 'invalid', 'text/csv; charset=utf-8'],
      paths: {
        '/export': {
          get: {
            responses: {
              '200': {
                description: 'Export',
                examples: { toString: 'one,two' },
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/export']?.get?.responses?.['200']).toStrictEqual({
      description: 'Export',
      content: { 'text/csv; charset=utf-8': { examples: { toString: { value: 'one,two' } } } },
    })
  })

  it('keeps request schemas under valid consumed media types', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/import': {
          post: {
            consumes: ['invalid', ['text/plain'], 'application/vnd.example+json'],
            parameters: [{ in: 'body', name: 'data', schema: { type: 'string' } }],
            responses: { '204': { description: 'Imported' } },
          },
        },
      },
    })

    expect(result.paths?.['/import']?.post?.requestBody).toStrictEqual({
      content: { 'application/vnd.example+json': { schema: { type: 'string' } } },
    })
  })

  it.each([
    { declared: ['invalid'], override: undefined, expected: { 'application/json': { schema: { type: 'string' } } } },
    { declared: ['text/csv'], override: ['invalid'], expected: { 'text/csv': { schema: { type: 'string' } } } },
    { declared: ['text/csv'], override: [], expected: { 'application/json': { schema: { type: 'string' } } } },
  ])(
    'upgrades schemas with media types $declared and operation override $override',
    ({ declared, override, expected }) => {
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        consumes: declared,
        produces: declared,
        paths: {
          '/export': {
            post: {
              consumes: override,
              produces: override,
              parameters: [{ in: 'body', name: 'data', schema: { type: 'string' } }],
              responses: { '200': { description: 'Export', schema: { type: 'string' } } },
            },
          },
        },
      })

      expect(result.paths?.['/export']?.post?.requestBody).toStrictEqual({ content: expected })
      expect(result.paths?.['/export']?.post?.responses?.['200']).toStrictEqual({
        description: 'Export',
        content: expected,
      })
    },
  )

  it('falls back to the global media types when operation produces is malformed', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json'],
      paths: {
        '/export': {
          get: {
            produces: 'text/csv',
            responses: { '200': { description: 'Export', schema: { type: 'string' } } },
          },
        },
      },
    })

    expect(result.paths?.['/export']?.get?.responses?.['200']).toStrictEqual({
      description: 'Export',
      content: { 'application/json': { schema: { type: 'string' } } },
    })
  })

  it('preserves vendor extensions containing literal references', () => {
    const metadata = { $ref: '#%2Fresponses%2Fx-Export', label: 'keep' }
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Test', version: '1.0', 'x-metadata': metadata },
      produces: ['application/json'],
      responses: { 'x-Export': { description: 'CSV export', schema: { type: 'string' }, 'x-metadata': metadata } },
      paths: {
        '/export': {
          get: {
            produces: ['text/csv'],
            responses: { '200': { $ref: '#/responses/x-Export' }, 'x-metadata': metadata },
          },
        },
      },
    })

    expect(result.info).toStrictEqual({ title: 'Test', version: '1.0', 'x-metadata': metadata })
    expect(result.paths?.['/export']?.get?.responses).toStrictEqual({
      '200': { $ref: '#/components/responses/x-Export-variant-1' },
      'x-metadata': metadata,
    })
    expect(result.components?.responses?.['x-Export-variant-1']).toStrictEqual({
      description: 'CSV export',
      content: { 'text/csv': { schema: { type: 'string' } } },
      'x-metadata': metadata,
    })
  })

  it.each(['#/responses/Export', '#%2Fresponses%2FExport'])(
    'preserves the literal reference %s in an example',
    ($ref) => {
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        produces: ['application/json'],
        responses: { Export: { description: 'Reusable response' } },
        paths: {
          '/example': {
            get: {
              responses: {
                '200': { description: 'Example', examples: { 'application/json': { $ref } } },
              },
            },
          },
        },
      })

      expect(result.paths?.['/example']?.get?.responses?.['200']).toStrictEqual({
        description: 'Example',
        content: { 'application/json': { example: { $ref } } },
      })
    },
  )

  it('uses global produces for responses', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json', 'application/xml'],
      paths: {
        '/planets': {
          get: {
            description: 'Returns all planets from the system that the user has access to',
            responses: {
              '200': {
                description: 'A list of planets.',
                schema: {
                  type: 'array',
                  items: {
                    $ref: '#/definitions/Planet',
                  },
                },
              },
            },
          },
        },
      },
    })

    expect(result.paths).toStrictEqual({
      '/planets': {
        get: {
          description: 'Returns all planets from the system that the user has access to',
          responses: {
            '200': {
              description: 'A list of planets.',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: {
                      $ref: '#/definitions/Planet',
                    },
                  },
                },
                'application/xml': {
                  schema: {
                    type: 'array',
                    items: {
                      $ref: '#/definitions/Planet',
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get?.produces).toBeUndefined()
  })

  it('transforms requestBody', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',

      paths: {
        '/planets': {
          get: {
            description: 'Returns all planets from the system that the user has access to',
            consumes: ['application/json', 'application/xml'],
            parameters: [
              {
                in: 'body',
                name: 'body',
                description: 'Planet object that needs to be added to the store',
                required: true,
                schema: {
                  $ref: '#/definitions/Planet',
                },
              },
            ],
          },
        },
      },
    })

    expect(result.paths).toStrictEqual({
      '/planets': {
        get: {
          description: 'Returns all planets from the system that the user has access to',
          requestBody: {
            description: 'Planet object that needs to be added to the store',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/definitions/Planet',
                },
              },
              'application/xml': {
                schema: {
                  $ref: '#/definitions/Planet',
                },
              },
            },
            required: true,
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get?.produces).toBeUndefined()
  })

  it('transforms requestBody 2', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',

      paths: {
        '/pet/{petId}/uploadImage': {
          post: {
            tags: ['pet'],
            summary: 'uploads an image',
            description: '',
            operationId: 'uploadFile',
            consumes: ['multipart/form-data'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'petId',
                in: 'path',
                description: 'ID of pet to update',
                required: true,
                type: 'integer',
                format: 'int64',
              },
              {
                name: 'additionalMetadata',
                in: 'formData',
                description: 'Additional data to pass to server',
                required: false,
                type: 'string',
              },
              {
                name: 'file',
                in: 'formData',
                description: 'file to upload',
                required: false,
                type: 'file',
              },
            ],
            responses: {
              '200': {
                description: 'successful operation',
                schema: {
                  $ref: '#/definitions/ApiResponse',
                },
              },
            },
            security: [
              {
                petstore_auth: ['write:pets', 'read:pets'],
              },
            ],
          },
        },
      },
    })

    expect(result.paths).toStrictEqual({
      '/pet/{petId}/uploadImage': {
        post: {
          tags: ['pet'],
          summary: 'uploads an image',
          description: '',
          operationId: 'uploadFile',
          parameters: [
            {
              schema: { type: 'integer', format: 'int64' },
              name: 'petId',
              in: 'path',
              description: 'ID of pet to update',
              required: true,
            },
          ],
          responses: {
            '200': {
              description: 'successful operation',
              content: {
                'application/json': { schema: { '$ref': '#/definitions/ApiResponse' } },
              },
            },
          },
          security: [{ petstore_auth: ['write:pets', 'read:pets'] }],
          requestBody: {
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  properties: {
                    additionalMetadata: {
                      type: 'string',
                      description: 'Additional data to pass to server',
                    },
                    file: { type: 'string', description: 'file to upload', format: 'binary' },
                  },
                },
              },
            },
          },
        },
      },
    })
  })

  it('leaves out required on a form schema when no formData parameter is required', () => {
    // OpenAPI 3.0 requires a `required` array to have at least one item, so `required: []` makes
    // the upgraded document invalid.
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Form', version: '1' },
      paths: {
        '/optional': {
          post: {
            consumes: ['application/x-www-form-urlencoded'],
            parameters: [{ name: 'nick', in: 'formData', type: 'string' }],
            responses: { '204': { description: 'No Content' } },
          },
        },
        '/mixed': {
          post: {
            consumes: ['application/x-www-form-urlencoded'],
            parameters: [
              { name: 'name', in: 'formData', type: 'string', required: true },
              { name: 'nick', in: 'formData', type: 'string' },
            ],
            responses: { '204': { description: 'No Content' } },
          },
        },
      },
    })

    expect(result.paths?.['/optional']?.post?.requestBody).toStrictEqual({
      content: {
        'application/x-www-form-urlencoded': {
          schema: { type: 'object', properties: { nick: { type: 'string' } } },
        },
      },
    })
    expect(result.paths?.['/mixed']?.post?.requestBody).toStrictEqual({
      content: {
        'application/x-www-form-urlencoded': {
          schema: {
            type: 'object',
            properties: { name: { type: 'string' }, nick: { type: 'string' } },
            required: ['name'],
          },
        },
      },
    })
  })

  it('uses global consumes for requestBody', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json', 'application/xml'],
      paths: {
        '/planets': {
          get: {
            description: 'Returns all planets from the system that the user has access to',
            consumes: ['application/json', 'application/xml'],
            parameters: [
              {
                in: 'body',
                name: 'body',
                description: 'Planet object that needs to be added to the store',
                required: true,
                schema: {
                  $ref: '#/definitions/Planet',
                },
              },
            ],
          },
        },
      },
    })

    expect(result.paths).toStrictEqual({
      '/planets': {
        get: {
          description: 'Returns all planets from the system that the user has access to',
          requestBody: {
            description: 'Planet object that needs to be added to the store',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/definitions/Planet',
                },
              },
              'application/xml': {
                schema: {
                  $ref: '#/definitions/Planet',
                },
              },
            },
            required: true,
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get?.produces).toBeUndefined()
  })

  it('migrates formData', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/planets': {
          get: {
            description: 'Returns all planets from the system that the user has access to',
            parameters: [
              {
                name: 'additionalMetadata',
                in: 'formData',
                description: 'Additional data to pass to server',
                required: true,
                type: 'string',
              },
            ],
          },
        },
      },
    })

    expect(result.paths).toStrictEqual({
      '/planets': {
        get: {
          description: 'Returns all planets from the system that the user has access to',
          requestBody: {
            content: {
              'multipart/form-data': {
                schema: {
                  required: ['additionalMetadata'],
                  properties: {
                    additionalMetadata: {
                      description: 'Additional data to pass to server',
                      type: 'string',
                    },
                  },
                  type: 'object',
                },
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get?.produces).toBeUndefined()
  })

  it('does not add an undefined description to a formData property without one', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/planets': {
          get: {
            parameters: [
              {
                name: 'name',
                in: 'formData',
                required: true,
                type: 'string',
              },
            ],
          },
        },
      },
    })

    // A strict comparison fails if the property carries an explicit `description: undefined`.
    expect(result.paths?.['/planets']?.get?.requestBody).toStrictEqual({
      content: {
        'multipart/form-data': {
          schema: {
            type: 'object',
            required: ['name'],
            properties: {
              name: {
                type: 'string',
              },
            },
          },
        },
      },
    })
  })

  it('migrates formData with an array type', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/submit': {
          post: {
            consumes: ['application/x-www-form-urlencoded', 'multipart/form-data'],
            parameters: [
              {
                name: 'tags',
                in: 'formData',
                description: 'Tags to attach',
                required: true,
                type: 'array',
                items: {
                  type: 'string',
                },
                collectionFormat: 'csv',
              },
            ],
          },
        },
      },
    })

    expect(result.paths).toStrictEqual({
      '/submit': {
        post: {
          requestBody: {
            content: {
              'application/x-www-form-urlencoded': {
                schema: {
                  required: ['tags'],
                  properties: {
                    tags: {
                      type: 'array',
                      description: 'Tags to attach',
                      items: {
                        type: 'string',
                      },
                    },
                  },
                  type: 'object',
                },
                encoding: {
                  tags: { style: 'form', explode: false },
                },
              },
              'multipart/form-data': {
                schema: {
                  required: ['tags'],
                  properties: {
                    tags: {
                      type: 'array',
                      description: 'Tags to attach',
                      items: {
                        type: 'string',
                      },
                    },
                  },
                  type: 'object',
                },
                encoding: {
                  tags: { style: 'form', explode: false },
                },
              },
            },
          },
        },
      },
    })
  })

  it('uses the csv default for a formData array without a collectionFormat', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/submit': {
          post: {
            consumes: ['application/x-www-form-urlencoded'],
            parameters: [
              {
                name: 'tags',
                in: 'formData',
                type: 'array',
                items: {
                  type: 'string',
                },
              },
            ],
          },
        },
      },
    })

    // Without an encoding, OpenAPI 3.0 form bodies explode arrays (`tags=a&tags=b`).
    expect(result.paths?.['/submit']?.post?.requestBody).toStrictEqual({
      content: {
        'application/x-www-form-urlencoded': {
          schema: {
            type: 'object',
            properties: {
              tags: {
                type: 'array',
                items: {
                  type: 'string',
                },
              },
            },
          },
          encoding: {
            tags: { style: 'form', explode: false },
          },
        },
      },
    })
  })

  it('does not add an encoding for a multipart array without a collectionFormat', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/upload': {
          post: {
            consumes: ['multipart/form-data', 'application/x-www-form-urlencoded'],
            parameters: [
              {
                name: 'files',
                in: 'formData',
                type: 'array',
                items: {
                  type: 'string',
                },
              },
            ],
          },
        },
      },
    })

    const content = result.paths?.['/upload']?.post?.requestBody
    // Multipart arrays keep the default of one part per item, only the urlencoded body gets the csv default.
    expect(content).toStrictEqual({
      content: {
        'multipart/form-data': {
          schema: {
            type: 'object',
            properties: {
              files: {
                type: 'array',
                items: {
                  type: 'string',
                },
              },
            },
          },
        },
        'application/x-www-form-urlencoded': {
          schema: {
            type: 'object',
            properties: {
              files: {
                type: 'array',
                items: {
                  type: 'string',
                },
              },
            },
          },
          encoding: {
            files: { style: 'form', explode: false },
          },
        },
      },
    })
  })

  it('maps a multi collectionFormat to an exploded form encoding without leaking into the schema', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/submit': {
          post: {
            consumes: ['multipart/form-data'],
            parameters: [
              {
                name: 'tags',
                in: 'formData',
                required: false,
                type: 'array',
                items: {
                  type: 'string',
                },
                collectionFormat: 'multi',
              },
            ],
          },
        },
      },
    })

    // The strict comparison proves both the exploded encoding and that `collectionFormat` did not
    // leak onto the property schema.
    expect(result.paths?.['/submit']?.post?.requestBody).toStrictEqual({
      content: {
        'multipart/form-data': {
          schema: {
            type: 'object',
            properties: {
              tags: {
                type: 'array',
                items: {
                  type: 'string',
                },
              },
            },
          },
          encoding: {
            tags: { style: 'form', explode: true },
          },
        },
      },
    })
  })

  it('upgrades securityDefinitions from Swagger 2.0 to OpenAPI 3.0', () => {
    const input = {
      swagger: '2.0',
      securityDefinitions: {
        api_key: {
          type: 'apiKey',
          name: 'api_key',
          in: 'header',
        },
        petstore_auth: {
          type: 'oauth2',
          authorizationUrl: 'https://petstore.swagger.io/oauth/authorize',
          flow: 'implicit',
          scopes: {
            'read:pets': 'read your pets',
            'write:pets': 'modify pets in your account',
          },
        },
        petstore_application: {
          type: 'oauth2',
          flow: 'application',
          tokenUrl: 'https://petstore.swagger.io/oauth/token',
          scopes: {
            'read:pets': 'read your pets',
            'write:pets': 'modify pets in your account',
          },
        },
        petstore_access_code: {
          type: 'oauth2',
          flow: 'accessCode',
          authorizationUrl: 'https://petstore.swagger.io/oauth/authorize',
          tokenUrl: 'https://petstore.swagger.io/oauth/token',
          scopes: {
            'read:pets': 'read your pets',
            'write:pets': 'modify pets in your account',
          },
        },
      },
      paths: {
        '/pets': {
          get: {
            summary: 'List all pets',
            security: [
              {
                petstore_auth: ['read:pets'],
              },
            ],
          },
        },
      },
    }

    const result: OpenAPIV3.Document = upgradeFromTwoToThree(input)

    expect(result.components?.securitySchemes).toStrictEqual({
      api_key: {
        type: 'apiKey',
        name: 'api_key',
        in: 'header',
      },
      petstore_auth: {
        type: 'oauth2',
        flows: {
          implicit: {
            authorizationUrl: 'https://petstore.swagger.io/oauth/authorize',
            scopes: {
              'read:pets': 'read your pets',
              'write:pets': 'modify pets in your account',
            },
          },
        },
      },
      petstore_application: {
        type: 'oauth2',
        flows: {
          clientCredentials: {
            tokenUrl: 'https://petstore.swagger.io/oauth/token',
            scopes: {
              'read:pets': 'read your pets',
              'write:pets': 'modify pets in your account',
            },
          },
        },
      },
      petstore_access_code: {
        type: 'oauth2',
        flows: {
          authorizationCode: {
            authorizationUrl: 'https://petstore.swagger.io/oauth/authorize',
            tokenUrl: 'https://petstore.swagger.io/oauth/token',
            scopes: {
              'read:pets': 'read your pets',
              'write:pets': 'modify pets in your account',
            },
          },
        },
      },
    })

    expect(result.securityDefinitions).toBeUndefined()

    // Check if the security attribute in the operation is upgraded
    expect(result.paths?.['/pets']?.get?.security).toStrictEqual([
      {
        petstore_auth: ['read:pets'],
      },
    ])
  })

  it('transforms parameter schemas', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json', 'application/xml'],
      paths: {
        '/planets': {
          get: {
            description: 'Returns all planets from the system that the user has access to',
            consumes: ['application/json', 'application/xml'],
            parameters: [
              {
                in: 'header',
                name: 'x-custom-header',
                required: true,
                type: 'string',
                format: 'date-time',
                allowEmptyValue: true,
              },
              {
                in: 'query',
                name: 'size',
                required: false,
                type: 'integer',
                multipleOf: 2,
                minimum: 1,
                maximum: 100,
              },
            ],
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get?.parameters).toHaveLength(2)
    expect(result.paths?.['/planets']?.get?.parameters?.[0]).toStrictEqual({
      in: 'header',
      name: 'x-custom-header',
      required: true,
      allowEmptyValue: true,
      schema: {
        type: 'string',
        format: 'date-time',
      },
    })
    expect(result.paths?.['/planets']?.get?.parameters?.[1]).toStrictEqual({
      in: 'query',
      name: 'size',
      required: false,
      schema: {
        type: 'integer',
        multipleOf: 2,
        minimum: 1,
        maximum: 100,
      },
    })
  })

  describe('parameter defaults', () => {
    it('preserves default on operation-level (inline) parameters', () => {
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        info: { title: 'API', version: '1.0' },
        paths: {
          '/example': {
            get: {
              parameters: [
                {
                  in: 'header',
                  name: 'Authorization',
                  type: 'string',
                  required: true,
                  default: 'Token token=LOCATION_KEY_GOES_HERE, btoken=BUSINESS_KEY_GOES_HERE',
                  description: 'API key and business key as Authorization header.',
                },
                {
                  in: 'header',
                  name: 'Accept-Language',
                  type: 'string',
                  description: 'Short code for locale variant (e.g., fr-ca, es-ES).',
                  default: 'en',
                },
              ],
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      })

      const params = result.paths?.['/example']?.get?.parameters
      expect(params).toHaveLength(2)

      const authParam = params?.[0] as OpenAPIV3.ParameterObject
      expect(authParam.name).toBe('Authorization')
      expect(authParam.schema?.default).toBe('Token token=LOCATION_KEY_GOES_HERE, btoken=BUSINESS_KEY_GOES_HERE')

      const acceptLangParam = params?.[1] as OpenAPIV3.ParameterObject
      expect(acceptLangParam.name).toBe('Accept-Language')
      expect(acceptLangParam.schema?.default).toBe('en')
    })

    it('preserves default on globally defined parameters', () => {
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        info: { title: 'API', version: '1.0' },
        parameters: {
          Authorization: {
            name: 'Authorization',
            in: 'header',
            required: true,
            type: 'string',
            description: 'API key and business key (UUID) as the Authorization header.',
            default: 'Token token=LOCATION_KEY_GOES_HERE, btoken=BUSINESS_KEY_GOES_HERE',
          },
          'Content-Type': {
            name: 'Content-Type',
            in: 'header',
            required: false,
            type: 'string',
            description: 'Set to application/json',
            default: 'application/json',
          },
        },
        paths: {
          '/planets/{planetId}': {
            parameters: [{ $ref: '#/parameters/Authorization' }, { $ref: '#/parameters/Content-Type' }],
            get: {
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      })

      expect(result.components?.parameters).toMatchObject({
        Authorization: {
          name: 'Authorization',
          in: 'header',
          required: true,
          schema: {
            type: 'string',
            default: 'Token token=LOCATION_KEY_GOES_HERE, btoken=BUSINESS_KEY_GOES_HERE',
          },
        },
        'Content-Type': {
          name: 'Content-Type',
          in: 'header',
          required: false,
          schema: {
            type: 'string',
            default: 'application/json',
          },
        },
      })
    })

    it('preserves default on query parameters', () => {
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        info: { title: 'API', version: '1.0' },
        paths: {
          '/users': {
            get: {
              parameters: [
                {
                  in: 'query',
                  name: 'email',
                  type: 'string',
                  required: false,
                  default: 'test@example.com',
                  description: 'Filter by email address.',
                },
                {
                  in: 'query',
                  name: 'phone',
                  type: 'string',
                  required: false,
                  default: '1111111111',
                  description: 'Filter by phone number.',
                },
              ],
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      })

      const params = result.paths?.['/users']?.get?.parameters
      expect(params).toHaveLength(2)

      const emailParam = params?.[0] as OpenAPIV3.ParameterObject
      expect(emailParam.name).toBe('email')
      expect(emailParam.in).toBe('query')
      expect(emailParam.schema?.default).toBe('test@example.com')

      const phoneParam = params?.[1] as OpenAPIV3.ParameterObject
      expect(phoneParam.name).toBe('phone')
      expect(phoneParam.in).toBe('query')
      expect(phoneParam.schema?.default).toBe('1111111111')
    })
  })

  it('transforms basic security scheme', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {},
      securityDefinitions: {
        basic_auth: {
          type: 'basic',
          name: 'basic_auth',
          in: 'header',
        },
      },
    })

    // @ts-expect-error it's fine
    expect(result.components?.securitySchemes.basic_auth).toStrictEqual({
      type: 'http',
      scheme: 'basic',
    })
  })

  it('transforms file type', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['image/png'],
      paths: {
        '/planets': {
          post: {
            description: 'Creates planet.',
            consumes: ['image/png'],
            parameters: [
              {
                in: 'body',
                required: true,
                schema: {
                  type: 'file',
                },
              },
            ],
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.post?.requestBody).toStrictEqual({
      required: true,
      content: {
        'image/png': {
          schema: {
            type: 'string',
            format: 'binary',
          },
        },
      },
    })
  })

  it('keeps type: file inside example data untouched', () => {
    const entry = { name: 'report.pdf', type: 'file' }
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Files', version: '1.0' },
      paths: {
        '/entries': {
          get: {
            produces: ['application/json'],
            parameters: [{ in: 'query', name: 'filter', type: 'string', 'x-example': { 'application/json': entry } }],
            responses: {
              '200': {
                description: 'Directory listing',
                schema: { type: 'array', items: { $ref: '#/definitions/Entry' } },
                examples: { 'application/json': [entry] },
              },
            },
          },
        },
      },
      definitions: {
        Entry: {
          type: 'object',
          example: entry,
          default: entry,
          enum: [entry],
          properties: { name: { type: 'string' }, type: { type: 'string', enum: ['file', 'dir'] } },
        },
      },
    })

    const operation = result.paths?.['/entries']?.get

    expect(operation?.responses?.['200']).toStrictEqual({
      description: 'Directory listing',
      content: {
        'application/json': {
          schema: { type: 'array', items: { $ref: '#/components/schemas/Entry' } },
          example: [entry],
        },
      },
    })
    expect(operation?.parameters).toStrictEqual([
      { in: 'query', name: 'filter', schema: { type: 'string' }, examples: { 'application/json': { value: entry } } },
    ])
    expect(result.components?.schemas?.Entry).toStrictEqual({
      type: 'object',
      example: entry,
      default: entry,
      enum: [entry],
      properties: { name: { type: 'string' }, type: { type: 'string', enum: ['file', 'dir'] } },
    })
  })

  it('still transforms type: file schemas named like data keywords', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Files', version: '1.0' },
      paths: {
        '/download': {
          get: {
            produces: ['application/octet-stream'],
            responses: { default: { description: 'File', schema: { type: 'file' } } },
          },
        },
      },
      definitions: {
        Upload: { type: 'object', properties: { example: { type: 'file' } } },
      },
    })

    expect(result.paths?.['/download']?.get?.responses?.default).toStrictEqual({
      description: 'File',
      content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } },
    })
    expect(result.components?.schemas?.Upload).toStrictEqual({
      type: 'object',
      properties: { example: { type: 'string', format: 'binary' } },
    })
  })

  it.each(['example', 'default', 'const', 'enum', 'x-example'])('converts reusable file responses named %s', (name) => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Files', version: '1' },
      paths: { '/download': { get: { responses: { '200': { $ref: `#/responses/${name}` } } } } },
      responses: { [name]: { description: 'File', schema: { type: 'file' } } },
    })

    expect(result.components?.responses?.[name]).toStrictEqual({
      description: 'File',
      content: { 'application/json': { schema: { type: 'string', format: 'binary' } } },
    })
    expect(result.paths?.['/download']?.get?.responses?.['200']).toStrictEqual({
      $ref: `#/components/responses/${name}`,
    })
  })

  it.each(['example', 'default', 'const', 'enum', 'x-example'])(
    'converts reusable file parameters named %s',
    (name) => {
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        info: { title: 'Files', version: '1' },
        consumes: ['multipart/form-data'],
        paths: {
          '/upload': {
            post: { parameters: [{ $ref: `#/parameters/${name}` }], responses: { '200': { description: 'OK' } } },
          },
        },
        parameters: { [name]: { in: 'formData', name: 'file', type: 'file' } },
      })

      expect(result.components?.requestBodies?.[name]).toStrictEqual({
        content: {
          'multipart/form-data': {
            schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
          },
        },
      })
    },
  )

  it.each(['properties', 'patternProperties', '$defs', 'definitions'])(
    'preserves example and default data on a schema property named %s',
    (name) => {
      const entry = { type: 'file' }
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        info: { title: 'Files', version: '1' },
        paths: {},
        definitions: {
          Entry: {
            type: 'object',
            properties: { [name]: { type: 'object', example: entry, default: entry } },
          },
        },
      })

      expect(result.components?.schemas?.Entry).toStrictEqual({
        type: 'object',
        properties: { [name]: { type: 'object', example: entry, default: entry } },
      })
    },
  )

  it.each(['filter', 'properties', 'patternProperties', '$defs', 'definitions'])(
    'preserves x-example data on a reusable body parameter named %s',
    (name) => {
      const entry = { type: 'file' }
      const schema = { type: 'object', properties: { type: { type: 'string' } } }
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        info: { title: 'Files', version: '1' },
        paths: {},
        parameters: {
          [name]: { in: 'body', name: 'filter', schema, 'x-example': { 'application/json': entry } },
        },
      })

      expect(result.components?.requestBodies?.[name]).toStrictEqual({
        content: { 'application/json': { schema, example: entry } },
      })
    },
  )

  it('preserves example data on a reusable response named headers', () => {
    const example = { type: 'file' }
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Responses', version: '1' },
      paths: {},
      responses: {
        headers: {
          description: 'File metadata',
          schema: { type: 'object', properties: { type: { type: 'string' } } },
          examples: { 'application/json': example },
        },
      },
    })

    expect(result.components?.responses?.headers).toStrictEqual({
      description: 'File metadata',
      content: {
        'application/json': {
          schema: { type: 'object', properties: { type: { type: 'string' } } },
          example,
        },
      },
    })
  })

  it('transform response headers', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json'],
      paths: {
        '/planets': {
          get: {
            description: 'Get all planets from the system that the user has access to.',
            consumes: ['application/json'],
            responses: {
              '200': {
                description: 'A list of planets.',
                headers: {
                  next: {
                    description: 'link to next page',
                    type: 'string',
                    maxLength: 100,
                  },
                },
                schema: {
                  type: 'array',
                  items: {
                    $ref: '#/definitions/planet',
                  },
                },
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get?.responses?.['200']).toStrictEqual({
      description: 'A list of planets.',
      content: {
        'application/json': {
          schema: {
            type: 'array',
            items: {
              $ref: '#/definitions/planet',
            },
          },
        },
      },
      headers: {
        next: {
          description: 'link to next page',
          schema: {
            type: 'string',
            maxLength: 100,
          },
        },
      },
    })
  })

  it('transform query parameter collectionFormat to new serialization keywords', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json'],
      paths: {
        '/planets': {
          get: {
            description: 'Get all planets from the system that the user has access to.',
            consumes: ['application/json'],
            parameters: [
              {
                name: 'tags',
                in: 'query',
                type: 'array',
                collectionFormat: 'pipes',
                items: {
                  type: 'string',
                },
              },
              {
                name: 'queryParam',
                in: 'query',
                type: 'array',
                collectionFormat: 'multi',
                items: {
                  type: 'string',
                },
              },
            ],
            responses: {
              '200': {
                description: 'A list of planets.',
                headers: {
                  next: {
                    description: 'link to next page',
                    type: 'string',
                    maxLength: 100,
                  },
                },
                schema: {
                  type: 'array',
                  items: {
                    $ref: '#/definitions/planet',
                  },
                },
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get?.parameters).toStrictEqual([
      {
        name: 'tags',
        in: 'query',
        style: 'pipeDelimited',
        explode: false,
        schema: {
          type: 'array',
          items: {
            type: 'string',
          },
        },
      },
      {
        name: 'queryParam',
        in: 'query',
        style: 'form',
        explode: true,
        schema: {
          type: 'array',
          items: {
            type: 'string',
          },
        },
      },
    ])
  })

  it('transform path parameter collectionFormat to new serialization keywords', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json'],
      paths: {
        '/planets/{id}': {
          get: {
            description: 'Get all planets from the system that the user has access to.',
            consumes: ['application/json'],
            parameters: [
              {
                name: 'id',
                in: 'path',
                type: 'array',
                items: {
                  type: 'string',
                },
              },
            ],
            responses: {
              '200': {
                description: 'A list of planets.',
                headers: {
                  next: {
                    description: 'link to next page',
                    type: 'string',
                    maxLength: 100,
                  },
                },
                schema: {
                  type: 'array',
                  items: {
                    $ref: '#/definitions/planet',
                  },
                },
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/planets/{id}']?.get?.parameters).toStrictEqual([
      {
        name: 'id',
        in: 'path',
        style: 'simple',
        explode: false,
        schema: {
          type: 'array',
          items: {
            type: 'string',
          },
        },
      },
    ])
  })

  it('keeps the order of response headers', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/planets': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                headers: {
                  'X-Rate-Limit': { type: 'integer' },
                  'X-Rate-Limit-Remaining': { type: 'integer' },
                  'X-Rate-Limit-Reset': { type: 'string' },
                },
              },
            },
          },
        },
      },
    })

    const response = result.paths?.['/planets']?.get?.responses?.['200'] as OpenAPIV3.ResponseObject

    expect(Object.keys(response.headers ?? {})).toStrictEqual([
      'X-Rate-Limit',
      'X-Rate-Limit-Remaining',
      'X-Rate-Limit-Reset',
    ])
  })

  it('transform header parameter collectionFormat to new serialization keywords', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json'],
      paths: {
        '/planets': {
          get: {
            description: 'Get all planets from the system that the user has access to.',
            consumes: ['application/json'],
            parameters: [
              {
                name: 'myHeader',
                in: 'header',
                type: 'array',
                collectionFormat: 'pipes',
                items: {
                  type: 'string',
                },
              },
            ],
            responses: {
              '200': {
                description: 'A list of planets.',
                headers: {
                  next: {
                    description: 'link to next page',
                    type: 'string',
                    maxLength: 100,
                  },
                },
                schema: {
                  type: 'array',
                  items: {
                    $ref: '#/definitions/planet',
                  },
                },
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get?.parameters).toStrictEqual([
      {
        name: 'myHeader',
        in: 'header',
        schema: {
          type: 'array',
          items: {
            type: 'string',
          },
        },
      },
    ])
  })

  it('removes collectionFormat from response headers', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/planets': {
          get: {
            responses: {
              '200': {
                description: 'A list of planets.',
                headers: {
                  'X-Planet-Ids': {
                    type: 'array',
                    collectionFormat: 'csv',
                    items: {
                      type: 'integer',
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get?.responses?.['200']).toStrictEqual({
      description: 'A list of planets.',
      headers: {
        'X-Planet-Ids': {
          schema: {
            type: 'array',
            items: {
              type: 'integer',
            },
          },
        },
      },
    })
  })

  it('removes collectionFormat from nested items', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      paths: {
        '/planets': {
          get: {
            parameters: [
              {
                name: 'coordinates',
                in: 'query',
                type: 'array',
                collectionFormat: 'pipes',
                items: {
                  type: 'array',
                  collectionFormat: 'csv',
                  items: {
                    type: 'number',
                  },
                },
              },
            ],
            responses: {
              '200': {
                description: 'A list of planets.',
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/planets']?.get?.parameters).toStrictEqual([
      {
        name: 'coordinates',
        in: 'query',
        style: 'pipeDelimited',
        explode: false,
        schema: {
          type: 'array',
          items: {
            type: 'array',
            items: {
              type: 'number',
            },
          },
        },
      },
    ])
  })

  it('upgrades parameters defined globally and path wide - without body and formData', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json'],
      parameters: {
        globalHeader: {
          description: 'a global defined header',
          in: 'header',
          name: 'global header',
          required: false,
          type: 'string',
        },
      },
      paths: {
        '/planets/{planetId}': {
          parameters: [
            {
              description: 'planet id',
              in: 'path',
              name: 'planetId',
              required: true,
              type: 'number',
            },
          ],
        },
      },
    })

    expect(result.paths?.['/planets/{planetId}']?.parameters).toStrictEqual([
      {
        description: 'planet id',
        in: 'path',
        name: 'planetId',
        required: true,
        schema: {
          type: 'number',
        },
      },
    ])

    expect(result.components?.parameters).toMatchObject({
      globalHeader: {
        description: 'a global defined header',
        in: 'header',
        name: 'global header',
        required: false,
        schema: {
          type: 'string',
        },
      },
    })
  })

  it('upgrades parameters defined globally and path wide - body and formData', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      produces: ['application/json'],
      consumes: ['application/xml'],
      parameters: {
        planetBody: {
          in: 'body',
          name: 'planet body',
          required: true,
          schema: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
              },
            },
          },
        },
      },
      paths: {
        '/planets/{planetId}': {
          parameters: [
            {
              description: 'planet name',
              in: 'formData',
              name: 'name',
              required: true,
              type: 'string',
            },
            {
              description: 'planet size',
              in: 'formData',
              name: 'size',
              required: false,
              type: 'number',
            },
          ],
          post: {
            responses: {
              '201': {
                description: 'The planet just created.',
              },
            },
          },
        },
      },
    })

    expect(result.paths?.['/planets/{planetId}']?.post?.requestBody).toStrictEqual({
      content: {
        'multipart/form-data': {
          schema: {
            type: 'object',
            required: ['name'],
            properties: {
              name: {
                description: 'planet name',
                type: 'string',
              },
              size: {
                type: 'number',
                description: 'planet size',
              },
            },
          },
        },
      },
    })

    expect(result.components?.requestBodies).toStrictEqual({
      planetBody: {
        required: true,
        content: {
          'application/xml': {
            schema: {
              type: 'object',
              properties: {
                name: {
                  type: 'string',
                },
              },
            },
          },
        },
      },
    })
  })

  it.each([
    { reference: false, parametersFirst: false },
    { reference: false, parametersFirst: true },
    { reference: true, parametersFirst: false },
    { reference: true, parametersFirst: true },
  ])('inherits path bodies independently of property order: %j', ({ reference, parametersFirst }) => {
    const body = { name: 'body', in: 'body', required: true, schema: { type: 'string' } }
    const parameters = [
      reference ? { $ref: '#/parameters/Body' } : body,
      { name: 'limit', in: 'query', type: 'integer' },
    ]
    const responses = { '200': { description: 'ok' } }
    const operations = { post: { responses }, put: { responses }, 'x-metadata': { label: 'Pets' } }
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Pets', version: '1' },
      consumes: ['application/json'],
      parameters: { Body: body },
      paths: {
        '/pets': parametersFirst ? { parameters, ...operations } : { ...operations, parameters },
      },
    })
    const requestBody = reference
      ? { $ref: '#/components/requestBodies/Body' }
      : { required: true, content: { 'application/json': { schema: { type: 'string' } } } }

    expect(result.paths?.['/pets']).toStrictEqual({
      parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer' } }],
      post: { responses, requestBody },
      put: { responses, requestBody },
      'x-metadata': { label: 'Pets' },
    })
  })

  it.each([false, true])('applies operation media types without changing shared bodies, inherited: %s', (inherited) => {
    const body = {
      name: 'body',
      in: 'body',
      description: 'A pet',
      required: true,
      schema: { type: 'string' },
      'x-examples': {
        'application/json': { default: { value: 'cat' } },
        'application/xml': { default: { value: '<pet>cat</pet>' } },
      },
    }
    const parameters = [{ $ref: '#/parameters/Body' }]
    const responses = { '200': { description: 'ok' } }
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Pets', version: '1' },
      consumes: ['application/json'],
      parameters: { Body: body },
      paths: {
        '/pets': {
          post: { consumes: ['application/xml'], ...(inherited ? {} : { parameters }), responses },
          put: { ...(inherited ? {} : { parameters }), responses },
          ...(inherited ? { parameters } : {}),
        },
      },
    })

    expect(result.paths?.['/pets']?.post).toStrictEqual({
      responses,
      requestBody: {
        description: 'A pet',
        required: true,
        content: {
          'application/xml': {
            schema: { type: 'string' },
            examples: { default: { value: '<pet>cat</pet>' } },
          },
        },
      },
    })
    expect(result.paths?.['/pets']?.put).toStrictEqual({
      responses,
      requestBody: { $ref: '#/components/requestBodies/Body' },
    })
    expect(result.components?.requestBodies?.Body).toStrictEqual({
      description: 'A pet',
      required: true,
      content: {
        'application/json': { schema: { type: 'string' }, examples: { default: { value: 'cat' } } },
      },
    })
  })

  it.each(['50%', '%ZZ', '%E0%A4%A', 'space%20name', 'slash~1tilde~0'])(
    'migrates shared body references containing %s without throwing',
    (segment) => {
      const name = segment === 'space%20name' ? 'space name' : segment === 'slash~1tilde~0' ? 'slash/tilde~' : segment
      const responses = { '200': { description: 'ok' } }
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        info: { title: 'Pets', version: '1' },
        parameters: { [name]: { name: 'body', in: 'body', schema: { type: 'string' } } },
        paths: { '/pets': { post: { parameters: [{ $ref: `#/parameters/${segment}` }], responses } } },
      })

      expect(result.paths?.['/pets']?.post).toStrictEqual({
        responses,
        requestBody: { $ref: `#/components/requestBodies/${segment}` },
      })
      expect(result.components?.requestBodies?.[name]).toStrictEqual({
        content: { 'application/json': { schema: { type: 'string' } } },
      })
    },
  )

  it.each(['body', 'formData'] as const)(
    'follows shared %s aliases and preserves cyclic or unresolved references',
    (location) => {
      const responses = { '200': { description: 'ok' } }
      const mediaType = location === 'body' ? 'application/json' : 'multipart/form-data'
      const overrideMediaType = location === 'body' ? 'application/xml' : 'application/x-www-form-urlencoded'
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        info: { title: 'Pets', version: '1' },
        consumes: [mediaType],
        parameters: {
          A: { $ref: '#/parameters/B' },
          B: { $ref: '#/parameters/50%' },
          '50%':
            location === 'body'
              ? { name: 'body', in: 'body', schema: { type: 'string' } }
              : { name: 'caption', in: 'formData', type: 'string' },
          CycleA: { $ref: '#/parameters/CycleB' },
          CycleB: { $ref: '#/parameters/CycleA' },
          Missing: { $ref: '#/parameters/Absent' },
          External: { $ref: 'other.yaml#/parameters/Body' },
        },
        paths: {
          '/pets': {
            parameters: [{ $ref: '#/parameters/A' }],
            post: { responses },
            put: { consumes: [overrideMediaType], responses },
          },
        },
      })
      const schema =
        location === 'body' ? { type: 'string' } : { type: 'object', properties: { caption: { type: 'string' } } }
      expect(result.paths?.['/pets']).toStrictEqual({
        post: { responses, requestBody: { $ref: '#/components/requestBodies/A' } },
        put: { responses, requestBody: { content: { [overrideMediaType]: { schema } } } },
      })
      expect(result.components?.requestBodies).toStrictEqual({
        A: { $ref: '#/components/requestBodies/B' },
        B: { $ref: '#/components/requestBodies/50%' },
        '50%': { content: { [mediaType]: { schema } } },
      })
      expect(result.components?.parameters).toStrictEqual({
        CycleA: { $ref: '#/components/parameters/CycleB' },
        CycleB: { $ref: '#/components/parameters/CycleA' },
        Missing: { $ref: '#/components/parameters/Absent' },
        External: { $ref: 'other.yaml#/parameters/Body' },
      })
    },
  )

  it.each([
    { inheritedLocation: 'body', operationLocation: 'body' },
    { inheritedLocation: 'body', operationLocation: 'formData' },
    { inheritedLocation: 'formData', operationLocation: 'body' },
  ])(
    'gives the operation payload precedence over conflicting inheritance: %j',
    ({ inheritedLocation, operationLocation }) => {
      const responses = { '200': { description: 'ok' } }
      const mediaType = operationLocation === 'body' ? 'application/json' : 'multipart/form-data'
      const inherited =
        inheritedLocation === 'body'
          ? { name: 'body', in: 'body', schema: { type: 'string' } }
          : { name: 'caption', in: 'formData', type: 'string' }
      const operation =
        operationLocation === 'body'
          ? { name: 'payload', in: 'body', schema: { type: 'integer' } }
          : { name: 'count', in: 'formData', type: 'integer' }
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        info: { title: 'Pets', version: '1' },
        consumes: [mediaType],
        parameters: { Inherited: inherited, Operation: operation },
        paths: {
          '/pets': {
            parameters: [{ $ref: '#/parameters/Inherited' }],
            post: { parameters: [operation], responses },
            put: { parameters: [{ $ref: '#/parameters/Operation' }], responses },
          },
        },
      })
      const schema =
        operationLocation === 'body'
          ? { type: 'integer' }
          : { type: 'object', properties: { count: { type: 'integer' } } }
      expect(result.paths?.['/pets']).toStrictEqual({
        post: { responses, requestBody: { content: { [mediaType]: { schema } } } },
        put: { responses, requestBody: { $ref: '#/components/requestBodies/Operation' } },
      })
    },
  )

  it('reuses shared bodies with reordered or repeated operation media types', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Pets', version: '1' },
      consumes: ['application/json', 'application/xml'],
      parameters: { Body: { name: 'body', in: 'body', schema: { type: 'string' } } },
      paths: {
        '/pets': {
          post: {
            consumes: ['application/xml', 'application/json', 'application/xml'],
            parameters: [{ $ref: '#/parameters/Body' }],
            responses: { '200': { description: 'ok' } },
          },
        },
      },
    })
    expect(result.paths?.['/pets']?.post?.requestBody).toStrictEqual({ $ref: '#/components/requestBodies/Body' })
  })

  it.each([false, true])('lets an operation override an inherited body, referenced override: %s', (reference) => {
    const responses = { '200': { description: 'ok' } }
    const override = { name: 'body', in: 'body', required: false, schema: { type: 'integer' } }
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Pets', version: '1' },
      parameters: {
        Body: { name: 'body', in: 'body', required: true, schema: { type: 'string' } },
        Override: override,
      },
      paths: {
        '/pets': {
          post: { parameters: [reference ? { $ref: '#/parameters/Override' } : override], responses },
          put: { responses },
          parameters: [{ $ref: '#/parameters/Body' }],
        },
      },
    })

    expect(result.paths?.['/pets']?.post).toStrictEqual({
      responses,
      requestBody: reference
        ? { $ref: '#/components/requestBodies/Override' }
        : { required: false, content: { 'application/json': { schema: { type: 'integer' } } } },
    })
    expect(result.paths?.['/pets']?.put).toStrictEqual({
      responses,
      requestBody: { $ref: '#/components/requestBodies/Body' },
    })
  })

  it.each(['example', 'default', 'enum'] as const)(
    'preserves literal parameter references inside schema %s data',
    (keyword) => {
      const value = { $ref: '#/parameters/50%', nested: { $ref: '#/parameters/Body' } }
      const schema = { type: 'object', [keyword]: keyword === 'enum' ? [value] : value }
      const result: OpenAPIV3.Document = upgradeFromTwoToThree({
        swagger: '2.0',
        info: { title: 'Pets', version: '1' },
        parameters: { Body: { name: 'body', in: 'body', schema: { $ref: '#/definitions/Pet' } } },
        definitions: { Pet: schema },
        paths: {
          '/pets': {
            post: {
              parameters: [{ $ref: '#/parameters/Body' }],
              responses: { '200': { description: 'ok' } },
            },
          },
        },
      })

      expect(result.components?.schemas?.Pet).toStrictEqual(schema)
      expect(result.paths?.['/pets']?.post).toStrictEqual({
        requestBody: { $ref: '#/components/requestBodies/Body' },
        responses: { '200': { description: 'ok' } },
      })
    },
  )

  it('leaves unresolved and external parameter references in parameters', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Pets', version: '1' },
      parameters: { Body: { name: 'body', in: 'body', schema: { type: 'string' } } },
      paths: {
        '/pets': {
          post: {
            parameters: [{ $ref: '#/parameters/Missing' }, { $ref: 'parameters.yaml#/Body' }],
            responses: { '200': { description: 'ok' } },
          },
        },
      },
    })

    expect(result.paths?.['/pets']?.post).toStrictEqual({
      parameters: [{ $ref: '#/components/parameters/Missing' }, { $ref: 'parameters.yaml#/Body' }],
      responses: { '200': { description: 'ok' } },
    })
  })

  it('reuses a single shared form field and respects operation media types', () => {
    const responses = { '200': { description: 'ok' } }
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Pets', version: '1' },
      consumes: ['multipart/form-data'],
      parameters: { Caption: { name: 'caption', in: 'formData', type: 'string', required: true } },
      paths: {
        '/pets': {
          post: { parameters: [{ $ref: '#/parameters/Caption' }], responses },
          put: {
            consumes: ['application/x-www-form-urlencoded'],
            parameters: [{ $ref: '#/parameters/Caption' }],
            responses,
          },
        },
      },
    })
    const schema = { type: 'object', properties: { caption: { type: 'string' } }, required: ['caption'] }

    expect(result.paths?.['/pets']?.post).toStrictEqual({
      responses,
      requestBody: { $ref: '#/components/requestBodies/Caption' },
    })
    expect(result.paths?.['/pets']?.put).toStrictEqual({
      responses,
      requestBody: { content: { 'application/x-www-form-urlencoded': { schema } } },
    })
    expect(result.components?.requestBodies?.Caption).toStrictEqual({
      content: { 'multipart/form-data': { schema } },
    })
  })

  it('combines referenced and inline form fields with required fields and array encoding', () => {
    const responses = { '200': { description: 'ok' } }
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Pets', version: '1' },
      consumes: ['multipart/form-data'],
      parameters: {
        Photo: { name: 'photo', in: 'formData', type: 'file', required: true, description: 'Pet photo' },
        Tags: { name: 'tags', in: 'formData', type: 'array', items: { type: 'string' }, collectionFormat: 'multi' },
      },
      paths: {
        '/pets': {
          post: {
            parameters: [
              { $ref: '#/parameters/Photo' },
              { $ref: '#/parameters/Tags' },
              { name: 'caption', in: 'formData', type: 'string' },
              { name: 'limit', in: 'query', type: 'integer' },
            ],
            responses,
          },
        },
      },
    })

    expect(result.paths?.['/pets']?.post).toStrictEqual({
      parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer' } }],
      responses,
      requestBody: {
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              properties: {
                photo: { type: 'string', format: 'binary', description: 'Pet photo' },
                tags: { type: 'array', items: { type: 'string' } },
                caption: { type: 'string' },
              },
              required: ['photo'],
            },
            encoding: { tags: { style: 'form', explode: true } },
          },
        },
      },
    })
  })

  it('combines inherited form fields with operation fields and applies overrides by name', () => {
    const responses = { '200': { description: 'ok' } }
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Pets', version: '1' },
      consumes: ['multipart/form-data'],
      parameters: {
        Photo: { name: 'photo', in: 'formData', type: 'file', required: true },
        Caption: { name: 'caption', in: 'formData', type: 'string', required: true },
      },
      paths: {
        '/pets': {
          post: {
            parameters: [
              { name: 'caption', in: 'formData', type: 'integer' },
              { name: 'tags', in: 'formData', type: 'string' },
            ],
            responses,
          },
          put: { responses },
          parameters: [{ $ref: '#/parameters/Photo' }, { $ref: '#/parameters/Caption' }],
        },
      },
    })

    expect(result.paths?.['/pets']).toStrictEqual({
      post: {
        responses,
        requestBody: {
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  photo: { type: 'string', format: 'binary' },
                  caption: { type: 'integer' },
                  tags: { type: 'string' },
                },
                required: ['photo'],
              },
            },
          },
        },
      },
      put: {
        responses,
        requestBody: {
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: { photo: { type: 'string', format: 'binary' }, caption: { type: 'string' } },
                required: ['photo', 'caption'],
              },
            },
          },
        },
      },
    })
  })

  it('upgrades parameters defined globally and correctly update all the references - parameters', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { version: '1.0.0', title: 'Minimal API' },
      paths: {
        '/items/{id}': {
          get: {
            summary: 'Get item',
            parameters: [{ $ref: '#/parameters/ItemId' }],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
      parameters: {
        ItemId: {
          name: 'id',
          in: 'path',
          type: 'string',
          required: true,
        },
      },
    })

    // Update all the $rfs
    expect(result.paths?.['/items/{id}']?.get?.parameters).toMatchObject([
      {
        $ref: '#/components/parameters/ItemId',
      },
    ])

    expect(result.components?.parameters).toEqual({
      ItemId: {
        in: 'path',
        name: 'id',
        required: true,
        schema: {
          type: 'string',
        },
      },
    })
  })

  it('deletes consumes array even if no request body parameter is specified', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { version: '1.0.0', title: 'Minimal API' },
      paths: {
        '/noRequestBody': {
          post: {
            consumes: ['application/json', 'application/x-www-form-urlencoded'],
          },
        },
      },
    })

    expect(result.paths?.['/noRequestBody']?.post?.consumes).toBeUndefined()
  })

  it('migrates parameter reference objects accordingly', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { version: '1.0.0', title: 'Minimal API' },
      parameters: {
        planetId: {
          name: 'planetId',
          in: 'path',
          required: true,
          type: 'string',
        },
      },
      paths: {
        '/planets/{planetId}': {
          get: {
            parameters: [
              {
                $ref: '#/parameters/planetId',
              },
            ],
          },
        },
      },
    })

    expect(result.paths?.['/planets/{planetId}']?.get?.parameters?.[0]).toEqual({
      $ref: '#/components/parameters/planetId',
    })
  })

  it('allows reference objects in global parameters to be stored in components.parameters', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { version: '1.0.0', title: 'API with $ref parameters' },
      parameters: {
        reusableHeader: {
          $ref: '#/someOtherPlace/header',
        },
        normalParam: {
          name: 'id',
          in: 'query',
          type: 'string',
          required: false,
        },
      },
      paths: {
        '/test': {
          get: {
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    expect(result.components?.parameters).toMatchObject({
      reusableHeader: {
        $ref: '#/someOtherPlace/header',
      },
      normalParam: {
        name: 'id',
        in: 'query',
        required: false,
        schema: {
          type: 'string',
        },
      },
    })
  })

  it('validates that body parameters do not reach getParameterLocation', () => {
    const invalidSpec = {
      swagger: '2.0',
      info: { version: '1.0.0', title: 'Invalid API' },
      paths: {
        '/test': {
          post: {
            parameters: [
              {
                name: 'bodyParam',
                in: 'body',
                schema: {
                  type: 'object',
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    }

    // This should not throw because body parameters are filtered before reaching getParameterLocation
    expect(() => upgradeFromTwoToThree(invalidSpec)).not.toThrow()
  })

  it('transforms x-example on parameters to examples with value structure', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-example test', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                in: 'header',
                name: 'Content-Type',
                type: 'string',
                required: true,
                'x-example': {
                  'application/json': {
                    message: 'OK',
                    type: 'success',
                  },
                  'text/plain': 'OK',
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const headerParameter = result.paths?.['/test']?.post?.parameters?.[0] as OpenAPIV3.ParameterObject
    expect(headerParameter.examples).toStrictEqual({
      'application/json': {
        value: {
          message: 'OK',
          type: 'success',
        },
      },
      'text/plain': {
        value: 'OK',
      },
    })
    // x-example should be removed
    expect((headerParameter as Record<string, unknown>)['x-example']).toBeUndefined()
  })

  it('transforms x-examples on body parameters with direct value to examples with default key', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-examples direct value test', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'user',
                in: 'body',
                required: true,
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string' },
                    type: { type: 'string' },
                  },
                },
                'x-examples': {
                  'application/json': {
                    message: 'OK',
                    type: 'success',
                  },
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    expect(requestBody.content?.['application/json']?.examples).toStrictEqual({
      default: {
        value: {
          message: 'OK',
          type: 'success',
        },
      },
    })
  })

  it('transforms x-examples on body parameters with value and summary to named examples', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-examples named examples test', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'user',
                in: 'body',
                required: true,
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string' },
                    type: { type: 'string' },
                  },
                },
                'x-examples': {
                  'application/json': {
                    'my-example-name': {
                      summary: 'Some Example',
                      value: {
                        message: 'OK',
                        type: 'success',
                      },
                    },
                    'another-example': {
                      summary: 'Another Example',
                      value: {
                        message: 'Something went wrong',
                        type: 'error',
                      },
                    },
                  },
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    expect(requestBody?.content?.['application/json']?.examples).toStrictEqual({
      'my-example-name': {
        summary: 'Some Example',
        value: {
          message: 'OK',
          type: 'success',
        },
      },
      'another-example': {
        summary: 'Another Example',
        value: {
          message: 'Something went wrong',
          type: 'error',
        },
      },
    })
  })

  it('transforms x-examples on body parameters with named examples without value wrappers', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-examples named examples without value wrappers', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'user',
                in: 'body',
                required: true,
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string' },
                    type: { type: 'string' },
                  },
                },
                // This is the "in the wild" format where named examples do not have `value` wrappers
                'x-examples': {
                  'application/json': {
                    'my-example-name': {
                      message: 'OK',
                      type: 'success',
                    },
                    'another-example': {
                      message: 'Something went wrong',
                      type: 'error',
                    },
                  },
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    // Should wrap each named example individually, not as a single default
    expect(requestBody?.content?.['application/json']?.examples).toStrictEqual({
      'my-example-name': {
        value: {
          message: 'OK',
          type: 'success',
        },
      },
      'another-example': {
        value: {
          message: 'Something went wrong',
          type: 'error',
        },
      },
    })
  })

  it('transforms x-examples keyed by example name instead of media type', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-examples keyed by example name', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'body',
                in: 'body',
                required: true,
                schema: {
                  type: 'object',
                  properties: {
                    email: { type: 'string' },
                    receipt_amount: { type: 'number' },
                  },
                },
                'x-examples': {
                  Request: {
                    email: 'test@example.com',
                    receipt_amount: 300,
                  },
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    expect(requestBody?.content?.['application/json']?.examples).toStrictEqual({
      Request: {
        value: {
          email: 'test@example.com',
          receipt_amount: 300,
        },
      },
    })
  })

  it('keeps every named x-example when one of the names contains a slash', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-examples with a slash in a name', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            parameters: [
              {
                name: 'body',
                in: 'body',
                schema: { type: 'object' },
                'x-examples': {
                  'Reward Redemption': { discount_type: 'reward' },
                  'Coupons/Promos': { discount_type: 'redemption_code' },
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    expect(requestBody?.content?.['application/json']?.examples).toStrictEqual({
      'Reward Redemption': { value: { discount_type: 'reward' } },
      'Coupons/Promos': { value: { discount_type: 'redemption_code' } },
    })
  })

  it('keeps named x-examples next to keys for other media types or capitalized type words', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-examples mixing media-type and named keys', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            parameters: [
              {
                name: 'body',
                in: 'body',
                schema: { type: 'object' },
                'x-examples': {
                  'application/xml': '<request />',
                  Request: { id: 1 },
                  'Image/Before': { id: 2 },
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    expect(requestBody?.content?.['application/json']?.examples).toStrictEqual({
      Request: { value: { id: 1 } },
      'Image/Before': { value: { id: 2 } },
    })
  })

  it('prefers x-examples over x-example when both exist on same body parameter', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'both x-example and x-examples on body', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'body',
                in: 'body',
                required: true,
                schema: { type: 'object' },
                'x-example': {
                  'application/json': { single: 'value' },
                },
                'x-examples': {
                  'application/json': {
                    named: {
                      summary: 'Named example',
                      value: { message: 'OK' },
                    },
                  },
                },
              },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    const media = requestBody?.content?.['application/json']
    expect(media?.examples).toStrictEqual({
      named: {
        summary: 'Named example',
        value: { message: 'OK' },
      },
    })
    expect(media?.example).toBeUndefined()
  })

  it('ignores x-example when it contains a non-object value like a string', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-example non-object test', version: '1.0' },
      paths: {
        '/test': {
          get: {
            parameters: [
              {
                in: 'header',
                name: 'X-Custom-Header',
                type: 'string',
                required: false,
                // This is an invalid x-example value (string instead of object)
                // It should be ignored to avoid producing garbage output like { "0": { value: "h" }, "1": { value: "e" }, ... }
                'x-example': 'hello',
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const headerParameter = result.paths?.['/test']?.get?.parameters?.[0] as OpenAPIV3.ParameterObject
    // Should not have examples since x-example was not a valid object
    expect(headerParameter.examples).toBeUndefined()
    // x-example should still be removed
    expect((headerParameter as Record<string, unknown>)['x-example']).toBeUndefined()
  })

  it('ignores x-example on body parameters when it contains a primitive value', () => {
    // This should not throw TypeError from using 'in' operator on a primitive
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-example primitive body test', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'body',
                in: 'body',
                required: true,
                schema: {
                  type: 'object',
                },
                // Invalid x-example value (string instead of object keyed by media type)
                'x-example': 'hello',
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    // Should not have example since x-example was not a valid object
    expect(requestBody.content?.['application/json']?.example).toBeUndefined()
  })

  it('ignores x-examples on body parameters when it contains a primitive value', () => {
    // This should not throw TypeError from using 'in' operator on a primitive
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-examples primitive body test', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'body',
                in: 'body',
                required: true,
                schema: {
                  type: 'object',
                },
                // Invalid x-examples value (number instead of object keyed by media type)
                'x-examples': 12345,
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    // Should not have examples since x-examples was not a valid object
    expect(requestBody.content?.['application/json']?.examples).toBeUndefined()
  })

  it('correctly wraps example data that happens to have a value property', () => {
    // This tests the fix for the false positive where example data with a "value" property
    // was incorrectly treated as an already-wrapped ExampleObject
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-examples with value property test', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'body',
                in: 'body',
                required: true,
                schema: {
                  type: 'object',
                },
                // The example data has a "value" property, but it is NOT an ExampleObject
                // because it also has "count" which is not an allowed ExampleObject property
                'x-examples': {
                  'application/json': {
                    'my-example': {
                      value: 'some data',
                      count: 5,
                    },
                  },
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    // The example should be wrapped properly, preserving the entire object including both "value" and "count"
    expect(requestBody.content?.['application/json']?.examples).toStrictEqual({
      'my-example': {
        value: {
          value: 'some data',
          count: 5,
        },
      },
    })
  })

  it('preserves valid ExampleObjects that only have allowed properties', () => {
    // This ensures we still recognize proper ExampleObjects (with summary, description, value, externalValue only)
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'valid ExampleObject test', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'body',
                in: 'body',
                required: true,
                schema: {
                  type: 'object',
                },
                // This is a valid ExampleObject structure - only has allowed properties
                'x-examples': {
                  'application/json': {
                    'my-example': {
                      summary: 'Example summary',
                      description: 'Example description',
                      value: {
                        name: 'Earth',
                        population: 8000000000,
                      },
                    },
                  },
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    // The ExampleObject should be preserved as-is since it's already valid
    expect(requestBody.content?.['application/json']?.examples).toStrictEqual({
      'my-example': {
        summary: 'Example summary',
        description: 'Example description',
        value: {
          name: 'Earth',
          population: 8000000000,
        },
      },
    })
  })

  it('correctly wraps parameter x-examples with data that has a value property', () => {
    // This tests the fix for parameters (non-body) with x-examples
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'parameter x-examples with value property test', version: '1.0' },
      paths: {
        '/test': {
          get: {
            parameters: [
              {
                in: 'header',
                name: 'X-Custom-Header',
                type: 'string',
                required: false,
                // The example data has a "value" property but is NOT an ExampleObject
                'x-examples': {
                  'example-1': {
                    value: 'data',
                    extra: 'field',
                  },
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const headerParameter = result.paths?.['/test']?.get?.parameters?.[0] as OpenAPIV3.ParameterObject
    // Should wrap the example properly since "extra" is not an allowed ExampleObject property
    expect(headerParameter.examples).toStrictEqual({
      'example-1': {
        value: {
          value: 'data',
          extra: 'field',
        },
      },
    })
  })

  it('ignores x-example when it contains an array value', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-example array test', version: '1.0' },
      paths: {
        '/test': {
          get: {
            parameters: [
              {
                in: 'header',
                name: 'X-Custom-Header',
                type: 'string',
                required: false,
                // This is an invalid x-example value (array instead of object)
                // It should be ignored to avoid producing garbage output like { "0": { value: 1 }, "1": { value: 2 } }
                'x-example': [1, 2, 3],
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const headerParameter = result.paths?.['/test']?.get?.parameters?.[0] as OpenAPIV3.ParameterObject
    // Should not have examples since x-example was an array, not a valid object
    expect(headerParameter.examples).toBeUndefined()
    // x-example should still be removed
    expect((headerParameter as Record<string, unknown>)['x-example']).toBeUndefined()
  })

  it('ignores x-examples on body parameters when it contains an array value', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-examples array body test', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'body',
                in: 'body',
                required: true,
                schema: {
                  type: 'object',
                },
                // Invalid x-examples value (array instead of object keyed by media type)
                'x-examples': ['example1', 'example2'],
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    // Should not have examples since x-examples was an array, not a valid object
    expect(requestBody.content?.['application/json']?.examples).toBeUndefined()
  })

  it('transforms x-examples keyed by example name with mixed object and string values (pos-original shape)', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'x-examples', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json'],
            produces: ['application/json'],
            parameters: [
              {
                name: 'body',
                in: 'body',
                required: true,
                schema: {
                  type: 'object',
                },
                'x-examples': {
                  Subscription: {
                    discount_type: 'subscription',
                    subscription_id: '1111111',
                    receipt_amount: 10.72,
                  },
                  Reward: '{"discount_type":"reward","reward_id":"1399335","receipt_amount":10.72}',
                },
              },
            ],
            responses: {
              '200': { description: 'OK' },
            },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    expect(requestBody?.content?.['application/json']?.examples).toStrictEqual({
      Subscription: {
        value: {
          discount_type: 'subscription',
          subscription_id: '1111111',
          receipt_amount: 10.72,
        },
      },
      Reward: {
        value: '{"discount_type":"reward","reward_id":"1399335","receipt_amount":10.72}',
      },
    })
  })

  it('transforms response examples from Swagger 2.0 to OpenAPI 3.0 format', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Response examples test', version: '1.0' },
      produces: ['application/json'],
      paths: {
        '/api/dashboard/locations': {
          get: {
            responses: {
              '200': {
                description: 'Successful response',
                schema: {
                  type: 'object',
                  properties: {
                    locations: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                  },
                },
                examples: {
                  'application/json': {
                    locations: ['New York', 'Los Angeles'],
                  },
                },
              },
              '400': {
                description: 'Bad request',
                schema: {
                  type: 'object',
                  properties: {
                    errors: {
                      type: 'object',
                      properties: {
                        client: { type: 'string' },
                      },
                    },
                  },
                },
                examples: {
                  'application/json': {
                    errors: {
                      client: 'Required parameter missing or the value is empty.',
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    // Check 200 response example
    const response200 = result.paths?.['/api/dashboard/locations']?.get?.responses?.['200'] as OpenAPIV3.ResponseObject
    expect(response200.content?.['application/json']?.example).toStrictEqual({
      locations: ['New York', 'Los Angeles'],
    })

    // Check 400 response example
    const response400 = result.paths?.['/api/dashboard/locations']?.get?.responses?.['400'] as OpenAPIV3.ResponseObject
    expect(response400.content?.['application/json']?.example).toStrictEqual({
      errors: {
        client: 'Required parameter missing or the value is empty.',
      },
    })

    // Ensure the old examples property is removed from responses
    expect((response200 as Record<string, unknown>).examples).toBeUndefined()
    expect((response400 as Record<string, unknown>).examples).toBeUndefined()
  })

  it('upgrades tiny.yml example spec (minimal Swagger 2.0 with response schema and named examples)', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Example', version: '1.0' },
      paths: {
        '/example': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                schema: {
                  type: 'object',
                  properties: {
                    user_id: {
                      type: 'integer',
                      description: 'Guest user ID',
                    },
                  },
                },
                examples: {
                  Example: {
                    user_id: 11111111,
                  },
                },
              },
            },
          },
        },
      },
    })

    expect(result.openapi).toBe('3.0.4')
    expect(result.swagger).toBeUndefined()
    expect(result.info?.title).toBe('Example')
    expect(result.info?.version).toBe('1.0')

    const responseOk = result.paths?.['/example']?.get?.responses?.['200'] as OpenAPIV3.ResponseObject
    expect(responseOk.description).toBe('OK')
    expect(responseOk.content?.['application/json']?.schema).toStrictEqual({
      type: 'object',
      properties: {
        user_id: {
          type: 'integer',
          description: 'Guest user ID',
        },
      },
    })
    expect(responseOk.content?.['application/json']?.examples?.Example?.value).toStrictEqual({
      user_id: 11111111,
    })
    expect(responseOk.content?.['Example']).toBeUndefined()
    expect(responseOk.examples).toBeUndefined()
  })

  it('transforms response examples with multiple media types', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Response examples multiple media types test', version: '1.0' },
      produces: ['application/json', 'application/xml'],
      paths: {
        '/test': {
          get: {
            responses: {
              '200': {
                description: 'Successful response',
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string' },
                  },
                },
                examples: {
                  'application/json': {
                    message: 'Hello JSON',
                  },
                  'application/xml': '<message>Hello XML</message>',
                },
              },
            },
          },
        },
      },
    })

    const response200 = result.paths?.['/test']?.get?.responses?.['200'] as OpenAPIV3.ResponseObject
    expect(response200.content?.['application/json']?.example).toStrictEqual({
      message: 'Hello JSON',
    })
    expect(response200.content?.['application/xml']?.example).toBe('<message>Hello XML</message>')
  })

  it('treats named example keys that contain a slash as named examples, not media types', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Slash in named example key test', version: '1.0' },
      produces: ['application/json'],
      paths: {
        '/test': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                schema: { type: 'object', properties: { id: { type: 'integer' } } },
                examples: {
                  'application/json': { id: 1 },
                  'Error 404/Not Found': { id: 0, error: 'Not Found' },
                },
              },
            },
          },
        },
      },
    })

    const response200 = result.paths?.['/test']?.get?.responses?.['200'] as OpenAPIV3.ResponseObject
    expect(response200.content?.['application/json']?.example).toStrictEqual({ id: 1 })
    expect(response200.content?.['Error 404/Not Found']).toBeUndefined()
    expect(response200.content?.['application/json']?.examples?.['Error 404/Not Found']?.value).toStrictEqual({
      id: 0,
      error: 'Not Found',
    })
  })

  it.each(['Application/XML', 'x-custom/example'])('preserves the declared response media type %s', (mediaType) => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Declared response media types', version: '1.0' },
      produces: ['application/json', mediaType],
      paths: {
        '/test': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                examples: { [mediaType]: '<response />' },
              },
            },
          },
        },
      },
      responses: {
        shared: {
          description: 'OK',
          examples: { [mediaType]: '<response />' },
        },
      },
    })

    const response = result.paths?.['/test']?.get?.responses?.['200'] as OpenAPIV3.ResponseObject
    const shared = result.components?.responses?.shared as OpenAPIV3.ResponseObject
    const expectedContent = { [mediaType]: { example: '<response />' } }
    expect(response.content).toStrictEqual(expectedContent)
    expect(shared.content).toStrictEqual(expectedContent)
  })

  it('excludes declared media types from named request examples for other content types', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Declared request media types', version: '1.0' },
      paths: {
        '/test': {
          post: {
            consumes: ['application/json', 'Application/XML'],
            parameters: [
              {
                name: 'body',
                in: 'body',
                schema: { type: 'object' },
                'x-examples': {
                  'Application/XML': '<request />',
                  'Image/Before': { id: 1 },
                },
              },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    })

    const requestBody = result.paths?.['/test']?.post?.requestBody as OpenAPIV3.RequestBodyObject
    expect(requestBody.content?.['application/json']?.examples).toStrictEqual({
      'Image/Before': { value: { id: 1 } },
    })
    expect(requestBody.content?.['Application/XML']?.examples).toStrictEqual({
      default: { value: '<request />' },
    })
  })

  it('treats a token-style named example key with a slash as a named example', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Token-style slash key test', version: '1.0' },
      produces: ['application/json'],
      paths: {
        '/test': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                examples: {
                  'Coupons/Promos': { id: 1 },
                  'application/vnd.api+json': { id: 2 },
                },
              },
            },
          },
        },
      },
    })

    const response200 = result.paths?.['/test']?.get?.responses?.['200'] as OpenAPIV3.ResponseObject
    expect(response200.content?.['Coupons/Promos']).toBeUndefined()
    expect(response200.content?.['application/json']?.examples?.['Coupons/Promos']?.value).toStrictEqual({ id: 1 })
    expect(response200.content?.['application/vnd.api+json']?.example).toStrictEqual({ id: 2 })
  })

  it('treats a named example key with a slash in #/responses as a named example', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Global response slash key test', version: '1.0' },
      produces: ['application/json'],
      paths: {},
      responses: {
        'promo-response': {
          description: 'OK',
          examples: {
            'Coupons/Promos': { id: 1 },
            'application/xml': '<promo />',
          },
        },
      },
    })

    const promoResponse = result.components?.responses?.['promo-response'] as OpenAPIV3.ResponseObject
    expect(promoResponse.content?.['Coupons/Promos']).toBeUndefined()
    expect(promoResponse.content?.['application/json']?.examples?.['Coupons/Promos']?.value).toStrictEqual({ id: 1 })
    expect(promoResponse.content?.['application/xml']?.example).toBe('<promo />')
  })

  it('transforms global responses defined in #/responses with examples', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Global responses test', version: '1.0' },
      produces: ['application/json'],
      paths: {
        '/api/dashboard/locations': {
          get: {
            responses: {
              '200': {
                $ref: '#/responses/locations-response',
              },
              '400': {
                $ref: '#/responses/error-response',
              },
            },
          },
        },
      },
      responses: {
        'locations-response': {
          description: 'Successful response with locations',
          schema: {
            type: 'object',
            properties: {
              locations: {
                type: 'array',
                items: { type: 'string' },
              },
            },
          },
          examples: {
            'application/json': {
              locations: ['New York', 'Los Angeles'],
            },
          },
        },
        'error-response': {
          description: 'Error response',
          schema: {
            type: 'object',
            properties: {
              errors: {
                type: 'object',
                properties: {
                  client: { type: 'string' },
                },
              },
            },
          },
          examples: {
            'application/json': {
              errors: {
                client: 'Required parameter missing or the value is empty.',
              },
            },
          },
        },
      },
    })

    // Check that $refs are updated to point to components/responses
    expect(result.paths?.['/api/dashboard/locations']?.get?.responses?.['200']).toStrictEqual({
      $ref: '#/components/responses/locations-response',
    })
    expect(result.paths?.['/api/dashboard/locations']?.get?.responses?.['400']).toStrictEqual({
      $ref: '#/components/responses/error-response',
    })

    // Check that global responses are moved to components.responses with transformed examples
    const locationsResponse = result.components?.responses?.['locations-response'] as OpenAPIV3.ResponseObject
    expect(locationsResponse.description).toBe('Successful response with locations')
    expect(locationsResponse.content?.['application/json']?.schema).toStrictEqual({
      type: 'object',
      properties: {
        locations: {
          type: 'array',
          items: { type: 'string' },
        },
      },
    })
    expect(locationsResponse.content?.['application/json']?.example).toStrictEqual({
      locations: ['New York', 'Los Angeles'],
    })

    const errorResponse = result.components?.responses?.['error-response'] as OpenAPIV3.ResponseObject
    expect(errorResponse.description).toBe('Error response')
    expect(errorResponse.content?.['application/json']?.example).toStrictEqual({
      errors: {
        client: 'Required parameter missing or the value is empty.',
      },
    })

    // Ensure the old responses property is removed from document root
    expect((result as Record<string, unknown>).responses).toBeUndefined()
  })

  it('transforms response examples when example media type differs from produces', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Forgot Passcode test', version: '1.0' },
      produces: ['application/json'],
      paths: {
        '/api2/mobile/passcodes/forgot_passcode': {
          post: {
            responses: {
              '200': {
                description: '',
                schema: {
                  type: 'object',
                  properties: {},
                },
                examples: {
                  'text/plain':
                    '[\n  "An email has been sent to your registered email address to reset your Passcode."\n]',
                },
              },
            },
          },
        },
      },
    })

    const response200 = result.paths?.['/api2/mobile/passcodes/forgot_passcode']?.post?.responses?.[
      '200'
    ] as OpenAPIV3.ResponseObject

    // The empty application/json schema-only entry should be removed
    expect(response200.content?.['application/json']).toBeUndefined()

    // The text/plain example should be placed under content['text/plain'].example
    expect(response200.content?.['text/plain']?.example).toBe(
      '[\n  "An email has been sent to your registered email address to reset your Passcode."\n]',
    )

    // Old examples property should be removed
    expect((response200 as Record<string, unknown>).examples).toBeUndefined()
  })

  it('keeps schema-only content entries when schema sets additionalProperties to false', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Schema with additionalProperties false', version: '1.0' },
      produces: ['application/json'],
      paths: {
        '/strict-object': {
          get: {
            responses: {
              '200': {
                description: '',
                schema: {
                  type: 'object',
                  additionalProperties: false,
                },
                examples: {
                  'text/plain': 'ok',
                },
              },
            },
          },
        },
      },
    })

    const response200 = result.paths?.['/strict-object']?.get?.responses?.['200'] as OpenAPIV3.ResponseObject

    expect(response200.content?.['application/json']?.schema).toStrictEqual({
      type: 'object',
      additionalProperties: false,
    })
    expect(response200.content?.['text/plain']?.example).toBe('ok')
    expect((response200 as Record<string, unknown>).examples).toBeUndefined()
  })

  it('keeps schema-only content entries when schema contains enum and validation keywords', () => {
    const result: OpenAPIV3.Document = upgradeFromTwoToThree({
      swagger: '2.0',
      info: { title: 'Schema with enum and validation keywords', version: '1.0' },
      produces: ['application/json'],
      paths: {
        '/status': {
          get: {
            responses: {
              '200': {
                description: '',
                schema: {
                  type: 'string',
                  enum: ['active', 'inactive'],
                  minLength: 6,
                  maxLength: 8,
                  pattern: '^[a-z]+$',
                },
                examples: {
                  'text/plain': 'active',
                },
              },
            },
          },
        },
      },
    })

    const response200 = result.paths?.['/status']?.get?.responses?.['200'] as OpenAPIV3.ResponseObject

    expect(response200.content?.['application/json']?.schema).toStrictEqual({
      type: 'string',
      enum: ['active', 'inactive'],
      minLength: 6,
      maxLength: 8,
      pattern: '^[a-z]+$',
    })
    expect(response200.content?.['text/plain']?.example).toBe('active')
    expect((response200 as Record<string, unknown>).examples).toBeUndefined()
  })
})
