import { snippetz } from '@scalar/snippetz'
import { assert, describe, expect, it } from 'vitest'

import { createWorkspaceStore } from '@/client'
import { getResolvedRef } from '@/helpers/get-resolved-ref'
import { getExampleFromBody } from '@/request-example/builder'
import { isOpenApiDocument } from '@/schemas'
import { coerceValue } from '@/schemas/typebox-coerce'
import { EncodingObjectSchema, type SchemaObject, SchemaObjectSchema } from '@/schemas/v3.2/strict/openapi-document'

import { processBody } from './process-body'

describe('processBody', () => {
  it.each(['structured', 'edited'] as const)('uses indexed-dot URL-encoded names in %s code samples', (format) => {
    const postData = processBody({
      contentType: 'application/x-www-form-urlencoded',
      multipartNaming: 'indexed-dot',
      requestBody: {
        content: {
          'application/x-www-form-urlencoded': {
            examples: {
              default: {
                value:
                  format === 'structured'
                    ? { contacts: [{ name: 'Ada & Grace' }], tags: ['one', 'two'] }
                    : [
                        { name: 'contacts[0].name', value: 'Ada & Grace' },
                        { name: 'tags', value: ['one', 'two'] },
                      ],
              },
            },
          },
        },
      },
    })
    expect(postData).toStrictEqual({
      mimeType: 'application/x-www-form-urlencoded',
      params: [
        { name: 'contacts[0].name', value: 'Ada & Grace' },
        { name: 'tags', value: 'one' },
        { name: 'tags', value: 'two' },
      ],
    })
    const curl = snippetz().print('shell', 'curl', { url: 'https://example.com/contacts', method: 'POST', postData })
    expect(curl).toContain('--data-urlencode')
    expect(curl).toContain('contacts%5B0%5D.name=Ada & Grace')
    expect(curl).toContain('tags=one')
    expect(curl).toContain('tags=two')
  })

  it('uses indexed names and file uploads in generated ASP.NET Core multipart samples', () => {
    const postData = processBody({
      contentType: 'multipart/form-data',
      multipartNaming: 'indexed-dot',
      requestBody: {
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              required: ['certificates'],
              properties: {
                certificates: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      file: { type: 'string', format: 'binary', example: '@certificate.txt' },
                      name: { type: 'string', example: 'Ada' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
    expect(postData).toStrictEqual({
      mimeType: 'multipart/form-data',
      params: [
        { name: 'certificates[0].file', value: '@certificate.txt', fileName: 'certificate.txt' },
        { name: 'certificates[0].name', value: 'Ada' },
      ],
    })
    const curl = snippetz().print('shell', 'curl', {
      url: 'https://example.com/certificates',
      method: 'POST',
      postData,
    })
    expect(curl).toContain("--form 'certificates[0].file=@certificate.txt'")
    expect(curl).toContain("--form 'certificates[0].name=Ada'")
  })

  it('includes the nested upload in snippets from an imported schema without a file example', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'upload',
      document: {
        openapi: '3.0.4',
        info: { title: 'Certificate upload', version: '1.0.0' },
        paths: {
          '/certificates': {
            post: {
              requestBody: {
                content: {
                  'multipart/form-data': {
                    schema: {
                      type: 'object',
                      required: ['certificates'],
                      properties: {
                        certificates: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: { file: { type: 'string', format: 'binary' } },
                          },
                        },
                      },
                    },
                  },
                },
              },
              responses: { '200': { description: 'Certificates uploaded' } },
            },
          },
        },
      },
    })
    const document = store.workspace.documents.upload
    assert(isOpenApiDocument(document))
    const operation = getResolvedRef(getResolvedRef(document.paths?.['/certificates'])?.post)
    const requestBody = getResolvedRef(operation?.requestBody)
    assert(requestBody)
    expect(
      processBody({
        requestBody,
        contentType: 'multipart/form-data',
        openapiVersion: '3.0.4',
        multipartNaming: 'indexed-dot',
      }),
    ).toStrictEqual({
      mimeType: 'multipart/form-data',
      params: [{ name: 'certificates[0].file', value: '@filename', fileName: 'filename' }],
    })
  })

  it.each([
    { openapiVersion: '3.0.4', jsonSchemaDialect: undefined, expected: [1, 1, 1] },
    { openapiVersion: '3.1.2', jsonSchemaDialect: undefined, expected: [2, 1, 1] },
    { openapiVersion: '3.1.2', jsonSchemaDialect: 'http://json-schema.org/draft-07/schema#', expected: [2, 1, 1] },
  ])('uses request document dialect: %j', ({ expected, ...options }) => {
    const schema = {
      type: 'array',
      items: { type: 'integer' },
      minItems: 3,
      maxItems: 3,
      contains: { const: 2 },
      minContains: options.jsonSchemaDialect ? 0 : 1,
      maxContains: options.jsonSchemaDialect ? 0 : 1,
    } as SchemaObject
    const result = processBody({
      ...options,
      contentType: 'application/json',
      requestBody: { content: { 'application/json': { schema } } },
    })
    expect(JSON.parse(result!.text!)).toStrictEqual(expected)
  })

  it.each([false, true])('generates finite recursive array examples with a root reference: %s', (rootReference) => {
    const schema: SchemaObject = {
      type: 'object',
      required: ['name'],
      properties: { name: { type: 'string', example: 'Earth' } },
    }
    schema.properties!.planets = {
      type: 'array',
      minItems: 1,
      items: { $ref: '#/components/schemas/Planet', '$ref-value': schema },
    }
    const input = rootReference ? { $ref: '#/components/schemas/Planet', '$ref-value': schema } : schema
    expect(
      processBody({
        contentType: 'application/json',
        requestBody: { content: { 'application/json': { schema: input } } },
      }),
    ).toStrictEqual({
      mimeType: 'application/json',
      text: JSON.stringify({ name: 'Earth', planets: [{ name: 'Earth' }] }),
    })
  })
  it.each([
    { array: false, encodingType: undefined, expectedType: 'image/png' },
    { array: true, encodingType: undefined, expectedType: 'image/png' },
    { array: false, encodingType: 'image/webp', expectedType: 'image/webp' },
    { array: true, encodingType: 'image/webp', expectedType: 'image/webp' },
  ])(
    'retains file media types with array=$array and encoding=$encodingType',
    ({ array, encodingType, expectedType }) => {
      const file = new File(['image bytes'], 'picture.png', { type: 'image/png' })
      const result = processBody({
        contentType: 'multipart/form-data',
        requestBody: {
          content: {
            'multipart/form-data': {
              example: { upload: array ? [file] : file },
              ...(encodingType ? { encoding: { upload: { contentType: encodingType } } } : {}),
            },
          },
        },
      })
      expect(result).toStrictEqual({
        mimeType: 'multipart/form-data',
        params: [{ name: 'upload', value: '@picture.png', fileName: 'picture.png', contentType: expectedType }],
      })
    },
  )

  it.each([
    {
      contentType: 'text/event-stream',
      value: { event: 'update', data: 'hello' },
      expected: 'event: update\ndata: hello\n\n',
    },
    { contentType: 'application/jsonl', value: [{ id: 1 }, { id: 2 }], expected: '{"id":1}\n{"id":2}\n' },
    { contentType: 'application/json-seq', value: [false, 0, null], expected: '\u001efalse\n\u001e0\n\u001enull\n' },
    { contentType: 'application/jsonl', value: null, expected: 'null\n' },
    { contentType: 'application/jsonl', value: false, expected: 'false\n' },
    { contentType: 'application/jsonl', value: 0, expected: '0\n' },
    { contentType: 'text/event-stream', value: 'data: unchanged\n\n', expected: 'data: unchanged\n\n' },
  ])('frames authored stream content for $contentType: $value', ({ contentType, value, expected }) => {
    const requestBody = { content: { [contentType]: { example: value } } }
    expect(processBody({ requestBody, contentType })).toStrictEqual({ mimeType: contentType, text: expected })
  })

  it.each([
    { type: 'integer', value: 0, contentType: 'application/json', text: '0' },
    { type: 'boolean', value: false, contentType: 'application/json', text: 'false' },
    { type: 'string', value: '', contentType: 'text/plain', text: '' },
  ] as const)('keeps generated $value in the request example and cURL body', ({ type, value, contentType, text }) => {
    const requestBody = { content: { [contentType]: { schema: { type, const: value } } } }
    expect(getExampleFromBody(requestBody, contentType, 'default')).toStrictEqual({ value })
    const postData = processBody({ requestBody, contentType })
    expect(postData).toStrictEqual({ mimeType: contentType, text })
    expect(
      snippetz().print('shell', 'curl', {
        url: 'https://example.com',
        method: 'POST',
        headers: [{ name: 'Content-Type', value: contentType }],
        postData,
      }),
    ).toBe(
      [
        'curl https://example.com',
        '--request POST',
        `--header 'Content-Type: ${contentType}'`,
        `--data '${text}'`,
      ].join(' \\\n  '),
    )
  })

  it('includes a framed streaming body in generated code samples', () => {
    expect(
      processBody({
        requestBody: {
          content: {
            'application/jsonl': {
              itemSchema: { type: 'object', properties: { message: { type: 'string', const: 'Hello' } } },
            },
          },
        },
        contentType: 'application/jsonl',
      }),
    ).toStrictEqual({ mimeType: 'application/jsonl', text: '{"message":"Hello"}\n' })
  })

  it.each([
    ['application/xml', '<name>wire</name>'],
    ['application/x-www-form-urlencoded', 'name=wire'],
    ['application/json', ' { "name": "wire" } '],
  ])('keeps serialized %s snippet payloads when dataValue also exists', (contentType, serializedValue) => {
    expect(
      processBody({
        requestBody: {
          content: {
            [contentType]: { examples: { selected: { dataValue: { name: 'structured' }, serializedValue } } },
          },
        },
        contentType,
        example: 'selected',
      }),
    ).toStrictEqual({ mimeType: contentType, text: serializedValue })
  })

  it.each([
    [{ dataValue: 'hello' }, '"hello"'],
    [{ dataValue: false }, 'false'],
    [{ dataValue: null }, 'null'],
    [{ serializedValue: ' { "id": 1 }\n' }, ' { "id": 1 }\n'],
  ])('preserves the selected example source %j in snippets', (example, expected) => {
    expect(
      processBody({
        requestBody: { content: { 'application/json': { examples: { selected: example } } } },
        contentType: 'application/json',
        example: 'selected',
      }),
    ).toStrictEqual({ mimeType: 'application/json', text: expected })
  })

  it('uses the explicit item content type instead of schema defaults in snippets', () => {
    const result = processBody({
      requestBody: {
        content: {
          'multipart/mixed': {
            examples: { default: { value: ['hello', { id: 1 }] } },
            schema: {
              type: 'array',
              prefixItems: [coerceValue(SchemaObjectSchema, {}), { type: 'object' }],
            },
            itemEncoding: { contentType: 'application/vnd.example+json; charset=utf-8' },
          },
        },
      },
      example: 'default',
    })
    const boundary = result?.mimeType.match(/boundary="?([^";]+)/)?.[1]
    expect(result?.text?.split(`--${boundary}`).slice(1, -1)).toStrictEqual([
      '\r\nContent-Type: application/vnd.example+json; charset=utf-8\r\n\r\n"hello"\r\n',
      '\r\nContent-Type: application/vnd.example+json; charset=utf-8\r\n\r\n{"id":1}\r\n',
    ])
  })

  it.each([1, 2, 3])('preserves snippet part order with a prefix of length %i', (length) => {
    const result = processBody({
      requestBody: {
        content: {
          'multipart/mixed': {
            examples: { default: { value: ['first', 'second'] } },
            schema: { type: 'array', items: { type: 'string' } },
            prefixEncoding: Array.from({ length }, () => ({ contentType: 'application/json' })),
            itemEncoding: { contentType: 'text/plain; charset=utf-8' },
          },
        },
      },
      example: 'default',
    })
    const boundary = result?.mimeType.match(/boundary="?([^";]+)/)?.[1]
    expect(result?.text?.split(`--${boundary}`).slice(1, -1)).toStrictEqual([
      '\r\nContent-Type: application/json\r\n\r\n"first"\r\n',
      length === 1
        ? '\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nsecond\r\n'
        : '\r\nContent-Type: application/json\r\n\r\n"second"\r\n',
    ])
  })

  it('includes in snippets XML roots, untyped defaults, and wildcard parameters consistently', () => {
    const requestBody = {
      content: {
        'multipart/mixed': {
          examples: { default: { value: [{ id: 1 }, 'untyped', 'plain'] } },
          schema: {
            type: 'array' as const,
            prefixItems: [
              { type: 'object' as const, xml: { name: 'user' } },
              coerceValue(SchemaObjectSchema, {}),
              { type: 'string' as const },
            ],
          },
          prefixEncoding: [{ contentType: 'application/xml' }, {}, { contentType: 'text/*; charset=utf-8' }],
        },
      },
    }
    const wire = processBody({ requestBody, example: 'default' })?.text
    expect(wire).toContain(
      'Content-Type: application/xml\r\n\r\n<?xml version="1.0" encoding="UTF-8"?>\n<user>\n  <id>1</id>\n</user>',
    )
    expect(wire).toContain('Content-Type: application/octet-stream\r\n\r\nuntyped')
    expect(wire).toContain('Content-Type: text/plain; charset=utf-8\r\n\r\nplain')
  })

  it('uses the first named multipart example when no name is selected', () => {
    const result = processBody({
      requestBody: {
        content: {
          'multipart/mixed': {
            examples: { upload: { value: ['provided'] } },
            schema: { type: 'array', items: { type: 'string', default: 'generated' } },
            itemEncoding: { contentType: 'text/plain' },
          },
        },
      },
    })
    expect(result?.text).toContain('Content-Type: text/plain\r\n\r\nprovided')
    expect(result?.text).not.toContain('generated')
  })

  it('serializes positional multipart snippets with a matching boundary', () => {
    const result = processBody({
      requestBody: {
        content: {
          'multipart/mixed': {
            examples: { default: { value: [{ id: 1 }, 'hello'] } },
            prefixEncoding: [{ contentType: 'application/json' }],
            itemEncoding: { contentType: 'text/plain' },
          },
        },
      },
      example: 'default',
    })
    const boundary = result?.mimeType.match(/boundary="?([^";]+)/)?.[1]
    expect(result?.text).toBe(
      '--' +
        boundary +
        '\r\nContent-Type: application/json\r\n\r\n{"id":1}\r\n--' +
        boundary +
        '\r\nContent-Type: text/plain\r\n\r\nhello\r\n--' +
        boundary +
        '--\r\n',
    )
  })

  it('serializes nested multipart snippets as MIME text', () => {
    const result = processBody({
      requestBody: {
        content: {
          'multipart/form-data': {
            examples: { default: { value: { batch: [['hello']] } } },
            encoding: { batch: { contentType: 'multipart/mixed', itemEncoding: { contentType: 'text/plain' } } },
          },
        },
      },
      example: 'default',
    })
    expect(result?.text).toContain(
      'Content-Disposition: form-data; name="batch"\r\nContent-Type: multipart/mixed; boundary=',
    )
    expect(result?.text).toContain('Content-Type: text/plain\r\n\r\nhello')
    expect(result?.params).toBeUndefined()
  })

  it('extracts example from simple object schema', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'John Doe' },
            age: { type: 'number', example: 30 },
            email: { type: 'string', example: 'john@example.com' },
          },
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify({
        name: 'John Doe',
        age: 30,
        email: 'john@example.com',
      }),
    })
  })

  it('uses a resolved externalValue example for the snippet', () => {
    // The bundler resolves `externalValue` into `value`, which the snippet then uses.
    const content = {
      'application/json': {
        examples: {
          external: {
            externalValue: 'https://example.com/pet.json',
            value: { name: 'Kitty' },
          },
        },
      },
    }

    const result = processBody({ requestBody: { content }, contentType: 'application/json', example: 'external' })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify({ name: 'Kitty' }),
    })
  })

  it('falls back to a schema example when an externalValue is not resolved', () => {
    // Only `externalValue` is present, so the snippet generates from the schema instead of being empty.
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'John Doe' },
          },
        }),
        examples: {
          external: {
            externalValue: 'https://example.com/pet.json',
          },
        },
      },
    }

    const result = processBody({ requestBody: { content }, contentType: 'application/json', example: 'external' })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify({ name: 'John Doe' }),
    })
  })

  it('extracts example from schema with examples array', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            status: { type: 'string', examples: ['active', 'inactive'] },
            priority: { type: 'string', examples: ['low', 'medium', 'high'] },
          },
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify({
        status: 'active',
        priority: 'low',
      }),
    })
  })

  it('extracts nested object examples', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                name: { type: 'string', example: 'Jane Smith' },
                profile: {
                  type: 'object',
                  properties: {
                    bio: { type: 'string', example: 'Software developer' },
                    location: { type: 'string', example: 'San Francisco' },
                  },
                },
              },
            },
          },
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify({
        user: {
          name: 'Jane Smith',
          profile: {
            bio: 'Software developer',
            location: 'San Francisco',
          },
        },
      }),
    })
  })

  it('extracts array examples', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            tags: {
              type: 'array',
              items: {
                type: 'string',
                example: 'javascript',
              },
            },
            categories: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'number', example: 1 },
                  name: { type: 'string', example: 'Technology' },
                },
              },
            },
          },
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify({
        tags: ['javascript'],
        categories: [{ id: 1, name: 'Technology' }],
      }),
    })
  })

  it('extracts primitive type examples', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'string',
          example: 'Hello, World!',
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: 'Hello, World!',
    })
  })

  it('extracts number examples', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'number',
          example: 42,
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify(42),
    })
  })

  it('extracts boolean examples', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'boolean',
          example: true,
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify(true),
    })
  })

  it('handles mixed example types in object', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            stringField: { type: 'string', example: 'test' },
            numberField: { type: 'number', example: 123 },
            booleanField: { type: 'boolean', example: false },
            nullField: { type: 'null', example: null },
          },
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify({
        stringField: 'test',
        numberField: 123,
        booleanField: false,
        nullField: null,
      }),
    })
  })

  it('handles nested arrays with examples', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            matrix: {
              type: 'array',
              items: {
                type: 'array',
                items: {
                  type: 'number',
                  example: 1,
                },
              },
            },
          },
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify({
        matrix: [[1]],
      }),
    })
  })

  it('handles object with some properties having examples and others not', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Alice' },
            age: { type: 'number' }, // No example
            email: { type: 'string', example: 'alice@example.com' },
            address: { type: 'string' }, // No example
          },
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify({
        name: 'Alice',
        age: 1,
        email: 'alice@example.com',
        address: '',
      }),
    })
  })

  it('skips readOnly properties', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Alice' },
            age: { type: 'number', readOnly: true },
          },
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify({
        name: 'Alice',
      }),
    })
  })

  it('serializes schema string examples as XML text', () => {
    const content = {
      'application/xml': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'string',
          example: '<user><name>Bob</name></user>',
        }),
      },
    }

    const result = processBody({
      requestBody: { content },
      contentType: 'application/xml',
    })

    expect(result).toEqual({
      mimeType: 'application/xml',
      text: '<?xml version="1.0" encoding="UTF-8"?>\n<root>&lt;user&gt;&lt;name&gt;Bob&lt;/name&gt;&lt;/user&gt;</root>',
    })
  })

  it('handles operation without requestBody', () => {
    const content = {}
    const result = processBody({ requestBody: { content } })
    expect(result).toBeUndefined()
  })

  it('handles operation with empty content', () => {
    const content = {}
    const result = processBody({ requestBody: { content } })
    expect(result).toBeUndefined()
  })

  it('handles schema without examples', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            name: { type: 'string' },
            age: { type: 'number' },
          },
        }),
      },
    }

    const result = processBody({ requestBody: { content } })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify({
        name: '',
        age: 1,
      }),
    })
  })

  it('prioritizes external example over schema examples', () => {
    const content = {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Schema Example' },
            age: { type: 'number', example: 25 },
          },
        }),
        examples: {
          'external': {
            value: { name: 'External Example', age: 30 },
          },
        },
      },
    }

    const externalExample = { name: 'External Example', age: 30 }
    const result = processBody({ requestBody: { content }, example: 'external' })

    expect(result).toEqual({
      mimeType: 'application/json',
      text: JSON.stringify(externalExample),
    })
  })

  describe('multipart/form-data', () => {
    it('applies encoding.contentType to multipart example rows', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            user: coerceValue(EncodingObjectSchema, {
              contentType: 'application/json;charset=utf-8',
            }),
          },
          examples: {
            default: {
              value: [
                {
                  name: 'user',
                  value: '{"name":"scalar"}',
                  isDisabled: false,
                },
              ],
            },
          },
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
        example: 'default',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'user',
            value: '{"name":"scalar"}',
            contentType: 'application/json;charset=utf-8',
          },
        ],
      })
    })

    it('extracts examples from form data schema', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              file: {
                type: 'string',
                format: 'binary',
                example: 'SGVsbG8gV29ybGQ=',
              },
              description: {
                type: 'string',
                example: 'Test file upload',
              },
              tags: {
                type: 'array',
                items: {
                  type: 'string',
                  example: 'document',
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'file', value: 'SGVsbG8gV29ybGQ=' },
          { name: 'description', value: 'Test file upload' },
          { name: 'tags', value: 'document' },
        ],
      })
    })

    it('serializes top-level multipart objects when encoding.contentType is set', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            user: coerceValue(EncodingObjectSchema, {
              contentType: 'application/json;charset=utf-8',
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              user: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'Scalar' },
                  role: { type: 'string', example: 'maintainer' },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'user',
            value: '{"name":"Scalar","role":"maintainer"}',
            contentType: 'application/json;charset=utf-8',
          },
        ],
      })
    })

    it('handles file upload with fileName and contentType', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              image: {
                type: 'string',
                format: 'binary',
                examples: [
                  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
                ],
              },
              title: { type: 'string', example: 'My Image' },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'image',
            value: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
          },
          { name: 'title', value: 'My Image' },
        ],
      })
    })

    it('handles multiple file uploads with examples', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              files: {
                type: 'array',
                items: {
                  type: 'string',
                  format: 'binary',
                  example: 'SGVsbG8gV29ybGQ=',
                },
              },
              metadata: {
                type: 'object',
                properties: {
                  uploadDate: { type: 'string', example: '2024-01-01' },
                  category: { type: 'string', example: 'images' },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'files', value: 'SGVsbG8gV29ybGQ=' },
          {
            name: 'metadata',
            value: JSON.stringify({ uploadDate: '2024-01-01', category: 'images' }),
            contentType: 'application/json',
          },
        ],
      })
    })

    it('handles multipart form data with mixed content types', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              image: {
                type: 'string',
                format: 'binary',
                example:
                  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
              },
              title: { type: 'string', example: 'My Image' },
              description: { type: 'string', example: 'A beautiful image' },
              tags: {
                type: 'array',
                items: {
                  type: 'string',
                  examples: ['photo', 'nature', 'landscape'],
                },
              },
              settings: {
                type: 'object',
                properties: {
                  public: { type: 'boolean', example: true },
                  quality: { type: 'string', example: 'high' },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'image',
            value: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
          },
          { name: 'title', value: 'My Image' },
          { name: 'description', value: 'A beautiful image' },
          { name: 'tags', value: 'photo' },
          {
            name: 'settings',
            value: JSON.stringify({ public: true, quality: 'high' }),
            contentType: 'application/json',
          },
        ],
      })
    })

    it('handles multipart form data without external example', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              file: { type: 'string', format: 'binary' },
              name: { type: 'string' },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'file',
            value: '@filename',
            fileName: 'filename',
          },
          {
            name: 'name',
            value: '',
          },
        ],
      })
    })

    it('handles multipart form data with array of files', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              file: {
                type: 'string',
                format: 'binary',
                examples: ['@mars.jpg', '@jupiter.png'],
                description: 'Mars rover photo',
              },
              name: { type: 'string', example: 'Mars Rover Photo' },
              category: { type: 'string', example: 'space' },
              metadata: {
                type: 'object',
                properties: {
                  location: { type: 'string', example: 'Mars' },
                  date: { type: 'string', example: '2024-01-15' },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'file', value: '@mars.jpg', fileName: 'mars.jpg' },
          { name: 'name', value: 'Mars Rover Photo' },
          { name: 'category', value: 'space' },
          {
            name: 'metadata',
            value: JSON.stringify({ location: 'Mars', date: '2024-01-15' }),
            contentType: 'application/json',
          },
        ],
      })
    })

    it('handles multipart form data with empty object', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {},
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [],
      })
    })

    it('serializes an array of objects as one JSON part per item', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              asset_name: { type: 'string', example: 'asset name' },
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    item_id: { type: 'string', example: 'item-abc' },
                    item_name: { type: 'string', example: 'english audio' },
                    is_default: { type: 'boolean', example: true },
                  },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'asset_name', value: 'asset name' },
          {
            name: 'items',
            value: JSON.stringify({ item_id: 'item-abc', item_name: 'english audio', is_default: true }),
            contentType: 'application/json',
          },
        ],
      })
    })

    it('serializes multiple objects as repeated JSON parts', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              items: {
                type: 'array',
                example: [{ id: 'a' }, { id: 'b' }],
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                  },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'items',
            value: JSON.stringify({ id: 'a' }),
            contentType: 'application/json',
          },
          {
            name: 'items',
            value: JSON.stringify({ id: 'b' }),
            contentType: 'application/json',
          },
        ],
      })
    })

    it('handles multipart form data with primitive values', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              text: { type: 'string', example: 'Simple text' },
              number: { type: 'number', example: 42 },
              boolean: { type: 'boolean', example: true },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'text', value: 'Simple text' },
          { name: 'number', value: '42' },
          { name: 'boolean', value: 'true' },
        ],
      })
    })

    it('encodes nested object property as a single JSON part (issue #4834)', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            required: ['file', 'props'],
            properties: {
              file: {
                description: 'File to upload',
                type: 'string',
                format: 'binary',
              },
              props: {
                type: 'object',
                required: ['name', 'description'],
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  created_at: { type: ['string', 'null'], format: 'date-time' },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'file', value: '@filename', fileName: 'filename' },
          {
            name: 'props',
            value: JSON.stringify({ name: '', description: '', created_at: null }),
            contentType: 'application/json',
          },
        ],
      })
    })

    it('serializes style: form + explode: true on an object using inner property names as part names', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            props: coerceValue(EncodingObjectSchema, {
              style: 'form',
              explode: true,
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              props: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'widget' },
                  count: { type: 'integer', example: 3 },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'name', value: 'widget' },
          { name: 'count', value: '3' },
        ],
      })
    })

    it('defaults style to form when only explode: true is set', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            props: coerceValue(EncodingObjectSchema, {
              explode: true,
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              props: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'widget' },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [{ name: 'name', value: 'widget' }],
      })
    })

    it('ignores encoding.contentType when style is set', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            props: coerceValue(EncodingObjectSchema, {
              style: 'form',
              contentType: 'application/json',
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              props: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'widget' },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [{ name: 'name', value: 'widget' }],
      })
    })

    it('serializes style: form + explode: false on an object as a single comma-joined part', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            props: coerceValue(EncodingObjectSchema, {
              style: 'form',
              explode: false,
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              props: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'widget' },
                  count: { type: 'integer', example: 3 },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [{ name: 'props', value: 'name,widget,count,3' }],
      })
    })

    it('serializes style: form + explode: true on an array as repeated parts', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            tags: coerceValue(EncodingObjectSchema, {
              style: 'form',
              explode: true,
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              tags: {
                type: 'array',
                example: ['a', 'b', 'c'],
                items: { type: 'string' },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'tags', value: 'a' },
          { name: 'tags', value: 'b' },
          { name: 'tags', value: 'c' },
        ],
      })
    })

    it('applies form explode false to each multipart array item', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            tags: coerceValue(EncodingObjectSchema, {
              style: 'form',
              explode: false,
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              tags: {
                type: 'array',
                example: ['a', 'b', 'c'],
                items: { type: 'string' },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'tags', value: 'a' },
          { name: 'tags', value: 'b' },
          { name: 'tags', value: 'c' },
        ],
      })
    })

    it('keeps multipart array parts separate with spaceDelimited', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            tags: coerceValue(EncodingObjectSchema, {
              style: 'spaceDelimited',
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              tags: {
                type: 'array',
                example: ['a', 'b', 'c'],
                items: { type: 'string' },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'tags', value: 'a' },
          { name: 'tags', value: 'b' },
          { name: 'tags', value: 'c' },
        ],
      })
    })

    it('serializes style: spaceDelimited on an object', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            props: coerceValue(EncodingObjectSchema, {
              style: 'spaceDelimited',
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              props: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'widget' },
                  count: { type: 'integer', example: 3 },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [{ name: 'props', value: 'name widget count 3' }],
      })
    })

    it('keeps multipart array parts separate with pipeDelimited', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            tags: coerceValue(EncodingObjectSchema, {
              style: 'pipeDelimited',
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              tags: {
                type: 'array',
                example: ['a', 'b', 'c'],
                items: { type: 'string' },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'tags', value: 'a' },
          { name: 'tags', value: 'b' },
          { name: 'tags', value: 'c' },
        ],
      })
    })

    it('serializes style: pipeDelimited on an object', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            props: coerceValue(EncodingObjectSchema, {
              style: 'pipeDelimited',
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              props: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'widget' },
                  count: { type: 'integer', example: 3 },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [{ name: 'props', value: 'name|widget|count|3' }],
      })
    })

    it('serializes style: deepObject + explode: true on a nested object', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            props: coerceValue(EncodingObjectSchema, {
              style: 'deepObject',
              explode: true,
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              props: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'widget' },
                  meta: {
                    type: 'object',
                    properties: {
                      region: { type: 'string', example: 'eu' },
                    },
                  },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'props[name]', value: 'widget' },
          { name: 'props[meta][region]', value: 'eu' },
        ],
      })
    })

    it('JSON-stringifies nested objects under style: form (spec-undefined fallback)', () => {
      // RFC6570 form-style serialization only addresses one level of nesting.
      // Deeper structures are spec-undefined; we JSON-stringify them so authors get
      // readable output instead of the degenerate "[object Object]" from String(value).
      // The cleaner documented alternative is style: deepObject + explode: true.
      const content = {
        'multipart/form-data': {
          encoding: {
            props: coerceValue(EncodingObjectSchema, {
              style: 'form',
              explode: true,
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              props: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'widget' },
                  meta: {
                    type: 'object',
                    properties: {
                      region: { type: 'string', example: 'eu' },
                    },
                  },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'name', value: 'widget' },
          { name: 'meta', value: '{"region":"eu"}' },
        ],
      })
    })

    it('falls back to repeated-name parts when style: deepObject is set on an array', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            tags: coerceValue(EncodingObjectSchema, {
              style: 'deepObject',
              explode: true,
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              tags: {
                type: 'array',
                example: ['a', 'b', 'c'],
                items: { type: 'string' },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'tags', value: 'a' },
          { name: 'tags', value: 'b' },
          { name: 'tags', value: 'c' },
        ],
      })
    })

    it('falls back to per-file parts when style is set on an array of Files', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            attachments: coerceValue(EncodingObjectSchema, {
              style: 'form',
              explode: true,
            }),
          },
          examples: {
            default: {
              value: {
                attachments: [
                  new File(['a'], 'a.txt', { type: 'text/plain' }),
                  new File(['b'], 'b.txt', { type: 'text/plain' }),
                ],
              },
            },
          },
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
        example: 'default',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'attachments', value: '@a.txt', fileName: 'a.txt', contentType: 'text/plain' },
          { name: 'attachments', value: '@b.txt', fileName: 'b.txt', contentType: 'text/plain' },
        ],
      })
    })

    it('respects an explicit encoding.contentType over the application/json default', () => {
      const content = {
        'multipart/form-data': {
          encoding: {
            settings: coerceValue(EncodingObjectSchema, {
              contentType: 'application/vnd.custom+json',
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              settings: {
                type: 'object',
                properties: {
                  enabled: { type: 'boolean', example: true },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'settings',
            value: JSON.stringify({ enabled: true }),
            contentType: 'application/vnd.custom+json',
          },
        ],
      })
    })

    it('handles file upload with comment', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              document: {
                type: 'string',
                format: 'binary',
                description: 'Quarterly financial report',
                examples: ['base64-encoded-content'],
              },
              notes: { type: 'string', example: 'Important document' },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'document',
            value: 'base64-encoded-content',
          },
          { name: 'notes', value: 'Important document' },
        ],
      })
    })

    it('sets fileName on a binary property so snippet generators emit a real file upload (issue #10455)', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            required: ['upload'],
            properties: {
              upload: { type: 'string', format: 'binary' },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result?.params).toStrictEqual([{ name: 'upload', value: '@filename', fileName: 'filename' }])

      const python = snippetz().print('python', 'requests', {
        method: 'POST',
        url: 'https://api.example.invalid/upload/',
        postData: result,
      })
      expect(python).toContain('files=')
      expect(python).toContain('open("filename", "rb")')
      expect(python).not.toContain('@filename')
    })

    it('keeps a text property that starts with @ as a text field', () => {
      const content = {
        'multipart/form-data': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              handle: { type: 'string', example: '@scalar' },
              upload: { type: 'string', format: 'binary' },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'multipart/form-data',
      })

      expect(result?.params).toStrictEqual([
        { name: 'handle', value: '@scalar' },
        { name: 'upload', value: '@filename', fileName: 'filename' },
      ])
    })

    it('does not treat an @ string as a file in urlencoded bodies', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              upload: { type: 'string', format: 'binary' },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
      })

      expect(result?.params?.[0]?.fileName).toBeUndefined()
    })
  })

  describe('application/x-www-form-urlencoded', () => {
    it('serializes encoding.style "form" with explode: true on an object using inner property names', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          encoding: {
            props: coerceValue(EncodingObjectSchema, {
              style: 'form',
              explode: true,
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              props: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'widget' },
                  count: { type: 'integer', example: 3 },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
      })

      expect(result).toEqual({
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          { name: 'name', value: 'widget' },
          { name: 'count', value: '3' },
        ],
      })
    })

    it('extracts examples from form data schema', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              username: { type: 'string', example: 'testuser' },
              password: { type: 'string', example: 'secret123' },
              remember: { type: 'boolean', example: true },
              role: { type: 'string', examples: ['user', 'admin'] },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
      })

      expect(result).toEqual({
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          { name: 'username', value: 'testuser' },
          { name: 'password', value: 'secret123' },
          { name: 'remember', value: 'true' },
          { name: 'role', value: 'user' },
        ],
      })
    })

    it('handles form data with array examples', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              categories: {
                type: 'array',
                items: {
                  type: 'string',
                  example: 'electronics',
                },
              },
              preferences: {
                type: 'object',
                properties: {
                  theme: { type: 'string', example: 'dark' },
                  language: { type: 'string', example: 'en' },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
      })

      expect(result).toEqual({
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          { name: 'categories', value: 'electronics' },
          { name: 'preferences.theme', value: 'dark' },
          { name: 'preferences.language', value: 'en' },
        ],
      })
    })

    it('handles form data with multiple array items', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              tags: {
                type: 'array',
                items: {
                  type: 'string',
                  examples: ['javascript', 'typescript', 'react'],
                },
              },
              numbers: {
                type: 'array',
                items: {
                  type: 'number',
                  example: 42,
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
      })

      expect(result).toEqual({
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          { name: 'tags', value: 'javascript' },
          { name: 'numbers', value: '42' },
        ],
      })
    })

    it.each([
      ['object', { tags: ['a', 'b'], items: [{ sku: 'x' }, { sku: 'y' }] }],
      [
        'edited rows',
        [
          { name: 'tags', value: '["a","b"]', isDisabled: false },
          { name: 'items', value: '[{"sku":"x"},{"sku":"y"}]', isDisabled: false },
        ],
      ],
    ])('repeats array fields from an %s example', (_, value) => {
      const result = processBody({
        requestBody: {
          content: {
            'application/x-www-form-urlencoded': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                properties: {
                  tags: { type: 'array', items: { type: 'string' } },
                  items: { type: 'array', items: { type: 'object' } },
                },
              }),
              examples: { default: { value } },
            },
          },
        },
        contentType: 'application/x-www-form-urlencoded',
        example: 'default',
      })

      expect(result?.params).toStrictEqual([
        { name: 'tags', value: 'a' },
        { name: 'tags', value: 'b' },
        { name: 'items', value: '{"sku":"x"}' },
        { name: 'items', value: '{"sku":"y"}' },
      ])
    })

    it('handles deeply nested objects in form data', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              user: {
                type: 'object',
                properties: {
                  profile: {
                    type: 'object',
                    properties: {
                      personal: {
                        type: 'object',
                        properties: {
                          firstName: { type: 'string', example: 'John' },
                          lastName: { type: 'string', example: 'Doe' },
                        },
                      },
                      contact: {
                        type: 'object',
                        properties: {
                          email: { type: 'string', example: 'john@example.com' },
                          phone: { type: 'string', example: '+1234567890' },
                        },
                      },
                    },
                  },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
      })

      expect(result).toEqual({
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          { name: 'user.profile.personal.firstName', value: 'John' },
          { name: 'user.profile.personal.lastName', value: 'Doe' },
          { name: 'user.profile.contact.email', value: 'john@example.com' },
          { name: 'user.profile.contact.phone', value: '+1234567890' },
        ],
      })
    })

    it('handles form data with mixed primitive types', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              stringField: { type: 'string', example: 'hello world' },
              numberField: { type: 'number', example: 123.45 },
              integerField: { type: 'integer', example: 42 },
              booleanField: { type: 'boolean', example: false },
              nullField: { type: 'null', example: null },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
      })

      expect(result).toEqual({
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          { name: 'stringField', value: 'hello world' },
          { name: 'numberField', value: '123.45' },
          { name: 'integerField', value: '42' },
          { name: 'booleanField', value: 'false' },
        ],
      })
    })

    it('handles form data with external example', () => {
      const externalExample = {
        name: 'External Example',
        age: 30,
        extra: 'additional field',
        nested: {
          key: 'value',
        },
      }

      const content = {
        'application/x-www-form-urlencoded': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string', example: 'Schema Example' },
              age: { type: 'number', example: 25 },
            },
          }),
          examples: {
            'test': {
              value: externalExample,
            },
          },
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
        example: 'test',
      })

      expect(result).toEqual({
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          { name: 'name', value: 'External Example' },
          { name: 'age', value: '30' },
          { name: 'extra', value: 'additional field' },
          { name: 'nested.key', value: 'value' },
        ],
      })
    })

    it('handles form data with empty object', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {},
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
      })

      expect(result).toEqual({
        mimeType: 'application/x-www-form-urlencoded',
        params: [],
      })
    })

    it('handles form data with properties without examples', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string', example: 'John' },
              age: { type: 'number' }, // No example
              email: { type: 'string', example: 'john@example.com' },
              address: { type: 'string' }, // No example
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
      })

      expect(result).toEqual({
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          { name: 'name', value: 'John' },
          { name: 'age', value: '1' },
          { name: 'email', value: 'john@example.com' },
          { name: 'address', value: '' },
        ],
      })
    })

    it('handles nested form data', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              user: {
                type: 'object',
                properties: {
                  firstName: { type: 'string', example: 'John' },
                  lastName: { type: 'string', example: 'Doe' },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
      })

      expect(result).toEqual({
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          { name: 'user.firstName', value: 'John' },
          { name: 'user.lastName', value: 'Doe' },
        ],
      })
    })

    // Per OAS 3.1.x Encoding Object, `contentType` SHALL be ignored when the request body
    // media type is not a multipart. An object value with a `contentType`-only encoding
    // entry should still fall through to the dotted-key flattening default, not be
    // JSON-stringified into a single part.
    it('ignores encoding.contentType on urlencoded bodies and keeps dotted-key flattening', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          encoding: {
            user: coerceValue(EncodingObjectSchema, {
              contentType: 'application/json;charset=utf-8',
            }),
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              user: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'Scalar' },
                  role: { type: 'string', example: 'maintainer' },
                },
              },
            },
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/x-www-form-urlencoded',
      })

      expect(result).toEqual({
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          { name: 'user.name', value: 'Scalar' },
          { name: 'user.role', value: 'maintainer' },
        ],
      })
    })
  })

  describe('binary files', () => {
    it('formats raw binary file examples as file references', () => {
      const mockFile = new File(['binary content'], 'payload.bin', { type: 'application/octet-stream' })
      const content = {
        'application/octet-stream': {
          examples: {
            default: {
              value: mockFile,
            },
          },
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/octet-stream',
      })

      expect(result).toEqual({
        mimeType: 'application/octet-stream',
        text: '@payload.bin',
        _fileName: 'payload.bin',
      })
    })

    it.each(['oneOf', 'anyOf'])('preserves whole-body file intent inside an allOf %s choice', (keyword) => {
      const contentType = 'application/octet-stream'
      const schema = coerceValue(SchemaObjectSchema, {
        allOf: [{ [keyword]: [{ type: 'string', format: 'binary' }, { type: 'integer' }] }],
      })

      expect(
        processBody({
          requestBody: { content: { [contentType]: { schema } } },
          contentType,
          requestBodyCompositionSelection: { [`requestBody.0.${keyword}`]: 0 },
        }),
      ).toStrictEqual({ mimeType: contentType, text: '@filename', _fileName: 'filename' })
    })

    it('keeps a nested binary property as data even when its name is a numeric choice key', () => {
      const contentType = 'application/octet-stream'
      const schema = coerceValue(SchemaObjectSchema, {
        type: 'object',
        properties: { '0': { type: 'string', format: 'binary' } },
      })

      expect(processBody({ requestBody: { content: { [contentType]: { schema } } }, contentType })).toStrictEqual({
        mimeType: contentType,
        text: '{"0":"@filename"}',
      })
    })

    it.each([undefined, '@literal-note'])('keeps scalar multipart fallback in form mode (%s)', (example) => {
      const contentType = 'multipart/form-data'
      const schema = coerceValue(SchemaObjectSchema, { type: 'string', format: 'binary', example })

      expect(processBody({ requestBody: { content: { [contentType]: { schema } } }, contentType })).toStrictEqual({
        mimeType: contentType,
        params: [],
      })
    })

    it.each(['multipart/mixed', 'multipart/x-mixed-replace'])(
      'distinguishes whole-body %s file placeholders from item schemas and inline examples',
      (mediaType) => {
        const contentType = `${mediaType}; boundary=batch`
        const schema = coerceValue(SchemaObjectSchema, { type: 'string', format: 'binary' })

        expect(processBody({ requestBody: { content: { [contentType]: { schema } } }, contentType })).toStrictEqual({
          mimeType: contentType,
          text: '@filename',
          _fileName: 'filename',
        })
        const itemBody = processBody({
          requestBody: { content: { [contentType]: { itemSchema: schema } } },
          contentType,
        })
        const boundary = itemBody?.mimeType.split('boundary=')[1]
        expect(itemBody).toStrictEqual({
          mimeType: `${mediaType}; boundary=${boundary}`,
          text: `--${boundary}\r\nContent-Type: text/plain\r\n\r\n@filename\r\n--${boundary}--\r\n`,
        })
        expect(
          processBody({
            requestBody: { content: { [contentType]: { schema: { ...schema, example: '@filename' } } } },
            contentType,
          }),
        ).toStrictEqual({ mimeType: contentType, text: '@filename' })
      },
    )

    it('extracts binary file examples', () => {
      const content = {
        'image/png': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'string',
            format: 'binary',
            example: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'image/png',
      })

      expect(result).toEqual({
        mimeType: 'image/png',
        text: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      })
    })

    it('handles PDF file with example', () => {
      const content = {
        'application/pdf': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'string',
            format: 'binary',
            example:
              'JVBERi0xLjcKCjEgMCBvYmogICUgZW50cnkgcG9pbnQKPDwKICAvVHlwZSAvQ2F0YWxvZwogIC9QYWdlcyAyIDAgUgo+PgplbmRvYmoKCjIgMCBvYmoKPDwKICAvVHlwZSAvUGFnZXMKICAvTWVkaWFCb3ggWyAwIDAgMjAwIDIwMCBdCiAgL0NvdW50IDEKICAvS2lkcyBbIDMgMCBSIF0KPj4KZW5kb2JqCgozIDAgb2JqCjw8CiAgL1R5cGUgL1BhZ2UKICAvUGFyZW50IDIgMCBSCiAgL1Jlc291cmNlcyA8PAogICAgL0ZvbnQgPDwKICAgICAgL0YxIDQgMCBSIAogICAgPj4KICA+PgogIC9Db250ZW50cyA1IDAgUgo+PgplbmRvYmoKCjQgMCBvYmoKPDwKICAvVHlwZSAvRm9udAogIC9TdWJ0eXBlIC9UeXBlMQogIC9CYXNlRm9udCAvVGltZXMtUm9tYW4KPj4KZW5kb2Jq',
          }),
        },
      }

      const result = processBody({
        requestBody: { content },
        contentType: 'application/pdf',
      })

      expect(result).toEqual({
        mimeType: 'application/pdf',
        text: 'JVBERi0xLjcKCjEgMCBvYmogICUgZW50cnkgcG9pbnQKPDwKICAvVHlwZSAvQ2F0YWxvZwogIC9QYWdlcyAyIDAgUgo+PgplbmRvYmoKCjIgMCBvYmoKPDwKICAvVHlwZSAvUGFnZXMKICAvTWVkaWFCb3ggWyAwIDAgMjAwIDIwMCBdCiAgL0NvdW50IDEKICAvS2lkcyBbIDMgMCBSIF0KPj4KZW5kb2JqCgozIDAgb2JqCjw8CiAgL1R5cGUgL1BhZ2UKICAvUGFyZW50IDIgMCBSCiAgL1Jlc291cmNlcyA8PAogICAgL0ZvbnQgPDwKICAgICAgL0YxIDQgMCBSIAogICAgPj4KICA+PgogIC9Db250ZW50cyA1IDAgUgo+PgplbmRvYmoKCjQgMCBvYmoKPDwKICAvVHlwZSAvRm9udAogIC9TdWJ0eXBlIC9UeXBlMQogIC9CYXNlRm9udCAvVGltZXMtUm9tYW4KPj4KZW5kb2Jq',
      })
    })
  })

  describe('complex nested structures', () => {
    it('handles deeply nested objects with examples', () => {
      const content = {
        'application/json': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              company: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'Tech Corp' },
                  departments: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string', example: 'Engineering' },
                        employees: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              id: { type: 'number', example: 1 },
                              name: { type: 'string', example: 'John Doe' },
                              skills: {
                                type: 'array',
                                items: {
                                  type: 'string',
                                  example: 'JavaScript',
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
            },
          }),
        },
      }

      const result = processBody({ requestBody: { content } })

      expect(result).toEqual({
        mimeType: 'application/json',
        text: JSON.stringify({
          company: {
            name: 'Tech Corp',
            departments: [
              {
                name: 'Engineering',
                employees: [
                  {
                    id: 1,
                    name: 'John Doe',
                    skills: ['JavaScript'],
                  },
                ],
              },
            ],
          },
        }),
      })
    })

    it('handles mixed example and examples properties', () => {
      const content = {
        'application/json': {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              user: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'Alice' },
                  status: { type: 'string', examples: ['active', 'inactive'] },
                  preferences: {
                    type: 'object',
                    properties: {
                      theme: { type: 'string', example: 'dark' },
                      notifications: { type: 'boolean', examples: [true, false] },
                    },
                  },
                },
              },
            },
          }),
        },
      }

      const result = processBody({ requestBody: { content } })

      expect(result).toEqual({
        mimeType: 'application/json',
        text: JSON.stringify({
          user: {
            name: 'Alice',
            status: 'active',
            preferences: {
              theme: 'dark',
              notifications: true,
            },
          },
        }),
      })
    })
  })

  describe('form data with isDisabled flags', () => {
    it('handles multipart/form-data with array of objects containing isDisabled flags', () => {
      const content = {
        'application/x-www-form-urlencoded': {
          examples: {
            default: {
              value: [
                {
                  name: 'test',
                  value: 'me now',
                  isDisabled: true,
                },
                {
                  name: 'why',
                  value: 'is that?',
                  isDisabled: false,
                },
                {
                  name: 'who',
                  value: 'is this',
                  isDisabled: false,
                },
              ],
            },
          },
        },
        'multipart/form-data': {
          examples: {
            default: {
              value: [
                {
                  name: 'scalar.jpeg',
                  value: new File(['scalar'], 'scalar.jpeg', { type: 'text/plain' }),
                  isDisabled: false,
                },
                {
                  name: 'test',
                  value: 'me',
                  isDisabled: false,
                },
                {
                  name: 'what',
                  value: 'name',
                  isDisabled: true,
                },
              ],
            },
          },
        },
      }

      const requestBody = {
        content,
        'x-scalar-selected-content-type': {
          default: 'multipart/form-data',
        },
      }

      const result = processBody({
        requestBody,
        contentType: 'multipart/form-data',
        example: 'default',
      })

      expect(result).toEqual({
        mimeType: 'multipart/form-data',
        params: [
          { name: 'scalar.jpeg', value: '@scalar.jpeg', fileName: 'scalar.jpeg', contentType: 'text/plain' },
          { name: 'test', value: 'me' },
        ],
      })
    })
  })
  it('restores edited array JSON and applies the content type to each snippet part', () => {
    expect(
      processBody({
        requestBody: {
          content: {
            'multipart/form-data': {
              schema: { type: 'object', properties: { items: { type: 'array', items: { type: 'object' } } } },
              encoding: { items: { contentType: 'application/vnd.example+json' } },
              examples: {
                default: {
                  value: [
                    { name: 'items', value: '[{"id":1},{"id":2}]' },
                    { name: 'items', value: '[{"id":3}]', isDisabled: true },
                    { name: 'empty', value: [] },
                  ],
                },
              },
            },
          },
        },
        example: 'default',
        contentType: 'multipart/form-data',
      }),
    ).toEqual({
      mimeType: 'multipart/form-data',
      params: [
        { name: 'items', value: '{"id":1}', contentType: 'application/vnd.example+json' },
        { name: 'items', value: '{"id":2}', contentType: 'application/vnd.example+json' },
      ],
    })
  })
  it('restores array rows declared beside a resolved root reference', () => {
    expect(
      processBody({
        requestBody: {
          content: {
            'multipart/form-data': {
              schema: {
                $ref: '#/components/schemas/Body',
                '$ref-value': { type: 'object' },
                properties: { tags: { type: 'array', items: { type: 'string' } } },
              },
              examples: { default: { value: [{ name: 'tags', value: '["a","b"]' }] } },
            },
          },
        },
        example: 'default',
        contentType: 'multipart/form-data',
      }),
    ).toEqual({
      mimeType: 'multipart/form-data',
      params: [
        { name: 'tags', value: 'a' },
        { name: 'tags', value: 'b' },
      ],
    })
  })
  it.each(['application/xml', 'text/xml', 'application/problem+xml; charset=utf-8'])(
    'shares schema-aware XML body serialization for %s',
    (contentType) => {
      const requestBody = {
        content: {
          [contentType]: {
            schema: coerceValue(SchemaObjectSchema, {
              type: 'object',
              xml: { name: 'person' },
              properties: {
                id: { example: 7, xml: { attribute: true } },
                names: { type: 'array', example: ['Ada', 'Grace'], items: { type: 'string', xml: { name: 'name' } } },
              },
            }),
          },
        },
      }
      expect(processBody({ requestBody, contentType })).toStrictEqual({
        mimeType: contentType,
        text: '<?xml version="1.0" encoding="UTF-8"?>\n<person id="7">\n  <name>Ada</name>\n  <name>Grace</name>\n</person>',
      })
    },
  )
  it.each([false, true])('includes upgraded multipart uploads with array=%s (issue #11049)', (array) => {
    const file = { contentMediaType: 'application/octet-stream' }
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: { file: array ? { type: 'array', items: file } : file, title: { type: 'string' } },
    })
    const original = structuredClone(schema)
    const result = processBody({
      requestBody: { content: { 'multipart/form-data': { schema } } },
      contentType: 'multipart/form-data',
    })
    expect(result).toStrictEqual({
      mimeType: 'multipart/form-data',
      params: [
        { name: 'file', value: '@filename', fileName: 'filename' },
        { name: 'title', value: '' },
      ],
    })
    expect(schema).toStrictEqual(original)
    const curl = snippetz().print('shell', 'curl', {
      url: 'https://example.com/avatar',
      method: 'POST',
      postData: result,
    })
    expect(curl).toContain("--form 'file=@filename'")
    const python = snippetz().print('python', 'requests', {
      url: 'https://example.com/avatar',
      method: 'POST',
      postData: result,
    })
    expect(python).toContain('open("filename", "rb")')
  })

  it.each(['application/octet-stream', 'image/png', 'application/pdf'])(
    'uses a file placeholder for an empty upgraded %s body',
    (contentType) => {
      const result = processBody({
        requestBody: { content: { [contentType]: { schema: coerceValue(SchemaObjectSchema, {}) } } },
        contentType,
      })
      expect(result).toStrictEqual({ mimeType: contentType, text: '@filename', _fileName: 'filename' })
      expect(
        snippetz().print('shell', 'curl', {
          url: 'https://example.com/blob',
          method: 'PUT',
          postData: result,
        }),
      ).toContain("--data-binary '@filename'")
    },
  )

  it.each(['3.1.2', '3.2.1'])(
    'recognizes raw binary bodies with and without a schema in OpenAPI %s',
    (openapiVersion) => {
      const contentType = 'image/png'
      const schema = coerceValue(SchemaObjectSchema, { contentMediaType: contentType })

      for (const media of [{}, { schema }]) {
        expect(
          processBody({ requestBody: { content: { [contentType]: media } }, contentType, openapiVersion }),
        ).toStrictEqual({ mimeType: contentType, text: '@filename', _fileName: 'filename' })
      }
    },
  )

  it.each([
    { $id: 'https://example.com/image' },
    { deprecated: true, writeOnly: true },
    { $defs: { title: { type: 'string' } } },
  ])('infers a binary upload from a PNG schema with metadata %j', (metadata) => {
    const contentType = 'image/png'
    const schema = coerceValue(SchemaObjectSchema, { contentMediaType: contentType, ...metadata })

    expect(
      processBody({ requestBody: { content: { [contentType]: { schema } } }, contentType, openapiVersion: '3.2.1' }),
    ).toStrictEqual({ mimeType: contentType, text: '@filename', _fileName: 'filename' })
  })

  it('omits a read-only binary schema from a request body', () => {
    const contentType = 'image/png'
    const schema = coerceValue(SchemaObjectSchema, { contentMediaType: contentType, readOnly: true })

    expect(
      processBody({ requestBody: { content: { [contentType]: { schema } } }, contentType, openapiVersion: '3.2.1' }),
    ).toBeUndefined()
  })

  it('only infers an upload for a schema-less binary media type in OpenAPI 3.1 or later', () => {
    for (const [contentType, openapiVersion] of [
      ['application/json', '3.2.1'],
      ['text/plain', '3.2.1'],
      ['application/jsonl', '3.2.1'],
      ['application/yaml', '3.2.1'],
      ['application/x-yaml', '3.2.1'],
      ['Application/Vnd.Example+YAML; charset=utf-8', '3.2.1'],
      ['application/edn', '3.2.1'],
      ['application/graphql', '3.2.1'],
      ['application/javascript', '3.2.1'],
      ['application/x-www-form-urlencoded; charset=utf-8', '3.2.1'],
      ['application/*', '3.2.1'],
      ['image/png', '3.0.4'],
    ] as const) {
      expect(
        processBody({ requestBody: { content: { [contentType]: {} } }, contentType, openapiVersion }),
      ).toBeUndefined()
    }
  })

  it.each([
    ['application/json', {}, 'null'],
    ['text/plain', {}, 'null'],
    ['application/octet-stream', { example: null }, 'null'],
    ['application/octet-stream', { const: null }, 'null'],
    ['application/octet-stream', { allOf: [{ const: null }, { contentMediaType: 'image/png' }] }, 'null'],
    ['application/octet-stream', { type: 'string', contentEncoding: 'base64' }, 'c2NhbGFy'],
    ['image/png', { type: 'string', contentMediaType: 'image/png', contentEncoding: 'base64' }, 'c2NhbGFy'],
    ['image/png', { contentMediaType: 'image/png', deprecated: true, example: '@sample' }, '@sample'],
    ['application/yaml', { contentMediaType: 'application/yaml' }, 'null'],
    ['application/jsonl', {}, 'null\n'],
  ])('preserves existing body generation for %s and %j', (contentType, definition, text) => {
    expect(
      processBody({
        requestBody: { content: { [contentType]: { schema: coerceValue(SchemaObjectSchema, definition) } } },
        contentType,
      }),
    ).toStrictEqual({ mimeType: contentType, text })
  })
})
