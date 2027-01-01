import { filterGlobalCookie } from '@scalar/workspace-store/request-example'
import type { XScalarCookie } from '@scalar/workspace-store/schemas/extensions/general/x-scalar-cookies'
import { describe, expect, it } from 'vitest'

import { getCookieRequestUrl, getResponseCookieActions } from './persist-response-cookies'

describe('getCookieRequestUrl', () => {
  it('returns the URL as-is when it is not proxied', () => {
    expect(getCookieRequestUrl('https://example.com/api/things')).toBe('https://example.com/api/things')
  })

  it('unwraps the target URL from a proxied request', () => {
    const proxied = 'https://proxy.scalar.com/?scalar_url=https%3A%2F%2Fexample.com%2Fapi%2Fthings'
    expect(getCookieRequestUrl(proxied)).toBe('https://example.com/api/things')
  })

  it('returns the input when it cannot be parsed as a URL', () => {
    expect(getCookieRequestUrl('not a url')).toBe('not a url')
  })

  it('falls back to the proxied URL when scalar_url is empty', () => {
    const proxied = 'https://proxy.scalar.com/?scalar_url='
    expect(getCookieRequestUrl(proxied)).toBe(proxied)
  })
})

describe('getResponseCookieActions', () => {
  it('adds a new cookie scoped to the response Set-Cookie attributes', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['csrftoken=abc123; Path=/; Domain=example.com; SameSite=Lax'],
      documentCookies: [],
      requestUrl: 'https://example.com/api/things',
    })

    expect(actions).toEqual([
      {
        type: 'upsert',
        cookie: { name: 'csrftoken', value: 'abc123', domain: '.example.com', path: '/' },
      },
    ])
  })

  it('falls back to the request host and default path when the cookie omits them', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=xyz'],
      documentCookies: [],
      requestUrl: 'https://api.example.com/v1/users',
    })

    expect(actions).toEqual([
      {
        type: 'upsert',
        cookie: { name: 'session', value: 'xyz', domain: 'api.example.com', path: '/v1' },
      },
    ])
  })

  it('updates an existing cookie in place by index', () => {
    const documentCookies: XScalarCookie[] = [{ name: 'csrftoken', value: 'old', domain: 'example.com', path: '/' }]

    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['csrftoken=new; Path=/; Domain=example.com'],
      documentCookies,
      requestUrl: 'https://example.com/api',
    })

    expect(actions).toEqual([
      {
        type: 'upsert',
        cookie: { name: 'csrftoken', value: 'new', domain: '.example.com', path: '/' },
        index: 0,
      },
    ])
  })

  it('adds a cookie with positive Max-Age even when Expires is in the past', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=new; Max-Age=3600; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/'],
      documentCookies: [],
      requestUrl: 'https://example.com/api',
      now: 1_000_000,
    })

    expect(actions).toStrictEqual([
      {
        type: 'upsert',
        cookie: { name: 'session', value: 'new', domain: 'example.com', path: '/' },
      },
    ])
  })

  it('updates a cookie with positive Max-Age even when Expires is in the past', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=new; Max-Age=3600; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/'],
      documentCookies: [{ name: 'session', value: 'old', domain: 'example.com', path: '/' }],
      requestUrl: 'https://example.com/api',
      now: 1_000_000,
    })

    expect(actions).toStrictEqual([
      {
        type: 'upsert',
        cookie: { name: 'session', value: 'new', domain: 'example.com', path: '/' },
        index: 0,
      },
    ])
  })

  it.each([0, -1])('deletes a cookie with Max-Age=%s even when Expires is in the future', (maxAge) => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: [`session=new; Max-Age=${maxAge}; Expires=Tue, 19 Jan 2038 03:14:07 GMT; Path=/`],
      documentCookies: [{ name: 'session', value: 'old', domain: 'example.com', path: '/' }],
      requestUrl: 'https://example.com/api',
      now: 1_000_000,
    })

    expect(actions).toStrictEqual([{ type: 'delete', cookieName: 'session', index: 0 }])
  })

  it('deletes a cookie when the server expires it via Max-Age', () => {
    const documentCookies: XScalarCookie[] = [{ name: 'csrftoken', value: 'abc', domain: 'example.com', path: '/' }]

    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['csrftoken=; Max-Age=0; Path=/; Domain=example.com'],
      documentCookies,
      requestUrl: 'https://example.com/api',
    })

    expect(actions).toEqual([{ type: 'delete', cookieName: 'csrftoken', index: 0 }])
  })

  it('deletes a cookie when the server expires it via a past Expires date', () => {
    const documentCookies: XScalarCookie[] = [{ name: 'session', value: 'abc', domain: 'example.com', path: '/' }]

    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/; Domain=example.com'],
      documentCookies,
      requestUrl: 'https://example.com/api',
      now: 1_000_000,
    })

    expect(actions).toEqual([{ type: 'delete', cookieName: 'session', index: 0 }])
  })

  it('ignores expiring a cookie that is not stored', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['csrftoken=; Max-Age=0; Path=/; Domain=example.com'],
      documentCookies: [],
      requestUrl: 'https://example.com/api',
    })

    expect(actions).toEqual([])
  })

  it('keeps a cookie with a future Expires date', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=abc; Expires=Tue, 19 Jan 2038 03:14:07 GMT; Path=/'],
      documentCookies: [],
      requestUrl: 'https://example.com/api',
      now: 1_000_000,
    })

    expect(actions).toEqual([
      {
        type: 'upsert',
        cookie: { name: 'session', value: 'abc', domain: 'example.com', path: '/' },
      },
    ])
  })

  it.each(['PST', 'PST8PDT'])('expires cookies using UTC rather than the %s time zone', (timeZone) => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: [`session=; Expires=Tue, 19 Jan 2038 03:14:07 ${timeZone}; Path=/`],
      documentCookies: [{ name: 'session', value: 'old', domain: 'example.com', path: '/' }],
      requestUrl: 'https://example.com/api',
      now: Date.parse('2038-01-19T04:00:00Z'),
    })

    expect(actions).toStrictEqual([{ type: 'delete', cookieName: 'session', index: 0 }])
  })

  it('keeps a cookie with a two-digit expiration year in the future', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=abc; Expires=19 Jan 67 03:14:07 GMT; Path=/'],
      documentCookies: [],
      requestUrl: 'https://example.com/api',
      now: Date.parse('2026-11-19T00:00:00Z'),
    })

    expect(actions).toStrictEqual([
      { type: 'upsert', cookie: { name: 'session', value: 'abc', domain: 'example.com', path: '/' } },
    ])
  })

  it('preserves a malformed encoded cookie value and its request scope', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=%E0%A4%A; Path=/api; Secure; HttpOnly; SameSite=None'],
      documentCookies: [],
      requestUrl: 'https://example.com/api',
    })

    expect(actions).toStrictEqual([
      { type: 'upsert', cookie: { name: 'session', value: '%E0%A4%A', domain: 'example.com', path: '/api' } },
    ])
  })

  it('orders index-based changes before appends and deletes from highest index down', () => {
    const documentCookies: XScalarCookie[] = [
      { name: 'a', value: '1', domain: 'example.com', path: '/' },
      { name: 'b', value: '2', domain: 'example.com', path: '/' },
    ]

    const actions = getResponseCookieActions({
      cookieHeaderKeys: [
        'c=3; Path=/; Domain=example.com', // new -> append
        'a=; Max-Age=0; Path=/; Domain=example.com', // delete index 0
        'b=; Max-Age=0; Path=/; Domain=example.com', // delete index 1
      ],
      documentCookies,
      requestUrl: 'https://example.com/api',
    })

    expect(actions).toEqual([
      { type: 'delete', cookieName: 'b', index: 1 },
      { type: 'delete', cookieName: 'a', index: 0 },
      { type: 'upsert', cookie: { name: 'c', value: '3', domain: '.example.com', path: '/' } },
    ])
  })

  it('keeps only the last header when a response sets the same cookie twice', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['csrftoken=first; Path=/; Domain=example.com', 'csrftoken=second; Path=/; Domain=example.com'],
      documentCookies: [{ name: 'csrftoken', value: 'old', domain: 'example.com', path: '/' }],
      requestUrl: 'https://example.com/api',
    })

    expect(actions).toEqual([
      {
        type: 'upsert',
        cookie: { name: 'csrftoken', value: 'second', domain: '.example.com', path: '/' },
        index: 0,
      },
    ])
  })

  it('deletes a stored cookie when a later header in the same response expires it', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: [
        'csrftoken=fresh; Path=/; Domain=example.com',
        'csrftoken=; Max-Age=0; Path=/; Domain=example.com',
      ],
      documentCookies: [{ name: 'csrftoken', value: 'old', domain: 'example.com', path: '/' }],
      requestUrl: 'https://example.com/api',
    })

    expect(actions).toEqual([{ type: 'delete', cookieName: 'csrftoken', index: 0 }])
  })

  it('re-sets a cookie when a later header in the same response follows an expiry', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: [
        'csrftoken=; Max-Age=0; Path=/; Domain=example.com',
        'csrftoken=fresh; Path=/; Domain=example.com',
      ],
      documentCookies: [{ name: 'csrftoken', value: 'old', domain: 'example.com', path: '/' }],
      requestUrl: 'https://example.com/api',
    })

    expect(actions).toEqual([
      {
        type: 'upsert',
        cookie: { name: 'csrftoken', value: 'fresh', domain: '.example.com', path: '/' },
        index: 0,
      },
    ])
  })

  it.each(['Example.com', '.example.com'])('stores Domain=%s as a lower-case domain with a leading dot', (domain) => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: [`session=abc; Path=/; Domain=${domain}`],
      documentCookies: [],
      requestUrl: 'https://api.example.com/login',
    })

    expect(actions).toStrictEqual([
      { type: 'upsert', cookie: { name: 'session', value: 'abc', domain: '.example.com', path: '/' } },
    ])
  })

  it('updates a cookie stored without a leading dot in place', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=new; Path=/; Domain=example.com'],
      documentCookies: [{ name: 'session', value: 'old', domain: 'example.com', path: '/' }],
      requestUrl: 'https://example.com/login',
    })

    expect(actions).toStrictEqual([
      { type: 'upsert', cookie: { name: 'session', value: 'new', domain: '.example.com', path: '/' }, index: 0 },
    ])
  })

  it('deletes a cookie stored without a leading dot', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=; Max-Age=0; Path=/; Domain=example.com'],
      documentCookies: [{ name: 'session', value: 'old', domain: 'example.com', path: '/' }],
      requestUrl: 'https://example.com/logout',
    })

    expect(actions).toStrictEqual([{ type: 'delete', cookieName: 'session', index: 0 }])
  })

  it('leaves a dot-less entry of a parent host alone when a domain cookie expires', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=; Max-Age=0; Path=/; Domain=.example.com'],
      documentCookies: [{ name: 'session', value: 'old', domain: 'example.com', path: '/' }],
      requestUrl: 'https://api.example.com/logout',
    })

    expect(actions).toStrictEqual([])
  })

  it('adds a domain cookie next to a dot-less entry of a parent host', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=new; Path=/; Domain=.example.com'],
      documentCookies: [{ name: 'session', value: 'old', domain: 'example.com', path: '/' }],
      requestUrl: 'https://api.example.com/login',
    })

    expect(actions).toStrictEqual([
      { type: 'upsert', cookie: { name: 'session', value: 'new', domain: '.example.com', path: '/' } },
    ])
  })

  it.each(['.example.com', 'example.com'])(
    'updates the exact match when Domain=%s and the jar holds both forms',
    (domain) => {
      const actions = getResponseCookieActions({
        cookieHeaderKeys: [`s=new; Path=/; Domain=${domain}`],
        documentCookies: [
          { name: 's', value: 'old1', domain: 'example.com', path: '/' },
          { name: 's', value: 'old2', domain: '.example.com', path: '/' },
        ],
        requestUrl: 'https://api.example.com/login',
      })

      expect(actions).toStrictEqual([
        { type: 'upsert', cookie: { name: 's', value: 'new', domain: '.example.com', path: '/' }, index: 1 },
      ])
    },
  )

  it('deletes the exact match when the jar holds both forms', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['s=; Max-Age=0; Path=/; Domain=example.com'],
      documentCookies: [
        { name: 's', value: 'old1', domain: 'example.com', path: '/' },
        { name: 's', value: 'old2', domain: '.example.com', path: '/' },
      ],
      requestUrl: 'https://api.example.com/logout',
    })

    expect(actions).toStrictEqual([{ type: 'delete', cookieName: 's', index: 1 }])
  })

  it('targets a stored entry only once when a response expires both forms', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['s=; Max-Age=0; Path=/', 's=; Max-Age=0; Path=/; Domain=example.com'],
      documentCookies: [{ name: 's', value: 'old', domain: 'example.com', path: '/' }],
      requestUrl: 'https://example.com/logout',
    })

    expect(actions).toStrictEqual([{ type: 'delete', cookieName: 's', index: 0 }])
  })

  it('keeps a domain cookie when the same response expires the host-only one', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['s=new; Path=/; Domain=example.com', 's=; Max-Age=0; Path=/'],
      documentCookies: [],
      requestUrl: 'https://example.com/login',
    })

    expect(actions).toStrictEqual([
      { type: 'upsert', cookie: { name: 's', value: 'new', domain: '.example.com', path: '/' } },
    ])
  })

  it.each([
    ['com', 'com'],
    ['co.uk', 'co.uk'],
    ['.co.uk', 'co.uk'],
    ['com.au', 'com.au'],
    ['or.jp', 'or.jp'],
  ])('does not widen the scope of a cookie with Domain=%s', (domain, suffix) => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: [`session=abc; Path=/; Domain=${domain}`],
      documentCookies: [],
      requestUrl: `https://api.example.${suffix}/login`,
    })

    expect(actions).toStrictEqual([
      { type: 'upsert', cookie: { name: 'session', value: 'abc', domain: suffix, path: '/' } },
    ])
  })

  it('widens the scope of a cookie for a domain registered below a public suffix', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=abc; Path=/; Domain=example.co.uk'],
      documentCookies: [],
      requestUrl: 'https://api.example.co.uk/login',
    })

    expect(actions).toStrictEqual([
      { type: 'upsert', cookie: { name: 'session', value: 'abc', domain: '.example.co.uk', path: '/' } },
    ])
  })

  it('keeps the leading dot for Domain=.localhost on a subdomain of localhost', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=abc; Path=/; Domain=.localhost'],
      documentCookies: [],
      requestUrl: 'http://api.localhost:3000/login',
    })

    expect(actions).toStrictEqual([
      { type: 'upsert', cookie: { name: 'session', value: 'abc', domain: '.localhost', path: '/' } },
    ])
  })

  it('does not throw when the request URL is not parseable', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['session=xyz'],
      documentCookies: [],
      requestUrl: 'http://[',
    })

    expect(actions).toEqual([
      {
        type: 'upsert',
        cookie: { name: 'session', value: 'xyz', domain: '', path: '/' },
      },
    ])
  })

  it('skips headers without a cookie name', () => {
    const actions = getResponseCookieActions({
      cookieHeaderKeys: ['', '=value'],
      documentCookies: [],
      requestUrl: 'https://example.com/api',
    })

    expect(actions).toEqual([])
  })
})

/**
 * End-to-end check against the real request builder: a cookie persisted from a
 * response must actually be replayed on later requests to the same host, which
 * is what fixes the Django CSRF token being lost on reload (issue #4310).
 */
describe('response cookies are replayed by the request builder', () => {
  const persistCsrfToken = () => {
    const [action] = getResponseCookieActions({
      cookieHeaderKeys: ['csrftoken=abc123; Path=/; SameSite=Lax'],
      documentCookies: [],
      requestUrl: 'https://api.example.com/things',
    })

    if (action?.type !== 'upsert') {
      throw new Error('expected an upsert action')
    }

    return action.cookie
  }

  it('sends the persisted cookie on a later PUT to the same host', () => {
    const cookie = persistCsrfToken()

    expect(
      filterGlobalCookie({
        cookie,
        url: 'https://api.example.com/things/1',
        disabledGlobalCookies: {},
      }),
    ).toBe(true)
  })

  it('does not send the persisted cookie to a different host', () => {
    const cookie = persistCsrfToken()

    expect(
      filterGlobalCookie({
        cookie,
        url: 'https://evil.example.org/things',
        disabledGlobalCookies: {},
      }),
    ).toBe(false)
  })

  it.each(['https://api.example.com/me', 'https://app.example.com/', 'https://example.com/'])(
    'sends a cookie set with a Domain attribute to %s',
    (url) => {
      const [action] = getResponseCookieActions({
        cookieHeaderKeys: ['session=abc; Domain=example.com; Path=/'],
        documentCookies: [],
        requestUrl: 'https://api.example.com/login',
      })

      if (action?.type !== 'upsert') {
        throw new Error('expected an upsert action')
      }

      expect(filterGlobalCookie({ cookie: action.cookie, url, disabledGlobalCookies: {} })).toBe(true)
    },
  )

  it('does not send a cookie set with a Domain attribute to a look-alike host', () => {
    const [action] = getResponseCookieActions({
      cookieHeaderKeys: ['session=abc; Domain=example.com; Path=/'],
      documentCookies: [],
      requestUrl: 'https://api.example.com/login',
    })

    if (action?.type !== 'upsert') {
      throw new Error('expected an upsert action')
    }

    expect(
      filterGlobalCookie({ cookie: action.cookie, url: 'https://notexample.com/', disabledGlobalCookies: {} }),
    ).toBe(false)
  })

  it.each([
    ['com', 'com'],
    ['co.uk', 'co.uk'],
    ['.co.uk', 'co.uk'],
    ['com.au', 'com.au'],
    ['or.jp', 'or.jp'],
  ])('does not send a cookie set with Domain=%s to another site under that suffix', (domain, suffix) => {
    const [action] = getResponseCookieActions({
      cookieHeaderKeys: [`session=abc; Domain=${domain}; Path=/`],
      documentCookies: [],
      requestUrl: `https://api.example.${suffix}/login`,
    })

    if (action?.type !== 'upsert') {
      throw new Error('expected an upsert action')
    }

    expect(
      filterGlobalCookie({ cookie: action.cookie, url: `https://unrelated.${suffix}/`, disabledGlobalCookies: {} }),
    ).toBe(false)
  })

  it('does not send a cookie without a Domain attribute to a subdomain of its host', () => {
    const cookie = persistCsrfToken()

    expect(filterGlobalCookie({ cookie, url: 'https://eu.api.example.com/things', disabledGlobalCookies: {} })).toBe(
      false,
    )
  })
})
