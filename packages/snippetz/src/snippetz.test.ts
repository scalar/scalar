import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

import type { AvailableClient } from '@scalar/types/snippetz'
import { describe, expect, it } from 'vitest'

import { snippetz } from './snippetz'

describe('snippetz', () => {
  const headerAuthClients = new Set([
    'angular/httpclient',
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

  const axiosAuth = "username: 'sample-basic-user',\n    password: 'sample-basic-password'"
  const powershellAuth =
    "$password = [System.Net.NetworkCredential]::new('', 'sample-basic-password').SecurePassword\n" +
    "$credential = [pscredential]::new('sample-basic-user', $password)"
  const nativeAuth: Record<string, string> = {
    'c/libcurl': 'CURLOPT_USERPWD, "sample-basic-user:sample-basic-password"',
    'csharp/restsharp': 'HttpBasicAuthenticator("sample-basic-user", "sample-basic-password")',
    'clojure/clj_http': ':basic-auth ["sample-basic-user" "sample-basic-password"]',
    'dart/http': "base64Encode(utf8.encode('sample-basic-user:sample-basic-password'))",
    'go/native': 'req.SetBasicAuth("sample-basic-user", "sample-basic-password")',
    'java/asynchttp': 'basicAuthRealm("sample-basic-user", "sample-basic-password")',
    'java/okhttp':
      'okhttp3.Credentials.basic("sample-basic-user", "sample-basic-password", java.nio.charset.StandardCharsets.UTF_8)',
    'java/unirest': '.basicAuth("sample-basic-user", "sample-basic-password")',
    'js/axios': axiosAuth,
    'julia/http': 'basicauth = ("sample-basic-user", "sample-basic-password")',
    'kotlin/okhttp': 'Credentials.basic("sample-basic-user", "sample-basic-password", Charsets.UTF_8)',
    'node/axios': axiosAuth,
    'objc/nsurlsession': '[@"sample-basic-user:sample-basic-password" dataUsingEncoding:NSUTF8StringEncoding]',
    'ocaml/cohttp': 'Basic ("sample-basic-user", "sample-basic-password")',
    'php/curl': "CURLOPT_USERPWD, 'sample-basic-user:sample-basic-password'",
    'php/guzzle': "'auth' => [\n    'sample-basic-user',\n    'sample-basic-password'",
    'php/laravel': "withBasicAuth('sample-basic-user', 'sample-basic-password')",
    'powershell/webrequest': powershellAuth,
    'powershell/restmethod': powershellAuth,
    'python/requests': 'auth=("sample-basic-user".encode("utf-8"), "sample-basic-password".encode("utf-8"))',
    'python/aiohttp': 'auth=aiohttp.BasicAuth("sample-basic-user", "sample-basic-password", encoding="utf-8")',
    'python/httpx_sync': 'auth=("sample-basic-user", "sample-basic-password")',
    'python/httpx_async': 'auth=("sample-basic-user", "sample-basic-password")',
    'r/httr2': 'req_auth_basic("sample-basic-user", "sample-basic-password")',
    'ruby/native': 'request.basic_auth("sample-basic-user", "sample-basic-password")',
    'rust/reqwest': '.basic_auth("sample-basic-user", Some("sample-basic-password"))',
    'shell/curl': "--user 'sample-basic-user:sample-basic-password'",
    'shell/wget': 'https://sample-basic-user:sample-basic-password@example.com',
    'shell/httpie': "--auth='sample-basic-user:sample-basic-password'",
    'swift/nsurlsession': 'let credentials = "sample-basic-user:sample-basic-password"',
  }

  const request = { url: 'https://example.com', method: 'GET' }
  const credentials = [
    { field: 'password', auth: { username: 'sample-basic-user', password: '' } },
    { field: 'username', auth: { username: '', password: 'sample-basic-password' } },
  ]

  it.each(
    snippetz()
      .plugins()
      .flatMap((plugin) => credentials.map((test) => ({ ...plugin, ...test }))),
  )('generates Basic auth with an empty $field in $target/$client', ({ target, client, auth }) => {
    const snippet = snippetz().print(target, client, request, { auth })
    const generator = `${target}/${client}`
    const requiresHeader =
      !auth.username && ['powershell/webrequest', 'powershell/restmethod', 'shell/wget'].includes(generator)
    const expected =
      headerAuthClients.has(generator) || requiresHeader
        ? Buffer.from(`${auth.username}:${auth.password}`).toString('base64')
        : nativeAuth[generator]
            ?.replace('sample-basic-user', auth.username)
            .replace('sample-basic-password', auth.password)

    expect(expected).toBeTypeOf('string')
    expect(snippet).toContain(expected)
  })

  it.each(snippetz().plugins())('omits Basic auth with a missing password in $target/$client', ({ target, client }) => {
    const engine = snippetz()
    // @ts-expect-error Check malformed configuration from an untyped caller.
    const snippet = engine.print(target, client, request, { auth: { username: 'sample-basic-user' } })

    expect(snippet).toBe(engine.print(target, client, request))
  })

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

  it.each([
    ['csharp', 'restsharp', 'HttpBasicAuthenticator("u\\"s\'e\\\\r$x", "p\\"a\'ss\\nw$o`rd é")'],
    ['ocaml', 'cohttp', 'Basic ("u\\"s\'e\\\\r$x", "p\\"a\'ss\\010w$o`rd é")'],
    [
      'java',
      'okhttp',
      'Credentials.basic("u\\"s\'e\\\\r$x", "p\\"a\'ss\\nw$o`rd é", java.nio.charset.StandardCharsets.UTF_8)',
    ],
    ['java', 'asynchttp', 'basicAuthRealm("u\\"s\'e\\\\r$x", "p\\"a\'ss\\nw$o`rd é")'],
    ['java', 'unirest', '.basicAuth("u\\"s\'e\\\\r$x", "p\\"a\'ss\\nw$o`rd é")'],
    ['rust', 'reqwest', '.basic_auth("u\\"s\'e\\\\r$x", Some("p\\"a\'ss\\nw$o`rd é"))'],
    [
      'powershell',
      'webrequest',
      "$password = [System.Net.NetworkCredential]::new('', 'p\"a''ss\nw$o`rd é').SecurePassword\n$credential = [pscredential]::new('u\"s''e\\r$x', $password)",
    ],
    [
      'powershell',
      'restmethod',
      "$password = [System.Net.NetworkCredential]::new('', 'p\"a''ss\nw$o`rd é').SecurePassword\n$credential = [pscredential]::new('u\"s''e\\r$x', $password)",
    ],
    ['shell', 'httpie', "--auth='u\"s'\\''e\\r$x:p\"a'\\''ss\nw$o`rd é'"],
    ['shell', 'wget', "'https://u%22s'\\''e%5Cr%24x:p%22a'\\''ss%0Aw%24o%60rd%20%C3%A9@example.com'"],
  ] as const)('quotes Basic credentials literally in %s/%s', (target, client, expected) => {
    const auth = { username: 'u"s\'e\\r$x', password: 'p"a\'ss\nw$o`rd é' }
    const snippet = snippetz().print(target, client, request, { auth })

    expect(snippet).toContain(expected)
  })

  it.each([
    [
      'csharp',
      'restsharp',
      'one\u0085two\u2028three\u2029four',
      'HttpBasicAuthenticator("user", "one\\u0085two\\u2028three\\u2029four")',
    ],
    ['kotlin', 'okhttp', '\f\\f$', 'Credentials.basic("user", "\\u000c\\\\f\\$", Charsets.UTF_8)'],
    ['swift', 'nsurlsession', '\b\f\u0001\\b', 'let credentials = "user:\\u{0008}\\u{000c}\\u{0001}\\\\b"'],
    ['shell', 'wget', 'pass\ud800🦋', 'https://user:pass%EF%BF%BD%F0%9F%A6%8B@example.com'],
  ] as const)('escapes credential edge cases in %s/%s', (target, client, password, expected) => {
    const snippet = snippetz().print(target, client, request, { auth: { username: 'user', password } })

    expect(snippet).toContain(expected)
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

  const uploadFile = 'photo file.bin'
  const uploadExpressions = {
    'angular/httpclient': 'body: file',
    'c/libcurl': 'CURLOPT_READDATA, file',
    'clojure/clj_http': ':body (clojure.java.io/file "photo file.bin")',
    'csharp/httpclient': 'request.Content = new StreamContent(file)',
    'csharp/restsharp': 'AddBody(System.IO.File.ReadAllBytes("photo file.bin"), "image/png")',
    'dart/http': "await File('photo file.bin').readAsBytes()",
    'fsharp/httpclient': 'let content = new StreamContent(file)',
    'go/native': 'http.NewRequest("PUT", requestUrl, bytes.NewReader(payload))',
    'http/http1.1': '< photo file.bin',
    'java/asynchttp': '.setBody(body.toByteArray())',
    'java/nethttp': 'BodyPublishers.ofByteArray(body.toByteArray())',
    'java/okhttp': '.method("PUT", body)',
    'java/unirest': '.body(body.toByteArray())',
    'js/axios': 'data: file',
    'js/fetch': 'body: file',
    'js/jquery': 'data: file',
    'js/ofetch': 'body: file',
    'js/xhr': 'xhr.send(file)',
    'julia/http': 'read("photo file.bin")',
    'kotlin/okhttp': '.put(body)',
    'node/axios': 'data: readFileSync("photo file.bin")',
    'node/fetch': 'body: readFileSync("photo file.bin")',
    'node/ofetch': 'body: readFileSync("photo file.bin")',
    'node/undici': 'body: readFileSync("photo file.bin")',
    'objc/nsurlsession': 'dataWithContentsOfFile:@"photo file.bin"',
    'ocaml/cohttp': 'Lwt_io.with_file ~mode:Lwt_io.Input "photo file.bin"',
    'php/curl': "file_get_contents('photo file.bin')",
    'php/guzzle': "'body' => \\GuzzleHttp\\Psr7\\Utils::tryFopen('photo file.bin', 'rb')",
    'php/laravel': "withBody(\\GuzzleHttp\\Psr7\\Utils::tryFopen('photo file.bin', 'rb'), 'image/png')",
    'powershell/restmethod': "[System.IO.File]::ReadAllBytes('photo file.bin')",
    'powershell/webrequest': "[System.IO.File]::ReadAllBytes('photo file.bin')",
    'python/aiohttp': 'data=payload',
    'python/httpx_async': 'content=payload',
    'python/httpx_sync': 'content=payload',
    'python/python3': 'body=payload',
    'python/requests': 'data=payload',
    'r/httr2': 'req_body_file("photo file.bin")',
    'ruby/native': 'request.body = File.binread("photo file.bin")',
    'rust/reqwest': '.body(std::fs::read("photo file.bin")?)',
    'shell/curl': "--data-binary '@photo file.bin'",
    'shell/httpie': "< 'photo file.bin'",
    'shell/wget': "--body-file='photo file.bin'",
    'swift/nsurlsession': 'request.httpBody = try Data(contentsOf: URL(fileURLWithPath: "photo file.bin"))',
  } satisfies Partial<Record<AvailableClient, string>>

  it('covers every registered client in the whole-body upload cases', () => {
    expect(Object.keys(uploadExpressions).sort()).toStrictEqual(
      snippetz()
        .plugins()
        .map(({ target, client }) => `${target}/${client}`)
        .sort(),
    )
  })

  it.each(Object.entries(uploadExpressions))('uses a whole-body upload in %s', (id, expression) => {
    const [target = '', client = ''] = id.split('/')
    const plugin = snippetz().findPlugin(target, client)
    if (!plugin) {
      throw new Error(`Missing plugin ${id}`)
    }
    const request = { url: 'https://example.com/photo', method: 'PUT' }
    const placeholder = '@inline-placeholder'
    const snippet = plugin.generate({
      ...request,
      headers: [{ name: 'content-length', value: '861234' }],
      postData: { mimeType: 'image/png', text: placeholder, _fileName: uploadFile },
    })

    expect(snippet).toContain(expression)
    expect(snippet).toContain('image/png')
    expect(snippet).not.toContain('861234')
    expect(snippet).not.toContain(placeholder)
    if (target === 'js') {
      expect(snippet).toContain(`document.querySelector('input[type="file"]').files[0]`)
    } else if (target === 'angular') {
      expect(snippet).toContain(`document.querySelector<HTMLInputElement>('input[type="file"]')?.files?.item(0)`)
    } else {
      expect(snippet).toContain(uploadFile)
    }

    expect(plugin.generate({ ...request, postData: { mimeType: 'text/plain', text: placeholder } })).toContain(
      placeholder,
    )
  })

  it('sends a whole-body file upload with Basic auth in a generated Node Fetch snippet', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'scalar-snippet-upload-'))
    const fileName = "photo's data.bin"
    const bytes = Buffer.from([0, 0xff, 0x80, 0x0d, 0x0a])
    const received: {
      method: string | undefined
      contentType: string | undefined
      authorization: string | undefined
      body: Buffer
    }[] = []
    const server = createServer((request, response) => {
      const chunks: Buffer[] = []
      request.on('data', (chunk: Buffer) => chunks.push(chunk))
      request.on('end', () => {
        received.push({
          method: request.method,
          contentType: request.headers['content-type'],
          authorization: request.headers.authorization,
          body: Buffer.concat(chunks),
        })
        response.end()
      })
    })

    try {
      await writeFile(join(directory, fileName), bytes)
      server.listen(0, '127.0.0.1')
      await once(server, 'listening')
      const address = server.address()
      if (!address || typeof address === 'string') {
        throw new Error('Expected a local server address')
      }

      const snippet = snippetz().print(
        'node',
        'fetch',
        {
          url: `http://127.0.0.1:${address.port}/photo`,
          method: 'PUT',
          headers: [{ name: 'Content-Length', value: '861234' }],
          postData: { mimeType: 'image/png', text: '', _fileName: fileName },
        },
        { auth: { username: 'user', password: 'päss' } },
      )
      if (!snippet) {
        throw new Error('Expected a Node Fetch snippet')
      }
      await promisify(execFile)(process.execPath, ['--input-type=module', '-e', snippet], {
        cwd: directory,
        timeout: 5000,
      })
      expect(received).toStrictEqual([
        {
          method: 'PUT',
          contentType: 'image/png',
          authorization: `Basic ${Buffer.from('user:päss').toString('base64')}`,
          body: bytes,
        },
      ])
    } finally {
      server.closeAllConnections()
      if (server.listening) {
        await new Promise<void>((resolve) => server.close(() => resolve()))
      }
      await rm(directory, { recursive: true, force: true })
    }
  }, 10000)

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
          icon: 'programming-language-node',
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
          icon: 'programming-language-shell',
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
          icon: 'programming-language-python',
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
        {
          key: 'angular',
          title: 'Angular',
          icon: 'programming-framework-angular',
          language: 'typescript',
          default: 'httpclient',
          clients: [
            {
              target: 'angular',
              client: 'httpclient',
              title: 'HttpClient',
              generate: expect.any(Function),
            },
          ],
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
