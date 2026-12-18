import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { createMarkdownFromOpenApi as browserRender } from './browser'
import { createMarkdownFromOpenApi, createOpenApiMarkdownRenderer } from './create-markdown-from-openapi'
import { createDocumentRenderer } from './render-document'

describe('render-document', () => {
  it('renders referenced operations and their sibling overrides in paths and webhooks', async () => {
    const output = await createMarkdownFromOpenApi({
      openapi: '3.1.1',
      info: { title: 'References', version: '1.0.0' },
      paths: { '/a': { get: { $ref: '#/x-operation' } } },
      webhooks: { event: { post: { $ref: '#/x-operation', summary: 'Webhook override' } } },
      'x-operation': { summary: 'Shared operation', responses: { '200': { description: 'Success' } } },
    })
    expect(output.slice(output.indexOf('## Operations'))).toBe(
      '## Operations\n\n<a id="scalar-operation-get-a"></a>\n\n### Shared operation\n\n- **Method:** `GET`\n- **Path:** `/a`\n\n#### Responses\n\n##### 200 Success\n\n## Webhooks\n\n<a id="scalar-webhook-post-event"></a>\n\n### Webhook override\n\n- **Method:** `POST`\n- **Webhook:** `event`\n\n#### Responses\n\n##### 200 Success\n',
    )
  })

  const withMeta = (document: Omit<OpenApiDocument, 'x-scalar-original-document-hash'>): OpenApiDocument => ({
    ...document,
    'x-scalar-original-document-hash': 'test-hash',
  })

  it.each(['3.0.4', '3.1.2', '3.2.0', '3.2.1'])('renders tag summaries only for OpenAPI 3.2 in %s', async (openapi) => {
    const document = withMeta({
      openapi,
      info: { title: 'Tags', version: '1' },
      paths: {},
      tags: [
        {
          name: 'account-updates',
          summary: 'Account Updates',
          'x-displayName': 'Legacy label',
          description: 'Account update operations.',
          externalDocs: { url: 'https://example.com/accounts', description: 'More information' },
        },
        { name: 'fallback' },
        { name: 'other', summary: 'Account Updates' },
      ],
    })
    const title = 'Legacy label'
    const otherTitle = openapi.startsWith('3.2.') ? 'Account Updates' : 'other'
    const expected = `## Tags\n\n### ${title}\n\nAccount update operations.\n\n[More information](https://example.com/accounts)\n\n### fallback\n\n### ${otherTitle}\n`
    const renderer = await createOpenApiMarkdownRenderer(document)
    const outputs = [
      await createMarkdownFromOpenApi(document),
      await renderer.render(),
      await browserRender(document),
      await browserRender({ ...document, openapi: '3.2.0', 'x-original-oas-version': openapi }),
    ]
    for (const output of outputs) {
      expect(output.slice(output.indexOf('## Tags'))).toBe(expected)
    }
  })

  it('includes all SDK instructions in whole documents and introductions', async () => {
    const document = withMeta({
      openapi: '3.2.0',
      info: {
        title: 'Widgets',
        version: '1',
        'x-scalar-sdk-installation': [
          { lang: 'empty', description: ' ' },
          {
            lang: 'java',
            label: 'Java SDK',
            description:
              'Choose **one**:\n\n```xml\n<artifactId>widgets</artifactId>\n```\n\n```groovy\nimplementation "widgets"\n```',
          },
          {
            lang: 'CLI',
            label: ' ',
            description: 'Install [Widgets](https://example.com).',
            source: 'widgets init {{key}}',
          },
        ],
      },
      tags: [{ name: 'widgets' }],
      paths: {},
    })
    const expected = [
      '## SDK installation',
      '### Java SDK',
      'Choose **one**:',
      '```xml\n<artifactId>widgets</artifactId>\n```',
      '```groovy\nimplementation "widgets"\n```',
      '### CLI',
      'Install [Widgets](https://example.com).',
      '```\nwidgets init {{key}}\n```',
    ].join('\n\n')
    const renderer = await createOpenApiMarkdownRenderer(document)
    for (const options of [{}, { introduction: true }] as const) {
      expect(await renderer.render(options)).toContain(expected)
      expect(await browserRender(document, options)).toContain(expected)
    }
    const whole = await renderer.render()
    expect(whole).toContain('## Contents\n\n**[SDK installation](#scalar-context-sdk-installation)**')
    expect(whole).toContain('<a id="scalar-context-sdk-installation"></a>\n\n## SDK installation')
    expect(await renderer.render({ introduction: true })).not.toContain('scalar-context-sdk-installation')
    expect(await renderer.render({ tag: 'widgets' })).not.toContain('SDK installation')
  })

  it('includes SDK instructions once per matching SDK before the selected operation’s request examples', async () => {
    const document = withMeta({
      openapi: '3.2.1',
      info: {
        title: 'Widgets',
        version: '1',
        'x-scalar-sdk-installation': [
          { lang: 'Python', label: 'Python SDK', description: 'Install **widgets**.' },
          { lang: 'java', description: 'Install Java.' },
          { lang: 'go', source: 'go get widgets' },
        ],
      },
      paths: {
        '/widgets': {
          get: {
            tags: ['widgets'],
            'x-codeSamples': [
              { lang: 'python', source: 'widgets.list()' },
              { lang: 'Python', source: 'widgets.list(limit=5)' },
              { lang: 'java', source: ' ' },
              { lang: 'Go', source: 'widgets.List()' },
            ],
          },
          post: { 'x-codeSamples': [{ lang: 'java', source: 'widgets.create();' }] },
        },
      },
    })
    const renderer = await createOpenApiMarkdownRenderer(document)
    const options = { operation: { path: '/widgets', method: 'get' } } as const
    const output = await renderer.render(options)
    expect(await browserRender(document, options)).toBe(output)
    expect(output.slice(output.indexOf('## SDK installation'), output.indexOf('## Request examples'))).toBe(
      '## SDK installation\n\n### Python SDK\n\nInstall **widgets**.\n\n### go\n\n```\ngo get widgets\n```\n\n',
    )
    expect(await renderer.render({ tag: 'widgets' })).not.toContain('SDK installation')
    expect((await renderer.render()).match(/## SDK installation/g)).toEqual(['## SDK installation'])
  })

  it('matches a shell SDK only for an authored shell sample, even when cURL is enabled', async () => {
    const renderer = await createOpenApiMarkdownRenderer({
      openapi: '3.1.0',
      info: {
        title: 'Widgets',
        version: '1',
        'x-scalar-sdk-installation': [{ lang: 'shell', source: 'install widgets' }],
      },
      paths: {
        '/widgets': {
          get: {},
          post: { 'x-codeSamples': [{ lang: 'Shell', source: 'widgets create' }] },
        },
      },
    })
    const generated = await renderer.render({ operation: { path: '/widgets', method: 'get' }, codeSamples: {} })
    expect(generated).toContain('**cURL:**')
    expect(generated).not.toContain('SDK installation')
    const authored = await renderer.render({ operation: { path: '/widgets', method: 'post' }, codeSamples: {} })
    expect(authored).toContain('install widgets')
  })

  it('matches standalone and visible linked samples and skips unmatched variants', async () => {
    const output = await createMarkdownFromOpenApi(
      {
        openapi: '3.1.0',
        info: {
          title: 'Widgets',
          version: '1',
          'x-scalar-sdk-installation': [
            { lang: 'go', source: 'install go' },
            { lang: 'python', source: 'install python' },
            { lang: 'java', source: 'install java' },
            { lang: 'ruby', source: 'install ruby' },
          ],
        },
        paths: {
          '/widgets': {
            post: {
              requestBody: {
                content: { 'application/json': { examples: { small: { value: {} }, large: { value: { size: 10 } } } } },
              },
              'x-codeSamples': [
                { lang: 'Go', source: 'widgets.Create()' },
                { lang: 'Python', example: 'small', source: 'widgets.create()' },
                { lang: 'Ruby', example: 'large', source: 'Widgets.create' },
                { lang: 'Java', example: 'missing', source: 'widgets.create();' },
              ],
            },
          },
        },
      },
      { operation: { path: '/widgets', method: 'post' } },
    )
    expect(output).toContain('install go')
    expect(output).toContain('install python')
    expect(output).not.toContain('install java')
    expect(
      output.match(/## SDK installation|install ruby|## Request body|Example: (?:small|large)|Widgets\.create/g),
    ).toStrictEqual([
      '## SDK installation',
      'install ruby',
      '## Request body',
      'Example: small',
      'Example: large',
      'Widgets.create',
    ])
  })

  it('omits SDK installation when no displayed sample uses the SDK language', async () => {
    const renderer = await createOpenApiMarkdownRenderer({
      openapi: '3.1.0',
      info: {
        title: 'Widgets',
        version: '1',
        'x-scalar-sdk-installation': [{ lang: 'python', description: 'Install Python.' }],
      },
      paths: {
        '/widgets': {
          get: {
            'x-stainless-snippets': { java: 'widgets.list();' },
            'x-codeSamples': [{ lang: 'python', source: 'widgets.list()' }],
          },
          post: {},
        },
      },
    })
    for (const method of ['get', 'post']) {
      expect(await renderer.render({ operation: { path: '/widgets', method } })).not.toContain('SDK installation')
    }
  })

  it('omits empty SDK sections after sanitizing descriptions', async () => {
    const output = await createMarkdownFromOpenApi({
      openapi: '3.1.0',
      info: {
        title: 'API',
        version: '1',
        'x-scalar-sdk-installation': [{ lang: 'SDK', description: '![Logo](logo.png)' }],
      },
      paths: {},
    })
    expect(output).not.toContain('SDK installation')
    expect(output).not.toContain('scalar-context-sdk-installation')
  })

  it('selects tags by name while displaying their summaries', async () => {
    const document = withMeta({
      openapi: '3.2.1',
      info: { title: 'Tags', version: '1' },
      tags: [
        { name: 'account-updates', summary: 'Account Updates', description: 'Selected metadata.' },
        { name: 'other', summary: 'Account Updates', description: 'Unrelated metadata.' },
      ],
      paths: {
        '/accounts': {
          get: { tags: ['account-updates', 'implicit'], responses: { '200': { description: 'Success' } } },
        },
        '/other': { get: { tags: ['other'], responses: { '200': { description: 'Success' } } } },
      },
    })
    const renderer = await createOpenApiMarkdownRenderer(document)
    const options = { tag: 'account-updates' }
    const outputs = [
      await createMarkdownFromOpenApi(document, options),
      await renderer.render(options),
      await browserRender(document, options),
    ]
    for (const output of outputs) {
      expect(output.slice(output.indexOf('## Tags'), output.indexOf('## Operations'))).toBe(
        '## Tags\n\n### Account Updates\n\nSelected metadata.\n\n',
      )
      expect(output.match(/^- \*\*Tags:\*\*.*$/gm)).toStrictEqual(['- **Tags:** Account Updates'])
      expect(output.includes('Unrelated metadata.')).toBe(false)
      expect(output.includes('`/other`')).toBe(false)
    }
    const implicit = await renderer.render({ tag: 'implicit' })
    expect(implicit.slice(implicit.indexOf('## Tags'), implicit.indexOf('## Operations'))).toBe(
      '## Tags\n\n### implicit\n\n',
    )
    await expect(renderer.render({ tag: 'Account Updates' })).rejects.toThrow('Tag "Account Updates" was not found')
  })

  it.each(['3.0.4', '3.1.2', '3.2.0', '3.2.1'])(
    'renders breadcrumb headings only for OpenAPI 3.2 in %s',
    async (openapi) => {
      const document = withMeta({
        openapi,
        info: { title: 'Nested tags', version: '1' },
        paths: {},
        tags: [
          {
            name: 'invoices',
            parent: 'billing',
            description: 'Invoice metadata.',
            externalDocs: { url: 'https://example.com' },
          },
          { name: 'billing', parent: 'accounts', summary: 'Billing' },
          { name: 'accounts', summary: 'Accounts' },
        ],
      })
      const renderer = await createOpenApiMarkdownRenderer(document)
      const outputs = [
        await createMarkdownFromOpenApi(document),
        await renderer.render(),
        await browserRender(document),
        await browserRender({ ...document, openapi: '3.2.0', 'x-original-oas-version': openapi }),
      ]
      const expected = openapi.startsWith('3.2.')
        ? '## Tags\n\n### Accounts\n\n### Accounts › Billing\n\n### Accounts › Billing › invoices\n\nInvoice metadata.\n\n<https://example.com>\n'
        : '## Tags\n\n### invoices\n\nInvoice metadata.\n\n<https://example.com>\n\n### billing\n\n### accounts\n'
      for (const output of outputs) {
        expect(output.slice(output.indexOf('## Tags'))).toBe(expected)
      }
      const selected = await renderer.render({ tag: 'invoices' })
      expect(selected.slice(selected.indexOf('## Tags'))).toBe(
        '## Tags\n\n### invoices\n\nInvoice metadata.\n\n<https://example.com>\n',
      )
    },
  )

  it('renders basic API information', async () => {
    const content: OpenApiDocument = withMeta({
      openapi: '3.1.1',
      info: {
        title: 'Test API',
        version: '1.0.0',
        description: 'Test description',
      },
      paths: {},
    })

    const output = await createDocumentRenderer(content)()

    expect(output.replaceAll('`', '')).toContain('Test API')
    expect(output.replaceAll('`', '')).toContain('OpenAPI Version:')
    expect(output.replaceAll('`', '')).toContain('3.1.1')
    expect(output.replaceAll('`', '')).toContain('API Version:')
    expect(output.replaceAll('`', '')).toContain('1.0.0')
    expect(output.replaceAll('`', '')).toContain('Test description')
  })

  it('includes named links in the introduction and full document only', async () => {
    const input = {
      openapi: '3.1.1',
      info: {
        title: 'Widgets',
        version: '1',
        'x-scalar-links': [
          { name: 'Privacy policy', url: 'https://example.com/privacy' },
          { name: 'Terms', url: '/terms' },
          { name: 'Bad link', url: 'javascript:alert(1)' },
          { name: 'Empty', url: ' ' },
        ],
      },
      tags: [{ name: 'widgets' }],
      paths: { '/widgets': { get: { tags: ['widgets'] } } },
    }
    const renderer = await createOpenApiMarkdownRenderer(input)
    for (const options of [{}, { introduction: true }] as const) {
      const markdown = await renderer.render(options)
      expect(markdown).toContain('- [Privacy policy](https://example.com/privacy)\n- [Terms](/terms)')
      expect(markdown).not.toMatch(/Bad link|javascript|Empty/)
    }
    for (const options of [{ tag: 'widgets' }, { operation: { path: '/widgets', method: 'get' } }] as const) {
      expect(await renderer.render(options)).not.toContain('Privacy policy')
    }
  })

  it('renders named links through both entry points', async () => {
    const document = withMeta({
      openapi: '3.2.1',
      info: {
        title: 'Widgets',
        version: '1',
        'x-scalar-links': [{ name: 'Privacy', url: 'https://example.com/privacy' }],
      },
      paths: {},
    })
    for (const options of [{}, { introduction: true }] as const) {
      const markdown = await browserRender(document, options)
      expect(markdown).toBe(await createMarkdownFromOpenApi(document, options))
      expect(markdown).toContain('[Privacy](https://example.com/privacy)')
    }
  })

  it('renders servers section with variables', async () => {
    const content: OpenApiDocument = withMeta({
      openapi: '3.1.1',
      info: { title: 'Test API', version: '1.0.0' },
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
    })

    const output = await createDocumentRenderer(content)()
    expect(output.replaceAll('`', '')).toContain('Servers')
    expect(output.replaceAll('`', '')).toContain('https://test.com')
    expect(output.replaceAll('`', '')).toContain('Test server')
    expect(output.replaceAll('`', '')).toContain('https://test.com/{version}')
    expect(output.replaceAll('`', '')).toContain('Test server v2')
    expect(output.replaceAll('`', '')).toContain('version')
    expect(output.replaceAll('`', '')).toContain('v2')
    expect(output.replaceAll('`', '')).toContain('Test version')
  })

  it('renders operations section with summary, tags, stability, and request/response', async () => {
    const content: OpenApiDocument = withMeta({
      openapi: '3.1.1',
      info: { title: 'Test API', version: '1.0.0' },
      paths: {
        '/users': {
          get: {
            summary: 'Get users',
            description: 'Get all users',
            tags: ['users'],
            'x-scalar-stability': 'stable',
            requestBody: {
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { filter: { type: 'string' } },
                  },
                },
              },
            },
            responses: {
              '200': {
                description: 'Success',
                content: {
                  'application/json': {
                    schema: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
    const output = await createDocumentRenderer(content)()
    expect(output.replaceAll('`', '')).toContain('Operations')
    expect(output.replaceAll('`', '')).toContain('Get users')
    expect(output.replaceAll('`', '')).toContain('GET')
    expect(output.replaceAll('`', '')).toContain('/users')
    expect(output.replaceAll('`', '')).toContain('users')
    expect(output.replaceAll('`', '')).toContain('stable')
    expect(output.replaceAll('`', '')).toContain('Get all users')
    expect(output.replaceAll('`', '')).toContain('Request body')
    expect(output.replaceAll('`', '')).toContain('filter')
    expect(output.replaceAll('`', '')).toContain('Responses')
    expect(output.replaceAll('`', '')).toContain('200')
    expect(output.replaceAll('`', '')).toContain('array of string')
  })

  it('renders path and operation parameters', async () => {
    const content: OpenApiDocument = withMeta({
      openapi: '3.1.1',
      info: { title: 'Test API', version: '1.0.0' },
      paths: {
        '/reports/{reportId}': {
          parameters: [
            {
              name: 'reportId',
              in: 'path',
              required: true,
              description: 'Report identifier',
              schema: {
                type: 'string',
              },
            },
            {
              name: 'traceId',
              in: 'header',
              description: 'Path trace identifier',
              schema: {
                type: 'string',
              },
            },
          ],
          get: {
            summary: 'Get report',
            parameters: [
              {
                name: 'month',
                in: 'query',
                required: true,
                description: 'Calendar month',
                schema: {
                  type: 'string',
                },
              },
              {
                name: 'traceId',
                in: 'header',
                description: 'Operation trace identifier',
                schema: {
                  type: 'string',
                },
              },
            ],
            responses: {
              '200': {
                description: 'Success',
              },
            },
          },
        },
      },
    })

    const output = await createDocumentRenderer(content)()
    const text = output.replaceAll('`', '')

    expect(text).toContain('## Path parameters\n\n- **reportId (required)**: string')
    expect(text).toContain('Report identifier')
    expect(text).toContain('## Query parameters\n\n- **month (required)**: string')
    expect(text).toContain('Calendar month')
    expect(text).toContain('## Header parameters\n\n- **traceId**: string')
    expect(text).toContain('Operation trace identifier')
    expect(text).not.toContain('Path trace identifier')
  })

  it('renders deprecated operation', async () => {
    const content: OpenApiDocument = withMeta({
      openapi: '3.1.1',
      info: { title: 'Test API', version: '1.0.0' },
      paths: {
        '/deprecated': {
          post: {
            deprecated: true,
            description: 'Deprecated operation',
          },
        },
      },
    })
    const output = await createDocumentRenderer(content)()
    expect(output.replaceAll('`', '')).toContain('Deprecated')
    expect(output.replaceAll('`', '')).toContain('Deprecated operation')
  })

  it('does not treat connect as an operation method', async () => {
    const content: OpenApiDocument = withMeta({
      openapi: '3.1.1',
      info: { title: 'Test API', version: '1.0.0' },
      paths: {
        '/tunnel': {
          connect: {
            summary: 'Should not render',
            description: 'Not a valid OpenAPI operation method',
            responses: {
              default: {
                description: 'ok',
              },
            },
          },
        },
      },
    })

    const output = await createDocumentRenderer(content)()
    expect(output.replaceAll('`', '')).not.toContain('Should not render')
    expect(output.replaceAll('`', '')).not.toContain('CONNECT')
    expect(output.replaceAll('`', '')).not.toContain('/tunnel')
  })

  it.each(['3.1.1', '3.2.0'])('groups visible tags once in OpenAPI %s', async (openapi) => {
    const document = withMeta({
      openapi,
      info: { title: 'API', version: '1' },
      tags: [
        { name: 'users', 'x-displayName': 'People' },
        { name: 'misc', description: 'Outside the groups' },
        { name: 'private', 'x-internal': true },
      ],
      'x-tagGroups': [{ name: 'Accounts', tags: ['private', 'users', 'teams'] }],
      paths: { '/users': { get: { summary: 'List accounts', tags: ['users', 'teams', 'private'] } } },
    })
    for (const markdown of [await createMarkdownFromOpenApi(document), await browserRender(document)]) {
      expect(markdown.match(/^### .+$/gm)).toStrictEqual([
        '### Accounts',
        '### Accounts › People',
        '### Accounts › teams',
        '### List accounts',
      ])
      expect(markdown).not.toMatch(/private|Outside the groups/)
      expect(markdown.match(/^- \*\*Tags:\*\*.*$/gm)).toStrictEqual(['- **Tags:** People, teams'])
    }
    const page = await createMarkdownFromOpenApi(document, { tag: 'users' })
    expect(page).toContain('### People')
    expect(page).not.toContain('Accounts ›')
    expect(page).toContain('**Tags:** People')
    const operation = await createMarkdownFromOpenApi(document, { operation: { path: '/users', method: 'get' } })
    expect(operation).toContain('**Tags:** People, teams')
    expect(await createMarkdownFromOpenApi(document, { tag: 'misc' })).toContain('Outside the groups')
  })

  it('renders webhooks section', async () => {
    const content: OpenApiDocument = withMeta({
      openapi: '3.1.1',
      info: { title: 'Test API', version: '1.0.0' },
      webhooks: {
        newUser: {
          post: {
            summary: 'New user webhook',
            description: 'Triggered when a new user is created',
            tags: ['webhook'],
          },
        },
      },
      paths: {},
    })
    const output = await createDocumentRenderer(content)()
    expect(output.replaceAll('`', '')).toContain('Webhooks')
    expect(output.replaceAll('`', '')).toContain('New user webhook')
    expect(output.replaceAll('`', '')).toContain('newUser')
    expect(output.replaceAll('`', '')).toContain('webhook')
    expect(output.replaceAll('`', '')).toContain('Triggered when a new user is created')
  })

  it('renders schemas section', async () => {
    const content: OpenApiDocument = withMeta({
      openapi: '3.1.1',
      info: { title: 'Test API', version: '1.0.0' },
      components: {
        schemas: {
          User: {
            type: 'object',
            title: 'User',
            description: 'A user object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
            },
          },
        },
      },
      paths: {},
    })
    const output = await createDocumentRenderer(content)()
    expect(output.replaceAll('`', '')).toContain('Schemas')
    expect(output.replaceAll('`', '')).toContain('User')
    expect(output.replaceAll('`', '')).toContain('A user object')
    expect(output.replaceAll('`', '')).toContain('id')
    expect(output.replaceAll('`', '')).toContain('name')
  })

  const ref = (name: string): { $ref: string } => ({ $ref: `#/components/schemas/${name}` })
  const page = {
    openapi: '3.1.1',
    info: { title: 'Appendix', version: '1' },
    paths: {
      '/owner': {
        get: {
          responses: {
            '200': { description: 'OK', content: { 'application/json': { schema: ref('Resource') } } },
          },
        },
      },
    },
    components: {
      schemas: {
        Resource: {
          type: 'object',
          title: 'Resource record',
          description: 'A resource.',
          properties: { owner: { ...ref('Owner'), description: 'Who owns it' }, secondary: ref('Alias') },
        },
        Owner: { type: 'object', description: 'An account.', properties: { id: { type: 'integer' } } },
        Alias: ref('Owner'),
        Sample: {
          type: 'object',
          example: { id: 7 },
          properties: { nested: ref('Owner') },
        },
        Status: { type: 'string', enum: ['open', 'closed'] },
        Unused: { type: 'object', properties: { unusedField: { type: 'string' } } },
      },
    },
  }

  it('lists models the page already expanded on one line each', async () => {
    const output = await createMarkdownFromOpenApi(page, { operation: { path: '/owner', method: 'get' } })
    const appendix = output.slice(output.indexOf('## Schemas'))
    expect(appendix).toBe(
      [
        '## Schemas',
        '',
        '- **Resource record** (`Resource`) — shown above.',
        '- `Owner` — shown above.',
        '',
        // A reference sibling replaced this description where the schema was expanded.
        '  An account.',
        '- `Alias` — shown above as `Owner`.',
        '',
        '  An account.',
        '',
      ].join('\n'),
    )
    // The body expands each shared schema once, so nothing is lost from the page.
    expect(output.match(/`id`/g)?.length).toBe(1)
    expect(output).toContain('Who owns it')
    expect(output).not.toContain('unusedField')
  })

  it('keeps canonical model sections and authored examples in a whole document', async () => {
    const output = await createMarkdownFromOpenApi(page)
    const appendix = output.slice(output.indexOf('## Schemas'))
    expect(appendix).toContain('### Resource record')
    expect(appendix).toContain('### Sample')
    expect(appendix).toContain('"id": 7')
    // Leaf schemas are never replaced by a reference, so they keep their section.
    expect(appendix).toContain('### Status')
    expect(appendix).toContain('### Unused')
    expect(appendix).toContain('unusedField')
    expect(appendix).toContain('### Owner')
  })

  it('gives a selected model its own section even when a dependency expanded it first', async () => {
    const output = await createMarkdownFromOpenApi(page, { model: 'Alias' })
    // The model page starts with its own model, which expands the schema it aliases.
    expect(output.startsWith('# Alias\n')).toBe(true)
    expect(output).toContain('`id`')
    expect(output).not.toContain('`Alias` — shown above')
  })

  it.each(['inline', 'linked'] as const)('retains authored examples for non-object models in %s mode', async (mode) => {
    const input = {
      openapi: '3.1.2',
      info: { title: 'Examples', version: '1' },
      components: {
        schemas: {
          Name: { type: 'string', example: 'authored name' },
          Names: { type: 'array', items: { type: 'string' }, examples: [['authored item']] },
        },
      },
    }
    const schemaReferences = mode === 'linked' ? { mode } : undefined
    const name = await createMarkdownFromOpenApi(input, { model: 'Name', schemaReferences })
    expect(name).toContain('**Example:**\n\n```json\n"authored name"\n```')
    const names = await createMarkdownFromOpenApi(input, { model: 'Names', schemaReferences })
    expect(names).toContain('**Example:**\n\n```json\n[\n  "authored item"\n]\n```')
    const whole = await createMarkdownFromOpenApi(input, { schemaReferences })
    expect(whole).toContain('"authored name"')
    expect(whole).toContain('"authored item"')
  })

  it('separates content after a nested list so it does not continue the list', async () => {
    const output = await createMarkdownFromOpenApi(
      {
        openapi: '3.1.1',
        info: { title: 'Lists', version: '1' },
        components: {
          schemas: {
            Pet: {
              type: 'object',
              properties: {
                kind: {
                  oneOf: [
                    { type: 'object', properties: { bark: { type: 'string' } } },
                    { type: 'object', properties: { meow: { type: 'string' } } },
                  ],
                  discriminator: { propertyName: 'type', mapping: { dog: '#/components/schemas/Dog' } },
                },
              },
            },
          },
        },
      },
      { model: 'Pet' },
    )
    expect(output).toContain(
      '  **One of:** discriminated by `type`\n  - `object`\n    - **`bark`**: `string`\n  - `object`\n    - **`meow`**: `string`\n\n  **Discriminator:** `type`\n',
    )
  })
})
