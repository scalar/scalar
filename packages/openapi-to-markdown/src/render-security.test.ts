import { describe, expect, it } from 'vitest'

import { createMarkdownFromOpenApi } from './create-markdown-from-openapi'

const render = async (document: Record<string, unknown>): Promise<string> =>
  await createMarkdownFromOpenApi(
    {
      openapi: '3.1.1',
      info: { title: 'API', version: '1' },
      paths: { '/items': { get: { summary: 'List items', responses: {} } } },
      ...document,
    },
    { operation: { path: '/items', method: 'get' } },
  )

describe('render-security', () => {
  it('drops whole alternatives with a hidden scheme from the summary and generated request', async () => {
    const input = {
      openapi: '3.1.1',
      info: { title: 'API', version: '1' },
      servers: [{ url: 'https://example.com' }],
      paths: { '/items': { get: { responses: {} } } },
      security: [{ alias: [], second: [] }, { visible: [] }],
      components: {
        securitySchemes: {
          alias: { $ref: '#/components/securitySchemes/hidden' },
          hidden: { type: 'apiKey', in: 'header', name: 'X-Hidden', 'x-internal': true },
          second: { type: 'apiKey', in: 'header', name: 'X-Second' },
          visible: { type: 'apiKey', in: 'header', name: 'X-Visible' },
        },
      },
    }
    const markdown = await createMarkdownFromOpenApi(input, { codeSamples: {} })
    expect(markdown).not.toMatch(/alias|X-Hidden|X-Second|Or:/)
    expect(markdown).toContain('X-Visible:')
    const hidden = { ...input, security: [{ alias: [] }] }
    const required = await createMarkdownFromOpenApi(hidden, { codeSamples: {} })
    expect(required).toContain('Authentication required. Details omitted.')
    expect(required).not.toMatch(/No authentication required|curl|alias/)
    const optional = await render({ ...hidden, security: [{ alias: [] }, {}] })
    expect(optional).toContain('No authentication required.')
    expect(optional).not.toMatch(/Or:|alias/)
  })

  it('omits hidden OAuth flows while keeping other flows on the same scheme', async () => {
    const markdown = await render({
      security: [{ oauth: [] }],
      components: {
        securitySchemes: {
          oauth: {
            type: 'oauth2',
            flows: {
              implicit: { authorizationUrl: 'https://example.com/public', scopes: {} },
              clientCredentials: { tokenUrl: 'https://example.com/private', scopes: {}, 'x-scalar-ignore': true },
            },
          },
        },
      },
    })
    expect(markdown).toContain('https://example.com/public')
    expect(markdown).not.toMatch(/client credentials|private/)
  })

  it('leaves authentication out when nothing is declared', async () => {
    const markdown = await render({})
    expect(markdown).not.toContain('Authentication')
    expect(markdown).not.toContain('No authentication required')
  })

  it('says that no authentication is required only for an explicit empty requirement list', async () => {
    expect(await render({ security: [] })).toContain('## Authentication\n\nNo authentication required.\n')
  })

  it.each(['3.0.4', '3.1.2', '3.2.1'])(
    'honors the authored OpenAPI %s reference description rules',
    async (openapi) => {
      const input = {
        openapi,
        security: [{ key: [] }],
        components: {
          securitySchemes: {
            key: { $ref: '#/components/securitySchemes/alias', description: 'Account key.' },
            alias: { $ref: '#/components/securitySchemes/base', description: 'Inner description.' },
            base: { type: 'apiKey', in: 'header', name: 'X-Api-Key', description: 'Base description.' },
          },
        },
      }
      const operation = await render(input)
      const full = await createMarkdownFromOpenApi({ info: { title: 'API', version: '1' }, paths: {}, ...input })
      const expected = openapi === '3.0.4' ? 'Base description.' : 'Account key.'
      for (const markdown of [operation, full]) {
        expect(markdown).toContain(`- **key**: API key in header \`X-Api-Key\`\n\n  ${expected}`)
        expect(markdown).not.toContain('Inner description.')
        expect(markdown).not.toContain(openapi === '3.0.4' ? 'Account key.' : 'Base description.')
      }
    },
  )

  it('summarizes each security scheme on one line instead of printing its JSON', async () => {
    const markdown = await render({
      security: [{ key: [] }, { bearer: [] }, { oauth: ['read', 'write'] }, { oidc: [] }, { basic: [], mtls: [] }],
      components: {
        securitySchemes: {
          key: { type: 'apiKey', in: 'header', name: 'X-Api-Key', description: 'Your **secret** key.' },
          bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
          basic: { type: 'http', scheme: 'basic' },
          oauth: {
            type: 'oauth2',
            flows: {
              authorizationCode: {
                authorizationUrl: 'https://auth.example.com/authorize',
                tokenUrl: 'https://auth.example.com/token',
                scopes: { read: 'Read', write: 'Write' },
              },
            },
          },
          oidc: {
            type: 'openIdConnect',
            openIdConnectUrl: 'https://auth.example.com/.well-known/openid-configuration',
          },
          mtls: { type: 'mutualTLS' },
        },
      },
    })
    for (const line of [
      '- **key**: API key in header `X-Api-Key`\n\n  Your **secret** key.',
      '- **bearer**: HTTP bearer (`JWT`)',
      '- **oauth**: OAuth 2.0: authorization code, authorize `https://auth.example.com/authorize`, token `https://auth.example.com/token`, scopes: `read, write`',
      '- **oidc**: OpenID Connect `https://auth.example.com/.well-known/openid-configuration`',
      '- **basic**: HTTP basic\n- **mtls**: Mutual TLS',
    ]) {
      expect(markdown).toContain(line)
    }
    expect(markdown).not.toContain('"type"')
  })
})
