import type { AuthenticationConfiguration } from '@scalar/types/api-reference'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import {
  getPathItemOperation,
  getPathItemServerTarget,
} from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { getExampleFromBody, getServerSelectionKeys } from '@scalar/workspace-store/request-example'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import { initializeWorkspaceEventHandlers } from './workspace-events'

describe('workspace-events', () => {
  it('resets after flushing queued typing without reverting other request data', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'api',
      document: {
        openapi: '3.1.0',
        info: { title: 'Reset', version: '1' },
        paths: {
          '/items': {
            post: {
              requestBody: { content: { 'application/json': { example: { name: 'original' } } } },
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      },
    })
    const eventBus = createWorkspaceEventBus()
    const stop = initializeWorkspaceEventHandlers({ eventBus, store: ref(store), hooks: {} })
    const meta = { path: '/items', method: 'post', exampleKey: 'default' } as const
    eventBus.emit(
      'operation:update:requestBody:value',
      { meta, contentType: 'application/json', payload: 'changed' },
      { debounceKey: 'body' },
    )
    eventBus.flushDebouncedEmits?.()
    eventBus.emit('operation:reset:requestBody', { documentName: 'api', meta, contentType: 'application/json' })
    await vi.waitFor(() => {
      const document = store.workspace.documents.api
      if (!isOpenApiDocument(document)) {
        throw new Error('Missing document')
      }
      const body = getResolvedRef(getResolvedRef(getPathItemOperation(document.paths?.['/items'], 'post'))?.requestBody)
      // A concrete example is created by reset, so this cannot pass on the initial media example.
      expect(getResolvedRef(body?.content['application/json']?.examples?.default)?.value).toStrictEqual({
        name: 'original',
      })
      expect(getExampleFromBody(body!, 'application/json', 'default')?.value).toStrictEqual({ name: 'original' })
    })
    stop()
  })

  it.each([false, true])('persists API key name edits with configuration enabled: %s', async (configured) => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'api',
      document: {
        openapi: '3.1.0',
        info: { title: 'Keys', version: '1.0.0' },
        paths: {},
        components: { securitySchemes: { key: { type: 'apiKey', in: 'header', name: 'X-Key' } } },
      },
    })
    const configuredSchemes = ref<AuthenticationConfiguration['securitySchemes']>(
      configured ? { key: { type: 'apiKey', in: 'header', name: 'X-Configured' } } : {},
    )
    const eventBus = createWorkspaceEventBus()
    const stop = initializeWorkspaceEventHandlers({
      eventBus,
      store: ref(store),
      hooks: {},
      getConfiguredSecuritySchemes: () => configuredSchemes.value,
    })
    store.auth.setAuthSecrets('api', 'key', { type: 'apiKey', 'x-scalar-secret-token': 'secret' })
    eventBus.emit('auth:update:security-scheme', { name: 'key', payload: { type: 'apiKey', name: '' } })
    await flushPromises()
    await store.saveDocument('api')
    const exported = JSON.parse(store.exportDocument('api', 'json') ?? '{}')
    expect(exported.components.securitySchemes.key.name).toBe(configured ? 'X-Key' : '')
    // Document-backed edits leave the secrets untouched; configured edits store the override.
    expect(store.auth.getAuthSecrets('api', 'key')).toStrictEqual({
      type: 'apiKey',
      ...(configured ? { name: '' } : {}),
      'x-scalar-secret-token': 'secret',
    })

    // Event handlers must read current configuration rather than capture initial defaults.
    configuredSchemes.value = { key: { type: 'apiKey', in: 'header', name: 'X-New-Default' } }
    eventBus.emit('auth:update:security-scheme', { name: 'key', payload: { type: 'apiKey', name: 'X-New-Default' } })
    await flushPromises()
    expect(store.auth.getAuthSecrets('api', 'key')).toStrictEqual({
      type: 'apiKey',
      name: undefined,
      'x-scalar-secret-token': 'secret',
    })
    stop()
  })

  it.each([
    { inPlace: false, matchingServer: false },
    { inPlace: true, matchingServer: false },
    { inPlace: false, matchingServer: true },
  ])(
    'validates the selection key in a redirected scope (in-place: $inPlace, matches: $matchingServer)',
    async ({ inPlace, matchingServer }) => {
      const url = 'https://{region}.example.test'
      const servers = [
        { name: 'US', url, variables: { region: { default: 'us' } } },
        { name: 'EU', url, variables: { region: { default: 'eu' } } },
      ]
      const store = createWorkspaceStore()
      await store.addDocument({
        name: 'api',
        document: {
          openapi: '3.2.0',
          info: { title: 'Regional orders', version: '1' },
          servers,
          paths: {
            '/orders': {
              servers: matchingServer ? servers : [{ name: 'APAC', url, variables: { region: { default: 'apac' } } }],
              get: { responses: { '200': { description: 'OK' } } },
            },
          },
        },
      })
      const eventBus = createWorkspaceEventBus()
      const stop = initializeWorkspaceEventHandlers({
        eventBus,
        store: ref(store),
        hooks: {
          'server:update:selected': {
            onBeforeExecute: (payload) => {
              const meta = { type: 'path', path: '/orders' } as const
              if (inPlace) {
                payload.meta = meta
                return
              }
              return { ...payload, meta }
            },
          },
        },
      })
      try {
        const key = getServerSelectionKeys(servers)[1]
        eventBus.emit('server:update:selected', {
          url,
          key,
          meta: { type: 'document' },
        })
        await flushPromises()

        const document = store.workspace.documents.api
        const pathItem = isOpenApiDocument(document) ? getPathItemServerTarget(document.paths?.['/orders']) : undefined
        expect(pathItem?.['x-scalar-selected-server']).toBe(matchingServer ? key : url)
      } finally {
        stop()
      }
    },
  )

  it('hands subscriptions over without applying a workspace mutation twice', async () => {
    const store = createWorkspaceStore()
    const eventBus = createWorkspaceEventBus()
    const changed = vi.fn()
    const options = {
      eventBus,
      store: ref(store),
      hooks: { 'workspace:update:selected-client': { onAfterExecute: changed } },
    }
    const stop = initializeWorkspaceEventHandlers(options)

    eventBus.emit('workspace:update:selected-client', 'python/requests')
    await flushPromises()
    expect(store.workspace['x-scalar-default-client']).toBe('python/requests')
    expect(changed).toHaveBeenCalledTimes(1)

    stop()
    stop()
    eventBus.emit('workspace:update:selected-client', 'shell/curl')
    await flushPromises()
    expect(store.workspace['x-scalar-default-client']).toBe('python/requests')
    expect(changed).toHaveBeenCalledTimes(1)

    const stopModal = initializeWorkspaceEventHandlers(options)
    eventBus.emit('workspace:update:selected-client', 'shell/curl')
    await flushPromises()
    expect(store.workspace['x-scalar-default-client']).toBe('shell/curl')
    expect(changed).toHaveBeenCalledTimes(2)
    stopModal()
  })
})
