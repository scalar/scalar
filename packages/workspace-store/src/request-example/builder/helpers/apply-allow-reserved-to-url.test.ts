import { describe, expect, it } from 'vitest'

import { applyAllowReservedToUrl, encodeReservedQueryValue } from './apply-allow-reserved-to-url'

describe('applyAllowReservedToUrl', () => {
  it('encodes complete surrogate pairs and replaces lone surrogates consistently with URLSearchParams', () => {
    const value = '\u{1F600}\uD800&\uDFFF#'
    const expected = '%F0%9F%98%80%EF%BF%BD%26%EF%BF%BD%23'

    expect(encodeReservedQueryValue(value)).toBe(expected)
    expect(applyAllowReservedToUrl(`?${new URLSearchParams({ q: value })}`, new Set(['q']))).toBe(`?q=${expected}`)
  })

  it('returns URL unchanged when no allowReserved keys are provided', () => {
    const url = 'https://api.example.com/users?sort=name%3Aasc'
    const result = applyAllowReservedToUrl(url, new Set())

    expect(result).toBe(url)
  })

  it('decodes reserved characters for matching query keys only', () => {
    const url = 'https://api.example.com/users?sort=name%3Aasc&filter=status%3Aactive'
    const result = applyAllowReservedToUrl(url, new Set(['sort']))

    expect(result).toBe('https://api.example.com/users?sort=name:asc&filter=status%3Aactive')
  })

  it('keeps structural query characters percent-encoded for allowReserved keys', () => {
    const url = 'https://api.example.com/users?sort=name%3Aasc%23x%26y%3Dz%2Bv%3Fq%5B0%5D'
    const result = applyAllowReservedToUrl(url, new Set(['sort']))

    expect(result).toBe('https://api.example.com/users?sort=name:asc%23x%26y%3Dz%2Bv%3Fq%5B0%5D')
  })

  it('keeps non-reserved encodings unchanged for allowReserved keys', () => {
    const url = 'https://api.example.com/users?sort=name%3Aasc%20latest%25'
    const result = applyAllowReservedToUrl(url, new Set(['sort']))

    expect(result).toBe('https://api.example.com/users?sort=name:asc%20latest%25')
  })

  it('supports encoded query keys such as deepObject notation', () => {
    const url = 'https://api.example.com/users?filter%5Bsort%5D=name%3Aasc'
    const result = applyAllowReservedToUrl(url, new Set(['filter[sort]']))

    expect(result).toBe('https://api.example.com/users?filter%5Bsort%5D=name:asc')
  })

  it('preserves authored percent-encoded triples in both query encoders', () => {
    const value = 'a/b%2f%23%25%252F%2G%2%'
    const expected = 'a/b%2f%23%25%252F%252G%252%25'

    expect(encodeReservedQueryValue(value)).toBe(expected)
    expect(applyAllowReservedToUrl(`?${new URLSearchParams({ q: value })}`, new Set(['q']))).toBe(`?q=${expected}`)
  })
})
