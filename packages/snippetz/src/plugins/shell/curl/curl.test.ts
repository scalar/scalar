import { describe, expect, it } from 'vitest'

import { shellCurl } from './curl'

describe('shellCurl', () => {
  it('preserves whole-query percent encoding when appending named parameters', () => {
    const result = shellCurl.generate({
      url: 'https://example.com/search?%7b%22a%22%3a1%7d',
      queryString: [{ name: 'token', value: 'secret' }],
    })
    expect(result).toBe(`curl 'https://example.com/search?%7b%22a%22%3a1%7d&token=secret'`)
  })

  it('preserves a custom method in the generated request', () => {
    expect(shellCurl.generate({ url: 'https://example.com', method: 'customMethod' })).toContain(
      '--request customMethod',
    )
  })

  it('quotes a custom method that is not a plain word', () => {
    const generate = (method: string): string => shellCurl.generate({ url: 'https://example.com', method })

    expect(generate('POST; echo done')).toBe(`curl https://example.com \\\n  --request 'POST; echo done'`)
    expect(generate('$(whoami)')).toContain(`--request '$(whoami)'`)
    expect(generate('`whoami`')).toContain("--request '`whoami`'")
    expect(generate("it's\nPOST")).toContain(`--request 'it'\\''s\nPOST'`)
  })

  it('passes a URL starting with a dash through --url', () => {
    expect(shellCurl.generate({ url: '-o/tmp/output' })).toBe('curl --url -o/tmp/output')
    expect(shellCurl.generate({ url: '-o /tmp/output' })).toBe(`curl --url '-o /tmp/output'`)
  })

  it('returns a basic request', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
    })

    expect(result).toBe('curl https://example.com')
  })

  it('returns a POST request', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'post',
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST`)
  })

  it('has headers', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      headers: [
        {
          name: 'Content-Type',
          value: 'application/json',
        },
      ],
    })

    expect(result).toBe(`curl https://example.com \\
  --header 'Content-Type: application/json'`)
  })

  it(`doesn't add empty headers`, () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      headers: [],
    })

    expect(result).toBe('curl https://example.com')
  })

  it('has JSON body', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      headers: [
        {
          name: 'Content-Type',
          value: 'application/json',
        },
      ],
      postData: {
        mimeType: 'application/json',
        text: JSON.stringify({
          hello: 'world',
        }),
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --header 'Content-Type: application/json' \\
  --data '{
  "hello": "world"
}'`)
  })

  it('has query string', () => {
    const result = shellCurl.generate({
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

    expect(result).toBe(`curl 'https://example.com?foo=bar&bar=foo'`)
  })

  it('joins query string parameters with & when the URL already has a query string', () => {
    const result = shellCurl.generate({
      url: 'https://example.com/api?existing=1',
      queryString: [
        {
          name: 'foo',
          value: 'bar',
        },
      ],
    })

    expect(result).toBe(`curl 'https://example.com/api?existing=1&foo=bar'`)
  })

  it('quotes a URL whose query string has no other special characters', () => {
    const result = shellCurl.generate({
      url: 'https://example.com/api?param1=value1&param2=value2',
    })

    expect(result).toBe(`curl 'https://example.com/api?param1=value1&param2=value2'`)
  })

  it('has cookies', () => {
    const result = shellCurl.generate({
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

    expect(result).toBe(`curl https://example.com \\
  --cookie 'foo=bar; bar=foo'`)
  })

  it(`doesn't add empty cookies`, () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      cookies: [],
    })

    expect(result).toBe('curl https://example.com')
  })

  it('adds basic auth credentials', () => {
    const result = shellCurl.generate(
      {
        url: 'https://example.com',
      },
      {
        auth: {
          username: 'user',
          password: 'pass',
        },
      },
    )

    expect(result).toBe(`curl https://example.com \\
  --user 'user:pass'`)
  })

  it('omits auth when not provided', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
    })

    expect(result).toBe('curl https://example.com')
  })

  it('handles special characters in auth credentials', () => {
    const result = shellCurl.generate(
      {
        url: 'https://example.com',
      },
      {
        auth: {
          username: 'user@example.com',
          password: 'pass:word!',
        },
      },
    )

    expect(result).toBe(`curl https://example.com \\
  --user 'user@example.com:pass:word!'`)
  })

  it('handles undefined auth object', () => {
    const result = shellCurl.generate(
      {
        url: 'https://example.com',
      },
      {
        auth: undefined,
      },
    )

    expect(result).toBe('curl https://example.com')
  })

  it('handles multipart form data with files', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'file',
            fileName: 'test.txt',
          },
          {
            name: 'field',
            value: 'value',
          },
        ],
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --form 'file=@test.txt' \\
  --form 'field=value'`)
  })

  it('handles multipart form data content types on string parts', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'user',
            value: '{"name":"scalar"}',
            contentType: 'application/json;charset=utf-8',
          },
        ],
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --form 'user={
  "name": "scalar"
};type=application/json;charset=utf-8'`)
  })

  it('pretty-prints JSON multipart parts alongside file parts', () => {
    const result = shellCurl.generate({
      url: 'https://example.com/widget/v1/widgets',
      method: 'POST',
      headers: [
        {
          name: 'Content-Type',
          value: 'multipart/form-data',
        },
      ],
      postData: {
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'file',
            fileName: 'filename',
          },
          {
            name: 'props',
            value: '{"name":"","description":"","created_at":null}',
            contentType: 'application/json',
          },
        ],
      },
    })

    expect(result).toBe(`curl https://example.com/widget/v1/widgets \\
  --request POST \\
  --header 'Content-Type: multipart/form-data' \\
  --form 'file=@filename' \\
  --form 'props={
  "name": "",
  "description": "",
  "created_at": null
};type=application/json'`)
  })

  it('leaves non-JSON multipart values untouched when contentType claims JSON', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'props',
            value: 'not json',
            contentType: 'application/json',
          },
        ],
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --form 'props=not json;type=application/json'`)
  })

  it('handles multipart form data content types on files', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'file',
            fileName: 'test.txt',
            contentType: 'text/plain',
          },
        ],
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --form 'file=@test.txt;type=text/plain'`)
  })

  it('handles multipart form data with single quotes in parameter name', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'multipart/form-data',
        params: [
          {
            name: "field'name",
            value: 'value',
          },
          {
            name: "file'name",
            fileName: 'test.txt',
          },
        ],
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --form 'field'\\''name=value' \\
  --form 'file'\\''name=@test.txt'`)
  })

  it('handles multipart form data with JSON payload', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      headers: [
        {
          name: 'Content-Type',
          value: 'multipart/form-data',
        },
      ],
      postData: {
        mimeType: 'multipart/form-data',
        text: JSON.stringify({
          foo: 'bar',
        }),
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --header 'Content-Type: multipart/form-data' \\
  --data '{
  "foo": "bar"
}'`)
  })

  it('handles url-encoded form data with special characters', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          {
            name: 'special chars!@#',
            value: 'value',
          },
        ],
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --data-urlencode 'special%20chars!%40%23=value'`)
  })

  it('handles url-encoded form data with single quotes in parameter name', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'application/x-www-form-urlencoded',
        params: [
          {
            name: "field'name",
            value: 'value',
          },
        ],
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --data-urlencode 'field'\\''name=value'`)
  })

  it.each([
    ['text/plain', '@literal-note', "'@literal-note'"],
    ['text/plain', '@-', "'@-'"],
    ['text/plain', "@note's first line\r\nsecond line\n", "'@note'\\''s first line\r\nsecond line\n'"],
    ['application/x-www-form-urlencoded', '@note=value', "'@note=value'"],
    ['application/octet-stream', '@filename', "'@filename'"],
    ['text/event-stream', '@note\n\ndata: text\n\n', "'@note\n\ndata: text\n\n'"],
    ['application/json', '@note', "'@note'"],
  ])('passes a leading @ literally in %s bodies (%j)', (mimeType, text, quotedText) => {
    const snippet = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: { mimeType, text },
    })

    expect(snippet).toBe(`curl https://example.com \\
  --request POST \\
  --data-raw ${quotedText}`)
  })

  it.each([
    ["note's data.bin", "'@note'\\''s data.bin'"],
    ['-', "'@./-'"],
  ])('reads an explicitly named whole-body file (%s)', (fileName, quotedPath) => {
    const snippet = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: { mimeType: 'image/png', text: `@${fileName}`, _fileName: fileName },
    })

    expect(snippet).toBe(`curl https://example.com \\
  --request POST \\
  --header 'Content-Type: image/png' \\
  --data-binary ${quotedPath}`)
  })

  it.each([
    {
      label: 'a whole-body file',
      postData: { mimeType: 'image/png', text: '', _fileName: 'photo.png' },
      parts: ["--header 'Content-Type: image/png'", "--data-binary '@photo.png'"],
    },
    {
      label: 'a literal leading @',
      postData: { mimeType: 'text/plain', text: '@literal' },
      parts: ["--data-raw '@literal'"],
    },
    {
      label: 'a JSON body',
      postData: { mimeType: 'application/json', text: '1' },
      parts: ["--data '1'"],
    },
    {
      label: 'a plain text body',
      postData: { mimeType: 'text/plain', text: 'hello' },
      parts: ["--data 'hello'"],
    },
    {
      label: 'a binary body',
      postData: { mimeType: 'application/octet-stream', text: 'binary content' },
      parts: ["--data-binary 'binary content'"],
    },
    {
      label: 'URL-encoded params',
      postData: { mimeType: 'application/x-www-form-urlencoded', params: [{ name: 'q', value: 'scalar' }] },
      parts: ["--data-urlencode 'q=scalar'"],
    },
    {
      label: 'multipart params',
      postData: { mimeType: 'multipart/form-data', params: [{ name: 'q', value: 'scalar' }] },
      parts: ["--form 'q=scalar'"],
    },
  ])('keeps GET explicit when sending $label', ({ postData, parts }) => {
    expect(shellCurl.generate({ url: 'https://example.com', method: 'GET', postData })).toBe(
      ['curl https://example.com', '--request GET', ...parts].join(' \\\n  '),
    )
  })

  it('keeps GET explicit when piping a serialized multipart body', () => {
    const snippet = shellCurl.generate({
      url: 'https://example.com',
      method: 'GET',
      postData: { mimeType: 'multipart/form-data', params: [{ name: 'a;b', value: 'scalar' }] },
    })

    expect(snippet).toContain(`| curl https://example.com \\
  --request GET \\
`)
    expect(snippet).toContain('--data-binary @-')
  })

  it.each([
    { label: 'empty JSON text', postData: { mimeType: 'application/json', text: '' } },
    { label: 'no URL-encoded params', postData: { mimeType: 'application/x-www-form-urlencoded', params: [] } },
    { label: 'no multipart params', postData: { mimeType: 'multipart/form-data', params: [] } },
  ])('leaves GET implicit with $label', ({ postData }) => {
    expect(shellCurl.generate({ url: 'https://example.com', method: 'GET', postData })).toBe('curl https://example.com')
  })

  it('handles binary data flag', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'application/octet-stream',
        text: 'binary content',
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --data-binary 'binary content'`)
  })

  it('handles compressed response', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      headers: [
        {
          name: 'Accept-Encoding',
          value: 'gzip, deflate',
        },
      ],
    })

    expect(result).toBe(`curl https://example.com \\
  --header 'Accept-Encoding: gzip, deflate' \\
  --compressed`)
  })

  it('handles special characters in URL', () => {
    const result = shellCurl.generate({
      url: 'https://example.com/path with spaces/[brackets]',
    })

    expect(result).toBe(`curl 'https://example.com/path with spaces/[brackets]' \\
  --globoff`)
  })

  it('handles special characters in query parameters', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      queryString: [
        {
          name: 'q',
          value: 'hello world & more',
        },
        {
          name: 'special',
          value: '!@#$%^&*()',
        },
      ],
    })

    expect(result).toBe(`curl 'https://example.com?q=hello%20world%20%26%20more&special=!%40%23%24%25%5E%26*()'`)
  })

  it('handles empty URL', () => {
    const result = shellCurl.generate({
      url: '',
    })

    expect(result).toBe('curl ')
  })

  it('handles extremely long URLs', () => {
    const result = shellCurl.generate({
      url: 'https://example.com/' + 'a'.repeat(2000),
    })

    expect(result).toBe(`curl https://example.com/${'a'.repeat(2000)}`)
  })

  it('handles multiple headers with same name', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      headers: [
        { name: 'X-Custom', value: 'value1' },
        { name: 'X-Custom', value: 'value2' },
      ],
    })

    expect(result).toBe(`curl https://example.com \\
  --header 'X-Custom: value1' \\
  --header 'X-Custom: value2'`)
  })

  it('handles headers with empty values', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      headers: [{ name: 'X-Empty', value: '' }],
    })

    expect(result).toBe(`curl https://example.com \\
  --header 'X-Empty: '`)
  })

  it('handles multipart form data with empty file names', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'file',
            fileName: '',
          },
        ],
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --form 'file=@'`)
  })

  it('handles JSON body with special characters', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      headers: [
        {
          name: 'Content-Type',
          value: 'application/json',
        },
      ],
      postData: {
        mimeType: 'application/json',
        text: JSON.stringify({
          key: '"quotes" and \\backslashes\\',
          nested: {
            array: ['item1', null, undefined],
          },
        }),
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --header 'Content-Type: application/json' \\
  --data '{
  "key": "\\"quotes\\" and \\\\backslashes\\\\",
  "nested": {
    "array": [
      "item1",
      null,
      null
    ]
  }
}'`)
  })

  it('handles cookies with special characters', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      cookies: [
        {
          name: 'special;cookie',
          value: 'value with spaces',
        },
      ],
    })

    expect(result).toBe(`curl https://example.com \\
  --cookie 'special%3Bcookie=value%20with%20spaces'`)
  })

  it('prettifies JSON body', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      headers: [
        {
          name: 'Content-Type',
          value: 'application/json',
        },
      ],
      postData: {
        mimeType: 'application/json',
        text: JSON.stringify({
          nested: {
            array: [1, 2, 3],
            object: { foo: 'bar' },
          },
          simple: 'value',
        }),
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --header 'Content-Type: application/json' \\
  --data '{
  "nested": {
    "array": [
      1,
      2,
      3
    ],
    "object": {
      "foo": "bar"
    }
  },
  "simple": "value"
}'`)
  })

  it('handles URLs with dollar sign characters', () => {
    const result = shellCurl.generate({
      url: 'https://example.com/path$with$dollars',
    })

    expect(result).toBe(`curl 'https://example.com/path$with$dollars'`)
  })

  it('handles URLs with dollar signs in query parameters', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      queryString: [
        {
          name: 'price',
          value: '$100',
        },
        {
          name: 'currency',
          value: 'USD$',
        },
      ],
    })

    expect(result).toBe(`curl 'https://example.com?price=%24100&currency=USD%24'`)
  })

  it('handles URLs with dollar signs in path and query', () => {
    const result = shellCurl.generate({
      url: 'https://example.com/api$v1/prices',
      queryString: [
        {
          name: 'amount',
          value: '$50.00',
        },
      ],
    })

    expect(result).toBe(`curl 'https://example.com/api$v1/prices?amount=%2450.00'`)
  })

  it.each(['application/jsonl', 'application/x-ndjson; charset=utf-8'])(
    'preserves stream framing for %s',
    (mimeType) => {
      const result = shellCurl.generate({
        url: 'https://example.com',
        postData: { mimeType, text: '{"message":"Hello stream"}\n' },
      })

      expect(result).toContain('--data-binary \'{"message":"Hello stream"}\n\'')
    },
  )

  it('pretty-prints --data bodies whose mimeType uses a +json suffix', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'application/vnd.api+json',
        text: JSON.stringify({ a: 1 }),
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --data '{
  "a": 1
}'`)
  })

  it('pretty-prints --data bodies whose mimeType includes a charset parameter', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'application/json;charset=utf-8',
        text: JSON.stringify({ a: 1 }),
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --data '{
  "a": 1
}'`)
  })

  it('pretty-prints --form parts whose contentType uses a +json suffix', () => {
    const result = shellCurl.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'props',
            value: '{"a":1}',
            contentType: 'application/vnd.custom+json',
          },
        ],
      },
    })

    expect(result).toBe(`curl https://example.com \\
  --request POST \\
  --form 'props={
  "a": 1
};type=application/vnd.custom+json'`)
  })

  it('escapes single quotes in JSON body', () => {
    const result = shellCurl.generate({
      url: 'https://editor.scalar.com/test',
      method: 'POST',
      headers: [{ name: 'Content-Type', value: 'application/json' }],
      postData: {
        mimeType: 'application/json',
        text: '"hell\'o"',
      },
    })

    expect(result).toContain(`--data '"hell'\\''o"'`)
  })

  it('encodes bracket notation in a query parameter name', () => {
    const result = shellCurl.generate({
      url: 'https://example.com/api/users',
      queryString: [
        {
          name: 'filter[user_id]',
          value: 'me',
        },
      ],
    })

    expect(result).toBe(`curl 'https://example.com/api/users?filter%5Buser_id%5D=me'`)
  })

  it('leaves a path placeholder alone', () => {
    const result = shellCurl.generate({
      url: 'https://galaxy.scalar.com/planets/{planetId}',
    })

    expect(result).toBe(`curl 'https://galaxy.scalar.com/planets/{planetId}'`)
  })

  it('encodes a curly-brace set in a query value', () => {
    const result = shellCurl.generate({
      url: 'https://example.com/api',
      queryString: [
        {
          name: 'ids',
          value: '{1,2,3}',
        },
      ],
    })

    expect(result).toBe(`curl 'https://example.com/api?ids=%7B1%2C2%2C3%7D'`)
  })

  it('leaves a path placeholder alone even with a query string', () => {
    const result = shellCurl.generate({
      url: 'https://galaxy.scalar.com/planets/{planetId}',
      queryString: [
        {
          name: 'limit',
          value: '10',
        },
      ],
    })

    expect(result).toBe(`curl 'https://galaxy.scalar.com/planets/{planetId}?limit=10'`)
  })

  it('turns off globbing for braces already present in the URL query', () => {
    const result = shellCurl.generate({
      url: 'https://example.com/api?ids={1,2,3}',
    })

    expect(result).toBe(`curl 'https://example.com/api?ids={1,2,3}' \\
  --globoff`)
  })
})
