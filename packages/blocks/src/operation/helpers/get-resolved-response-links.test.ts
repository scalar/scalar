import type { LinkObject, OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { getResolvedResponseLinks } from './get-resolved-response-links'

const document: OpenApiDocument = {
  openapi: '3.2.0',
  'x-scalar-original-document-hash': '',
  info: { title: 'Star catalog', version: '1' },
  ...{ 'x-ext-urls': { 'star/catalog~1': './outside.yaml' } },
}

describe('get-resolved-response-links', () => {
  it('tracks the source of a bundled external link through a local reference', () => {
    const link = { operationRef: '#/paths/~1stars/get' }
    const links = {
      Star: {
        $ref: '#/components/links/Star',
        '$ref-value': {
          $ref: '#/x-ext/star~1catalog~01/links/Star',
          description: 'Read the star.',
          '$ref-value': link,
        },
      },
      Unknown: { $ref: '#/x-ext/unknown/links/Star', '$ref-value': link },
    }

    expect(getResolvedResponseLinks(links, document)).toStrictEqual([
      { name: 'Star', link: { ...link, description: 'Read the star.' }, externalSource: './outside.yaml' },
      { name: 'Unknown', link, externalSource: null },
    ])
  })

  it('keeps the authoring URI when the link is loaded through a transport chunk', () => {
    const link = { operationRef: '#/paths/~1stars/get' }
    const links = {
      External: { $ref: 'stars.yaml#/components/links/Star', '$ref-value': link },
      Chunk: { $ref: 'https://assets.example.test/chunk.json#', $global: true, '$ref-value': link },
    }

    expect(getResolvedResponseLinks(links, document)).toStrictEqual([
      { name: 'External', link, externalSource: 'stars.yaml' },
      { name: 'Chunk', link, externalSource: undefined },
    ])
  })

  it.each([
    ['3.0.4', 'Original link'],
    ['3.1.2', 'Outermost description'],
    ['3.2.0', 'Outermost description'],
  ])('uses the description allowed by OpenAPI %s', (version, description) => {
    const links = {
      Star: {
        $ref: '#/components/links/AnnotatedStar',
        description: 'Outermost description',
        '$ref-value': {
          $ref: '#/components/links/Star',
          description: 'Inner description',
          '$ref-value': { operationId: 'getStar', description: 'Original link' },
        },
      },
    }

    expect(getResolvedResponseLinks(links, { ...document, 'x-original-oas-version': version })).toStrictEqual([
      { name: 'Star', link: { operationId: 'getStar', description }, externalSource: undefined },
    ])
  })

  it('skips missing and circular references', () => {
    const cycle: { $ref: string; description: string; '$ref-value'?: LinkObject } = {
      $ref: '#/components/links/Cycle',
      description: 'Circular link',
    }
    cycle['$ref-value'] = cycle
    const links = { Missing: { $ref: '#/components/links/Missing' }, Cycle: cycle }

    expect(getResolvedResponseLinks(links, document)).toStrictEqual([])
  })
})
