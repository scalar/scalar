import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { type IncomingMessage, type ServerResponse, createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { parseYaml } from '@scalar/json-magic/bundle/plugins/node'
import { parseMarkdown } from '@scalar/markdown'
import type { ExternalDocumentationObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it, vi } from 'vitest'

import { createMarkdownFromOpenApi } from './create-markdown-from-openapi'
import { loadDocument } from './load-document'

describe('createMarkdownFromOpenApi', () => {
  it('preserves literal request and response examples in exported code fences', async () => {
    const result = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: { title: 'Status API', version: '1' },
      paths: {
        '/status': {
          post: {
            requestBody: {
              content: {
                'application/x-www-form-urlencoded': { example: 'name=A%20B&count=12' },
              },
            },
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'text/markdown': { schema: { type: 'string' }, example: '# Status\n\n```\nready\n```' },
                },
              },
            },
          },
        },
      },
    })

    expect(result).toContain('```text\nname=A%20B&count=12\n```')
    expect(result).toContain('````text\n# Status\n\n```\nready\n```\n````')
  })

  it.each([
    {
      name: 'dataValue',
      mediaType: 'application/yaml',
      content: { schema: { type: 'string' }, examples: { flag: { dataValue: 'false' } } },
      expected: 'false',
    },
    {
      name: 'schema examples',
      mediaType: 'text/yaml',
      content: { schema: { type: 'string', examples: ['null'] } },
      expected: 'null',
    },
    {
      name: 'legacy schema example',
      mediaType: 'application/yaml',
      content: { schema: { type: 'string', example: '' } },
      expected: '',
    },
    {
      name: 'generated example',
      mediaType: 'application/openapi+yaml',
      content: { schema: { type: 'string', const: '123' } },
      expected: '123',
    },
    {
      name: 'serializedValue',
      mediaType: 'application/yaml',
      content: { schema: { type: 'string' }, examples: { flag: { serializedValue: "'false'" } } },
      expected: 'false',
    },
    {
      name: 'authored YAML mapping',
      mediaType: 'application/yaml',
      content: { schema: { type: 'object' }, example: 'status: ready\nrecords: 12' },
      expected: { status: 'ready', records: 12 },
    },
  ])('preserves YAML values and types for $name', async ({ mediaType, content, expected }) => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.2.1',
        info: { title: 'Status API', version: '1' },
        paths: {
          '/status': { get: { responses: { '200': { description: 'OK', content: { [mediaType]: content } } } } },
        },
      },
      { operation: { path: '/status', method: 'get' } },
    )

    const examples = parseMarkdown(markdown).children.filter((node) => node.type === 'code')
    const parser = parseYaml()
    const parsed = await Promise.all(examples.map((example) => parser.exec(example.value)))
    expect(parsed.map((example) => (example.ok ? example.data : undefined))).toStrictEqual([expected])
  })

  it('resolves local URI security requirements in Node exports', async () => {
    const result = await createMarkdownFromOpenApi({
      openapi: '3.2.1',
      info: { title: 'URI auth', version: '1' },
      paths: {},
      security: [{ '#/components/securitySchemes/key': [] }],
      components: {
        securitySchemes: { key: { type: 'apiKey', in: 'header', name: 'X-Api-Key' } },
      },
    })
    expect(result).toContain('API key in header `X-Api-Key`')
  })

  it('resolves URI security through annotated reference chains', async () => {
    const result = await createMarkdownFromOpenApi({
      openapi: '3.2.1',
      info: { title: 'Referenced auth', version: '1' },
      paths: {},
      security: [{ '#/components/securitySchemes/key': [] }],
      components: {
        securitySchemes: {
          key: { $ref: '#/components/securitySchemes/alias', description: 'Use your account key.' },
          alias: { $ref: '#/components/securitySchemes/base', description: 'Inner description.' },
          base: { type: 'apiKey', in: 'header', name: 'X-Api-Key' },
        },
      },
    })
    expect(result).toContain(
      '- **#/components/securitySchemes/key**: API key in header `X-Api-Key`\n\n  Use your account key.',
    )
    expect(result).not.toContain('Inner description.')
  })

  it('preserves URI security scopes, alternatives, and named schemes for operations', async () => {
    const input = {
      openapi: '3.2.1',
      info: { title: 'URI auth', version: '1' },
      security: [{ '#/components/securitySchemes/key': [] }],
      paths: {
        '/items': {
          get: {
            security: [{ '#/components/securitySchemes/oauth': ['read', 'write'], key: [] }, {}],
            responses: { '200': { description: 'OK' } },
          },
          post: { security: [], responses: { '200': { description: 'OK' } } },
        },
      },
      components: {
        securitySchemes: {
          key: { type: 'apiKey', in: 'header', name: 'X-Api-Key' },
          oauth: {
            type: 'oauth2',
            flows: {
              clientCredentials: { tokenUrl: 'https://example.com/token', scopes: { read: 'Read', write: 'Write' } },
            },
          },
        },
      },
    }
    const original = structuredClone(input)
    const result = await createMarkdownFromOpenApi(input, { operation: { path: '/items', method: 'get' } })
    expect(result).toContain(
      '## Authentication\n\n- **#/components/securitySchemes/oauth**: OAuth 2.0: client credentials, token `https://example.com/token`, scopes: `read, write`\n- **key**: API key in header `X-Api-Key`\n\nOr:\n\nNo authentication required.',
    )
    const publicOperation = await createMarkdownFromOpenApi(input, { operation: { path: '/items', method: 'post' } })
    expect(publicOperation).toContain('## Authentication\n\nNo authentication required.')
    expect(publicOperation).not.toContain('API key in header')
    expect(input).toStrictEqual(original)
  })

  it.each(['3.0.4', '3.1.2', '3.2.1'])(
    'prefers named security schemes over URI interpretation in OpenAPI %s',
    async (openapi) => {
      const result = await createMarkdownFromOpenApi({
        openapi,
        info: { title: 'Named auth', version: '1' },
        paths: {},
        security: [{ '#/components/securitySchemes/key': [] }],
        components: {
          securitySchemes: {
            key: { type: 'apiKey', in: 'header', name: 'X-Other-Key' },
            '#/components/securitySchemes/key': { type: 'http', scheme: 'basic' },
          },
        },
      })
      expect(result).toContain('- **#/components/securitySchemes/key**: HTTP basic')
      expect(result).not.toContain('API key in header')
    },
  )

  it.each(['3.0.4', '3.1.2'])(
    'does not enable URI security requirements when upgrading OpenAPI %s',
    async (openapi) => {
      const result = await createMarkdownFromOpenApi({
        openapi,
        info: { title: 'Older auth', version: '1' },
        paths: {},
        security: [{ '#/components/securitySchemes/key': [] }, { key: [] }],
        components: { securitySchemes: { key: { type: 'apiKey', in: 'header', name: 'X-Api-Key' } } },
      })
      expect(result).toContain(
        '- **#/components/securitySchemes/key**\n\nOr:\n\n- **key**: API key in header `X-Api-Key`',
      )
    },
  )

  it('resolves external URI security from the entry file base and its relative $self', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'markdown-security-'))
    try {
      await mkdir(join(directory, 'canonical'))
      const entry = join(directory, 'openapi.json')
      const requirement = './auth.json#/components/securitySchemes/key'
      const document = {
        openapi: '3.2.1',
        info: { title: 'External auth', version: '1' },
        paths: { '/items': { get: { responses: { '200': { description: 'OK' } } } } },
        security: [{ [requirement]: [] }],
      }
      await writeFile(
        join(directory, 'auth.json'),
        JSON.stringify({
          openapi: '3.2.1',
          components: { securitySchemes: { key: { type: 'apiKey', in: 'header', name: 'X-Retrieval-Key' } } },
        }),
      )
      await writeFile(
        join(directory, 'canonical', 'auth.json'),
        JSON.stringify({
          openapi: '3.2.1',
          components: { securitySchemes: { key: { type: 'apiKey', in: 'header', name: 'X-Canonical-Key' } } },
        }),
      )
      await writeFile(entry, JSON.stringify(document))
      const options = { documentLoading: { basePath: directory } }
      const retrieved = await createMarkdownFromOpenApi(entry, options)
      expect(retrieved).toContain(`- **${requirement}**: API key in header \`X-Retrieval-Key\``)
      await writeFile(entry, JSON.stringify({ ...document, $self: './canonical/openapi.json' }))
      const canonical = await createMarkdownFromOpenApi(entry, options)
      expect(canonical).toContain(`- **${requirement}**: API key in header \`X-Canonical-Key\``)
      expect(canonical).not.toContain('X-Retrieval-Key')
      const inMemory = await createMarkdownFromOpenApi({ ...document, $self: './canonical/openapi.json' }, options)
      expect(inMemory).toContain(`- **${requirement}**: API key in header \`X-Canonical-Key\``)
      expect(inMemory).not.toContain('X-Retrieval-Key')
      const inherited = await createMarkdownFromOpenApi(entry, {
        ...options,
        operation: { path: '/items', method: 'get' },
      })
      expect(inherited).toContain(`- **${requirement}**: API key in header \`X-Canonical-Key\``)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it('keeps URI security bases separate and resolver metadata out of Markdown', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'markdown-security-'))
    try {
      const entry = join(directory, 'openapi.json')
      const paths = { '/a': { $ref: './a/api.json#/paths/~1items' }, '/b': { $ref: './b/api.json#/paths/~1items' } }
      await writeFile(
        entry,
        JSON.stringify({
          openapi: '3.2.1',
          $self: './openapi.json',
          info: { title: 'Referenced auth', version: '1' },
          paths,
        }),
      )
      for (const name of ['a', 'b']) {
        await mkdir(join(directory, name, 'canonical'), { recursive: true })
        await writeFile(
          join(directory, name, 'api.json'),
          JSON.stringify({
            openapi: '3.2.1',
            $self: './canonical/api.json',
            info: { title: name, version: '1' },
            paths: {
              '/items': {
                get: {
                  security: [{ './auth.json': ['read'] }],
                  responses: { '200': { description: 'OK' } },
                },
              },
            },
          }),
        )
        await writeFile(
          join(directory, name, 'canonical', 'auth.json'),
          JSON.stringify({
            type: 'apiKey',
            in: 'header',
            name: `X-${name}-Key`,
          }),
        )
      }
      const metadataKeys = [
        'x-scalar-original-refs',
        'x-scalar-security-uri-aliases',
        'x-scalar-original-security-keys',
      ]
      const loaded = await loadDocument(entry, { basePath: directory })
      // The identity hook does not emit the lifecycle plugin's original-reference metadata.
      expect(JSON.stringify(loaded)).not.toContain('x-scalar-original-refs')
      for (const key of metadataKeys.filter((key) => key !== 'x-scalar-original-refs')) {
        expect(JSON.stringify(loaded)).toContain(key)
      }
      const full = await createMarkdownFromOpenApi(entry, { documentLoading: { basePath: directory } })
      for (const key of metadataKeys) {
        expect(full).not.toContain(key)
      }
      for (const name of ['a', 'b']) {
        const result = await createMarkdownFromOpenApi(entry, {
          documentLoading: { basePath: directory },
          operation: { path: `/${name}`, method: 'get' },
        })
        expect(result).toContain(`API key in header \`X-${name}-Key\`, scopes: \`read\``)
        expect(result).not.toContain(`X-${name === 'a' ? 'b' : 'a'}-Key`)
        for (const key of metadataKeys) {
          expect(result).not.toContain(key)
        }
      }
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it('leaves unresolved URI security details out when local file access is disabled', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'markdown-security-'))
    try {
      const uri = join(directory, 'auth.json')
      await writeFile(uri, JSON.stringify({ type: 'apiKey', in: 'header', name: 'X-Private-Key' }))
      const result = await createMarkdownFromOpenApi({
        openapi: '3.2.1',
        info: { title: 'Restricted auth', version: '1' },
        paths: {},
        security: [{ [uri]: [] }],
      })
      expect(result).toContain(`- **${uri}**`)
      expect(result).not.toContain('X-Private-Key')
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it('uses migrated XML reference semantics for an older API description', async () => {
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.1.0',
      info: { title: 'Migrated XML', version: '1.0.0' },
      components: {
        schemas: { Address: { type: 'object', properties: { city: { type: 'string', example: 'Berlin' } } } },
      },
      paths: {
        '/address': {
          get: {
            responses: {
              '200': {
                description: 'Address',
                content: {
                  'application/xml': {
                    schema: {
                      type: 'object',
                      xml: { name: 'document' },
                      properties: { address: { $ref: '#/components/schemas/Address' } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
    expect(markdown).toContain('<document>\n  <Address>\n    <city>Berlin</city>\n  </Address>\n</document>')
  })

  it('retains XML reference wrappers when rendering with the TypeScript exporter', async () => {
    const result = await createMarkdownFromOpenApi({
      openapi: '3.2.0',
      info: { title: 'Reference XML', version: '1' },
      components: {
        schemas: {
          Person: {
            type: 'object',
            xml: { nodeType: 'none' },
            properties: { name: { type: 'string', example: 'Alice' } },
          },
        },
      },
      paths: {
        '/people': {
          get: {
            responses: {
              '200': {
                description: 'Person',
                content: {
                  'application/xml': {
                    schema: {
                      $ref: '#/components/schemas/Person',
                      xml: { name: 'envelope', nodeType: 'element' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
    expect(result).toContain('<envelope>\n  <name>Alice</name>\n</envelope>')
    expect(result).not.toContain('Unable to generate an XML example.')
  })

  it('shows a failed XML example instead of silently dropping an unsupported patterned property', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      const result = await createMarkdownFromOpenApi({
        openapi: '3.1.0',
        info: { title: 'Patterned XML', version: '1' },
        paths: {
          '/people': {
            get: {
              responses: {
                '200': {
                  description: 'Person',
                  content: {
                    'application/xml': {
                      example: { name: 'Alice' },
                      schema: {
                        type: 'object',
                        xml: { name: 'person' },
                        patternProperties: { '(name|title)': { type: 'string' } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      })
      expect(result).toContain('Unable to generate an XML example.')
      expect(result).not.toContain('```xml')
      expect(warning).toHaveBeenCalledWith(
        'Unable to generate an XML example:',
        expect.objectContaining({ code: 'unsupported-pattern', path: ['name'] }),
      )
    } finally {
      warning.mockRestore()
    }
  })

  it('preserves schema-free XML request and response examples', async () => {
    const result = await createMarkdownFromOpenApi({
      openapi: '3.2.0',
      info: { title: 'XML examples', version: '1' },
      paths: {
        '/messages': {
          post: {
            requestBody: {
              content: {
                'application/xml': {
                  examples: {
                    default: { serializedValue: '<request>supplied</request>' },
                  },
                },
              },
            },
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/xml': {
                    example: '<response>supplied</response>',
                  },
                },
              },
            },
          },
        },
      },
    })
    expect(result).toContain('```xml\n<request>supplied</request>\n```')
    expect(result).toContain('```xml\n<response>supplied</response>\n```')
  })

  it.each([
    ['3.0.3', 'application/json'],
    ['3.0.3', 'application/xml'],
    ['3.1.1', 'application/json'],
    ['3.1.1', 'application/xml'],
  ])('renders the declared OpenAPI version %s for %s responses', async (openapi, mediaType): Promise<void> => {
    const markdown = await createMarkdownFromOpenApi({
      openapi,
      info: { title: 'Test API', version: '1.0.0' },
      paths: {
        '/items': {
          get: {
            responses: { '200': { description: 'OK', content: { [mediaType]: { schema: { type: 'object' } } } } },
          },
        },
      },
    })

    expect(markdown).toContain(`- **OpenAPI Version:**\u00a0\`${openapi}\`\n`)
  })

  it('renders title, version and OpenAPI version', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
        description: 'Test description',
      },
      paths: {},
    }

    const markdown = `# Test API

- **OpenAPI Version:** \`3.1.1\`
- **API Version:** \`1.0.0\`

Test description`

    const result = await createMarkdownFromOpenApi(content)

    expect(result).toContain(markdown)
  })

  it('coerces document metadata before rendering', async () => {
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.1.0',
      info: { title: 'Coerced API', version: 12 },
      paths: {},
    })

    expect(markdown).toContain('# Coerced API')
    // A version that coercion dropped is left out instead of printed empty.
    expect(markdown).not.toContain('**API Version:**')
  })

  it('resolves an embedded schema resource without loading it as an external reference', async () => {
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: { title: 'Embedded resource', version: '1' },
      paths: {
        '/pets': {
          get: {
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: { $ref: 'https://schemas.example/pet.json#pet' },
                  },
                },
              },
            },
          },
        },
      },
      components: {
        schemas: {
          Pet: {
            $id: 'https://schemas.example/pet.json',
            $anchor: 'pet',
            type: 'object',
            properties: { name: { type: 'string' } },
          },
        },
      },
    })

    expect(markdown).toContain('name')
  })

  it('renders servers', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      servers: [
        {
          url: 'https://test.com',
          description: 'Test server',
        },
        {
          url: 'https://test.com/{version}',
          description: 'Test server v2',
          variables: {
            version: {
              default: 'v2',
              description: 'Test version',
            },
          },
        },
      ],
      paths: {},
    }

    const markdown = `# Test API

- **OpenAPI Version:** \`3.1.1\`
- **API Version:** \`1.0.0\`

<a id="scalar-context-global-servers"></a>

## Servers

- **URL:** \`https://test.com\`
  - **Description:** Test server
- **URL:** \`https://test.com/{version}\`
  - **Description:** Test server v2
  - **Variables:**
    - \`version\` (default: \`v2\`): Test version
`

    const result = await createMarkdownFromOpenApi(content)

    expect(result).toContain(markdown)
  })

  it('renders operations', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/test': {
          get: {
            summary: 'Test operation',
            description: 'Test description',
          },
        },
      },
    }

    const markdown = `# Test API

- **OpenAPI Version:** \`3.1.1\`
- **API Version:** \`1.0.0\`

## Contents

**Operations**

- [GET /test](#scalar-operation-get-test)

## Operations

<a id="scalar-operation-get-test"></a>

### Test operation

- **Method:** \`GET\`
- **Path:** \`/test\`

Test description`

    const result = await createMarkdownFromOpenApi(content)

    expect(result).toContain(markdown)
  })

  it('renders the API summary below the title', async () => {
    const result = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        summary: 'Manage *pets* in one place.',
        version: '1.0.0',
        description: 'Long description',
      },
      paths: {},
    })

    expect(result.trimEnd().split('\n\n')).toEqual([
      '# Test API',
      'Manage \\*pets\\* in one place.',
      expect.stringContaining('OpenAPI Version'),
      'Long description',
    ])
  })

  it('renders request body and response schemas', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/users': {
          post: {
            summary: 'Create user',
            description: 'Creates a new user',
            requestBody: {
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      name: { type: 'string', description: 'User name' },
                      email: { type: 'string', format: 'email' },
                    },
                    required: ['name', 'email'],
                  },
                },
              },
            },
            responses: {
              '201': {
                description: 'User created',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        name: { type: 'string' },
                        email: { type: 'string', format: 'email' },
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

    const result = await createMarkdownFromOpenApi(content)

    expect(result).toContain('Request body')
    expect(result).toContain('name')
    expect(result).toContain('email')
    expect(result).toContain('Responses')
    expect(result).toContain('201')
    expect(result).toContain('id')
  })

  it('renders only the contact details that are set', async () => {
    const render = async (contact: Record<string, string>): Promise<string | undefined> =>
      (
        await createMarkdownFromOpenApi({
          openapi: '3.1.1',
          info: { title: 'Test API', version: '1.0.0', contact },
          paths: {},
        })
      )
        .split('\n')
        .find((line) => line.includes('Contact:'))

    expect(await render({ email: 'api@example.com' })).toBe('- **Contact:** <api@example.com>')
    expect(await render({ name: '   ', email: 'api@example.com' })).toBe('- **Contact:** <api@example.com>')
    expect(await render({ name: '  API team  ', url: 'https://example.com' })).toBe(
      '- **Contact:** API team <https://example.com>',
    )
    expect(await render({})).toBeUndefined()
    expect(await render({ name: '   ' })).toBeUndefined()
  })

  it('expands a default response schema like any other status', async () => {
    const content = { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } }
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.0.3',
        info: { title: 'Pets', version: '1' },
        paths: {
          '/pets': {
            get: {
              operationId: 'listPets',
              responses: {
                '400': { description: 'Bad request', content },
                default: { description: 'Unexpected error', content },
              },
            },
          },
        },
        components: {
          schemas: {
            Error: {
              type: 'object',
              required: ['code', 'message'],
              properties: { code: { type: 'integer' }, message: { type: 'string' } },
            },
          },
        },
      },
      { operation: { operationId: 'listPets' } },
    )

    expect(markdown).toContain('### 400, default')
    expect(markdown).toContain('- **`code` (required)**: `integer`')
    expect(markdown).toContain('"message": ""')
  })

  it('renders the SPDX identifier of a license', async () => {
    const render = async (license: Record<string, string>) =>
      (
        await createMarkdownFromOpenApi({
          openapi: '3.1.1',
          info: { title: 'Test API', version: '1.0.0', license },
          paths: {},
        })
      )
        .split('\n')
        .find((line) => line.includes('License:'))

    expect(await render({ name: 'Apache 2.0', identifier: 'Apache-2.0' })).toMatch(
      /License:\*\*\sApache 2\.0 \(`Apache-2\.0`\)$/,
    )
    expect(await render({ name: 'MIT', identifier: 'MIT' })).toMatch(/License:\*\*\sMIT$/)
    expect(await render({ name: 'MIT', url: 'https://opensource.org/license/mit' })).toMatch(
      /License:\*\*\s\[MIT\]\(https:\/\/opensource\.org\/license\/mit\)$/,
    )
  })

  it('renders the external docs of the API', async () => {
    const render = (externalDocs?: ExternalDocumentationObject): Promise<string> =>
      createMarkdownFromOpenApi({
        openapi: '3.1.1',
        info: { title: 'Test API', version: '1.0.0', description: 'Pets.' },
        externalDocs,
        paths: {},
      })

    const withLabel = await render({ url: 'https://docs.example.com', description: 'Guides' })
    expect(withLabel).toContain('Pets.\n\n[Guides](https://docs.example.com)')
    for (const description of [undefined, '', ' \t ']) {
      expect(await render({ url: 'https://docs.example.com', description })).toContain(
        'Pets.\n\n<https://docs.example.com>',
      )
    }
    expect(await render()).not.toContain('docs.example.com')
  })

  it('resolves the external docs URL against the OpenAPI 3.2 document identity', async () => {
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.2.1',
      $self: 'https://api.example.com/v2/openapi.yaml',
      info: { title: 'Test API', version: '1.0.0' },
      externalDocs: { url: './guide.html', description: 'Guide' },
      paths: {},
    })

    expect(markdown).toContain('[Guide](https://api.example.com/v2/guide.html)')
  })

  it('renders only one operation by path and method', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/pets': {
          get: {
            summary: 'List pets',
            operationId: 'listPets',
          },
          post: {
            summary: 'Create pet',
            operationId: 'createPet',
          },
        },
      },
    }

    const result = await createMarkdownFromOpenApi(content, {
      operation: {
        path: '/pets',
        method: 'POST',
      },
    })

    expect(result).toContain('Create pet')
    expect(result).not.toContain('List pets')
    expect(result).toContain('- **Method:**\u00a0`POST`')
  })

  it('renders only one operation by operationId', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/pets': {
          get: {
            summary: 'List pets',
            operationId: 'listPets',
          },
        },
        '/pets/{id}': {
          get: {
            summary: 'Get pet',
            operationId: 'getPet',
          },
        },
      },
    }

    const result = await createMarkdownFromOpenApi(content, {
      operation: {
        operationId: 'getPet',
      },
    })

    expect(result).toContain('Get pet')
    expect(result).not.toContain('List pets')
    expect(result).toContain('- **Path:**\u00a0`/pets/{id}`')
  })

  it('renders only one operation by JSON pointer', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/pets': {
          get: {
            summary: 'List pets',
            operationId: 'listPets',
          },
          post: {
            summary: 'Create pet',
            operationId: 'createPet',
          },
        },
      },
    }

    const result = await createMarkdownFromOpenApi(content, {
      operation: {
        pointer: '#/paths/~1pets/post',
      },
    })

    expect(result).toContain('Create pet')
    expect(result).not.toContain('List pets')
    expect(result).toContain('- **Method:**\u00a0`POST`')
    expect(result).toContain('- **Path:**\u00a0`/pets`')
  })

  it('throws when operationId does not exist', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/pets': {
          get: {
            summary: 'List pets',
            operationId: 'listPets',
          },
        },
      },
    }

    await expect(
      createMarkdownFromOpenApi(content, {
        operation: {
          operationId: 'unknownOperation',
        },
      }),
    ).rejects.toThrow('Operation with operationId "unknownOperation" was not found')
  })

  it('throws when operationId is duplicated', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/pets': {
          get: {
            summary: 'List pets',
            operationId: 'petsOperation',
          },
        },
        '/pets/{id}': {
          get: {
            summary: 'Get pet',
            operationId: 'petsOperation',
          },
        },
      },
    }

    await expect(
      createMarkdownFromOpenApi(content, {
        operation: {
          operationId: 'petsOperation',
        },
      }),
    ).rejects.toThrow('Multiple operations found for operationId "petsOperation". Use { path, method } instead.')
  })

  it('throws when path and method operation is missing', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/pets': {
          get: {
            summary: 'List pets',
          },
        },
      },
    }

    await expect(
      createMarkdownFromOpenApi(content, {
        operation: {
          path: '/pets',
          method: 'post',
        },
      }),
    ).rejects.toThrow('Operation not found for path "/pets" and method "POST"')
  })

  it('throws when method is invalid', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/pets': {
          get: {
            summary: 'List pets',
          },
        },
      },
    }

    await expect(
      createMarkdownFromOpenApi(content, {
        operation: {
          path: '/pets',
          method: 'fetch' as 'get',
        },
      }),
    ).rejects.toThrow('Invalid HTTP method "fetch".')
  })

  it('throws when method is connect to avoid silent empty rendering', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/tunnel': {
          connect: {
            summary: 'Create tunnel',
          },
        },
      },
    }

    await expect(
      createMarkdownFromOpenApi(content, {
        operation: {
          path: '/tunnel',
          method: 'connect' as 'get',
        },
      }),
    ).rejects.toThrow('Invalid HTTP method "connect".')
  })

  it('supports legacy JSON pointers without "#/" prefix', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/pets': {
          get: {
            summary: 'List pets',
          },
        },
      },
    }

    const result = await createMarkdownFromOpenApi(content, {
      operation: {
        pointer: '/paths/~1pets/get',
      },
    })

    expect(result).toContain('List pets')
    expect(result).toContain('- **Method:** `GET`')
    expect(result).toContain('- **Path:** `/pets`')
  })

  it('throws when JSON pointer does not start with "#/"', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/pets': {
          get: {
            summary: 'List pets',
          },
        },
      },
    }

    await expect(
      createMarkdownFromOpenApi(content, {
        operation: {
          pointer: 'paths/~1pets/get',
        },
      }),
    ).rejects.toThrow('Invalid JSON pointer "paths/~1pets/get". JSON pointers must start with "#/"')
  })

  it('throws when JSON pointer does not target /paths/{path}/{method}', async () => {
    const content = {
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/pets': {
          get: {
            summary: 'List pets',
          },
        },
      },
    }

    await expect(
      createMarkdownFromOpenApi(content, {
        operation: {
          pointer: '/paths/~1pets',
        },
      }),
    ).rejects.toThrow('JSON pointer "/paths/~1pets" must target an operation object under "/paths/{path}/{method}"')
  })

  it('renders response schemas with language identifiers (JSON and XML)', async () => {
    const content = (contentType: 'application/json' | 'application/xml') => ({
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items': {
          get: {
            summary: 'Get items',
            responses: {
              '200': {
                description: 'Successful response',
                content: {
                  [contentType]: {
                    schema: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          name: { type: 'string' },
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

    const resultJson = await createMarkdownFromOpenApi(content('application/json'))
    const resultXml = await createMarkdownFromOpenApi(content('application/xml'))

    expect(resultJson).toMatchInlineSnapshot(`
      "# Test API

      - **OpenAPI Version:** \`3.1.1\`
      - **API Version:** \`1.0.0\`

      ## Contents

      **Operations**

      - [GET /items](#scalar-operation-get-items)

      ## Operations

      <a id="scalar-operation-get-items"></a>

      ### Get items

      - **Method:** \`GET\`
      - **Path:** \`/items\`

      #### Responses

      ##### 200 Successful response

      **Content type:** \`application/json\`

      **Array of:**

      - **\`id\`**: \`string\`
      - **\`name\`**: \`string\`

      <a id="scalar-example-1"></a>

      **Generated example:**

      \`\`\`json
      [
        {
          "id": "",
          "name": ""
        }
      ]
      \`\`\`
      "
    `)
    expect(resultXml).toMatchInlineSnapshot(`
      "# Test API

      - **OpenAPI Version:** \`3.1.1\`
      - **API Version:** \`1.0.0\`

      ## Contents

      **Operations**

      - [GET /items](#scalar-operation-get-items)

      ## Operations

      <a id="scalar-operation-get-items"></a>

      ### Get items

      - **Method:** \`GET\`
      - **Path:** \`/items\`

      #### Responses

      ##### 200 Successful response

      **Content type:** \`application/xml\`

      **Array of:**

      - **\`id\`**: \`string\`
      - **\`name\`**: \`string\`

      <a id="scalar-example-1"></a>

      **Generated example:**

      \`\`\`xml
      <?xml version="1.0" encoding="UTF-8"?>
      <root>
        <id></id>
        <name></name>
      </root>
      \`\`\`
      "
    `)
  })

  it('bundles external file references when input is a file path', async () => {
    const tempDirectory = await mkdtemp(join(tmpdir(), 'openapi-to-markdown-'))
    const schemaDirectory = join(tempDirectory, 'schemas')
    const openApiFile = join(tempDirectory, 'openapi.yaml')
    const userSchemaFile = join(schemaDirectory, 'user.yaml')

    await mkdir(schemaDirectory, { recursive: true })
    await writeFile(
      openApiFile,
      `openapi: 3.1.1
info:
  title: File Ref API
  version: 1.0.0
paths:
  /users/{id}:
    get:
      summary: Get user
      responses:
        '200':
          description: Ok
          content:
            application/json:
              schema:
                $ref: './schemas/user.yaml#/User'
`,
    )
    await writeFile(
      userSchemaFile,
      `User:
  type: object
  required:
    - id
    - email
  properties:
    id:
      type: string
    email:
      type: string
      format: email
`,
    )

    try {
      const result = await createMarkdownFromOpenApi(openApiFile, { documentLoading: { basePath: tempDirectory } })
      expect(result).toContain('Get user')
      expect(result).toContain('id')
      expect(result).toContain('email')
    } finally {
      await rm(tempDirectory, { recursive: true, force: true })
    }
  })

  describe('circular references', () => {
    it('handles self-referencing schema without hanging', async () => {
      const content = {
        openapi: '3.1.1',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {
          '/categories': {
            get: {
              summary: 'List categories',
              responses: {
                '200': {
                  description: 'Success',
                  content: {
                    'application/json': {
                      schema: { $ref: '#/components/schemas/Category' },
                    },
                  },
                },
              },
            },
          },
        },
        components: {
          schemas: {
            Category: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                children: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Category' },
                },
              },
            },
          },
        },
      }

      const result = await createMarkdownFromOpenApi(content)

      expect(result).toContain('List categories')
      expect(result).toContain('name')
      expect(result).toContain('children')
    }, 10_000)

    it('handles mutual circular references between schemas', async () => {
      const content = {
        openapi: '3.1.1',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {
          '/authors': {
            get: {
              summary: 'List authors',
              responses: {
                '200': {
                  description: 'Success',
                  content: {
                    'application/json': {
                      schema: { $ref: '#/components/schemas/Author' },
                    },
                  },
                },
              },
            },
          },
        },
        components: {
          schemas: {
            Author: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                books: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Book' },
                },
              },
            },
            Book: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                author: { $ref: '#/components/schemas/Author' },
              },
            },
          },
        },
      }

      const result = await createMarkdownFromOpenApi(content)

      expect(result).toContain('List authors')
      expect(result).toContain('name')
      expect(result).toContain('books')
    }, 10_000)

    it('handles circular reference in request body schema', async () => {
      const content = {
        openapi: '3.1.1',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {
          '/nodes': {
            post: {
              summary: 'Create node',
              requestBody: {
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/TreeNode' },
                  },
                },
              },
              responses: {
                '201': { description: 'Created' },
              },
            },
          },
        },
        components: {
          schemas: {
            TreeNode: {
              type: 'object',
              properties: {
                value: { type: 'string' },
                parent: { $ref: '#/components/schemas/TreeNode' },
                children: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/TreeNode' },
                },
              },
            },
          },
        },
      }

      const result = await createMarkdownFromOpenApi(content)

      expect(result).toContain('Create node')
      expect(result).toContain('Request body')
      expect(result).toContain('value')
    }, 10_000)

    it('handles deeply nested circular references (A -> B -> C -> A)', async () => {
      const content = {
        openapi: '3.1.1',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {
          '/companies': {
            get: {
              summary: 'List companies',
              responses: {
                '200': {
                  description: 'Success',
                  content: {
                    'application/json': {
                      schema: { $ref: '#/components/schemas/Company' },
                    },
                  },
                },
              },
            },
          },
        },
        components: {
          schemas: {
            Company: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                departments: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Department' },
                },
              },
            },
            Department: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                lead: { $ref: '#/components/schemas/Employee' },
              },
            },
            Employee: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                company: { $ref: '#/components/schemas/Company' },
              },
            },
          },
        },
      }

      const result = await createMarkdownFromOpenApi(content)

      expect(result).toContain('List companies')
      expect(result).toContain('name')
      expect(result).toContain('departments')
    }, 10_000)

    it('renders component schemas section with circular references', async () => {
      const content = {
        openapi: '3.1.1',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {},
        components: {
          schemas: {
            LinkedListNode: {
              type: 'object',
              properties: {
                data: { type: 'string' },
                next: { $ref: '#/components/schemas/LinkedListNode' },
              },
            },
          },
        },
      }

      const result = await createMarkdownFromOpenApi(content)

      expect(result).toContain('Schemas')
      expect(result).toContain('LinkedListNode')
      expect(result).toContain('data')
    }, 10_000)
  })

  it.each(['/v1/openapi.yaml', '/openapi.yaml'])('uses the final document URL from %s', async (entryPath) => {
    const openApiDocument = `openapi: 3.1.1
info:
  title: Url Ref API
  version: 1.0.0
externalDocs:
  url: './guide.html'
  description: Guide
paths:
  /users:
    get:
      summary: List users
      externalDocs:
        url: './users.html'
        description: Users guide
      responses:
        '200':
          description: Ok
          content:
            application/json:
              schema:
                $ref: './schemas/user.yaml#/UserList'
  /teams:
    $ref: './paths/teams.yaml'
`
    const userSchema = `UserList:
  type: array
  items:
    type: object
    properties:
      id:
        type: string
      name:
        type: string
`

    const teamsPath = `get:
  summary: List teams
  externalDocs:
    url: './teams.html'
  responses:
    '200':
      description: OK
`

    const server = createServer((request: IncomingMessage, response: ServerResponse) => {
      if (request.url === '/openapi.yaml') {
        response.writeHead(302, { Location: '/v1/openapi.yaml' })
        response.end()
        return
      }

      if (request.url === '/v1/openapi.yaml') {
        response.writeHead(200, { 'Content-Type': 'application/yaml' })
        response.end(openApiDocument)
        return
      }

      if (request.url === '/v1/schemas/user.yaml') {
        response.writeHead(200, { 'Content-Type': 'application/yaml' })
        response.end(userSchema)
        return
      }

      if (request.url === '/v1/paths/teams.yaml') {
        response.writeHead(200, { 'Content-Type': 'application/yaml' })
        response.end(teamsPath)
        return
      }

      response.writeHead(404)
      response.end()
    })

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve())
    })

    const address = server.address()
    const port = typeof address === 'object' && address ? address.port : 0
    const documentUrl = `http://127.0.0.1:${port}${entryPath}`

    try {
      const result = await createMarkdownFromOpenApi(documentUrl, { documentLoading: { allowPrivateNetworks: true } })
      await expect(
        createMarkdownFromOpenApi(`http://127.0.0.1:${port}/missing.yaml`, {
          documentLoading: { allowPrivateNetworks: true },
        }),
      ).rejects.toThrow('Failed to load OpenAPI document: HTTP 404')
      expect(result).toContain('List users')
      expect(result).toContain('id')
      expect(result).toContain('name')
      expect(result).toContain(`[Guide](http://127.0.0.1:${port}/v1/guide.html)`)
      expect(result).toContain(`[Users guide](http://127.0.0.1:${port}/v1/users.html)`)
      expect(result).toContain(`[./teams.html](http://127.0.0.1:${port}/v1/paths/teams.html)`)
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error?: Error) => {
          if (error) {
            reject(error)
            return
          }

          resolve()
        })
      })
    }
  })
  it('renders schemas without a type without emitting empty inline code', async () => {
    const output = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: { title: 'Composed', version: '1' },
      components: { schemas: { Value: { oneOf: [{ type: 'string' }, { type: 'number' }] } } },
    })
    expect(output).toBe(
      '# Composed\n\n- **OpenAPI Version:** `3.1.1`\n- **API Version:** `1`\n\n## Contents\n\n**Schemas**\n\n- [Value](#scalar-schema-value)\n\n## Schemas\n\n<a id="scalar-schema-value"></a>\n\n### Value\n\n**Type:** `string | number`\n',
    )
  })
  it('preserves an optional request body description without inventing an operation ID', async () => {
    const result = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: { title: 'Optional body', version: '1' },
      paths: {
        '/pets': {
          post: {
            requestBody: { required: false, description: 'Optional pet data.', content: {} },
            responses: { '204': { description: 'Saved' } },
          },
        },
      },
    })
    expect(result).toContain('Optional pet data.')
    expect(result).toMatch(/Required:.*`false`/)
    expect(result).not.toContain('Operation ID:')
  })
  it('renders a primitive component description once with its Markdown formatting', async () => {
    const result = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: { title: 'Components', version: '1' },
      components: { schemas: { Status: { type: 'string', description: 'A **unique status**.', enum: ['ready'] } } },
    })
    expect(result.match(/unique status/g)).toStrictEqual(['unique status'])
    expect(result).toContain('**unique status**')
    expect(result).toContain('"ready"')
    expect(result).not.toContain('Example:')
  })
  it('preserves request and response examples independently, including falsy values without schemas', async () => {
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: { title: 'Examples', version: '1' },
      components: { examples: { Response: { summary: 'Referenced response', value: false } } },
      paths: {
        '/examples': {
          post: {
            requestBody: { content: { 'application/json': { example: 0 } } },
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: { type: 'string', example: 'generated replacement' },
                    examples: { supplied: { $ref: '#/components/examples/Response' } },
                  },
                },
              },
            },
          },
        },
      },
    })
    expect([...markdown.matchAll(/```json\n([\s\S]*?)\n\s*```/g)].map((match) => JSON.parse(match[1]!))).toStrictEqual([
      0,
      false,
    ])
    expect(markdown).toContain('Referenced response')
    expect(markdown).not.toContain('generated replacement')
  })

  it.each(['multipart/form-data', 'Multipart/Form-Data; boundary=example'])(
    'preserves referenced response headers, response links, and %s encoding',
    async (mediaType) => {
      const markdown = await createMarkdownFromOpenApi({
        openapi: '3.1.1',
        info: { title: 'Details', version: '1' },
        components: {
          headers: { Rate: { description: 'Remaining calls', schema: { type: 'integer' }, example: 0 } },
          links: {
            Next: {
              operationRef: '#/paths/~1next/get',
              parameters: { cursor: '$response.body#/cursor' },
              requestBody: false,
            },
          },
        },
        paths: {
          '/upload': {
            post: {
              requestBody: {
                content: {
                  [mediaType]: {
                    schema: { type: 'object', properties: { file: { type: 'string' } } },
                    encoding: {
                      file: {
                        contentType: 'text/plain',
                        style: 'form',
                        explode: false,
                        allowReserved: false,
                        headers: { 'X-Part': { schema: { type: 'string' }, example: 'part-value' } },
                      },
                    },
                  },
                },
              },
              responses: {
                '200': {
                  description: 'OK',
                  headers: { 'X-Rate': { $ref: '#/components/headers/Rate' }, 'X-Empty': { example: null } },
                  links: { next: { $ref: '#/components/links/Next' } },
                },
              },
            },
          },
        },
      })
      const request = markdown.split('#### Request body')[1]!.split('#### Responses')[0]!
      expect(request).toContain(`**Content type:** \`${mediaType}\``)
      for (const expected of ['text/plain', 'Explode: `false`', 'Allow reserved: `false`', 'X-Part', 'part-value']) {
        expect(request).toContain(expected)
      }
      expect(request).not.toContain('X-Rate')
      const response = markdown.split('#### Responses')[1]!
      for (const expected of [
        'X-Rate',
        'Remaining calls',
        '#/paths/~1next/get',
        '$response.body#/cursor',
        '**Request body:** `false`',
      ]) {
        expect(response).toContain(expected)
      }
      expect(response).not.toContain('X-Part')
      expect(response).toContain('X-Empty')
      expect(
        [...response.matchAll(/```json\s*\n([\s\S]*?)\n\s*```/g)].map((match) => JSON.parse(match[1]!)),
      ).toStrictEqual([0, null])
    },
  )
  it('uses explicit multipart content types over upgraded binary schema media types', async () => {
    const binary = { type: 'string', format: 'binary' }
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.0.4',
      info: { title: 'Uploads', version: '1' },
      components: { schemas: { BinaryFile: binary } },
      paths: {
        '/upload': {
          post: {
            requestBody: {
              content: {
                'multipart/form-data': {
                  schema: {
                    type: 'object',
                    properties: {
                      file: { $ref: '#/components/schemas/BinaryFile' },
                      images: { type: 'array', items: binary },
                      attachment: binary,
                      thumbnail: { type: 'string', format: 'byte' },
                    },
                  },
                  encoding: {
                    file: { contentType: 'image/png' },
                    images: { contentType: 'image/jpeg' },
                  },
                },
              },
            },
            responses: { '204': { description: 'Uploaded' } },
          },
        },
      },
    })

    const request = markdown.split('#### Request body')[1]!.split('#### Responses')[0]!
    expect(request).toContain('- **`file`**: `any`\n')
    expect(request).toContain('- **`attachment`**: `any`, contentMediaType: `application/octet-stream`')
    expect(request).toContain('- **`thumbnail`**: `string`, contentEncoding: `base64`')
    expect(request).toContain('Content-Type: `image/png`')
    expect(request).toContain('Content-Type: `image/jpeg`')
    expect(request.match(/contentMediaType:/g)).toHaveLength(1)
    expect(markdown.split('### BinaryFile')[1]).toContain('`any`, contentMediaType: `application/octet-stream`')
  })

  it('preserves supplied XML through document loading', async () => {
    for (const value of [null, false, 0, '', '<Pet id="42" />']) {
      const markdown = await createMarkdownFromOpenApi({
        openapi: '3.1.1',
        info: { title: 'XML examples', version: '1' },
        paths: {
          '/xml': {
            get: { responses: { '200': { description: 'OK', content: { 'application/xml': { example: value } } } } },
          },
        },
      })
      expect(markdown).toContain(`\`\`\`xml\n${String(value)}${value === '' ? '' : '\n'}\`\`\``)
    }
  })

  it('keeps generated request and response examples in their respective directions', async () => {
    const schema = {
      type: 'object',
      properties: {
        id: { type: 'integer', readOnly: true, example: 42 },
        secret: { type: 'string', writeOnly: true, example: 'secret' },
        name: { type: 'string', example: 'Ada' },
      },
    }
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: { title: 'Directions', version: '1' },
      paths: {
        '/pets': {
          post: {
            requestBody: { content: { 'application/json': { schema } } },
            responses: { '200': { description: 'OK', content: { 'application/json': { schema } } } },
          },
        },
      },
    })
    expect([...markdown.matchAll(/```json\n([\s\S]*?)\n\s*```/g)].map((match) => JSON.parse(match[1]!))).toStrictEqual([
      { secret: 'secret', name: 'Ada' },
      { id: 42, name: 'Ada' },
    ])
  })

  it('preserves boolean schemas through document loading', async () => {
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: { title: 'Boolean schemas', version: '1' },
      components: {
        schemas: {
          Allowed: true,
          Forbidden: false,
          Container: {
            type: 'object',
            properties: { anything: true, nothing: false, values: { type: 'array', items: false } },
            allOf: [true],
            not: false,
          },
        },
      },
    })
    expect(markdown).toContain('**Type:** any (true schema)')
    expect(markdown).toContain('**Type:** never (false schema)')
    expect(markdown.match(/any \(true schema\)/g)?.length).toBe(3)
    expect(markdown.match(/never \(false schema\)/g)?.length).toBe(4)
  })

  it('preserves parameter examples and content examples without schema fallbacks', async () => {
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: { title: 'Parameter examples', version: '1' },
      components: { examples: { Empty: { value: '', description: 'An **empty** query.' } } },
      paths: {
        '/search': {
          get: {
            operationId: 'search',
            parameters: [
              {
                name: 'query',
                in: 'query',
                schema: { type: 'string', example: 'unused' },
                examples: { empty: { $ref: '#/components/examples/Empty' } },
              },
              { name: 'filter', in: 'query', content: { 'application/json': { example: false } } },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    })
    expect([...markdown.matchAll(/```json\n([\s\S]*?)\n\s*```/g)].map((match) => JSON.parse(match[1]!))).toStrictEqual([
      '',
      false,
    ])
    expect(markdown).toContain('An **empty** query.')
    expect(markdown).toContain('**Operation ID:** `search`')
    expect(markdown).not.toContain('unused')
  })

  it.each([
    'application/x-www-form-urlencoded',
    'Application/X-Www-Form-Urlencoded',
    'application/x-www-form-urlencoded; charset=UTF-8',
    'Application/X-Www-Form-Urlencoded; charset=UTF-8',
  ])('renders %s encoding and ignores reserved headers', async (mediaType) => {
    const markdown = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: { title: 'Encoding', version: '1' },
      paths: {
        '/form': {
          post: {
            requestBody: {
              content: {
                [mediaType]: {
                  schema: { type: 'object', properties: { field: { type: 'array', items: { type: 'string' } } } },
                  encoding: {
                    field: {
                      style: 'form',
                      explode: false,
                      headers: { 'X-Ignored': { description: 'Not multipart' } },
                    },
                  },
                },
                'application/json': { encoding: { ignored: { contentType: 'text/ignored' } } },
              },
            },
            responses: {
              '200': {
                description: 'OK',
                headers: {
                  'content-type': { description: 'Reserved header' },
                  'X-Content': { content: { 'application/json': { example: 0 } } },
                },
              },
            },
          },
        },
      },
    })
    const request = markdown.split('#### Request body')[1]!.split('#### Responses')[0]!
    expect(request).toContain(`**Content type:** \`${mediaType}\``)
    expect(request).toContain('**Encoding:**')
    expect(request).toContain('Explode: `false`')
    expect(markdown).toContain('**`X-Content`**')
    expect(markdown).not.toContain('Not multipart')
    expect(markdown).not.toContain('text/ignored')
    expect(markdown).not.toContain('Reserved header')
    const response = markdown.split('#### Responses')[1]!
    expect(
      [...response.matchAll(/```json\s*\n([\s\S]*?)\n\s*```/g)].map((match) => JSON.parse(match[1]!)),
    ).toStrictEqual([0])
  })
  it('retains constraints beside boolean schema references through document loading', async () => {
    const markdown = await createMarkdownFromOpenApi(
      {
        openapi: '3.1.1',
        info: { title: 'Boolean siblings', version: '1' },
        components: {
          schemas: {
            Any: true,
            String: { $ref: '#/components/schemas/Any', type: 'string', minLength: 3 },
          },
        },
      },
      { model: 'String' },
    )
    expect(markdown).toContain('**Type:** `string`')
    expect(markdown).toContain('minLength: `3`')
  })

  it.each(['3.0.4', '3.1.2', '3.2.0'])(
    'renders named examples according to the declared version %s',
    async (openapi) => {
      const markdown = await createMarkdownFromOpenApi({
        openapi,
        info: { title: 'Versioned examples', version: '1' },
        components: { examples: { Falsy: { dataValue: false } } },
        paths: {
          '/examples': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: { type: 'boolean' },
                      examples: { supplied: { $ref: '#/components/examples/Falsy' } },
                    },
                    'application/xml': { examples: { supplied: { serializedValue: '<ok/>' } } },
                  },
                },
              },
            },
          },
        },
      })
      expect(markdown.includes('```json\nfalse\n```')).toBe(openapi === '3.2.0')
      expect(markdown.includes('```xml\n<ok/>\n```')).toBe(openapi === '3.2.0')
    },
  )
})
