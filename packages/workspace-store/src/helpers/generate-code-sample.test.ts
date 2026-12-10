import { describe, expect, it } from 'vitest'

import type { OperationObject } from '@/schemas/v3.2/strict/openapi-document'

import { generateCodeSample } from './generate-code-sample'

const operation: OperationObject = { responses: {} }
const server = { url: 'https://api.example.com' }

describe('generate-code-sample', () => {
  it('prints the request with a built-in client', () => {
    const result = generateCodeSample({
      clientId: 'shell/curl',
      operation,
      method: 'get',
      path: '/pets',
      server,
      securitySchemes: [],
    })
    expect(result).toEqual({ ok: true, content: 'curl https://api.example.com/pets' })
  })

  it('prints Basic auth through the client and masks it for display', () => {
    const basic = {
      type: 'http',
      scheme: 'basic',
      'x-scalar-secret-username': '',
      'x-scalar-secret-password': '',
    } as const
    const curl = generateCodeSample(
      { clientId: 'shell/curl', operation, method: 'get', path: '/pets', server, securitySchemes: [basic] as never },
      true,
    )
    expect(curl.content).toContain("--user 'username:password'")
    const fetch = generateCodeSample(
      { clientId: 'node/fetch', operation, method: 'get', path: '/pets', server, securitySchemes: [basic] as never },
      true,
    )
    expect(fetch.ok).toBe(true)
    expect(fetch.content).toContain('Basic dXNlcm5hbWU6cGFzc3dvcmQ=')
    expect(fetch.displayContent).toContain('Basic username:password')
  })

  it('reports a failure instead of throwing', () => {
    const result = generateCodeSample({
      clientId: 'shell/curl',
      operation,
      method: 'get',
      path: '',
      server: null,
      securitySchemes: [],
    })
    expect(result.ok).toBe(false)
    expect(result.content).toBe('Please enter a URL to see a code snippet')
    expect(result.error).toBeInstanceOf(Error)
  })
})
