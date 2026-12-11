import { createNavigation } from '@scalar/workspace-store/navigation'
import type { OpenApiDocument, OperationObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'
import { reactive } from 'vue'

import { getResponseLinkTarget } from './get-response-link-target'

const createDocument = (overrides: Partial<OpenApiDocument> = {}): OpenApiDocument => {
  const document: OpenApiDocument = {
    openapi: '3.2.0',
    'x-scalar-original-document-hash': '',
    info: { title: 'Star catalog', version: '1' },
    paths: { '/stars/{id}': { get: { operationId: 'getStar' }, additionalOperations: { QUERY: {} } } },
    ...overrides,
  }
  document['x-scalar-navigation'] = createNavigation('catalog', document)
  return document
}

const starPointer = '#/paths/~1stars~1%7Bid%7D/get'
const starTarget = 'catalog/GET/stars/{id}'

describe('get-response-link-target', () => {
  it.each([
    ['https://example.test/input/catalog.yaml', starTarget],
    ['https://example.test/canonical/stars.yaml', starTarget],
    ['./stars.yaml', starTarget],
    ['./other.yaml', undefined],
  ])('resolves %s against the canonical and retrieval URIs', (resource, expected) => {
    const document = createDocument({
      'x-scalar-original-source-url': 'https://example.test/input/catalog.yaml',
      $self: '../canonical/stars.yaml',
    })

    expect(getResponseLinkTarget(document, { name: 'Star', link: { operationRef: resource + starPointer } })).toBe(
      expected,
    )
  })

  it.each([
    ['', 'outside.yaml', undefined],
    ['./catalog.yaml', 'outside.yaml', starTarget],
    ['', null, undefined],
    ['./catalog.yaml', null, undefined],
    ['//example.test/apis/catalog.yaml', null, undefined],
    ['https://example.test/apis/catalog.yaml', null, starTarget],
  ])('resolves a reference starting with %j from external source %j', (resource, externalSource, expected) => {
    const document = createDocument({
      'x-scalar-original-source-url': 'https://example.test/apis/catalog.yaml',
    })

    expect(
      getResponseLinkTarget(document, { name: 'Star', link: { operationRef: resource + starPointer }, externalSource }),
    ).toBe(expected)
  })

  it('recognizes an absolute URN when the external source is unknown', () => {
    const document = createDocument({ $self: 'urn:example:catalog' })

    expect(
      getResponseLinkTarget(document, {
        name: 'Star',
        link: { operationRef: `urn:example:catalog${starPointer}` },
        externalSource: null,
      }),
    ).toBe(starTarget)
  })

  it.each([
    ['#/paths/~1stars~1%7Bid%7D/additionalOperations/QUERY', 'catalog/additionalOperations/QUERY/stars/{id}'],
    ['#/paths/~1stars~1%7Bid%7D/QUERY', undefined],
    ['#/paths/~1stars~1%7Bid%7D/additionalOperations/QUERY/extra', undefined],
    ['#/paths/~1stars~1%xx/get', undefined],
    ['#/paths/~1stars~1%7Bid%7D/get', starTarget],
  ])('resolves only valid pointers to documented operations (%s)', (operationRef, expected) => {
    expect(getResponseLinkTarget(createDocument(), { name: 'Star', link: { operationRef } })).toBe(expected)
  })

  it('uses the first navigation entry when several tags expose the same operation', () => {
    const document = createDocument({
      tags: [{ name: 'Catalog' }, { name: 'Stars' }],
      paths: { '/stars/{id}': { get: { operationId: 'getStar', tags: ['Catalog', 'Stars'] } } },
    })

    expect(getResponseLinkTarget(document, { name: 'Star', link: { operationId: 'getStar' } })).toBe(
      'catalog/tag/catalog/GET/stars/{id}',
    )
  })

  it('rejects duplicate operation IDs across distinct paths and webhooks', () => {
    const document = createDocument({
      paths: {
        '/stars/{id}': { get: { operationId: 'getStar' } },
        '/stars': { get: { operationId: 'listStars' } },
      },
      webhooks: { 'star.created': { post: { operationId: 'getStar' } } },
    })

    expect(getResponseLinkTarget(document, { name: 'Star', link: { operationId: 'getStar' } })).toBeUndefined()
    expect(getResponseLinkTarget(document, { name: 'Stars', link: { operationId: 'listStars' } })).toBe(
      'catalog/GET/stars',
    )
  })

  it('refreshes legacy operation IDs when a referenced operation loads', () => {
    const operation = reactive<{ $ref: string; '$ref-value'?: OperationObject }>({
      $ref: 'https://example.test/operations/stars/get#',
    })
    const document = createDocument({ paths: { '/stars/{id}': { get: operation } } })
    const link = { name: 'Star', link: { operationId: 'getStar' } }

    expect(getResponseLinkTarget(document, link)).toBeUndefined()
    operation['$ref-value'] = { operationId: 'getStar' }
    expect(getResponseLinkTarget(document, link)).toBe(starTarget)
  })

  it('refreshes its targets when a navigation chunk arrives or is replaced', () => {
    const { 'x-scalar-navigation': navigation, ...loadedOperationData } = createDocument()
    const document = reactive<OpenApiDocument>(loadedOperationData)
    const link = { name: 'Star', link: { operationId: 'getStar' } }

    expect(getResponseLinkTarget(document, link)).toBeUndefined()
    document['x-scalar-navigation'] = navigation
    expect(getResponseLinkTarget(document, link)).toBe(starTarget)
    document['x-scalar-navigation'] = createNavigation('new-catalog', document)
    expect(getResponseLinkTarget(document, link)).toBe('new-catalog/GET/stars/{id}')
  })
})
