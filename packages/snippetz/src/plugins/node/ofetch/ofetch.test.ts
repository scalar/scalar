import { describe, expect, it } from 'vitest'

import { nodeOfetch } from './ofetch'

describe('nodeOfetch', () => {
  it.each(['cookie', 'Cookie', 'cOoKiE'])('merges an existing %s header with encoded cookies', (name) => {
    const result = nodeOfetch.generate({
      url: 'https://example.com',
      headers: [{ name, value: 'existing=a+b==; escaped=%2F' }],
      cookies: [
        { name: 'session', value: 'a b;c' },
        { name: 'empty', value: '' },
      ],
    })
    expect(result).toContain(`headers: {
    Cookie: 'existing=a+b==; escaped=%2F; session=a%20b%3Bc; empty='
  }`)
  })

  it('returns a basic request', () => {
    const result = nodeOfetch.generate({
      url: 'https://example.com',
    })

    expect(result).toBe(`import { ofetch } from 'ofetch'

ofetch('https://example.com')`)
  })

  it('returns a POST request', () => {
    const result = nodeOfetch.generate({
      url: 'https://example.com',
      method: 'post',
    })

    expect(result).toBe(`import { ofetch } from 'ofetch'

ofetch('https://example.com', {
  method: 'POST'
})`)
  })

  it('has headers', () => {
    const result = nodeOfetch.generate({
      url: 'https://example.com',
      headers: [
        {
          name: 'Content-Type',
          value: 'application/json',
        },
      ],
    })

    expect(result).toBe(`import { ofetch } from 'ofetch'

ofetch('https://example.com', {
  headers: {
    'Content-Type': 'application/json'
  }
})`)
  })

  it(`doesn't add empty headers`, () => {
    const result = nodeOfetch.generate({
      url: 'https://example.com',
      headers: [],
    })

    expect(result).toBe(`import { ofetch } from 'ofetch'

ofetch('https://example.com')`)
  })

  it('has JSON body', () => {
    const result = nodeOfetch.generate({
      url: 'https://example.com',
      postData: {
        mimeType: 'application/json',
        text: JSON.stringify({
          hello: 'world',
        }),
      },
    })

    expect(result).toBe(`import { ofetch } from 'ofetch'

ofetch('https://example.com', {
  body: {
    hello: 'world'
  }
})`)
  })

  it('has query string', () => {
    const result = nodeOfetch.generate({
      url: 'https://example.com',
      queryString: [
        {
          name: 'foo',
          value: 'bar',
        },
        {
          name: 'bar',
          value: 'foo',
        },
      ],
    })

    expect(result).toBe(`import { ofetch } from 'ofetch'

ofetch('https://example.com', {
  query: {
    foo: 'bar',
    bar: 'foo'
  }
})`)
  })

  it('preserves repeated query parameters as arrays', () => {
    const result = nodeOfetch.generate({
      url: 'https://example.com',
      queryString: [
        {
          name: 'statuses',
          value: 'active',
        },
        {
          name: 'statuses',
          value: 'inactive',
        },
      ],
    })

    expect(result).toBe(`import { ofetch } from 'ofetch'

ofetch('https://example.com', {
  query: {
    statuses: ['active', 'inactive']
  }
})`)
  })

  it('has cookies', () => {
    const result = nodeOfetch.generate({
      url: 'https://example.com',
      cookies: [
        {
          name: 'foo',
          value: 'bar',
        },
        {
          name: 'bar',
          value: 'foo',
        },
      ],
    })

    expect(result).toBe(`import { ofetch } from 'ofetch'

ofetch('https://example.com', {
  headers: {
    Cookie: 'foo=bar; bar=foo'
  }
})`)
  })

  it(`doesn't add empty cookies`, () => {
    const result = nodeOfetch.generate({
      url: 'https://example.com',
      cookies: [],
    })

    expect(result).toBe(`import { ofetch } from 'ofetch'

ofetch('https://example.com')`)
  })

  it('keeps repeated urlencoded names', () => {
    const result = nodeOfetch.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          { name: 'tag', value: 'a' },
          { name: 'tag', value: 'b' },
        ],
      },
    })

    expect(result).toBe(`import { ofetch } from 'ofetch'

ofetch('https://example.com', {
  method: 'POST',
  body: new URLSearchParams([['tag', 'a'], ['tag', 'b']])
})`)
  })

  it.each(['__proto__', 'constructor', 'toString'])('sends a urlencoded body with the name %s', (name) => {
    const snippet = nodeOfetch.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'application/x-www-form-urlencoded',
        params: [{ name, value: 'a' }, { name: 'tag', value: 'b' }, { name: 'tag' }],
      },
    })
    let body: unknown
    new Function('ofetch', snippet.replace("import { ofetch } from 'ofetch'\n", ''))(
      (_url: string, options: { body?: unknown }): void => {
        body = options.body
      },
    )

    expect(String(body)).toStrictEqual(`${name}=a&tag=b&tag=`)
  })

  it.each([
    ["https://example.com/Customers('ALFKI')/$count", "ofetch('https://example.com/Customers(\\'ALFKI\\')/$count')"],
    ['https://example.com/files/a\\b', "ofetch('https://example.com/files/a\\\\b')"],
  ])('escapes the request URL %s', (url, expected) => {
    expect(nodeOfetch.generate({ url })).toBe(`import { ofetch } from 'ofetch'\n\n${expected}`)
  })

  it('falls back to raw text when JSON body is invalid or empty', () => {
    expect(
      nodeOfetch.generate({
        url: 'https://example.com',
        method: 'POST',
        postData: { mimeType: 'application/json', text: '{"hello":' },
      }),
    ).toContain(`body: '{"hello":'`)

    expect(
      nodeOfetch.generate({
        url: 'https://example.com',
        method: 'POST',
        postData: { mimeType: 'application/json', text: '' },
      }),
    ).toContain(`body: ''`)

    expect(
      nodeOfetch.generate({
        url: 'https://example.com',
        method: 'POST',
        postData: { mimeType: 'application/json', text: undefined as unknown as string },
      }),
    ).not.toContain('body:')
  })
})
