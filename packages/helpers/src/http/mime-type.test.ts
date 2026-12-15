import { describe, expect, it } from 'vitest'

import { parseMimeType } from './mime-type'

describe('mime-type', () => {
  it('parses essence and charset from a content type', () => {
    const mimeType = parseMimeType('Text/Plain; charset=UTF-8')

    expect(mimeType.essence).toBe('text/plain')
    expect(mimeType.toString()).toBe('text/plain; charset=UTF-8')
    expect(mimeType.parameters.get('charset')).toBe('UTF-8')
  })

  it('defaults to text/plain when no content type is provided', () => {
    const mimeType = parseMimeType()

    expect(mimeType.essence).toBe('text/plain')
    expect(mimeType.parameters.size).toBe(0)
  })

  it('falls back to text/plain for invalid content type values', () => {
    const mimeType = parseMimeType('invalid content type')

    expect(mimeType.essence).toBe('text/plain')
  })

  it('rejects extra slashes in the essence without rejecting slashes in parameters', () => {
    expect(parseMimeType('application/json/extra').essence).toBe('text/plain')
    expect(parseMimeType('image/png/').essence).toBe('text/plain')
    expect(parseMimeType('application/json; profile="https://example.org/v1"').essence).toBe('application/json')
  })

  it('normalizes bare essence values', () => {
    const mimeType = parseMimeType('Application/Json')

    expect(mimeType.essence).toBe('application/json')
    expect(mimeType.toString()).toBe('application/json')
  })

  it('preserves quoted parameter values', () => {
    const mimeType = parseMimeType('text/plain; charset="utf-8"; foo=bar')

    expect(mimeType.parameters.get('charset')).toBe('utf-8')
    expect(mimeType.parameters.get('foo')).toBe('bar')
    expect(mimeType.toString()).toBe('text/plain; charset=utf-8; foo=bar')
  })

  it('keeps delimiters and escapes inside quoted parameters', () => {
    const mimeType = parseMimeType(
      String.raw`application/vnd.api+json; profile="https://example.com/v;2"; note="a\\b\";c"; mode="a\;b"; charset=UTF-8`,
    )

    expect(mimeType.parameters).toStrictEqual(
      new Map([
        ['profile', 'https://example.com/v;2'],
        ['note', 'a\\b";c'],
        ['mode', 'a;b'],
        ['charset', 'UTF-8'],
      ]),
    )
    expect(parseMimeType(mimeType.toString()).parameters).toStrictEqual(mimeType.parameters)
  })

  it('skips malformed parameters with an empty value', () => {
    const mimeType = parseMimeType('text/plain; charset=')

    expect(mimeType.parameters.get('charset')).toBeUndefined()
    expect(mimeType.toString()).toBe('text/plain')
  })
})
