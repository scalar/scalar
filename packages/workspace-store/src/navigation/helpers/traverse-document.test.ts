import { describe, expect, it } from 'vitest'

import type { NavigationOptions } from '@/navigation/get-navigation-options'
import type { TraversedEntry, TraversedOperation, TraversedTag } from '@/schemas/navigation'
import { coerceValue } from '@/schemas/typebox-coerce'
import { OpenAPIDocumentSchema, type OpenApiDocument, SchemaObjectSchema } from '@/schemas/v3.2/strict/openapi-document'

import { traverseDocument } from './traverse-document'

describe('traverseDocument', () => {
  const mockOptions: NavigationOptions = {
    hideModels: false,
    operationsSorter: 'alpha',
    tagsSorter: 'alpha',
  }

  it('uses the first saved position for shared IDs and keeps unlisted entries in document order', () => {
    const document: OpenApiDocument = {
      openapi: '3.2.0',
      info: {
        title: 'Users API',
        version: '1.0.0',
        description: '# Overview\n# Users v1\n# Errors\n# Users v2\n# Limits',
      },
      'x-scalar-original-document-hash': '',
      'x-scalar-order': ['removed', 'users', 'errors', 'users'],
    }

    const { children } = traverseDocument('doc', document, {
      generateHeadingSlug: ({ slug = '' }) => (slug.startsWith('users-') ? 'users' : slug),
    })

    expect(children.map((entry) => entry.title)).toEqual(['Users v1', 'Users v2', 'Errors', 'Overview', 'Limits'])
    expect(document['x-scalar-order']).toEqual(['users', 'users', 'errors', 'overview', 'limits'])
  })

  it('uses the tag names when custom tag slugs are empty', () => {
    const document: OpenApiDocument = {
      openapi: '3.2.0',
      info: { title: 'Lists', version: '1.0.0' },
      tags: [{ name: 'Accounts' }, { name: 'Catalog' }],
      paths: {
        '/accounts/list': { get: { tags: ['Accounts'] } },
        '/catalog/list': { get: { tags: ['Catalog'] } },
      },
      'x-scalar-original-document-hash': '',
    }

    const { children } = traverseDocument('doc', document, {
      generateTagSlug: () => '',
      generateOperationSlug: () => 'list',
    })

    expect(
      children
        .filter((entry) => entry.type === 'tag')
        .map((tag) => ({ id: tag.id, operations: tag.children?.map((operation) => operation.id) })),
    ).toStrictEqual([
      { id: 'doc/tag/accounts', operations: ['doc/tag/accounts/list'] },
      { id: 'doc/tag/catalog', operations: ['doc/tag/catalog/list'] },
    ])
  })

  it('keeps models under their navigation tags and includes them in the tag order', () => {
    const document: OpenApiDocument = {
      openapi: '3.2.0',
      info: { title: 'Users API', version: '1.0.0' },
      tags: [{ name: 'Users', 'x-scalar-order': ['doc/tag/users/models/User'] }],
      paths: { '/users': { get: { tags: ['Users'] } } },
      components: {
        schemas: {
          User: { type: 'object', 'x-tags': ['Users'] },
          Account: { type: 'object', 'x-tags': ['Accounts'] },
        },
      },
      'x-scalar-original-document-hash': '',
    }

    const { children } = traverseDocument('doc', document)

    expect(
      children
        .filter((entry) => entry.type === 'tag')
        .map((tag) => [tag.name, tag.children?.map((entry) => [entry.type, entry.id])]),
    ).toStrictEqual([
      [
        'Users',
        [
          ['model', 'doc/tag/users/models/User'],
          ['operation', 'doc/tag/users/GET/users'],
        ],
      ],
      ['Accounts', [['model', 'doc/tag/accounts/models/Account']]],
    ])
    expect(document.tags?.[0]?.['x-scalar-order']).toStrictEqual([
      'doc/tag/users/models/User',
      'doc/tag/users/GET/users',
    ])
    expect(children.some((entry) => entry.type === 'models')).toBe(false)
  })

  it('deduplicates repeated tag membership and disambiguates default endpoint anchors', () => {
    const document: OpenApiDocument = {
      openapi: '3.2.0',
      info: { title: 'Users API', version: '1.0.0' },
      tags: [{ name: 'Team A' }, { name: 'team-a' }],
      paths: { '/list': { get: { tags: ['Team A', 'Team A', 'team-a'] } } },
      'x-scalar-original-document-hash': '',
    }

    const { children } = traverseDocument('doc', document)
    const [first, second] = children
      .filter((entry) => entry.type === 'tag')
      .map((tag) => tag.children?.map((entry) => entry.id) ?? [])

    expect(first).toStrictEqual([expect.stringMatching(/^doc\/tag\/team-a\/GET\/list-/)])
    expect(second).toStrictEqual([expect.stringMatching(/^doc\/tag\/team-a\/GET\/list-/)])
    expect(first?.[0]).not.toBe(second?.[0])
  })

  it('keeps duplicate operation slugs distinct across reordering and updates example links', () => {
    const paths = {
      '/accounts/list': {
        get: {
          tags: ['Lists'],
          parameters: [
            {
              name: 'limit',
              in: 'query' as const,
              examples: { short: { value: 10 } },
            },
          ],
        },
      },
      '/catalog/list': { get: { tags: ['Lists'] } },
      '/health': { get: { tags: ['Lists'] } },
    }
    const options: NavigationOptions = {
      generateOperationSlug: ({ path }) => path.split('/').at(-1) ?? '',
    }
    const build = (
      paths: OpenApiDocument['paths'],
    ): { operations: TraversedOperation[]; order: string[] | undefined } => {
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Lists', version: '1.0.0' },
        tags: [{ name: 'Lists' }],
        paths,
        'x-scalar-original-document-hash': '',
      }
      const tag = traverseDocument('doc', document, options).children.find((entry) => entry.type === 'tag')
      return {
        operations: tag?.children?.filter((entry) => entry.type === 'operation') ?? [],
        order: document.tags?.[0]?.['x-scalar-order'],
      }
    }

    const {
      operations: [accounts, catalog, health],
      order,
    } = build(paths)
    const {
      operations: [healthAfter, catalogAfter, accountsAfter],
    } = build({
      '/health': paths['/health'],
      '/catalog/list': paths['/catalog/list'],
      '/accounts/list': paths['/accounts/list'],
    })

    expect(accounts?.id).toMatch(/^doc\/tag\/lists\/list-/)
    expect(catalog?.id).toMatch(/^doc\/tag\/lists\/list-/)
    expect(accounts?.id).not.toBe(catalog?.id)
    expect(health?.id).toBe('doc/tag/lists/health')
    expect([accountsAfter?.id, catalogAfter?.id, healthAfter?.id]).toStrictEqual([
      accounts?.id,
      catalog?.id,
      health?.id,
    ])
    expect(order).toStrictEqual([accounts?.id, catalog?.id, health?.id])
    expect(accounts?.children?.map((example) => example.id)).toStrictEqual([`${accounts?.id}/example/short`])
  })

  it('keeps links when their requested anchors belong to a hidden tag or an empty models section', () => {
    const document: OpenApiDocument = {
      openapi: '3.2.0',
      info: { title: 'Lists', version: '1.0.0' },
      tags: [{ name: 'Hidden', 'x-internal': true }],
      paths: { '/tag/hidden': { get: {} }, '/models': { get: {} } },
      components: { schemas: {} },
      'x-scalar-original-document-hash': '',
    }

    const { children } = traverseDocument('doc', document, { generateOperationSlug: ({ path }) => path.slice(1) })

    expect(children.map((entry) => entry.id)).toStrictEqual([
      'doc/description/introduction',
      'doc/tag/hidden',
      'doc/models',
    ])
  })

  it('keeps the visible endpoint anchor when a legacy tag group omits the other endpoint', () => {
    const document: OpenApiDocument = {
      openapi: '3.1.0',
      info: { title: 'Lists', version: '1.0.0' },
      tags: [{ name: 'Accounts' }, { name: 'Catalog' }],
      'x-tagGroups': [{ name: 'Lists', tags: ['Accounts'] }],
      paths: {
        '/accounts/list': { get: { tags: ['Accounts'] } },
        '/catalog/list': { get: { tags: ['Catalog'] } },
      },
      'x-scalar-original-document-hash': '',
    }

    const { children } = traverseDocument('doc', document, {
      generateTagSlug: () => 'same',
      generateOperationSlug: () => 'list',
    })
    const group = children.find((entry) => entry.type === 'tag')
    const tag = group?.children?.find((entry) => entry.type === 'tag')

    expect(tag?.children?.map((entry) => entry.id)).toStrictEqual(['doc/tag/same/list'])
  })

  it('gives webhooks with a repeated custom slug distinct anchors', () => {
    const document: OpenApiDocument = {
      openapi: '3.1.0',
      info: { title: 'Events', version: '1.0.0' },
      webhooks: {
        'accounts.list': { post: {} },
        'catalog.list': { post: {} },
      },
      'x-scalar-original-document-hash': '',
    }
    const { children } = traverseDocument('doc', document, { generateWebhookSlug: () => 'list' })
    const ids = children.find((entry) => entry.type === 'tag')?.children?.map((entry) => entry.id) ?? []

    expect(ids).toStrictEqual([
      expect.stringMatching(/^doc\/webhook\/list-/),
      expect.stringMatching(/^doc\/webhook\/list-/),
    ])
    expect(new Set(ids).size).toBe(2)
  })

  it('should handle empty document', () => {
    const emptyDoc: OpenApiDocument = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },

      'x-scalar-original-document-hash': '',
    }

    const result = traverseDocument('doc-1', emptyDoc, mockOptions)
    expect(result.id).toBe('doc-1')
    expect(result.children).toEqual([
      {
        id: 'doc-1/description/introduction',
        title: 'Introduction',
        type: 'text',
      },
    ])
  })

  it('should traverse document with description', () => {
    const doc: OpenApiDocument = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
        description: '# Test Description\n## Section 1\nContent',
      },
      'x-scalar-original-document-hash': '',
    }

    const result = traverseDocument('doc-1', doc, mockOptions)
    expect(result.id).toBe('doc-1')
    expect(result.children).toHaveLength(1)
    expect(result.children[0]).toEqual({
      'id': 'doc-1/description/test-description',
      title: 'Test Description',
      type: 'text',
      children: [
        {
          'id': 'doc-1/description/section-1',
          title: 'Section 1',
          type: 'text',
        },
      ],
    })
  })

  it('should handle paths and operations', () => {
    const doc: OpenApiDocument = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/test': {
          get: {
            tags: ['test'],
            summary: 'Test Operation',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
      tags: [
        {
          name: 'test',
          description: 'Test Tag',
        },
      ],
      'x-scalar-original-document-hash': '',
    }

    const result = traverseDocument('doc-1', doc, mockOptions)
    expect(result.id).toBe('doc-1')
    expect(result.children).toHaveLength(2) // Introduction + one tag group
    expect(result.children).toEqual([
      {
        id: 'doc-1/description/introduction',
        title: 'Introduction',
        type: 'text',
      },
      {
        'description': 'Test Tag',
        'id': 'doc-1/tag/test',
        'isGroup': false,
        'name': 'test',
        'title': 'test',
        isWebhooks: false,
        'type': 'tag',
        xKeys: {
          'x-scalar-order': ['doc-1/tag/test/GET/test'],
        },
        'children': [
          {
            'id': 'doc-1/tag/test/GET/test',
            'method': 'get',
            'path': '/test',
            isDeprecated: false,
            'ref': '#/paths/~1test/get',
            'title': 'Test Operation',
            'type': 'operation',
          },
        ],
      },
    ])
  })

  it('should handle webhooks', () => {
    const doc: OpenApiDocument = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      webhooks: {
        'test-webhook': {
          post: {
            summary: 'Test Webhook',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
      'x-scalar-original-document-hash': '',
    }

    const result = traverseDocument('doc-1', doc, mockOptions)
    expect(result.id).toBe('doc-1')
    expect(result.children).toHaveLength(2) // Introduction + Webhooks section
    expect((result.children[1] as TraversedTag).children).toHaveLength(1)
    expect((result.children[1] as TraversedTag).children?.[0]).toEqual({
      'id': 'doc-1/webhook/POST/test-webhook',
      'isDeprecated': false,
      'method': 'post',
      'name': 'test-webhook',
      'ref': '#/webhooks/test-webhook/post',
      'title': 'Test Webhook',
      'type': 'webhook',
    })
  })

  it('should handle schemas when not hidden', () => {
    const doc: OpenApiDocument = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      components: {
        schemas: {
          TestModel: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              id: {
                type: 'string',
              },
            },
          }),
        },
      },
      'x-scalar-original-document-hash': '',
    }

    const result = traverseDocument('doc-1', doc, mockOptions)
    expect(result.id).toBe('doc-1')
    expect(result.children).toHaveLength(2) // Introduction + Models section
    expect(result.children[0]).toMatchObject({
      'id': 'doc-1/description/introduction',
      type: 'text',
      title: 'Introduction',
    })
    expect((result.children[1] as TraversedTag).children).toHaveLength(1)
    expect((result.children[1] as TraversedTag).children?.[0]).toEqual({
      'id': 'doc-1/models/TestModel',
      'name': 'TestModel',
      'ref': '#/components/schemas/TestModel',
      'title': 'TestModel',
      'type': 'model',
    })
  })

  it('uses Schemas section title when modelsSectionLabel is Schemas', () => {
    const doc: OpenApiDocument = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      components: {
        schemas: {
          TestModel: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              id: {
                type: 'string',
              },
            },
          }),
        },
      },
      'x-scalar-original-document-hash': '',
    }

    const result = traverseDocument('doc-1', doc, {
      ...mockOptions,
      modelsSectionLabel: 'Schemas',
    })

    expect(result.children[1]).toMatchObject({
      type: 'models',
      id: 'doc-1/schemas',
      title: 'Schemas',
      name: 'Schemas',
    })
    expect((result.children[1] as TraversedTag).children?.[0]).toMatchObject({
      id: 'doc-1/schemas/TestModel',
      type: 'model',
    })
  })

  it('should not include schemas when hidden', () => {
    const doc: OpenApiDocument = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      components: {
        schemas: {
          TestModel: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              id: {
                type: 'string',
              },
            },
          }),
        },
      },
      'x-scalar-original-document-hash': '',
    }

    const optionsWithHiddenModels: NavigationOptions = {
      ...mockOptions,
      hideModels: true,
    }

    const result = traverseDocument('doc-1', doc, optionsWithHiddenModels)
    expect(result.id).toBe('doc-1')
    expect(result.children).toHaveLength(1)
    expect(result.children[0]).toMatchObject({
      'id': 'doc-1/description/introduction',
      type: 'text',
      title: 'Introduction',
    })
  })

  it('should handle multiple tags and operations', () => {
    const doc: OpenApiDocument = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/test1': {
          get: {
            tags: ['tag1'],
            summary: 'Test Operation 1',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
        '/test2': {
          post: {
            tags: ['tag2'],
            summary: 'Test Operation 2',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
      tags: [
        {
          name: 'tag1',
          description: 'Tag 1',
        },
        {
          name: 'tag2',
          description: 'Tag 2',
        },
      ],
      'x-scalar-original-document-hash': '',
    }

    const result = traverseDocument('doc-1', doc, mockOptions)
    expect(result.id).toBe('doc-1')
    expect(result.children).toHaveLength(3) // Two tag groups + introduction
    expect(result.children).toEqual([
      {
        'id': 'doc-1/description/introduction',
        type: 'text',
        title: 'Introduction',
      },
      {
        'id': 'doc-1/tag/tag1',
        'description': 'Tag 1',
        'isGroup': false,
        'name': 'tag1',
        isWebhooks: false,
        'title': 'tag1',
        'type': 'tag',
        xKeys: {
          'x-scalar-order': ['doc-1/tag/tag1/GET/test1'],
        },
        'children': [
          {
            'id': 'doc-1/tag/tag1/GET/test1',
            'method': 'get',
            'path': '/test1',
            isDeprecated: false,
            'ref': '#/paths/~1test1/get',
            'title': 'Test Operation 1',
            'type': 'operation',
          },
        ],
      },
      {
        'description': 'Tag 2',
        'id': 'doc-1/tag/tag2',
        'isGroup': false,
        'name': 'tag2',
        isWebhooks: false,
        'title': 'tag2',
        'type': 'tag',
        xKeys: {
          'x-scalar-order': ['doc-1/tag/tag2/POST/test2'],
        },
        'children': [
          {
            'id': 'doc-1/tag/tag2/POST/test2',
            'method': 'post',
            'path': '/test2',
            isDeprecated: false,
            'ref': '#/paths/~1test2/post',
            'title': 'Test Operation 2',
            'type': 'operation',
          },
        ],
      },
    ])
  })

  it('should add operations without tags at the same level as tag entries', () => {
    const doc: OpenApiDocument = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/test': {
          get: {
            summary: 'Untagged Operation',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
      'x-scalar-original-document-hash': '',
    }

    const result = traverseDocument('doc-1', doc, mockOptions)
    expect(result.id).toBe('doc-1')
    // Operations without tags are added at the same level as tag entries
    expect(result.children).toHaveLength(2)
    expect(result.children[0]).toMatchObject({
      type: 'text',
      title: 'Introduction',
    })
    expect(result.children[1]).toMatchObject({
      type: 'operation',
      title: 'Untagged Operation',
      path: '/test',
      method: 'get',
    })
  })

  it('uses distinct navigation ids for x-tagGroups wrappers vs same-named tags', () => {
    const doc: OpenApiDocument = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/pets': {
          get: {
            tags: ['pets'],
            summary: 'List pets',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
      tags: [
        {
          name: 'pets',
          description: 'Tag pets',
        },
      ],
      'x-tagGroups': [
        {
          name: 'pets',
          tags: ['pets'],
        },
      ],
      'x-scalar-original-document-hash': '',
    }

    const result = traverseDocument('doc-1', doc, mockOptions)
    const group = result.children.find((c) => c.type === 'tag') as TraversedTag | undefined
    expect(group?.isGroup).toBe(true)
    expect(group?.id).toBe('doc-1/tag-group/pets')
    const tagEntry = group?.children?.[0] as TraversedTag | undefined
    expect(tagEntry?.id).toBe('doc-1/tag/pets')
    expect(tagEntry?.children?.[0]?.id).toBe('doc-1/tag/pets/GET/pets')
  })

  it('should respect tag sorting configuration', () => {
    const doc: OpenApiDocument = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/test1': {
          get: {
            tags: ['z-tag'],
            summary: 'Test Operation 1',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
        '/test2': {
          post: {
            tags: ['a-tag'],
            summary: 'Test Operation 2',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
      tags: [
        {
          name: 'z-tag',
          description: 'Z Tag',
        },
        {
          name: 'a-tag',
          description: 'A Tag',
        },
      ],
      'x-scalar-original-document-hash': '',
    }

    const result = traverseDocument('doc-1', doc, mockOptions)
    expect(result.id).toBe('doc-1')
    expect(result.children[0]?.title).toBe('Introduction')
    expect(result.children[1]?.title).toBe('a-tag')
    expect(result.children[2]?.title).toBe('z-tag')
  })

  describe('x-badges', () => {
    const findEntry = (entries: TraversedEntry[] | undefined, title: string): TraversedEntry | undefined => {
      for (const entry of entries ?? []) {
        if (entry.title === title) {
          return entry
        }
        const child = findEntry('children' in entry ? entry.children : undefined, title)
        if (child) {
          return child
        }
      }
      return undefined
    }

    const getBadges = (entries: TraversedEntry[] | undefined, title: string) => {
      const entry = findEntry(entries, title)
      return entry && 'badges' in entry ? entry.badges : undefined
    }

    it('adds badges to tag groups, tags, operations, webhooks and models', () => {
      const doc = coerceValue(OpenAPIDocumentSchema, {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        tags: [{ name: 'Users', 'x-badges': [{ name: 'Deprecated', color: 'red' }] }],
        'x-tagGroups': [{ name: 'Core', tags: ['Users'], 'x-badges': [{ name: 'Stable' }] }],
        paths: {
          '/users': {
            get: {
              summary: 'Get users',
              tags: ['Users'],
              'x-badges': [
                { name: 'Beta', color: '#f59e0b' },
                { name: 'New', position: 'before' },
              ],
            },
            post: { summary: 'Create user', tags: ['Users'] },
          },
        },
        webhooks: {
          userCreated: { post: { summary: 'User created', 'x-badges': [{ name: 'Experimental' }] } },
        },
        components: {
          schemas: {
            User: { type: 'object', 'x-badges': [{ name: 'Internal' }] },
          },
        },
      })

      const { children } = traverseDocument('doc-1', doc, mockOptions)

      expect(getBadges(children, 'Core')).toStrictEqual([{ name: 'Stable' }])
      expect(getBadges(children, 'Users')).toStrictEqual([{ name: 'Deprecated', color: 'red' }])
      expect(getBadges(children, 'Get users')).toStrictEqual([
        { name: 'Beta', color: '#f59e0b' },
        { name: 'New', position: 'before' },
      ])
      expect(getBadges(children, 'User created')).toStrictEqual([{ name: 'Experimental' }])
      expect(getBadges(children, 'User')).toStrictEqual([{ name: 'Internal' }])
    })

    it('adds badges to nested OpenAPI 3.2 tags', () => {
      const doc = coerceValue(OpenAPIDocumentSchema, {
        openapi: '3.2.0',
        info: { title: 'Test API', version: '1.0.0' },
        tags: [
          { name: 'Accounts', 'x-badges': [{ name: 'Beta' }] },
          { name: 'Billing', parent: 'Accounts', 'x-badges': [{ name: 'New' }] },
        ],
        paths: {
          '/invoices': { get: { summary: 'Get invoices', tags: ['Billing'] } },
        },
      })

      const { children } = traverseDocument('doc-1', doc, mockOptions)

      expect(getBadges(children, 'Accounts')).toStrictEqual([{ name: 'Beta' }])
      expect(getBadges(children, 'Billing')).toStrictEqual([{ name: 'New' }])
    })

    it('omits the badges key when an entry has no badges', () => {
      const doc = coerceValue(OpenAPIDocumentSchema, {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        tags: [{ name: 'Users' }],
        paths: { '/users': { post: { summary: 'Create user', tags: ['Users'] } } },
      })

      const { children } = traverseDocument('doc-1', doc, mockOptions)

      expect(findEntry(children, 'Users')).not.toHaveProperty('badges')
      expect(findEntry(children, 'Create user')).not.toHaveProperty('badges')
    })
  })
})
