import { describe, expect, it } from 'vitest'

import {
  findAlternateSchemaAnchor,
  findLegacySchemaAnchor,
  getOperationPropertyFromUrl,
  setOperationPropertyInUrl,
} from './operation-property-target'

describe('operation-property-target', () => {
  it('prefers a complete response pair when both property links are present', () => {
    const url = new URL('https://example.com')
    const request = { kind: 'request' as const, operationId: 'POST/items', mediaType: 'application/xml' }
    setOperationPropertyInUrl(url, request)
    url.searchParams.set('scalar-response-operation', 'GET/items')

    expect(getOperationPropertyFromUrl(url)).toStrictEqual(request)

    url.searchParams.set('scalar-response-media-type', 'application/json')

    expect(getOperationPropertyFromUrl(url)).toStrictEqual({
      kind: 'response',
      operationId: 'GET/items',
      mediaType: 'application/json',
    })

    setOperationPropertyInUrl(url, request)

    expect([...url.searchParams]).toStrictEqual([
      ['scalar-request-body-operation', 'POST/items'],
      ['scalar-request-body-media-type', 'application/xml'],
    ])
  })

  it.each([
    ['data-scalar-schema-legacy-anchor', findLegacySchemaAnchor],
    ['data-scalar-schema-alternate-anchor', findAlternateSchemaAnchor],
  ] as const)('matches a %s value with CSS string characters exactly', (attribute, findAnchor) => {
    const root = document.createElement('section')
    const anchor = 'models/Shape.~oneOf-0.name"\\[x]\n'
    const other = document.createElement('div')
    other.setAttribute(attribute, `${anchor}x`)
    const target = document.createElement('div')
    target.setAttribute(attribute, anchor)
    root.append(other, target)

    expect(findAnchor(root, anchor)).toBe(target)
  })

  it('preserves a legacy alias with a literal NUL', () => {
    const root = document.createElement('section')
    const anchor = 'models/Shape.~name\0'
    const target = document.createElement('div')
    target.setAttribute('data-scalar-schema-legacy-anchor', anchor)
    root.append(target)

    expect(findLegacySchemaAnchor(root, anchor)).toBe(target)
  })
})
