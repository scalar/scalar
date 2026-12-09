import type { HttpMethod } from '@scalar/helpers/http/http-methods'
import type { XScalarEnvironment } from '@scalar/workspace-store/schemas/extensions/document/x-scalar-environments'
import type { ExampleObject } from '@scalar/workspace-store/schemas/v3.2/strict/example'
import type { ParameterObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { OperationObject } from '@scalar/workspace-store/schemas/v3.2/strict/operation'
import type { ServerObject } from '@scalar/workspace-store/schemas/v3.2/strict/server'
import { assert, describe, expect, it } from 'vitest'

import type { SecuritySchemeObjectSecret } from '@/request-example/builder/security/secret-types'

import { buildRequest, resolveExecutableRequestUrl } from './build-request'
import { requestFactory } from './request-factory'

type ExtendedParameter = ParameterObject & { value: string }

const createParameter = (
  overrides: Partial<ExtendedParameter> & Pick<ExtendedParameter, 'name' | 'in' | 'value'>,
  examples?: Record<string, ExampleObject>,
): ExtendedParameter =>
  ({
    required: true,
    ...(examples && { examples }),
    ...overrides,
  }) as ExtendedParameter

const emptyEnvironment: XScalarEnvironment = {
  color: '#FFFFFF',
  variables: [],
}

type FactoryArgs = Parameters<typeof requestFactory>[0]

const createBaseArgs = (overrides: Partial<FactoryArgs> = {}): FactoryArgs => ({
  path: '/v1/users',
  method: 'get',
  exampleName: 'default',
  environment: emptyEnvironment,
  globalCookies: [],
  proxyUrl: 'https://proxy.scalar.com',
  server: null,
  defaultHeaders: {},
  isElectron: false,
  selectedSecuritySchemes: [],
  operation: { parameters: [] },
  ...overrides,
})

describe('requestFactory', () => {
  it.each([
    { allowReserved: false, encoded: 'https%3A%2F%2Fexample.test%2Fa%2Cb' },
    { allowReserved: true, encoded: 'https://example.test/a%2Cb' },
  ])(
    'delimits non-exploded query arrays after substitution with allowReserved=$allowReserved',
    ({ allowReserved, encoded }) => {
      const { request } = requestFactory(
        createBaseArgs({
          path: '/items',
          server: { url: 'https://api.example.test?color=base&existing=1' },
          proxyUrl: '',
          operation: {
            parameters: [
              {
                name: 'color',
                in: 'query',
                style: 'form',
                explode: false,
                allowReserved,
                schema: { type: 'array', items: { type: 'string' } },
                example: '["{{shade}}","green, yellow"]',
              },
            ],
          },
        }),
      )

      const variables = { shade: 'https://example.test/a,b' }
      expect(request.query.get('color')).toBe('{{shade}},green, yellow')
      expect(resolveExecutableRequestUrl(request, variables)).toBe(
        `https://api.example.test/items?color=${encoded},green%2C%20yellow&existing=1`,
      )
      const built = buildRequest(request, { envVariables: variables })
      assert(built.ok)
      expect(built.data.requestPayload[0]).toBe(
        `https://api.example.test/items?color=${encoded},green%2C%20yellow&existing=1`,
      )

      request.query.set('color', 'edited/value')
      expect(resolveExecutableRequestUrl(request, variables)).toBe(
        `https://api.example.test/items?color=${allowReserved ? 'edited/value' : 'edited%2Fvalue'}&existing=1`,
      )
    },
  )

  it.each([
    { style: 'matrix', expected: ';id=abc' },
    { style: 'label', expected: '.abc' },
    { style: 'simple', expected: 'abc' },
    { style: undefined, expected: 'abc' },
  ])('uses path style $style for sending and copying the request URL', ({ style, expected }) => {
    const { request } = requestFactory(
      createBaseArgs({
        path: '/items/{id}',
        server: { url: 'https://api.example.test' },
        proxyUrl: '',
        openapiVersion: '3.1.0',
        operation: {
          parameters: [{ name: 'id', in: 'path', required: true, style, schema: { type: 'string' }, example: 'abc' }],
        },
      }),
    )

    const built = buildRequest(request, { envVariables: {} })
    assert(built.ok)
    expect(built.data.requestPayload[0]).toBe(`https://api.example.test/items/${expected}`)
    expect(resolveExecutableRequestUrl(request, {})).toBe(`https://api.example.test/items/${expected}`)
  })

  it.each([
    { style: 'matrix', explode: false, expected: ';id=a%2Fb%2Cc,d%3Fe%3Bf%21' },
    { style: 'matrix', explode: true, expected: ';id=a%2Fb%2Cc;id=d%3Fe%3Bf%21' },
    { style: 'label', explode: false, expected: '.a%2Fb%2Cc,d%3Fe%3Bf%21' },
    { style: 'label', explode: true, expected: '.a%2Fb%2Cc.d%3Fe%3Bf%21' },
  ])('encodes array items before expanding $style with explode=$explode', ({ style, explode, expected }) => {
    const { request } = requestFactory(
      createBaseArgs({
        path: '/items/{id}',
        server: { url: 'https://api.example.test' },
        proxyUrl: '',
        openapiVersion: '3.0.4',
        operation: {
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              style,
              explode,
              schema: { type: 'array', items: { type: 'string' } },
              example: '["{{first}}","d?e;f!"]',
            },
          ],
        },
      }),
    )

    const built = buildRequest(request, { envVariables: { first: 'a/b,c' } })
    assert(built.ok)
    expect(built.data.requestPayload[0]).toBe(`https://api.example.test/items/${expected}`)
  })

  it.each([
    { style: 'matrix', explode: false, expected: ';id=k%3D1,a%23b,k%3B2,c%25d' },
    { style: 'matrix', explode: true, expected: ';k%3D1=a%23b;k%3B2=c%25d' },
    { style: 'label', explode: false, expected: '.k%3D1,a%23b,k%3B2,c%25d' },
    { style: 'label', explode: true, expected: '.k%3D1=a%23b.k%3B2=c%25d' },
  ])('encodes object entries before expanding $style with explode=$explode', ({ style, explode, expected }) => {
    const { request } = requestFactory(
      createBaseArgs({
        path: '/items/{id}',
        server: { url: 'https://api.example.test' },
        proxyUrl: '',
        openapiVersion: '3.2.1',
        operation: {
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              style,
              explode,
              schema: { type: 'object' },
              example: { 'k=1': 'a#b', 'k;2': 'c%d' },
            },
          ],
        },
      }),
    )

    const built = buildRequest(request, { envVariables: {} })
    assert(built.ok)
    expect(built.data.requestPayload[0]).toBe(`https://api.example.test/items/${expected}`)
  })

  it.each([
    { openapiVersion: '3.0.4', style: 'matrix', expected: ';id' },
    { openapiVersion: '3.1.2', style: 'label', expected: '.' },
    { openapiVersion: '3.2.1', style: 'matrix', expected: '' },
    { openapiVersion: '3.2.1', style: 'label', expected: '' },
  ])('expands a null $style value using OpenAPI $openapiVersion', ({ openapiVersion, style, expected }) => {
    const { request } = requestFactory(
      createBaseArgs({
        path: '/items/prefix{id}',
        server: { url: 'https://api.example.test' },
        proxyUrl: '',
        openapiVersion,
        operation: {
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              style,
              schema: { type: ['string', 'null'] },
              example: null,
            },
          ],
        },
      }),
    )

    expect(resolveExecutableRequestUrl(request, {})).toBe(`https://api.example.test/items/prefix${expected}`)
  })

  it('preserves styled path expansion after a request hook replaces the preview value', () => {
    const { request } = requestFactory(
      createBaseArgs({
        path: '/items/{id}',
        server: { url: 'https://api.example.test' },
        proxyUrl: '',
        operation: {
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              style: 'matrix',
              schema: { type: 'string' },
              example: 'original',
            },
          ],
        },
      }),
    )
    request.path.variables.id = 'updated/123'

    const built = buildRequest(request, { envVariables: {} })
    assert(built.ok)
    expect(built.data.requestPayload[0]).toBe('https://api.example.test/items/;id=updated%2F123')
  })

  it('preserves URL normalization for authored segments outside the label expansion', () => {
    const { request } = requestFactory(
      createBaseArgs({
        path: '/prefix/../items/{id}',
        server: { url: 'https://api.example.test/v1/../v2' },
        proxyUrl: '',
        operation: {
          parameters: [
            { name: 'id', in: 'path', required: true, style: 'label', schema: { type: 'string' }, example: 'abc' },
          ],
        },
      }),
    )

    const built = buildRequest(request, { envVariables: {} })
    assert(built.ok)
    expect(built.data.requestPayload[0]).toBe('https://api.example.test/v2/items/.abc')
  })

  it.each([
    { name: 'id', value: '' },
    { name: 'id', value: null },
    { name: 'id/part', value: '.' },
    { name: 'id?part', value: '.' },
    { name: 'id#part', value: '.' },
  ])('explains why label parameter $name with value $value cannot form a path segment', ({ name, value }) => {
    const { request } = requestFactory(
      createBaseArgs({
        path: `/items/{${name}}`,
        server: { url: 'https://api.example.test' },
        proxyUrl: '',
        openapiVersion: '3.1.2',
        operation: {
          parameters: [
            { name, in: 'path', required: true, style: 'label', schema: { type: ['string', 'null'] }, example: value },
          ],
        },
      }),
    )

    const message =
      'A label-style path parameter produces a dot segment that browsers remove. Enter a value that keeps the segment from becoming "." or "..".'
    expect(buildRequest(request, { envVariables: {} })).toStrictEqual({
      ok: false,
      error: 'INVALID_REQUEST_FACTORY_URL',
      message,
    })
    expect(() => resolveExecutableRequestUrl(request, {})).toThrow(message)
  })

  it.each([
    { version: '3.2.0', allowReserved: true, expected: 'a:b%2Fc' },
    { version: '3.2.1', allowReserved: false, expected: 'a%3Ab%2Fc' },
    { version: '3.2.1', allowReserved: undefined, expected: 'a%3Ab%2Fc' },
    { version: '3.1.2', allowReserved: true, expected: 'a%3Ab%2Fc' },
    { version: '3.0.4', allowReserved: true, expected: 'a%3Ab%2Fc' },
    { version: undefined, allowReserved: true, expected: 'a%3Ab%2Fc' },
  ])('respects path allowReserved=$allowReserved for OpenAPI $version', ({ version, allowReserved, expected }) => {
    const { request } = requestFactory(
      createBaseArgs({
        path: '/{id}',
        server: { url: 'https://example.com' },
        proxyUrl: '',
        openapiVersion: version,
        operation: {
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              allowReserved,
              schema: { type: 'string' },
              examples: { default: { dataValue: '{{id}}' } },
            },
          ],
        },
      }),
    )
    const built = buildRequest(request, { envVariables: { id: 'a:b/c' } })
    assert(built.ok)
    expect(String(built.data.requestPayload[0])).toBe(`https://example.com/${expected}`)
  })

  it('keeps authored serialized path examples intact with reserved expansion enabled', () => {
    const { request } = requestFactory(
      createBaseArgs({
        path: '/{id}',
        server: { url: 'https://example.com' },
        proxyUrl: '',
        openapiVersion: '3.2.1',
        operation: {
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              allowReserved: true,
              style: 'matrix',
              schema: { type: 'string' },
              examples: { default: { serializedValue: ';id=a%2fb%3Fc' } },
            },
          ],
        },
      }),
    )
    const built = buildRequest(request, { envVariables: {} })
    assert(built.ok)
    expect(built.data.requestPayload[0]).toBe('https://example.com/;id=a%2fb%3Fc')
  })

  it('preserves reserved path encoding after a request hook overrides the preview value', () => {
    const { request } = requestFactory(
      createBaseArgs({
        path: '/{id}',
        server: { url: 'https://example.com' },
        proxyUrl: '',
        openapiVersion: '3.2.1',
        operation: {
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              allowReserved: true,
              schema: { type: 'string' },
              examples: { default: { dataValue: 'original' } },
            },
          ],
        },
      }),
    )
    request.path.variables.id = 'a:b/c'
    const built = buildRequest(request, { envVariables: {} })
    assert(built.ok)
    expect(String(built.data.requestPayload[0])).toBe('https://example.com/a:b%2Fc')
  })

  it.each(['3.2.0', '3.2.1'])('stops invalid structured cookie requests for %s', (openapiVersion) => {
    const { request } = requestFactory(
      createBaseArgs({
        openapiVersion,
        operation: {
          parameters: [
            { name: 'color', in: 'cookie', explode: false, examples: { default: { value: ['blue', 'black'] } } },
          ],
        },
      }),
    )
    expect(request.cookies).toStrictEqual([])
    expect(buildRequest(request, { envVariables: {} })).toStrictEqual({
      ok: false,
      error: 'BUILD_REQUEST_FAILED',
      message:
        'Cookie parameter "color" cannot serialize an array or object with style: form and explode: false because comma-separated cookie values are invalid. Use style: cookie with explode: true.',
    })
  })

  it.each(['3.0.4', '3.1.2', undefined])('preserves cookie serialization for version %s', (openapiVersion) => {
    const { request } = requestFactory(
      createBaseArgs({
        openapiVersion,
        operation: {
          parameters: [
            { name: 'color', in: 'cookie', explode: false, examples: { default: { value: ['blue', 'black'] } } },
          ],
        },
      }),
    )
    expect(request.cookieErrors).toBeUndefined()
    expect(request.cookies.map(({ name, value }) => ({ name, value }))).toStrictEqual([
      { name: 'color', value: 'blue,black' },
    ])
  })

  it.each(['get', 'PURGE', 'purge', 'customMethod'])(
    'sends a referenced whole-query parameter with method %s after environment substitution',
    (method) => {
      const { request } = requestFactory(
        createBaseArgs({
          method,
          server: { url: 'https://example.com' },
          proxyUrl: '',
          operation: {
            parameters: [
              {
                $ref: '#/components/parameters/Search',
                '$ref-value': {
                  name: 'metadata',
                  in: 'querystring',
                  required: true,
                  content: { 'application/x-www-form-urlencoded': { example: { q: '{{term}}' } } },
                },
              },
            ],
          },
        }),
      )
      const result = buildRequest(request, { envVariables: { term: 'a + b' } })
      assert(result.ok)
      expect(result.data.requestPayload[0]).toBe('https://example.com/v1/users?q=a+%2B+b')
      expect(result.data.requestPayload[1].body).toBe(null)
      expect(result.data.requestPayload[1].method).toBe(method === 'get' ? 'GET' : method)
      expect(request.query.toString()).toBe('')
    },
  )

  it.each(['COPY', 'copy', 'customMethod', 'Get', 'pAtCh'])('preserves additional method %s', (method) => {
    const { request } = requestFactory(createBaseArgs({ method }))
    expect(request.method).toBe(method)
  })

  it('does not include default headers disabled for the example', () => {
    const operation: OperationObject = {
      parameters: [],
      'x-scalar-disable-parameters': {
        'default-headers': {
          default: {
            accept: true,
          },
        },
      },
    }

    const { request } = requestFactory(
      createBaseArgs({
        operation,
        defaultHeaders: { Accept: '*/*', 'X-Custom': 'yes' },
      }),
    )

    expect(request.headers.get('Accept')).toBeNull()
    expect(request.headers.get('X-Custom')).toBe('yes')
  })

  it('returns a factory with empty base URL when server is null', () => {
    const { request } = requestFactory(createBaseArgs())

    expect(request.baseUrl).toBe('')
    expect(request.path.raw).toBe('/v1/users')
    expect(request.method).toBe('GET')
    expect(request.body).toBe(null)
    expect(request.cache).toBe('default')
    expect(request.security).toEqual([])
    expect(request.cookies).toEqual([])
    expect(request.query.toString()).toBe('')
    expect(request.path.variables).toEqual({})
    expect(request.proxyUrl).toBe('https://proxy.scalar.com')
    expect(request.options?.isElectron).toBe(false)
    expect(request.allowedReservedQueryParameters?.size).toBe(0)
  })

  it('resolves server URL template using server variable defaults', () => {
    const server: ServerObject = {
      url: 'https://{region}.example.com',
      variables: {
        region: {
          default: 'eu',
          enum: ['eu', 'us'],
        },
      },
    }

    const { request } = requestFactory(createBaseArgs({ server }))

    expect(request.baseUrl).toBe('https://eu.example.com')
  })

  it.each<{ name: string; server: ServerObject; baseUrl: string; url: string }>([
    {
      name: 'an empty string default at the end of the host',
      server: { url: 'https://api.example.com{basePath}', variables: { basePath: { default: '' } } },
      baseUrl: 'https://api.example.com',
      url: 'https://api.example.com/p',
    },
    {
      name: 'an empty string default in the path',
      server: { url: 'https://api.example.com/{path}', variables: { path: { default: '' } } },
      baseUrl: 'https://api.example.com/',
      url: 'https://api.example.com/p',
    },
    {
      name: 'an empty string default for the Galaxy server',
      server: {
        url: '{protocol}://void.scalar.com/{path}',
        variables: { protocol: { default: 'https' }, path: { default: '' } },
      },
      baseUrl: 'https://void.scalar.com/',
      url: 'https://void.scalar.com/p',
    },
    {
      name: 'an empty string default that is part of the enum',
      server: {
        url: 'https://api.example.com{basePath}',
        variables: { basePath: { default: '', enum: ['', '/v2'] } },
      },
      baseUrl: 'https://api.example.com',
      url: 'https://api.example.com/p',
    },
  ])('builds the request URL for $name', ({ server, baseUrl, url }) => {
    const { request } = requestFactory(createBaseArgs({ server, path: '/p', proxyUrl: '' }))
    const built = buildRequest(request, { envVariables: {} })
    assert(built.ok)

    expect(request.baseUrl).toBe(baseUrl)
    expect(String(built.data.requestPayload[0])).toBe(url)
  })

  it('keeps the placeholder of a server variable that is missing from the variables map', () => {
    const server: ServerObject = {
      url: 'https://api.example.com/{basePath}',
      variables: { other: { default: '' } },
    }

    const { request } = requestFactory(createBaseArgs({ server }))

    expect(request.baseUrl).toBe('https://api.example.com/{basePath}')
  })

  it('uses a static server URL when there are no variables', () => {
    const server: ServerObject = {
      url: 'https://api.example.com/v1',
    }

    const { request } = requestFactory(createBaseArgs({ server }))

    expect(request.baseUrl).toBe('https://api.example.com/v1')
  })

  it('merges default headers with parameter headers and lets parameters override defaults', () => {
    const { request } = requestFactory(
      createBaseArgs({
        defaultHeaders: {
          Accept: 'application/json',
          'X-Shared': 'from-default',
        },
        operation: {
          parameters: [
            createParameter(
              { name: 'X-Shared', in: 'header', value: 'from-param' },
              { default: { value: 'from-param' } },
            ),
            createParameter({ name: 'X-Api-Key', in: 'header', value: 'secret' }, { default: { value: 'secret' } }),
          ],
        } as OperationObject,
      }),
    )

    expect(request.headers.get('Accept')).toBe('application/json')
    expect(request.headers.get('X-Shared')).toBe('from-param')
    expect(request.headers.get('X-Api-Key')).toBe('secret')
  })

  it('does not build a body for GET even when the operation defines a request body', () => {
    const { request } = requestFactory(
      createBaseArgs({
        method: 'get',
        operation: {
          parameters: [],
          requestBody: {
            content: {
              'application/json': {
                examples: {
                  default: { value: '{"a":1}' },
                },
              },
            },
          },
        } as OperationObject,
      }),
    )

    expect(request.body).toBe(null)
  })

  it.each(['post', 'QUERY', 'PROPFIND', 'customMethod'])(
    'builds a JSON body for %s when an example exists',
    (method) => {
      const { request } = requestFactory(
        createBaseArgs({
          method,
          operation: {
            requestBody: {
              content: {
                'application/json': {
                  examples: {
                    default: { value: '{"name":"Ada"}' },
                  },
                },
              },
            },
          } as OperationObject,
        }),
      )

      expect(request.body).toEqual({
        mode: 'raw',
        value: '{"name":"Ada"}',
      })
    },
  )

  it.each(['delete', 'query'] as const)('builds a body for %s when the method allows a body', (method) => {
    const { request } = requestFactory(
      createBaseArgs({
        method,
        operation: {
          requestBody: {
            content: {
              'application/json': {
                examples: {
                  default: { value: '{}' },
                },
              },
            },
          },
        } as OperationObject,
      }),
    )

    expect(request.body).toEqual({
      mode: 'raw',
      value: '{}',
    })
  })

  it('normalizes the method to uppercase', () => {
    const methods: HttpMethod[] = ['post', 'patch', 'put', 'query']

    for (const method of methods) {
      const { request } = requestFactory(createBaseArgs({ method }))
      expect(request.method).toBe(method.toUpperCase())
    }
  })

  it('removes Content-Type when the body is multipart form-data so the runtime can set the boundary', () => {
    const { request } = requestFactory(
      createBaseArgs({
        method: 'post',
        defaultHeaders: {
          'Content-Type': 'application/json',
        },
        operation: {
          requestBody: {
            content: {
              'multipart/form-data': {
                examples: {
                  default: {
                    value: [{ name: 'note', value: 'hello' }],
                  },
                },
              },
            },
          },
        } as OperationObject,
      }),
    )

    assert(request.body?.mode === 'formdata')
    expect(request.headers.get('Content-Type')).toBe(null)
  })

  it('removes Content-Type when the body is URL-encoded', () => {
    const { request } = requestFactory(
      createBaseArgs({
        method: 'post',
        defaultHeaders: {
          'Content-Type': 'text/plain',
        },
        operation: {
          requestBody: {
            content: {
              'application/x-www-form-urlencoded': {
                examples: {
                  default: {
                    value: [{ name: 'a', value: '1' }],
                  },
                },
              },
            },
          },
        } as OperationObject,
      }),
    )

    assert(request.body?.mode === 'urlencoded')
    expect(request.headers.get('Content-Type')).toBe(null)
  })

  it('keeps Content-Type for a raw JSON body', () => {
    const { request } = requestFactory(
      createBaseArgs({
        method: 'post',
        defaultHeaders: {
          'Content-Type': 'application/json',
        },
        operation: {
          requestBody: {
            content: {
              'application/json': {
                examples: {
                  default: { value: '{}' },
                },
              },
            },
          },
        } as OperationObject,
      }),
    )

    assert(request.body?.mode === 'raw')
    expect(request.headers.get('Content-Type')).toBe('application/json')
  })

  it('forwards requestBodyCompositionSelection into buildRequestBody', () => {
    const { request } = requestFactory(
      createBaseArgs({
        method: 'post',
        requestBodyCompositionSelection: {
          'requestBody.anyOf': 1,
        },
        operation: {
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  __scalar_: '',
                  anyOf: [
                    {
                      type: 'object',
                      properties: {
                        branch: { type: 'string', default: 'a' },
                      },
                    },
                    {
                      type: 'object',
                      properties: {
                        branch: { type: 'string', default: 'b' },
                      },
                    },
                  ],
                },
              },
            },
          },
        } as OperationObject,
      }),
    )

    assert(request.body?.mode === 'raw')
    expect(typeof request.body.value).toBe('string')
    expect(request.body.value).toContain('b')
  })

  it('forwards isElectron through request.options', () => {
    const { request } = requestFactory(
      createBaseArgs({
        isElectron: true,
      }),
    )

    expect(request.options?.isElectron).toBe(true)
  })

  it('merges workspace cookies with cookies produced from operation parameters', () => {
    const { request } = requestFactory(
      createBaseArgs({
        globalCookies: [
          {
            name: 'workspace',
            value: 'w1',
            domain: 'example.com',
          },
        ],
        operation: {
          parameters: [createParameter({ name: 'fromParam', in: 'cookie', value: 'p1' }, { default: { value: 'p1' } })],
        } as OperationObject,
      }),
    )

    expect(request.cookies).toHaveLength(2)
    expect(request.cookies[0]).toMatchObject({ name: 'workspace', value: 'w1', isDisabled: false })
    expect(request.cookies[1]).toMatchObject({ name: 'fromParam', value: 'p1' })
  })

  it('marks a global cookie disabled when x-scalar-disable-parameters targets it for the active example', () => {
    const { request } = requestFactory(
      createBaseArgs({
        exampleName: 'default',
        globalCookies: [
          {
            name: 'Session',
            value: 'abc',
            domain: 'api.example.com',
          },
        ],
        operation: {
          parameters: [],
          'x-scalar-disable-parameters': {
            'global-cookies': {
              default: {
                session: true,
              },
            },
          },
        } as OperationObject,
      }),
    )

    expect(request.cookies[0]?.isDisabled).toBe(true)
  })

  it('does not apply global-cookie disables from a different example key', () => {
    const { request } = requestFactory(
      createBaseArgs({
        exampleName: 'staging',
        globalCookies: [
          {
            name: 'Session',
            value: 'abc',
            domain: 'api.example.com',
          },
        ],
        operation: {
          parameters: [],
          'x-scalar-disable-parameters': {
            'global-cookies': {
              default: {
                session: true,
              },
            },
          },
        } as OperationObject,
      }),
    )

    expect(request.cookies[0]?.isDisabled).toBe(false)
  })

  it('preserves isDisabled on a global cookie when already set', () => {
    const { request } = requestFactory(
      createBaseArgs({
        globalCookies: [
          {
            name: 'a',
            value: '1',
            domain: 'x.com',
            isDisabled: true,
          },
        ],
      }),
    )

    expect(request.cookies[0]?.isDisabled).toBe(true)
  })

  it('uses no-store cache and no-cache headers when Accept is text/event-stream', () => {
    const { request } = requestFactory(
      createBaseArgs({
        defaultHeaders: {
          Accept: 'text/event-stream',
        },
      }),
    )

    expect(request.cache).toBe('no-store')
    expect(request.headers.get('Cache-Control')).toBe('no-cache')
    expect(request.headers.get('Pragma')).toBe('no-cache')
  })

  it('detects SSE accept values case-insensitively', () => {
    const { request } = requestFactory(
      createBaseArgs({
        defaultHeaders: {
          Accept: 'Text/Event-Stream; charset=utf-8',
        },
      }),
    )

    expect(request.cache).toBe('no-store')
  })

  it('leaves cache as default when Accept is not event-stream', () => {
    const { request } = requestFactory(
      createBaseArgs({
        defaultHeaders: {
          Accept: 'application/json',
        },
      }),
    )

    expect(request.cache).toBe('default')
    expect(request.headers.get('Pragma')).toBe(null)
  })

  it('maps selected security schemes through buildRequestSecurity', () => {
    const selected: SecuritySchemeObjectSecret[] = [
      {
        type: 'apiKey',
        name: 'X-Token',
        in: 'header',
        'x-scalar-secret-token': 'hdr',
      } as SecuritySchemeObjectSecret,
      {
        type: 'apiKey',
        name: 'token',
        in: 'query',
        'x-scalar-secret-token': 'qry',
      } as SecuritySchemeObjectSecret,
      {
        type: 'apiKey',
        name: 'sid',
        in: 'cookie',
        'x-scalar-secret-token': 'ck',
      } as SecuritySchemeObjectSecret,
      {
        type: 'http',
        scheme: 'basic',
        'x-scalar-secret-username': 'u',
        'x-scalar-secret-password': 'p',
      } as SecuritySchemeObjectSecret,
      {
        type: 'http',
        scheme: 'bearer',
        'x-scalar-secret-token': 'jwt',
      } as SecuritySchemeObjectSecret,
    ]

    const { request } = requestFactory(createBaseArgs({ selectedSecuritySchemes: selected }))

    expect(request.security).toEqual([
      { in: 'header', name: 'X-Token', value: 'hdr' },
      { in: 'query', name: 'token', value: 'qry' },
      { in: 'cookie', name: 'sid', value: 'ck' },
      { in: 'header', name: 'Authorization', format: 'basic', value: 'u:p' },
      { in: 'header', name: 'Authorization', format: 'bearer', value: 'jwt' },
    ])
  })

  it('exposes path variables and query params from parameters', () => {
    const { request } = requestFactory(
      createBaseArgs({
        path: '/items/{id}',
        operation: {
          parameters: [
            createParameter({ name: 'id', in: 'path', value: '42' }, { default: { value: '42' } }),
            createParameter({ name: 'q', in: 'query', value: 'find' }, { default: { value: 'find' } }),
          ],
        } as OperationObject,
      }),
    )

    expect(request.path.variables.id).toBe('42')
    expect(request.query.get('q')).toBe('find')
  })

  it('forwards allowReservedQueryParameters from buildRequestParameters', () => {
    const { request } = requestFactory(
      createBaseArgs({
        operation: {
          parameters: [
            {
              name: 'sort',
              in: 'query',
              required: true,
              allowReserved: true,
              schema: { type: 'string' },
              examples: {
                default: { value: 'name:asc', 'x-disabled': false },
              },
            },
          ] satisfies ParameterObject[],
        } as OperationObject,
      }),
    )

    expect(request.allowedReservedQueryParameters?.has('sort')).toBe(true)
    expect(request.query.get('sort')).toBe('name:asc')
  })
})
