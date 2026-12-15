import type { AsyncApiDocument } from '@scalar/types/asyncapi/3.1'
import { createNavigation, traverseAsyncApiDocument } from '@scalar/workspace-store/navigation'
import type { OpenApiDocument, SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, reactive, ref } from 'vue'

import { useSearchIndex } from './useSearchIndex'

describe('useSearchIndex', () => {
  it('defers indexing until search opens and reuses the index until the document changes', () => {
    const open = ref(false)
    const title = ref('Overview')
    const readDocument = vi.fn(
      () =>
        ({
          'x-scalar-navigation': {
            children: [{ type: 'text', id: 'overview', title: title.value }],
          },
        }) as unknown as AsyncApiDocument,
    )
    const { results } = useSearchIndex(readDocument, undefined, undefined, open)

    expect(results.value).toEqual([])
    expect(readDocument).not.toHaveBeenCalled()

    open.value = true
    expect(results.value[0]?.item.title).toBe(title.value)
    expect(readDocument).toHaveBeenCalledTimes(1)

    open.value = false
    expect(results.value).toEqual([])
    open.value = true
    expect(results.value[0]?.item.title).toBe(title.value)
    expect(readDocument).toHaveBeenCalledTimes(1)

    open.value = false
    title.value = 'Updated overview'
    expect(results.value).toEqual([])
    expect(readDocument).toHaveBeenCalledTimes(1)

    open.value = true
    expect(results.value[0]?.item.title).toBe(title.value)
    expect(readDocument).toHaveBeenCalledTimes(2)
  })

  it('keeps queries typed while indexing and refreshes after edits', async () => {
    vi.useFakeTimers()
    const scope = effectScope()
    try {
      const open = ref(false)
      const properties = reactive<Record<string, SchemaObject>>({ orbitalMass: { type: 'string' } })
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Objects', version: '1.0.0' },
        'x-scalar-original-document-hash': '',
        paths: {
          '/objects': {
            get: {
              summary: 'List objects',
              responses: {
                '200': {
                  description: 'OK',
                  content: { 'application/json': { schema: { type: 'object', properties } } },
                },
              },
            },
          },
        },
      }
      document['x-scalar-navigation'] = createNavigation('test', document)
      const readDocument = vi.fn(() => document)
      const search = scope.run(() => useSearchIndex(readDocument, undefined, undefined, open, { chunkIndex: true }))!
      expect(readDocument).not.toHaveBeenCalled()

      open.value = true
      await nextTick()
      expect(search.pending.value).toBe(true)
      search.query.value = 'orbitalMass'
      expect(search.results.value).toStrictEqual([])
      await vi.runAllTimersAsync()
      expect(search.pending.value).toBe(false)
      expect(search.results.value.map(({ item }) => item.title)).toStrictEqual(['List objects'])

      open.value = false
      await nextTick()
      delete properties.orbitalMass
      properties.orbitalRadius = { type: 'string' }
      open.value = true
      search.query.value = 'orbitalRadius'
      await nextTick()
      await vi.runAllTimersAsync()
      expect(search.results.value.map(({ item }) => item.body)).toStrictEqual([['orbitalRadius']])
    } finally {
      scope.stop()
      vi.useRealTimers()
    }
  })

  it('restarts an unfinished build after an already indexed entry changes', async () => {
    vi.useFakeTimers()
    let time = 0
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => (time += 10))
    const scope = effectScope()
    try {
      const title = ref('Original title')
      const readTitle = vi.fn(() => title.value)
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Objects', version: '1.0.0' },
        'x-scalar-original-document-hash': '',
        'x-scalar-navigation': {
          type: 'document',
          id: 'objects',
          name: 'objects',
          title: 'Objects',
          children: [
            {
              type: 'text',
              id: 'overview',
              get title() {
                return readTitle()
              },
            },
            { type: 'text', id: 'details', title: 'Details' },
          ],
        },
      }
      const search = scope.run(() => useSearchIndex(document, undefined, undefined, true, { chunkIndex: true }))!

      await vi.advanceTimersByTimeAsync(0)
      expect(readTitle).toHaveBeenCalledTimes(1)
      expect(search.pending.value).toBe(true)
      expect(search.results.value).toStrictEqual([])

      title.value = 'Updated title'
      await nextTick()
      await vi.runAllTimersAsync()

      expect(search.pending.value).toBe(false)
      expect(search.results.value.map(({ item }) => item.title)).toStrictEqual(['Updated title', 'Details'])
    } finally {
      scope.stop()
      clock.mockRestore()
      vi.useRealTimers()
    }
  })

  it('cancels the queued build when search closes', async () => {
    vi.useFakeTimers()
    const scope = effectScope()
    try {
      const open = ref(true)
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Objects', version: '1.0.0' },
        'x-scalar-original-document-hash': '',
        get 'x-scalar-navigation'(): never {
          throw new Error('A closed dialog must not walk navigation')
        },
      }
      const search = scope.run(() => useSearchIndex(document, undefined, undefined, open, { chunkIndex: true }))!
      open.value = false
      await nextTick()
      await vi.runAllTimersAsync()
      expect(search.pending.value).toBe(false)
      expect(search.results.value).toStrictEqual([])
    } finally {
      scope.stop()
      vi.useRealTimers()
    }
  })

  it('finds fields reached through a shared schema after an in-place edit', () => {
    const properties = reactive<Record<string, SchemaObject>>({ catalogOrbit: { type: 'string' } })
    const shared = { type: 'object', properties } satisfies SchemaObject
    const schema = (field: string): SchemaObject => ({
      type: 'object',
      properties: { [field]: shared },
    })
    const document: OpenApiDocument = {
      openapi: '3.1.0',
      info: { title: 'Objects', version: '1.0.0' },
      'x-scalar-original-document-hash': '',
      paths: {
        '/first': {
          get: {
            summary: 'First list',
            responses: {
              '200': {
                description: 'OK',
                content: { 'application/json': { schema: schema('first') } },
              },
            },
          },
        },
        '/second': {
          get: {
            summary: 'Second list',
            responses: {
              '200': {
                description: 'OK',
                content: { 'application/json': { schema: schema('second') } },
              },
            },
          },
        },
      },
    }
    document['x-scalar-navigation'] = createNavigation('test', document)
    const { query, results } = useSearchIndex(document)
    query.value = 'catalogOrbit'
    expect(results.value.map(({ item }) => item.title).sort()).toStrictEqual(['First list', 'Second list'])

    delete properties.catalogOrbit
    properties.merchantAddress = { type: 'string' }
    expect(results.value).toStrictEqual([])
    query.value = 'merchantAddress'
    expect(results.value.map(({ item }) => item.title).sort()).toStrictEqual(['First list', 'Second list'])
  })

  it('initializes with empty search state and watches for items changes', () => {
    const { query, results } = useSearchIndex({
      'x-scalar-navigation': {
        children: [
          {
            type: 'operation',
            id: 'scalar-test/test-operation',
            title: 'Test Operation',
            method: 'get',
            path: '/test',
          },
        ],
      },
    } as any)

    // Initial state should be empty
    expect(query.value).toBe('')
    expect(results.value).toMatchObject([
      {
        item: {
          id: 'scalar-test/test-operation',
          method: 'get',
          path: '/test',
          title: 'Test Operation',
          type: 'operation',
        },
      },
    ])
  })
  it('reindexes AsyncAPI payload and header fields after in-place edits', () => {
    const payloadProperties = reactive<Record<string, { type: 'string'; description: string }>>({
      orbitalMass: { type: 'string', description: 'Original mass' },
    })
    const headerProperties = reactive<Record<string, { type: 'string'; description: string }>>({})
    const document = reactive({
      asyncapi: '3.1.0',
      info: { title: 'Events', version: '1.0' },
      channels: {
        events: {
          address: 'events',
          messages: {
            changed: {
              title: 'Changed',
              payload: { type: 'object', properties: payloadProperties },
              headers: { type: 'object', properties: headerProperties },
            },
          },
        },
      },
    }) as unknown as AsyncApiDocument
    document['x-scalar-navigation'] = traverseAsyncApiDocument('events', document)
    const { query, results } = useSearchIndex(document)
    query.value = 'beaconIdentifier'
    expect(results.value.map((result) => result.item.title)).toStrictEqual([])
    payloadProperties.beaconIdentifier = { type: 'string', description: 'New beacon field' }
    expect(results.value.map((result) => result.item.body)).toStrictEqual([['orbitalMass', 'beaconIdentifier']])
    delete payloadProperties.orbitalMass
    headerProperties.traceKey = { type: 'string', description: 'New trace header' }
    query.value = 'traceKey'
    expect(results.value.map((result) => result.item.body)).toStrictEqual([['beaconIdentifier', 'traceKey']])
    expect(results.value.map((result) => result.item.bodyDescriptions)).toStrictEqual([
      ['New beacon field', 'New trace header'],
    ])
  })
})
