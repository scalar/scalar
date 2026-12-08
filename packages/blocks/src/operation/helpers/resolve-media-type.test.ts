import { describe, expect, it } from 'vitest'

import { resolveMediaType } from './resolve-media-type'

describe('resolve-media-type', () => {
  const content = { 'application/json': {}, 'application/xml': {} }

  it('keeps an available selection', () => {
    expect(resolveMediaType(content, 'application/xml')).toBe('application/xml')
  })

  it('falls back to the first media type when the selection was removed', () => {
    expect(resolveMediaType(content, 'text/csv')).toBe('application/json')
  })

  it('uses the first media type when no selection was made', () => {
    expect(resolveMediaType(content, undefined)).toBe('application/json')
  })

  it.each([undefined, null, {}])('returns undefined for content %j', (emptyContent) => {
    expect(resolveMediaType(emptyContent, 'application/xml')).toBeUndefined()
  })
})
