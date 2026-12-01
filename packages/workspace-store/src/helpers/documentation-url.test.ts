import { describe, expect, it } from 'vitest'

import { DOCUMENTATION_BASE_URI, getDocumentationUrl } from './documentation-url'

describe('documentation-url', () => {
  const source = 'https://api.example.test/v1/openapi.json'
  const node = { [DOCUMENTATION_BASE_URI]: source }

  it.each([
    'javascript:void(0)',
    'JAVASCRIPT:void(0)',
    'java\tscript:void(0)',
    'java\nscript:void(0)',
    'data:text/plain,documentation',
    '',
    ' \n\t ',
  ])('omits %j with or without a base', (url) => {
    expect(getDocumentationUrl(url, node)).toBeUndefined()
    expect(getDocumentationUrl(url, undefined)).toBeUndefined()
  })

  it.each([
    ['//guides.example.test/start', 'https://guides.example.test/start'],
    ['#section', `${source}#section`],
    ['?q=1', `${source}?q=1`],
  ])('resolves %j against the supplied base and preserves it when no base is known', (url, resolved) => {
    expect(getDocumentationUrl(url, node)).toBe(resolved)
    expect(getDocumentationUrl(url, undefined)).toBe(url)
  })
})
