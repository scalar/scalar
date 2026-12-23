import { describe, expect, it } from 'vitest'

import type { SecuritySchemeObjectSecret } from '@/request-example/builder'
import { buildRequestSecurity } from '@/request-example/builder/security/build-request-security'

import { processSecuritySchemes } from './process-security-schemes'

describe('process-security-schemes', () => {
  it.each(['header', 'query', 'cookie'] as const)('applies token prefixes only to header API keys (%s)', (location) => {
    const result = processSecuritySchemes([
      {
        type: 'apiKey',
        name: 'Authorization',
        in: location,
        'x-scalar-token-prefix': 'token',
        'x-scalar-secret-token': 'abc',
      },
    ])
    const parameter = { name: 'Authorization', value: location === 'header' ? 'token abc' : 'abc' }
    expect(result).toStrictEqual({
      headers: location === 'header' ? [parameter] : [],
      queryString: location === 'query' ? [parameter] : [],
      cookies: location === 'cookie' ? [parameter] : [],
    })
  })

  it('includes the prefix on the default snippet placeholder', () => {
    expect(
      processSecuritySchemes([
        {
          type: 'apiKey',
          name: 'Authorization',
          in: 'header',
          'x-scalar-token-prefix': 'token',
          'x-scalar-secret-token': '',
        },
      ]),
    ).toStrictEqual({
      headers: [{ name: 'Authorization', value: 'token YOUR_SECRET_TOKEN' }],
      queryString: [],
      cookies: [],
    })
  })

  describe('apiKey security scheme', () => {
    it('processes apiKey in header', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'apiKey',
          name: 'X-API-Key',
          in: 'header',
          'x-scalar-secret-token': 'test-api-key',
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.headers).toEqual([
        {
          name: 'X-API-Key',
          value: 'test-api-key',
        },
      ])
    })

    it('processes apiKey in query', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'apiKey',
          name: 'api_key',
          in: 'query',
          'x-scalar-secret-token': 'test-query-key',
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.queryString).toEqual([
        {
          name: 'api_key',
          value: 'test-query-key',
        },
      ])
    })

    it('processes apiKey in cookie', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'apiKey',
          name: 'session',
          in: 'cookie',
          'x-scalar-secret-token': 'test-cookie-value',
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.cookies).toEqual([
        {
          name: 'session',
          value: 'test-cookie-value',
        },
      ])
    })
  })

  describe('http security scheme', () => {
    it('processes basic auth', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'http',
          scheme: 'basic',
          'x-scalar-secret-username': 'testuser',
          'x-scalar-secret-password': 'testpass',
          'x-scalar-secret-token': 'test-basic-token',
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.headers).toEqual([
        {
          name: 'Authorization',
          value: 'Basic dGVzdHVzZXI6dGVzdHBhc3M=',
        },
      ])
    })

    it('processes bearer auth', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'http',
          scheme: 'bearer',
          'x-scalar-secret-token': 'test-bearer-token',
          'x-scalar-secret-username': 'testuser',
          'x-scalar-secret-password': 'testpass',
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.headers).toEqual([
        {
          name: 'Authorization',
          value: 'Bearer test-bearer-token',
        },
      ])
    })
  })

  describe('oauth2 security scheme', () => {
    it('processes oauth2 with client credentials flow', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'oauth2',
          flows: {
            clientCredentials: {
              tokenUrl: 'https://oauth.example.com/token',
              refreshUrl: '',
              scopes: {
                'read:users': 'Read user data',
                'write:users': 'Write user data',
              },
              'x-scalar-secret-token': 'test-oauth-token',
              'x-scalar-secret-client-id': '',
              'x-scalar-secret-client-secret': '',
            },
          },
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.headers).toEqual([
        {
          name: 'Authorization',
          value: 'Bearer test-oauth-token',
        },
      ])
    })

    it('processes oauth2 with password flow', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'oauth2',
          flows: {
            password: {
              tokenUrl: 'https://oauth.example.com/token',
              refreshUrl: '',
              scopes: {
                'read:users': 'Read user data',
                'write:users': 'Write user data',
              },
              'x-scalar-secret-token': 'test-password-token',
              'x-scalar-secret-client-id': '',
              'x-scalar-secret-client-secret': '',
              'x-scalar-secret-password': '',
              'x-scalar-secret-username': '',
            },
          },
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.headers).toEqual([
        {
          name: 'Authorization',
          value: 'Bearer test-password-token',
        },
      ])
    })

    it('processes oauth2 with implicit flow', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'oauth2',
          flows: {
            implicit: {
              authorizationUrl: 'https://oauth.example.com/authorize',
              refreshUrl: '',
              scopes: {
                'read:users': 'Read user data',
                'write:users': 'Write user data',
              },
              'x-scalar-secret-token': 'test-implicit-token',
              'x-scalar-secret-client-id': '',
              'x-scalar-secret-redirect-uri': '',
            },
          },
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.headers).toEqual([
        {
          name: 'Authorization',
          value: 'Bearer test-implicit-token',
        },
      ])
    })

    it('processes oauth2 with authorization code flow', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'oauth2',
          flows: {
            authorizationCode: {
              authorizationUrl: 'https://oauth.example.com/authorize',
              tokenUrl: 'https://oauth.example.com/token',
              refreshUrl: '',
              scopes: {
                'read:users': 'Read user data',
                'write:users': 'Write user data',
              },
              'x-scalar-secret-token': 'test-auth-code-token',
              'x-scalar-secret-client-id': '',
              'x-scalar-secret-client-secret': '',
              'x-scalar-secret-redirect-uri': '',
              'x-usePkce': 'no',
            },
          },
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.headers).toEqual([
        {
          name: 'Authorization',
          value: 'Bearer test-auth-code-token',
        },
      ])
    })

    it('processes oauth2 with multiple flows', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'oauth2',
          flows: {
            clientCredentials: {
              tokenUrl: 'https://oauth.example.com/token',
              refreshUrl: '',
              scopes: {
                'read:users': 'Read user data',
              },
              'x-scalar-secret-token': 'test-client-token',
              'x-scalar-secret-client-id': '',
              'x-scalar-secret-client-secret': '',
            },
            password: {
              tokenUrl: 'https://oauth.example.com/token',
              refreshUrl: '',
              scopes: {
                'write:users': 'Write user data',
              },
              'x-scalar-secret-token': 'test-password-token',
              'x-scalar-secret-client-id': '',
              'x-scalar-secret-client-secret': '',
              'x-scalar-secret-password': '',
              'x-scalar-secret-username': '',
            },
          },
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      // Should use the first flow's token (client credentials in this case)
      expect(result.headers).toEqual([
        {
          name: 'Authorization',
          value: 'Bearer test-client-token',
        },
      ])
    })
  })

  describe('openIdConnect security scheme', () => {
    const openIdConnectUrl = 'https://example.com/.well-known/openid-configuration'

    it.each([
      {
        name: 'the token of the first flow that has one',
        flows: {
          implicit: { 'x-scalar-secret-token': '' },
          authorizationCode: { 'x-scalar-secret-token': 'code-token' },
        },
        token: 'code-token',
      },
      {
        name: 'the first token when several flows have one',
        flows: {
          implicit: { 'x-scalar-secret-token': 'implicit-token' },
          authorizationCode: { 'x-scalar-secret-token': 'code-token' },
        },
        token: 'implicit-token',
      },
      {
        name: 'an undefined flow next to a token',
        flows: { implicit: undefined, authorizationCode: { 'x-scalar-secret-token': 'code-token' } },
        token: 'code-token',
      },
      {
        name: 'an empty token',
        flows: { authorizationCode: { 'x-scalar-secret-token': '' } },
        token: 'YOUR_SECRET_TOKEN',
      },
      { name: 'no flows yet', flows: {}, token: 'YOUR_SECRET_TOKEN' },
      { name: 'no flows property', flows: undefined, token: 'YOUR_SECRET_TOKEN' },
    ])('adds a bearer Authorization header with $name', ({ flows, token }) => {
      const scheme = {
        type: 'openIdConnect',
        openIdConnectUrl,
        ...(flows ? { flows } : {}),
      } as SecuritySchemeObjectSecret
      const input = structuredClone(scheme)

      expect(processSecuritySchemes([scheme])).toStrictEqual({
        headers: [{ name: 'Authorization', value: `Bearer ${token}` }],
        queryString: [],
        cookies: [],
      })
      expect(scheme).toStrictEqual(input)
      // The snippet shows the token that Send uses.
      expect(buildRequestSecurity([scheme], 'YOUR_SECRET_TOKEN')[0]?.value).toBe(token)
    })

    it('keeps the headers of the other schemes', () => {
      const result = processSecuritySchemes([
        { type: 'apiKey', name: 'X-API-Key', in: 'header', 'x-scalar-secret-token': 'key' },
        { type: 'openIdConnect', openIdConnectUrl },
      ] as SecuritySchemeObjectSecret[])

      expect(result.headers).toStrictEqual([
        { name: 'X-API-Key', value: 'key' },
        { name: 'Authorization', value: 'Bearer YOUR_SECRET_TOKEN' },
      ])
    })

    it('reads a flow named __proto__ as data', () => {
      const flows = JSON.parse('{"__proto__": {"x-scalar-secret-token": "proto-token"}}')
      const result = processSecuritySchemes([
        { type: 'openIdConnect', openIdConnectUrl, flows } as SecuritySchemeObjectSecret,
      ])

      expect(result.headers).toStrictEqual([{ name: 'Authorization', value: 'Bearer proto-token' }])
    })
  })

  describe('oauth2 without flows', () => {
    it('adds the placeholder token that Send uses', () => {
      const scheme = { type: 'oauth2' } as SecuritySchemeObjectSecret

      expect(processSecuritySchemes([scheme]).headers).toStrictEqual([
        { name: 'Authorization', value: 'Bearer YOUR_SECRET_TOKEN' },
      ])
      expect(buildRequestSecurity([scheme], 'YOUR_SECRET_TOKEN')[0]?.value).toBe('YOUR_SECRET_TOKEN')
    })
  })

  describe('other http schemes', () => {
    it.each(['digest', 'negotiate'])('adds no header for %s', (scheme) => {
      expect(processSecuritySchemes([{ type: 'http', scheme } as SecuritySchemeObjectSecret]).headers).toStrictEqual([])
    })
  })

  describe('multiple security schemes', () => {
    it('processes multiple security schemes', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'apiKey',
          name: 'X-API-Key',
          in: 'header',
          'x-scalar-secret-token': 'test-api-key',
        },
        {
          type: 'http',
          scheme: 'bearer',
          'x-scalar-secret-token': 'test-bearer-token',
          'x-scalar-secret-username': '',
          'x-scalar-secret-password': '',
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.headers).toEqual([
        {
          name: 'X-API-Key',
          value: 'test-api-key',
        },
        {
          name: 'Authorization',
          value: 'Bearer test-bearer-token',
        },
      ])
    })
  })

  describe('empty schemes', () => {
    it('handles empty security schemes array', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = []

      const result = processSecuritySchemes(securitySchemes)

      expect(result.headers).toHaveLength(0)
      expect(result.queryString).toHaveLength(0)
      expect(result.cookies).toHaveLength(0)
    })

    it('handles apiKeys without x-scalar-secrets', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'apiKey',
          name: 'X-API-Key',
          in: 'header',
          'x-scalar-secret-token': '',
        },
        {
          type: 'apiKey',
          name: 'api-key',
          in: 'query',
          'x-scalar-secret-token': '',
        },
        {
          type: 'apiKey',
          name: 'session',
          in: 'cookie',
          'x-scalar-secret-token': '',
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.headers).toEqual([{ name: 'X-API-Key', value: 'YOUR_SECRET_TOKEN' }])
      expect(result.queryString).toEqual([{ name: 'api-key', value: 'YOUR_SECRET_TOKEN' }])
      expect(result.cookies).toEqual([{ name: 'session', value: 'YOUR_SECRET_TOKEN' }])
    })

    it('handles http auth without x-scalar-secrets', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'http',
          scheme: 'basic',
          'x-scalar-secret-token': '',
          'x-scalar-secret-username': '',
          'x-scalar-secret-password': '',
        },
        {
          type: 'http',
          scheme: 'bearer',
          'x-scalar-secret-token': '',
          'x-scalar-secret-username': '',
          'x-scalar-secret-password': '',
        },
      ]

      const result = processSecuritySchemes(securitySchemes)

      expect(result.headers).toEqual([
        { name: 'Authorization', value: 'Basic username:password' },
        { name: 'Authorization', value: 'Bearer YOUR_SECRET_TOKEN' },
      ])
    })

    it('handles oauth2 without token', () => {
      const securitySchemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'oauth2',
          flows: {
            clientCredentials: {
              tokenUrl: 'https://oauth.example.com/token',
              refreshUrl: '',
              scopes: {
                'read:users': 'Read user data',
              },
              'x-scalar-secret-client-id': '',
              'x-scalar-secret-client-secret': '',
              'x-scalar-secret-token': '',
            },
          },
        },
      ]

      const result = processSecuritySchemes(securitySchemes)
      expect(result.headers).toEqual([{ name: 'Authorization', value: 'Bearer YOUR_SECRET_TOKEN' }])
    })
  })
})
