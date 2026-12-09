import { describe, expect, it } from 'vitest'

import { OPEN_IN_TARGETS, getPublicDocumentUrl, makeOperationPrompt } from './open-in'

/** The query parameter each app reads the prompt from. */
const PROMPT_PARAMETERS: Record<string, string> = {
  chatgpt: 'prompt',
  claude: 'q',
  perplexity: 'q',
  grok: 'q',
  cursor: 'text',
}

/** Prompts with the characters that mean something inside a URL. */
const PROMPTS = [
  'Read the OpenAPI document at https://example.com/openapi.json so I can ask questions about the GET /planets operation.',
  'Tell me about GET /planets/{planetId}?fields=name&limit=10#moons',
  'A plus sign 1 + 1, a percent sign 100%, and an umlaut: Übersicht',
]

describe('open-in', () => {
  describe('OPEN_IN_TARGETS', () => {
    it('lists the apps in the order of the menu', () => {
      expect(OPEN_IN_TARGETS.map((target) => target.name)).toStrictEqual([
        'ChatGPT',
        'Claude',
        'Perplexity',
        'Grok',
        'Cursor',
      ])
    })

    it('gives every app a unique identifier', () => {
      const ids = OPEN_IN_TARGETS.map((target) => target.id)

      expect(new Set(ids).size).toBe(ids.length)
    })

    it.each(OPEN_IN_TARGETS.map((target) => [target.name, target] as const))(
      'hands %s the prompt exactly as it was written',
      (_name, target) => {
        for (const prompt of PROMPTS) {
          const url = new URL(target.makeUrl(prompt))

          expect(url.searchParams.get(PROMPT_PARAMETERS[target.id] ?? '')).toBe(prompt)
        }
      },
    )

    it('links to the address each app opens a prompt from', () => {
      const origins = Object.fromEntries(
        OPEN_IN_TARGETS.map((target) => {
          const url = new URL(target.makeUrl('Hello'))

          return [target.id, `${url.origin}${url.pathname}`]
        }),
      )

      expect(origins).toStrictEqual({
        chatgpt: 'https://chatgpt.com/',
        claude: 'https://claude.ai/new',
        perplexity: 'https://www.perplexity.ai/search/new',
        grok: 'https://grok.com/',
        cursor: 'https://cursor.com/link/prompt',
      })
    })

    it('turns on search in ChatGPT, so it fetches the document', () => {
      const chatGpt = OPEN_IN_TARGETS.find((target) => target.id === 'chatgpt')

      expect(new URL(chatGpt?.makeUrl('Hello') ?? '').searchParams.get('hints')).toBe('search')
    })

    it.each(OPEN_IN_TARGETS.map((target) => [target.name, target] as const))(
      'builds a link for %s from a prompt with half of a surrogate pair',
      (_name, target) => {
        // JSON can spell half a pair, so a path or a title of a document can carry one
        const url = new URL(target.makeUrl('GET /planets/\ud83d operation'))

        expect(url.searchParams.get(PROMPT_PARAMETERS[target.id] ?? '')).toBe('GET /planets/\ufffd operation')
      },
    )

    it('writes a space as %20 for Cursor, whose desktop app shows a literal plus sign', () => {
      const cursor = OPEN_IN_TARGETS.find((target) => target.id === 'cursor')

      expect(cursor?.makeUrl('GET /planets operation')).toBe(
        'https://cursor.com/link/prompt?text=GET%20%2Fplanets%20operation',
      )
    })
  })

  describe('getPublicDocumentUrl', () => {
    it('resolves a relative source against a public page', () => {
      expect(getPublicDocumentUrl('/openapi.json', 'https://docs.scalar.com/reference#tag/planets')).toBe(
        'https://docs.scalar.com/openapi.json',
      )
      expect(getPublicDocumentUrl('openapi.yaml', 'https://docs.scalar.com/reference/')).toBe(
        'https://docs.scalar.com/reference/openapi.yaml',
      )
      expect(getPublicDocumentUrl('../openapi.yaml', 'https://docs.scalar.com/reference/v2/')).toBe(
        'https://docs.scalar.com/reference/openapi.yaml',
      )
    })

    it('returns an absolute public source as it is', () => {
      expect(
        getPublicDocumentUrl('https://cdn.scalar.com/openapi.json?version=2', 'https://docs.scalar.com/reference'),
      ).toBe('https://cdn.scalar.com/openapi.json?version=2')
      expect(getPublicDocumentUrl('http://cdn.scalar.com/openapi.json', 'https://docs.scalar.com/reference')).toBe(
        'http://cdn.scalar.com/openapi.json',
      )
    })

    it('returns an absolute public source on a localhost page, because the document is public even if the page is not', () => {
      expect(getPublicDocumentUrl('https://cdn.scalar.com/openapi.json', 'http://localhost:5173/')).toBe(
        'https://cdn.scalar.com/openapi.json',
      )
    })

    it.each([
      'http://localhost:3000/openapi.json',
      'http://localhost/openapi.json',
      'https://127.0.0.1:8443/openapi.json',
      'http://[::1]:3000/openapi.json',
      'http://0.0.0.0:8080/openapi.json',
      'http://api.localhost/openapi.json',
      'https://galaxy.test/openapi.json',
    ])('returns nothing for the local source %s', (sourceUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, 'https://docs.scalar.com/reference')).toBeUndefined()
    })

    it.each([
      // Private networks
      'http://10.0.0.5/openapi.json',
      'http://172.16.0.1/openapi.json',
      'http://172.31.255.254:8080/openapi.json',
      'https://192.168.1.20/openapi.json',
      // Loopback, beyond the one address everybody types
      'http://127.0.0.2/openapi.json',
      'http://127.255.255.254/openapi.json',
      // Link-local, where cloud providers serve instance metadata
      'http://169.254.169.254/openapi.json',
      // Carrier-grade NAT
      'http://100.64.0.1/openapi.json',
      'http://100.127.255.254/openapi.json',
      // Documentation, multicast and broadcast
      'http://192.0.2.1/openapi.json',
      'http://224.0.0.1/openapi.json',
      'http://255.255.255.255/openapi.json',
      // Other spellings of an address, which the URL parser rewrites
      'http://2130706433/openapi.json',
      'http://0x7f.1/openapi.json',
      'http://0300.0250.1.1/openapi.json',
    ])('returns nothing for %s, an address that is not routed on the internet', (sourceUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, 'https://docs.scalar.com/reference')).toBeUndefined()
    })

    it.each([
      'http://[::]/openapi.json',
      'http://[fc00::1]/openapi.json',
      'http://[fd12:3456:789a::1]:8080/openapi.json',
      'http://[fe80::1]/openapi.json',
      'http://[febf::1]/openapi.json',
      'http://[fec0::1]/openapi.json',
      'http://[ff02::1]/openapi.json',
      'http://[2001:db8::1]/openapi.json',
      // IPv4 addresses wrapped in IPv6
      'http://[::ffff:127.0.0.1]/openapi.json',
      'http://[::ffff:192.168.1.20]/openapi.json',
      'http://[::ffff:a00:1]/openapi.json',
    ])('returns nothing for the private IPv6 source %s', (sourceUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, 'https://docs.scalar.com/reference')).toBeUndefined()
    })

    it.each([
      // A name of one label is looked up on the network of the visitor
      'http://intranet/openapi.json',
      'http://api:8080/openapi.json',
      // Names that only resolve inside a network
      'http://printer.local/openapi.json',
      'https://api.internal/openapi.json',
      'https://gateway.corp/openapi.json',
      'http://nas.lan/openapi.json',
      'http://router.home.arpa/openapi.json',
      'http://box.localdomain/openapi.json',
      // A trailing dot is the same host
      'http://localhost./openapi.json',
      'https://galaxy.test./openapi.json',
      'http://printer.local./openapi.json',
    ])('returns nothing for %s, a name that only resolves on a private network', (sourceUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, 'https://docs.scalar.com/reference')).toBeUndefined()
    })

    it.each([
      // Next to the private ranges, not inside them
      'http://9.255.255.255/openapi.json',
      'http://11.0.0.1/openapi.json',
      'http://172.15.255.255/openapi.json',
      'http://172.32.0.1/openapi.json',
      'http://192.167.255.255/openapi.json',
      'http://192.169.0.1/openapi.json',
      'http://100.63.255.255/openapi.json',
      'http://100.128.0.1/openapi.json',
      'http://126.255.255.255/openapi.json',
      'http://128.0.0.1/openapi.json',
      'http://223.255.255.255/openapi.json',
      'https://8.8.8.8/openapi.json',
      // Public IPv6, on its own or wrapping a public IPv4 address
      'https://[2606:4700:4700::1111]/openapi.json',
      'https://[2001:4860:4860::8888]/openapi.json',
      'http://[::ffff:8.8.8.8]/openapi.json',
      // Names that only look like the private ones
      'https://local.scalar.com/openapi.json',
      'https://internal.scalar.com/openapi.json',
      'https://scalar.localhost.run/openapi.json',
      'https://cdn.scalar.com./openapi.json',
    ])('returns the public source %s as it is', (sourceUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, 'https://docs.scalar.com/reference')).toBe(new URL(sourceUrl).href)
    })

    it('tells an absolute source to be public without a page to resolve it against', () => {
      expect(getPublicDocumentUrl('https://cdn.scalar.com/openapi.json')).toBe('https://cdn.scalar.com/openapi.json')
      expect(getPublicDocumentUrl('http://localhost:3000/openapi.json')).toBeUndefined()
    })

    it('returns nothing for a relative source without a page to resolve it against', () => {
      expect(getPublicDocumentUrl('/openapi.json')).toBeUndefined()
      expect(getPublicDocumentUrl('openapi.yaml', undefined)).toBeUndefined()
    })

    it.each([
      ['/openapi.json', 'http://192.168.1.20/reference'],
      ['openapi.json', 'http://printer.local/'],
    ])('returns nothing for the relative source %s on the private page %s', (sourceUrl, pageUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, pageUrl)).toBeUndefined()
    })

    it.each([
      ['/openapi.json', 'http://localhost:5173/reference'],
      ['openapi.json', 'http://127.0.0.1:8080/'],
      ['./openapi.yaml', 'http://[::1]:3000/docs/'],
    ])('returns nothing for the relative source %s on the local page %s', (sourceUrl, pageUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, pageUrl)).toBeUndefined()
    })

    it.each([
      'file:///Users/marc/openapi.json',
      'blob:https://docs.scalar.com/0f3c9a52-5b7e-4a53-9f0c-2c8d9d1c6a11',
      'data:application/json,%7B%22openapi%22%3A%223.1.1%22%7D',
      'ftp://files.scalar.com/openapi.json',
      'javascript:alert(1)',
    ])('returns nothing for %s, which is not served over HTTP', (sourceUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, 'https://docs.scalar.com/reference')).toBeUndefined()
    })

    it.each([
      'https://user:secret@cdn.scalar.com/openapi.json',
      'https://token@cdn.scalar.com/openapi.json',
      'https://:secret@cdn.scalar.com/openapi.json',
      'http://user:secret@8.8.8.8/openapi.json',
    ])('returns nothing for %s, whose credentials would go to every app', (sourceUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, 'https://docs.scalar.com/reference')).toBeUndefined()
    })

    it('returns nothing for a relative source on a page whose URL carries credentials', () => {
      expect(getPublicDocumentUrl('/openapi.json', 'https://user:secret@docs.scalar.com/reference')).toBeUndefined()
      expect(getPublicDocumentUrl('openapi.yaml', 'https://token@docs.scalar.com/reference/')).toBeUndefined()
    })

    it('returns an absolute public source on a page whose URL carries credentials, as the source has none', () => {
      expect(getPublicDocumentUrl('https://cdn.scalar.com/openapi.json', 'https://user:secret@docs.scalar.com/')).toBe(
        'https://cdn.scalar.com/openapi.json',
      )
    })

    it('returns a source with an empty user part, which carries no credentials', () => {
      expect(getPublicDocumentUrl('https://@cdn.scalar.com/openapi.json?version=2')).toBe(
        'https://cdn.scalar.com/openapi.json?version=2',
      )
    })

    it.each([
      'https://cdn.scalar.com/openapi.json?api_key=secret',
      'https://cdn.scalar.com/openapi.json?apiKey=secret',
      'https://cdn.scalar.com/openapi.json?x-api-key=secret',
      'https://cdn.scalar.com/openapi.json?key=secret',
      'https://cdn.scalar.com/openapi.json?token=secret',
      'https://cdn.scalar.com/openapi.json?version=2&access_token=secret',
      'https://cdn.scalar.com/openapi.json?accessToken=secret',
      'https://cdn.scalar.com/openapi.json?client_secret=secret',
      'https://cdn.scalar.com/openapi.json?password=secret',
      'https://cdn.scalar.com/openapi.json?auth=secret',
      'https://cdn.scalar.com/openapi.json?API_KEY=secret',
      // The name is read decoded
      'https://cdn.scalar.com/openapi.json?api%5Fkey=secret',
      // Raw files of private repositories
      'https://raw.githubusercontent.com/scalar/galaxy/main/openapi.yaml?token=secret',
      'https://gitlab.com/api/v4/projects/1/repository/files/openapi.yaml/raw?ref=main&private_token=secret',
      // The key of an Azure function, and the key of a shared OneDrive file
      'https://galaxy.azurewebsites.net/api/openapi/v3.json?code=secret',
      'https://onedrive.live.com/download?resid=galaxy&authkey=secret',
      // Presigned URLs
      'https://galaxy.s3.amazonaws.com/openapi.json?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=secret&X-Amz-Signature=secret',
      'https://galaxy.s3.amazonaws.com/openapi.json?X-Amz-Security-Token=secret',
      'https://storage.googleapis.com/galaxy/openapi.json?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Credential=secret&X-Goog-Signature=secret',
      'https://galaxy.blob.core.windows.net/specs/openapi.json?sv=2022-11-02&sp=r&se=2030-01-01T00:00:00Z&sig=secret',
      'https://d111111abcdef8.cloudfront.net/openapi.json?Expires=1700000000&Signature=secret&Key-Pair-Id=secret',
    ])('returns nothing for %s, whose query carries a secret that would go to every app', (sourceUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, 'https://docs.scalar.com/reference')).toBeUndefined()
    })

    it('returns nothing for a relative source whose query carries a secret', () => {
      expect(getPublicDocumentUrl('/openapi.json?token=secret', 'https://docs.scalar.com/reference')).toBeUndefined()
    })

    it.each([
      'https://cdn.scalar.com/openapi.json?version=2',
      'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
      'https://cdn.scalar.com/openapi.json?ref=main&lang=en',
      // Names that only contain one of the words
      'https://cdn.scalar.com/openapi.json?keyword=planets',
      'https://cdn.scalar.com/openapi.json?author=marc',
      'https://cdn.scalar.com/openapi.json?lang_code=en',
      'https://cdn.scalar.com/openapi.json?monkey=true',
      'https://cdn.scalar.com/openapi.json?X-Amz-SignedHeaders=host',
    ])('returns the source %s, whose query carries no secret', (sourceUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, 'https://docs.scalar.com/reference')).toBe(sourceUrl)
    })

    it('returns nothing for a relative source on a page that is not served over HTTP', () => {
      expect(getPublicDocumentUrl('/openapi.json', 'file:///Users/marc/reference.html')).toBeUndefined()
      expect(getPublicDocumentUrl('openapi.json', 'about:srcdoc')).toBeUndefined()
    })

    it('returns nothing without a source', () => {
      expect(getPublicDocumentUrl(undefined, 'https://docs.scalar.com/reference')).toBeUndefined()
      expect(getPublicDocumentUrl('', 'https://docs.scalar.com/reference')).toBeUndefined()
    })

    it.each([
      ['http://', 'https://docs.scalar.com/reference'],
      ['https://not a host/openapi.json', 'https://docs.scalar.com/reference'],
      ['http://[::1', 'https://docs.scalar.com/reference'],
      ['/openapi.json', ''],
      ['/openapi.json', 'not a page'],
      ['https://cdn.scalar.com/openapi.json', 'not a page'],
    ])('returns nothing when %j cannot be resolved against %j', (sourceUrl, pageUrl) => {
      expect(getPublicDocumentUrl(sourceUrl, pageUrl)).toBeUndefined()
    })
  })

  describe('makeOperationPrompt', () => {
    it('names the operation by its method and path', () => {
      expect(
        makeOperationPrompt({
          documentUrl: 'https://docs.scalar.com/openapi.json',
          method: 'get',
          path: '/planets/{planetId}',
        }),
      ).toBe(
        'Read the OpenAPI document at https://docs.scalar.com/openapi.json so I can ask questions about the GET /planets/{planetId} operation.',
      )
    })

    it('writes the method in upper case, whatever case it comes in', () => {
      const prompt = makeOperationPrompt({
        documentUrl: 'https://docs.scalar.com/openapi.json',
        method: 'Delete',
        path: '/planets',
        isWebhook: false,
      })

      expect(prompt).toContain('about the DELETE /planets operation.')
    })

    it('names a webhook by its name alone', () => {
      expect(
        makeOperationPrompt({
          documentUrl: 'https://docs.scalar.com/openapi.json',
          method: 'post',
          path: 'planetCreated',
          isWebhook: true,
        }),
      ).toBe(
        'Read the OpenAPI document at https://docs.scalar.com/openapi.json so I can ask questions about the planetCreated webhook.',
      )
    })
  })
})
