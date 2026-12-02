import { describe, expect, it } from 'vitest'

import { httpHttp11 } from './http11'

describe('httpHttp11', () => {
  it('returns a basic request', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com',
    })

    expect(result).toBe('GET / HTTP/1.1\r\n' + 'Host: example.com\r\n' + '\r\n')
  })

  it('returns a POST request', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com',
      method: 'post',
    })

    expect(result).toBe('POST / HTTP/1.1\r\n' + 'Host: example.com\r\n' + '\r\n')
  })

  it('has headers', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com',
      headers: [
        {
          name: 'Content-Type',
          value: 'application/json',
        },
      ],
    })
    expect(result).toBe('GET / HTTP/1.1\r\n' + 'Host: example.com\r\n' + 'Content-Type: application/json\r\n' + '\r\n')
  })

  it('keeps the absolute HTTPS URL in a REST Client upload', () => {
    expect(
      httpHttp11.generate({
        url: 'https://example.com/photo?size=full',
        method: 'PUT',
        queryString: [{ name: 'file', value: 'new photo' }],
        postData: { mimeType: 'image/png', text: '', _fileName: 'photo file.png' },
      }),
    ).toBe(
      '// File inclusion uses VS Code REST Client syntax.\r\n' +
        'PUT https://example.com/photo?size=full&file=new%20photo HTTP/1.1\r\n' +
        'Host: example.com\r\n' +
        'Content-Type: image/png\r\n\r\n' +
        '< photo file.png',
    )
  })

  it('explains the REST Client limitation when a preframed file is the whole multipart body', () => {
    expect(
      httpHttp11.generate({
        url: 'https://example.com/upload',
        method: 'POST',
        headers: [{ name: 'content-type', value: 'multipart/form-data; boundary=example' }],
        postData: { mimeType: 'application/octet-stream', text: '', _fileName: 'parts.bin' },
      }),
    ).toBe(
      '// File inclusion uses VS Code REST Client syntax.\r\n' +
        '// REST Client appends CRLF to this multipart body. Use the cURL snippet when the file bytes must match exactly.\r\n' +
        'POST https://example.com/upload HTTP/1.1\r\n' +
        'Host: example.com\r\n' +
        'content-type: multipart/form-data; boundary=example\r\n\r\n' +
        '< parts.bin',
    )
  })

  it("doesn't add the JSON header twice", () => {
    const result = httpHttp11.generate({
      url: 'https://example.com',
      method: 'post',
      headers: [
        {
          name: 'Content-Type',
          value: 'application/json',
        },
      ],
      postData: {
        mimeType: 'application/json',
        text: '{"foo": "bar"}',
      },
    })

    expect(result).toBe(
      'POST / HTTP/1.1\r\n' +
        'Host: example.com\r\n' +
        'Content-Type: application/json\r\n' +
        '\r\n' +
        '{"foo": "bar"}',
    )
  })

  it('handles multipart form data with files', () => {
    const result = httpHttp11.generate({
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

    expect(result).toBe(`// Files and boundary variables use VS Code REST Client syntax.\r
@boundary = {{$guid}}\r
\r
POST / HTTP/1.1\r
Host: example.com\r
Content-Type: multipart/form-data; boundary={{boundary}}\r
\r
--{{boundary}}\r
Content-Disposition: form-data; name="file"; filename="test.txt"\r
\r
< test.txt\r
--{{boundary}}\r
Content-Disposition: form-data; name="field"\r
\r
value\r
--{{boundary}}--\r
`)
  })

  it('handles multipart form data with per-part content types', () => {
    const result = httpHttp11.generate({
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

    expect(result).toBe(`// Files and boundary variables use VS Code REST Client syntax.\r
@boundary = {{$guid}}\r
\r
POST / HTTP/1.1\r
Host: example.com\r
Content-Type: multipart/form-data; boundary={{boundary}}\r
\r
--{{boundary}}\r
Content-Disposition: form-data; name="file"; filename="test.txt"\r
Content-Type: text/plain\r
\r
< test.txt\r
--{{boundary}}\r
Content-Disposition: form-data; name="metadata"\r
Content-Type: application/json\r
\r
{"foo":"bar"}\r
--{{boundary}}--\r
`)
  })

  it('handles url-encoded form data with special characters', () => {
    const result = httpHttp11.generate({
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

    expect(result).toBe(
      'POST / HTTP/1.1\r\n' +
        'Host: example.com\r\n' +
        'Content-Type: application/x-www-form-urlencoded\r\n' +
        '\r\n' +
        'special%20chars!%40%23=value',
    )
  })

  it('handles binary data', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com',
      method: 'POST',
      postData: {
        mimeType: 'application/octet-stream',
        text: 'binary content',
      },
    })

    expect(result).toBe(
      'POST / HTTP/1.1\r\n' +
        'Host: example.com\r\n' +
        'Content-Type: application/octet-stream\r\n' +
        '\r\n' +
        'binary content',
    )
  })

  it('handles special characters in URL', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com/path with spaces/[brackets]',
    })

    expect(result).toBe('GET /path%20with%20spaces/[brackets] HTTP/1.1\r\n' + 'Host: example.com\r\n' + '\r\n')
  })

  it('handles multiple headers with same name', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com',
      headers: [
        { name: 'X-Custom', value: 'value1' },
        { name: 'X-Custom', value: 'value2' },
      ],
    })

    expect(result).toBe(
      'GET / HTTP/1.1\r\n' +
        'Host: example.com\r\n' +
        // RFC 7230 states a server must not generate multiple header fields with the same field name unless either the entire field value for that header field is defined as a comma-separated list, or the header field is a well-known exception.
        'X-Custom: value1, value2\r\n' +
        '\r\n',
    )
  })

  it('handles headers with empty values', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com',
      headers: [{ name: 'X-Empty', value: '' }],
    })

    expect(result).toBe('GET / HTTP/1.1\r\n' + 'Host: example.com\r\n' + 'X-Empty: \r\n' + '\r\n')
  })

  it('handles query string parameters', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com/api?param1=value1&param2=special value&param3=123',
    })

    expect(result).toBe(
      'GET /api?param1=value1&param2=special%20value&param3=123 HTTP/1.1\r\n' + 'Host: example.com\r\n' + '\r\n',
    )
  })

  it('keeps a non-default port in the Host header', () => {
    const result = httpHttp11.generate({
      url: 'http://localhost:8080/api',
    })

    expect(result).toBe('GET /api HTTP/1.1\r\n' + 'Host: localhost:8080\r\n' + '\r\n')
  })

  it('omits the default port from the Host header', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com:443/api',
    })

    expect(result).toBe('GET /api HTTP/1.1\r\n' + 'Host: example.com\r\n' + '\r\n')
  })

  it('handles invalid URL', () => {
    const result = httpHttp11.generate({
      url: '/foo',
    })

    expect(result).toBe('GET /foo HTTP/1.1\r\n' + 'Host: UNKNOWN_HOSTNAME\r\n' + '\r\n')
  })

  it('handles empty URL', () => {
    const result = httpHttp11.generate({
      url: '',
    })

    expect(result).toBe('GET / HTTP/1.1\r\n' + 'Host: UNKNOWN_HOSTNAME\r\n' + '\r\n')
  })

  it('handles extremely long URLs', () => {
    const longUrl = 'https://example.com/' + 'a'.repeat(2000)
    const result = httpHttp11.generate({
      url: longUrl,
    })

    expect(result).toBe(`GET /${'a'.repeat(2000)} HTTP/1.1\r\n` + 'Host: example.com\r\n' + '\r\n')
  })

  it('handles special characters in query parameters', () => {
    const result = httpHttp11.generate({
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

    expect(result).toBe(
      'GET /?q=hello%20world%20%26%20more&special=!%40%23%24%25%5E%26*() HTTP/1.1\r\n' + 'Host: example.com\r\n\r\n',
    )
  })
  it('sends a JSON body when the media type has parameters', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com/a',
      method: 'POST',
      postData: { mimeType: 'application/json; charset=utf-8', text: '{"a":1}' },
    })

    expect(result).toContain('Content-Type: application/json; charset=utf-8')
    expect(result.endsWith('\r\n\r\n{"a":1}')).toBe(true)
  })

  it('sends a JSON body for a +json media type', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com/a',
      method: 'POST',
      postData: { mimeType: 'application/vnd.api+json', text: '{"a":1}' },
    })

    expect(result).toContain('Content-Type: application/vnd.api+json')
    expect(result.endsWith('\r\n\r\n{"a":1}')).toBe(true)
  })

  it('sends a plain text body', () => {
    const result = httpHttp11.generate({
      url: 'https://example.com/a',
      method: 'POST',
      postData: { mimeType: 'text/plain', text: 'hello there' },
    })

    expect(result).toContain('Content-Type: text/plain')
    expect(result.endsWith('\r\n\r\nhello there')).toBe(true)
  })
})
