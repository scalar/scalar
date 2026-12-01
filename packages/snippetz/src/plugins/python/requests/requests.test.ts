import { describe, expect, it } from 'vitest'

import { pythonRequests } from './requests'

describe('pythonRequests', () => {
  it.each(['customMethod', 'COPY', 'Get'])('uses a generic request for %s', (method) => {
    expect(pythonRequests.generate({ url: 'https://example.com', method })).toBe(
      `requests.request("${method}", "https://example.com")`,
    )
  })

  it('returns a basic request', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
    })

    expect(result).toBe('requests.get("https://example.com")')
  })

  it('returns a POST request', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
      method: 'post',
    })

    expect(result).toBe('requests.post("https://example.com")')
  })

  it('has headers', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
      headers: [
        {
          name: 'Content-Type',
          value: 'application/json',
        },
      ],
    })

    expect(result).toBe(`requests.get("https://example.com",
    headers={
      "Content-Type": "application/json"
    }
)`)
  })

  it(`doesn't add empty headers`, () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
      headers: [],
    })

    expect(result).toBe('requests.get("https://example.com")')
  })

  it('has JSON body', () => {
    const result = pythonRequests.generate({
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

    expect(result).toBe(`requests.post("https://example.com",
    headers={
      "Content-Type": "application/json"
    },
    json={
      "hello": "world"
    }
)`)
  })

  it('has query string', () => {
    const result = pythonRequests.generate({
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

    expect(result).toBe(`requests.get("https://example.com",
    params={
      "foo": "bar",
      "bar": "foo"
    }
)`)
  })

  it('preserves repeated query parameters as arrays', () => {
    const result = pythonRequests.generate({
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

    expect(result).toBe(`requests.get("https://example.com",
    params={
      "statuses": [
        "active",
        "inactive"
      ]
    }
)`)
  })

  it('has cookies', () => {
    const result = pythonRequests.generate({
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

    expect(result).toBe(`requests.get("https://example.com",
    cookies={
      "foo": "bar",
      "bar": "foo"
    }
)`)
  })

  it(`doesn't add empty cookies`, () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
      cookies: [],
    })

    expect(result).toBe('requests.get("https://example.com")')
  })

  it('adds basic auth credentials', () => {
    const result = pythonRequests.generate(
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

    expect(result).toBe(`requests.get("https://example.com",
    auth=("user".encode("utf-8"), "pass".encode("utf-8"))
)`)
  })

  it('handles multipart form data with files', () => {
    const result = pythonRequests.generate({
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

    expect(result).toBe(`requests.post("https://example.com",
    files=[
      ("file", open("test.txt", "rb"))
    ],
    data={
      "field": "value"
    }
)`)
  })

  it('handles multipart form data with multiple files', () => {
    const result = pythonRequests.generate({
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
            name: 'file',
            fileName: 'another.txt',
          },
        ],
      },
    })

    expect(result).toBe(`requests.post("https://example.com",
    files=[
      ("file", open("test.txt", "rb")),
      ("file", open("another.txt", "rb"))
    ]
)`)
  })

  it('preserves duplicate multipart field names when values are inline', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'multipart/form-data',
        params: [
          {
            name: 'file',
            value: '@first.png',
          },
          {
            name: 'file',
            value: '@second.png',
          },
        ],
      },
    })

    expect(result).toBe(`requests.post("https://example.com",
    files=[
      ("file", (None, "@first.png")),
      ("file", (None, "@second.png"))
    ]
)`)
  })

  it('handles multipart form data with per-part content types', () => {
    const result = pythonRequests.generate({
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
          {
            name: 'metadata',
            value: '{"foo":"bar"}',
            contentType: 'application/json',
          },
        ],
      },
    })

    expect(result).toBe(`requests.post("https://example.com",
    files=[
      ("file", ("test.txt", open("test.txt", "rb"), "text/plain")),
      ("metadata", (None, "{\\"foo\\":\\"bar\\"}", "application/json"))
    ]
)`)
  })

  it('handles url-encoded form data', () => {
    const result = pythonRequests.generate({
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

    expect(result).toBe(`requests.post("https://example.com",
    data={
      "special chars!@#": "value"
    }
)`)
  })

  it('handles binary data flag', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'application/octet-stream',
        text: 'binary content',
      },
    })

    expect(result).toBe(`requests.post("https://example.com",
    data=b"binary content"
)`)
  })

  it('handles compressed response', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
      headers: [
        {
          name: 'Accept-Encoding',
          value: 'gzip, deflate',
        },
      ],
    })

    expect(result).toBe(`requests.get("https://example.com",
    headers={
      "Accept-Encoding": "gzip, deflate"
    }
)`)
  })

  it('handles special characters in URL', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com/path with spaces/[brackets]',
    })

    expect(result).toBe(`requests.get(
    "https://example.com/path with spaces/[brackets]"
)`)
  })

  it('handles special characters in query parameters', () => {
    const result = pythonRequests.generate({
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

    expect(result).toBe(`requests.get("https://example.com",
    params={
      "q": "hello world & more",
      "special": "!@#$%^&*()"
    }
)`)
  })

  it('handles empty URL', () => {
    const result = pythonRequests.generate({
      url: '',
    })

    expect(result).toBe('requests.get("")')
  })

  it(`doesn't add a line break for a short URL`, () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
    })

    expect(result).toBe('requests.get("https://example.com")')
  })

  it('handles extremely long URLs', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com/' + 'a'.repeat(2000),
    })

    expect(result).toBe(`requests.get(
    "https://example.com/${'a'.repeat(2000)}"
)`)
  })

  it('handles multiple headers with same name', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
      headers: [
        { name: 'X-Custom', value: 'value1' },
        { name: 'X-Custom', value: 'value2' },
      ],
    })

    expect(result).toBe(`requests.get("https://example.com",
    headers={
      "X-Custom": "value1"
    }
)`)
  })

  it('handles headers with empty values', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
      headers: [{ name: 'X-Empty', value: '' }],
    })

    expect(result).toBe(`requests.get("https://example.com",
    headers={
      "X-Empty": ""
    }
)`)
  })

  it('handles multipart form data with empty file names', () => {
    const result = pythonRequests.generate({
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

    expect(result).toBe(`requests.post("https://example.com",
    files=[
      ("file", open("", "rb"))
    ]
)`)
  })

  it('handles JSON body with special characters', () => {
    const result = pythonRequests.generate({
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

    expect(result).toBe(`requests.post("https://example.com",
    headers={
      "Content-Type": "application/json"
    },
    json={
      "key": "\\"quotes\\" and \\\\backslashes\\\\",
      "nested": {
        "array": [
          "item1",
          None,
          None
        ]
      }
    }
)`)
  })

  it('handles cookies with special characters', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com',
      cookies: [
        {
          name: 'special;cookie',
          value: 'value with spaces',
        },
      ],
    })

    expect(result).toBe(`requests.get("https://example.com",
    cookies={
      "special;cookie": "value with spaces"
    }
)`)
  })

  it('prettifies JSON body', () => {
    const result = pythonRequests.generate({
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

    expect(result).toBe(`requests.post("https://example.com",
    headers={
      "Content-Type": "application/json"
    },
    json={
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
    }
)`)
  })

  it('converts true/false/null to Python syntax', () => {
    const result = pythonRequests.generate({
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
          boolTrue: true,
          boolFalse: false,
          nullValue: null,
          nested: {
            boolArray: [true, false, null],
          },
          nullValue2: null,
        }),
      },
    })

    expect(result).toBe(`requests.post("https://example.com",
    headers={
      "Content-Type": "application/json"
    },
    json={
      "boolTrue": True,
      "boolFalse": False,
      "nullValue": None,
      "nested": {
        "boolArray": [
          True,
          False,
          None
        ]
      },
      "nullValue2": None
    }
)`)
  })

  it('does not replace true/false/null in string literals', () => {
    const result = pythonRequests.generate({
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
          stringWithTrue: 'This string contains true',
          stringWithTrue2: 'aaa   true,   aa',
          array: ['true,', '     true\n', 'true'],
        }),
      },
    })

    expect(result).toBe(`requests.post("https://example.com",
    headers={
      "Content-Type": "application/json"
    },
    json={
      "stringWithTrue": "This string contains true",
      "stringWithTrue2": "aaa   true,   aa",
      "array": [
        "true,",
        "     true\\n",
        "true"
      ]
    }
)`)
  })
  it('sends a JSON body when the media type has parameters', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com/a',
      method: 'POST',
      headers: [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }],
      postData: { mimeType: 'application/json; charset=utf-8', text: '{"a":1}' },
    })

    expect(result).toContain('json={')
    expect(result).toContain('"a": 1')
  })

  it('sends a JSON body for a +json media type', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com/a',
      method: 'POST',
      headers: [{ name: 'Content-Type', value: 'application/vnd.api+json' }],
      postData: { mimeType: 'application/vnd.api+json', text: '{"a":1}' },
    })

    expect(result).toContain('json={')
    expect(result).toContain('"a": 1')
  })

  it('sends a plain text body', () => {
    const result = pythonRequests.generate({
      url: 'https://example.com/a',
      method: 'POST',
      headers: [{ name: 'Content-Type', value: 'text/plain' }],
      postData: { mimeType: 'text/plain', text: "it's plain" },
    })

    expect(result).toContain('data="it\'s plain"')
  })

  it.each([
    ['https://example.com/a"b', 'requests.get("https://example.com/a\\"b")'],
    ['https://example.com/files/a\\b', 'requests.get("https://example.com/files/a\\\\b")'],
    ["https://example.com/Customers('ALFKI')", 'requests.get("https://example.com/Customers(\'ALFKI\')")'],
  ])('escapes the request URL %s', (url, expected) => {
    expect(pythonRequests.generate({ url })).toBe(expected)
  })
})
