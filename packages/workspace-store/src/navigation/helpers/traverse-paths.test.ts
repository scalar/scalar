import { describe, expect, it } from 'vitest'

import { getNavigationOptions } from '@/navigation/get-navigation-options'
import type { TagsMap } from '@/navigation/types'
import type { OpenApiDocument } from '@/schemas/v3.2/strict/openapi-document'

import { traversePaths } from './traverse-paths'

describe('traversePaths', () => {
  it('ignores operation-shaped extensions on the Paths Object', () => {
    const result = traversePaths({
      document: {
        openapi: '3.1.0',
        info: { title: 'Pets', version: '1' },
        'x-scalar-original-document-hash': '',
        paths: { 'x-metadata': { get: { summary: 'Not an operation' } }, '/pets': { get: {} } },
      },
      tagsMap: new Map(),
      documentId: 'pets',
      generateId: getNavigationOptions('pets').generateId,
    })
    expect(result.untaggedOperations.map(({ path }) => path)).toStrictEqual(['/pets'])
  })

  it('includes additional operations with their nested JSON pointers', () => {
    const document: OpenApiDocument = {
      openapi: '3.2.1',
      info: { title: 'Custom methods', version: '1' },
      'x-scalar-original-document-hash': '',
      paths: {
        '/pets/{id}': { additionalOperations: { COPY: { summary: 'Copy pet' }, copy: { summary: 'Custom copy' } } },
      },
    }
    const result = traversePaths({
      document,
      tagsMap: new Map(),
      documentId: 'doc',
      generateId: (entry) => (entry.type === 'operation' ? entry.method : ''),
    })
    expect(result.untaggedOperations.map(({ id, method, ref, title }) => ({ id, method, ref, title }))).toEqual([
      { id: 'COPY', method: 'COPY', ref: '#/paths/~1pets~1{id}/additionalOperations/COPY', title: 'Copy pet' },
      { id: 'copy', method: 'copy', ref: '#/paths/~1pets~1{id}/additionalOperations/copy', title: 'Custom copy' },
    ])
  })

  it('keeps fixed and additional GET operations separately addressable', () => {
    const document: OpenApiDocument = {
      openapi: '3.2.1',
      info: { title: 'Methods', version: '1' },
      'x-scalar-original-document-hash': '',
      paths: {
        '/pets': {
          get: { summary: 'List pets' },
          additionalOperations: { GET: { summary: 'Authored GET' } },
        },
      },
    }
    const result = traversePaths({
      document,
      tagsMap: new Map(),
      documentId: 'doc',
      generateId: getNavigationOptions('doc').generateId,
    })

    expect(result.untaggedOperations.map(({ id, method, ref, title }) => ({ id, method, ref, title }))).toStrictEqual([
      { id: 'doc/GET/pets', method: 'get', ref: '#/paths/~1pets/get', title: 'List pets' },
      {
        id: 'doc/additionalOperations/GET/pets',
        method: 'GET',
        ref: '#/paths/~1pets/additionalOperations/GET',
        title: 'Authored GET',
      },
    ])
  })

  // Helper to create a basic OpenAPI document
  const createDocument = (): OpenApiDocument => ({
    openapi: '3.1.0',
    info: {
      title: 'Test API',
      version: '1.0.0',
    },
    paths: {},
    'x-scalar-original-document-hash': '',
  })

  it('indexes inherited parameter examples and uses the operation override when present', () => {
    const document: OpenApiDocument = {
      ...createDocument(),
      paths: {
        '/pets': {
          parameters: [
            { in: 'query', name: 'limit', schema: { type: 'integer' }, examples: { Inherited: { value: 10 } } },
          ],
          get: {
            parameters: [
              { in: 'query', name: 'page', schema: { type: 'integer' }, examples: { Explicit: { value: 1 } } },
            ],
          },
          post: {
            parameters: [
              { in: 'query', name: 'limit', schema: { type: 'integer' }, examples: { Override: { value: 20 } } },
            ],
          },
        },
      },
    }

    const { untaggedOperations } = traversePaths({
      document,
      tagsMap: new Map(),
      documentId: 'pets',
      generateId: getNavigationOptions('pets').generateId,
    })

    expect(
      untaggedOperations.map(({ method, children }) => [
        method,
        children?.map((entry) => (entry.type === 'example' ? entry.name : entry.type)),
      ]),
    ).toStrictEqual([
      ['get', ['Explicit', 'Inherited']],
      ['post', ['Override']],
    ])
  })

  it('should handle empty paths', () => {
    const document = createDocument()
    const tagsMap: TagsMap = new Map()

    const result = traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })
    expect(tagsMap.size).toBe(0)
    expect(result.untaggedOperations).toHaveLength(0)
  })

  it('should correctly process operations with tags', () => {
    const document = createDocument()
    document.paths = {
      '/users': {
        get: {
          tags: ['Users'],
          summary: 'Get users',
          operationId: 'getUsers',
        },
        post: {
          tags: ['Users'],
          summary: 'Create user',
          operationId: 'createUser',
        },
      },
    }

    const tagsMap: TagsMap = new Map([
      [
        'Users',
        { id: 'tag/users', parentId: 'doc-1', tag: { name: 'Users', description: 'User operations' }, entries: [] },
      ],
    ])

    const result = traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })

    expect(tagsMap.size).toBe(1)
    expect(tagsMap.get('Users')?.entries.length).toBe(2)
    expect(result.untaggedOperations).toHaveLength(0)

    const usersEntries = tagsMap.get('Users')?.entries || []
    expect(usersEntries[0]).toMatchObject({
      title: 'Get users',
      path: '/users',
      method: 'get',
    })
  })

  it('should collect operations without tags', () => {
    const document = createDocument()
    document.paths = {
      '/health': {
        get: {
          summary: 'Health check',
          operationId: 'healthCheck',
        },
      },
    }

    const tagsMap: TagsMap = new Map()

    const result = traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })

    expect(tagsMap.size).toBe(0)
    expect(result.untaggedOperations).toHaveLength(1)
    expect(result.untaggedOperations[0]).toMatchObject({
      title: 'Health check',
      path: '/health',
      method: 'get',
    })
  })

  it('should handle operations with tags', () => {
    const document = createDocument()
    document.tags = [
      {
        name: 'Foobar',
        description: 'Foobar',
      },
    ]
    document.paths = {
      '/hello': {
        get: {
          summary: 'Get Hello World',
          tags: ['Foobar'],
        },
        post: {
          summary: 'Post Hello World',
        },
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Foobar', { id: 'tag/foobar', parentId: 'doc-1', tag: { name: 'Foobar' }, entries: [] }],
    ])

    const result = traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })
    expect(tagsMap.get('Foobar')?.entries.length).toBe(1)
    expect(tagsMap.get('Foobar')?.entries[0]?.title).toBe('Get Hello World')
    // Operations without tags are collected separately
    expect(result.untaggedOperations).toHaveLength(1)
    expect(result.untaggedOperations[0]?.title).toBe('Post Hello World')
  })

  it('should handle deprecated operations', () => {
    const document = createDocument()
    document.paths = {
      '/old-endpoint': {
        get: {
          tags: ['Legacy'],
          summary: 'Old endpoint',
          deprecated: true,
        },
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Legacy', { id: 'tag/legacy', parentId: 'doc-1', tag: { name: 'Legacy' }, entries: [] }],
    ])

    traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })

    expect(tagsMap.get('Legacy')?.entries).toEqual([
      {
        id: 'GET-/old-endpoint',
        method: 'get',
        'isDeprecated': true,
        path: '/old-endpoint',
        ref: '#/paths/~1old-endpoint/get',
        title: 'Old endpoint',
        type: 'operation',
      },
    ])
  })

  it('should skip internal operations', () => {
    const document = createDocument()
    document.paths = {
      '/internal': {
        get: {
          tags: ['Internal'],
          summary: 'Internal endpoint',
          operationId: 'internalEndpoint',
          'x-internal': true,
        },
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Internal', { id: 'tag/internal', parentId: 'doc-1', tag: { name: 'Internal' }, entries: [] }],
    ])

    traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })
    expect(tagsMap.get('Internal')?.entries).toEqual([])
  })

  it('should skip scalar-ignore operations', () => {
    const document = createDocument()
    document.paths = {
      '/ignored': {
        get: {
          tags: ['Ignored'],
          summary: 'Ignored endpoint',
          operationId: 'ignoredEndpoint',
          'x-scalar-ignore': true,
        },
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Ignored', { id: 'tag/ignored', parentId: 'doc-1', tag: { name: 'Ignored' }, entries: [] }],
    ])

    traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })
    expect(tagsMap.get('Ignored')?.entries).toEqual([])
  })

  it('skips $ref-wrapped operations with x-internal sibling extension', () => {
    // The wrapper has x-internal as a sibling to $ref. The resolved target does not.
    // See: https://github.com/scalar/scalar/issues/9114
    const document = createDocument()
    document.paths = {
      '/hidden': {
        get: {
          'x-internal': true,
          $ref: '#/components/operations/HiddenOp',
          '$ref-value': {
            tags: ['Hidden'],
            summary: 'Should not show',
            operationId: 'hiddenOp',
          },
        } as any,
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Hidden', { id: 'tag/hidden', parentId: 'doc-1', tag: { name: 'Hidden' }, entries: [] }],
    ])

    traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })
    expect(tagsMap.get('Hidden')?.entries).toEqual([])
  })

  it('skips $ref-wrapped operations with x-scalar-ignore sibling extension', () => {
    const document = createDocument()
    document.paths = {
      '/ignored': {
        get: {
          'x-scalar-ignore': true,
          $ref: '#/components/operations/IgnoredOp',
          '$ref-value': {
            tags: ['Ignored'],
            summary: 'Should not show',
            operationId: 'ignoredOp',
          },
        } as any,
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Ignored', { id: 'tag/ignored', parentId: 'doc-1', tag: { name: 'Ignored' }, entries: [] }],
    ])

    traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })
    expect(tagsMap.get('Ignored')?.entries).toEqual([])
  })

  it('traverses operations when the path item is a $ref', () => {
    const document = createDocument()
    document.paths = {
      '/users': {
        $ref: '#/components/pathItems/UsersPath',
        '$ref-value': {
          get: {
            tags: ['Users'],
            summary: 'Get users',
            operationId: 'getUsers',
          },
          post: {
            tags: ['Users'],
            summary: 'Create user',
            operationId: 'createUser',
          },
        },
      } as any,
    }

    const tagsMap: TagsMap = new Map([
      [
        'Users',
        { id: 'tag/users', parentId: 'doc-1', tag: { name: 'Users', description: 'User operations' }, entries: [] },
      ],
    ])

    const result = traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })

    expect(tagsMap.get('Users')?.entries).toStrictEqual([
      {
        id: 'GET-/users',
        title: 'Get users',
        path: '/users',
        method: 'get',
        ref: '#/paths/~1users/get',
        type: 'operation',
        operationId: 'getUsers',
        isDeprecated: false,
        children: undefined,
      },
      {
        id: 'POST-/users',
        title: 'Create user',
        path: '/users',
        method: 'post',
        ref: '#/paths/~1users/post',
        type: 'operation',
        operationId: 'createUser',
        isDeprecated: false,
        children: undefined,
      },
    ])
    expect(result.untaggedOperations).toStrictEqual([])
  })

  it('collects untagged operations from a $ref path item', () => {
    const document = createDocument()
    document.paths = {
      '/health': {
        $ref: '#/components/pathItems/HealthPath',
        '$ref-value': {
          get: {
            summary: 'Health check',
            operationId: 'healthCheck',
          },
        },
      } as any,
    }

    const tagsMap: TagsMap = new Map()

    const result = traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })

    expect(result.untaggedOperations).toStrictEqual([
      {
        id: 'GET-/health',
        title: 'Health check',
        path: '/health',
        method: 'get',
        ref: '#/paths/~1health/get',
        type: 'operation',
        operationId: 'healthCheck',
        isDeprecated: false,
        children: undefined,
      },
    ])
  })

  it('should handle operations with missing summary', () => {
    const document = createDocument()
    document.paths = {
      '/no-summary': {
        get: {
          tags: ['Misc'],
          operationId: 'noSummary',
        },
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Misc', { id: 'tag/misc', parentId: 'doc-1', tag: { name: 'Misc' }, entries: [] }],
    ])

    traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })
    expect(tagsMap.get('Misc')?.entries[0]?.title).toBe('/no-summary')
  })

  it('should populate titlesMap correctly', () => {
    const document = createDocument()
    document.paths = {
      '/test': {
        get: {
          tags: ['Test'],
          summary: 'Test endpoint',
          operationId: 'testEndpoint',
        },
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Test', { id: 'tag/test', parentId: 'doc-1', tag: { name: 'Test' }, entries: [] }],
    ])

    traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })
    expect(tagsMap.get('Test')?.entries[0]?.title).toBe('Test endpoint')
  })

  it('should use the path when the summary is empty', () => {
    const document = createDocument()
    document.paths = {
      '/test': {
        get: {
          tags: ['Test'],
          summary: '',
          operationId: 'testEndpoint',
        },
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Test', { id: 'tag/test', parentId: 'doc-1', tag: { name: 'Test' }, entries: [] }],
    ])

    traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })
    expect(tagsMap.get('Test')?.entries[0]?.title).toBe('/test')
  })

  it("uses the path when operationTitleSource is 'path' even if a summary is set", () => {
    const document = createDocument()
    document.paths = {
      '/2fa/passkey/get-get-args': {
        get: {
          tags: ['Passkey'],
          summary: 'Test passkey',
        },
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Passkey', { id: 'tag/passkey', parentId: 'doc-1', tag: { name: 'Passkey' }, entries: [] }],
    ])

    const result = traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      operationTitleSource: 'path',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })

    expect(tagsMap.get('Passkey')?.entries[0]?.title).toBe('/2fa/passkey/get-get-args')
    expect(result.untaggedOperations).toHaveLength(0)
  })

  it("falls back to the path when operationTitleSource is 'path' and there is no summary", () => {
    const document = createDocument()
    document.paths = {
      '/widgets': {
        get: {
          tags: ['Widget'],
        },
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Widget', { id: 'tag/widget', parentId: 'doc-1', tag: { name: 'Widget' }, entries: [] }],
    ])

    traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      operationTitleSource: 'path',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })

    expect(tagsMap.get('Widget')?.entries[0]?.title).toBe('/widgets')
  })

  it("uses the summary when operationTitleSource is 'summary' (default behavior preserved)", () => {
    const document = createDocument()
    document.paths = {
      '/widgets': {
        get: {
          tags: ['Widget'],
          summary: 'List widgets',
        },
      },
    }

    const tagsMap: TagsMap = new Map([
      ['Widget', { id: 'tag/widget', parentId: 'doc-1', tag: { name: 'Widget' }, entries: [] }],
    ])

    traversePaths({
      document,
      tagsMap,
      documentId: 'doc-1',
      operationTitleSource: 'summary',
      generateId: (props) => {
        if (props.type === 'operation') {
          return `${props.method?.toUpperCase()}-${props.path}`
        }
        return 'unknown-id'
      },
    })

    expect(tagsMap.get('Widget')?.entries[0]?.title).toBe('List widgets')
  })
})
