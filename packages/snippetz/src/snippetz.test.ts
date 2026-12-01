import { describe, expect, it } from 'vitest'

import { snippetz } from './snippetz'

describe('snippetz', () => {
  const headerAuthClients = new Set([
    'csharp/httpclient',
    'fsharp/httpclient',
    'http/http1.1',
    'java/nethttp',
    'js/fetch',
    'js/jquery',
    'js/ofetch',
    'js/xhr',
    'node/fetch',
    'node/ofetch',
    'node/undici',
    'python/python3',
  ])

  it.each(snippetz().plugins())(
    'generates Basic auth with an empty password in $target/$client',
    ({ target, client }) => {
      const username = 'sample-basic-user'
      const request = { url: 'https://example.com', method: 'GET' }
      const snippet = snippetz().print(target, client, request, { auth: { username, password: '' } })
      const expected = headerAuthClients.has(`${target}/${client}`)
        ? Buffer.from(`${username}:`).toString('base64')
        : username

      expect(snippet).toContain(expected)
    },
  )

  it.each(snippetz().plugins())('keeps an authored Authorization header in $target/$client', ({ target, client }) => {
    const request = {
      url: 'https://example.com',
      method: 'GET',
      headers: [{ name: 'aUtHoRiZaTiOn', value: 'Bearer supplied-token' }],
    }
    const engine = snippetz()
    const snippet = engine.print(target, client, request, { auth: { username: 'different-user', password: 'pass' } })

    expect(snippet).toContain('supplied-token')
    expect(snippet).toBe(engine.print(target, client, request))
    expect(request.headers).toStrictEqual([{ name: 'aUtHoRiZaTiOn', value: 'Bearer supplied-token' }])
  })

  it('encodes Unicode credentials for a browser Axios username', () => {
    const result = snippetz().print(
      'js',
      'axios',
      { url: 'https://example.com' },
      {
        auth: { username: 'ユーザー', password: 'pass:word' },
      },
    )

    expect(result).toContain(`Basic ${Buffer.from('ユーザー:pass:word').toString('base64')}`)
    expect(result).not.toContain('auth: {')
  })

  it('keeps the PowerShell header fallback for plaintext HTTP', () => {
    const result = snippetz().print(
      'powershell',
      'webrequest',
      { url: 'http://example.com' },
      {
        auth: { username: 'user', password: 'páss:word' },
      },
    )

    expect(result).toContain(`'Authorization' = 'Basic ${Buffer.from('user:páss:word').toString('base64')}'`)
    expect(result).not.toContain('-Authentication Basic')
  })

  it.each(snippetz().plugins())('uses raw query data in $target/$client', ({ target, client }) => {
    const mapClients = new Set([
      'clojure/clj_http',
      'js/axios',
      'js/ofetch',
      'julia/http',
      'node/axios',
      'node/ofetch',
      'php/guzzle',
      'python/requests',
      'python/aiohttp',
      'python/httpx_sync',
      'python/httpx_async',
      'r/httr2',
    ])
    const value = '2026-09-30T02:00:00Z/%2F'
    const snippet = snippetz()
      .findPlugin(target, client)
      ?.generate({
        method: 'GET',
        url: 'https://example.com/events',
        queryString: [{ name: 'since', value }],
      })
    expect(snippet).toContain(mapClients.has(`${target}/${client}`) ? value : encodeURIComponent(value))
  })

  it('returns code for undici', () => {
    const snippet = snippetz().print('node', 'undici', {
      url: 'https://example.com',
    })

    expect(snippet).toMatchInlineSnapshot(`
      "import { request } from 'undici'

      const { statusCode, body } = await request('https://example.com')"
    `)
  })

  it('loads some clients by default', () => {
    expect(snippetz().clients()).toEqual(
      expect.arrayContaining([
        {
          key: 'node',
          title: 'Node.js',
          default: 'fetch',
          clients: expect.arrayContaining([
            expect.objectContaining({
              client: 'undici',
            }),
            expect.objectContaining({
              client: 'fetch',
            }),
          ]),
        },
        {
          key: 'shell',
          title: 'Shell',
          default: 'curl',
          clients: expect.arrayContaining([
            expect.objectContaining({
              client: 'curl',
            }),
            expect.objectContaining({
              client: 'wget',
            }),
            expect.objectContaining({
              client: 'httpie',
            }),
          ]),
        },
        {
          key: 'python',
          title: 'Python',
          default: 'python3',
          clients: expect.arrayContaining([
            expect.objectContaining({
              client: 'aiohttp',
            }),
            expect.objectContaining({
              client: 'requests',
            }),
          ]),
        },
      ]),
    )
  })
})

describe('plugins', () => {
  it('returns true if it has the plugin', () => {
    const result = snippetz().plugins()

    expect(result).toEqual(
      expect.arrayContaining([
        {
          target: 'node',
          client: 'undici',
        },
        {
          target: 'node',
          client: 'fetch',
        },
        {
          target: 'shell',
          client: 'curl',
        },
      ]),
    )
  })
})

describe('hasPlugin', () => {
  it('returns true if it has the plugin', () => {
    const result = snippetz().hasPlugin('node', 'undici')

    expect(result).toBe(true)
  })

  it("returns false if it doesn't know the plugin", () => {
    const result = snippetz().hasPlugin('node', 'fantasy')

    expect(result).toBe(false)
  })
})
