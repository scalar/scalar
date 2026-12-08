import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, shallowRef } from 'vue'

import type { ApiClientModal } from './helpers/create-api-client-modal'
import { useLazyApiClient } from './use-lazy-api-client'

const scopes: ReturnType<typeof effectScope>[] = []
afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.stop())
  vi.restoreAllMocks()
})

/** The optional hook around the delayed opening, as the composable declares it. */
type Present = NonNullable<Parameters<typeof useLazyApiClient>[0]['present']>

const setup = ({ present }: { present?: Present } = {}) => {
  const eventBus = createWorkspaceEventBus()
  const opened = vi.fn()
  const unmount = vi.fn()
  const client = { app: { unmount } } as unknown as ApiClientModal
  const createClient = vi.fn(() => {
    eventBus.on('ui:open:client-modal', opened)
    return client
  })
  let resolve!: (factory: () => ApiClientModal | null) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<() => ApiClientModal | null>((accept, fail) => {
    resolve = accept
    reject = fail
  })
  const deferred = { promise, resolve, reject }
  const load = vi.fn(() => deferred.promise)
  const scope = effectScope()
  scopes.push(scope)
  const status = shallowRef<'idle' | 'loading' | 'error'>('idle')
  const result = scope.run(() => useLazyApiClient({ eventBus, load, status, present }))!
  return { eventBus, opened, unmount, client, createClient, deferred, load, scope, result, status }
}

describe('use-lazy-api-client', () => {
  it('does not download or mount the client until an open request', async () => {
    const { load, createClient, result } = setup()
    await flushPromises()
    expect(load).not.toHaveBeenCalled()
    expect(createClient).not.toHaveBeenCalled()
    expect(result.value).toBeNull()
  })

  it.each([
    undefined,
    { id: 'pet', exampleName: 'success', requestBodyCompositionSelection: { '/oneOf': 1 } },
    { method: 'get' as const, path: '/pets', exampleName: 'success' },
  ])('delivers the first open payload after the modal subscribes: %j', async (payload) => {
    const { eventBus, opened, deferred, createClient, result, client } = setup()
    eventBus.emit('ui:open:client-modal', payload)
    expect(opened).not.toHaveBeenCalled()
    deferred.resolve(createClient)
    await flushPromises()
    expect(result.value).toBe(client)
    expect(opened).toHaveBeenCalledExactlyOnceWith(payload)
  })

  it('loads once and opens the latest operation when clicked repeatedly during loading', async () => {
    const { eventBus, opened, deferred, createClient, load } = setup()
    eventBus.emit('ui:open:client-modal', { id: 'first' })
    eventBus.emit('ui:open:client-modal', { id: 'second' })
    deferred.resolve(createClient)
    await flushPromises()
    expect(load).toHaveBeenCalledOnce()
    expect(createClient).toHaveBeenCalledOnce()
    expect(opened).toHaveBeenCalledExactlyOnceWith({ id: 'second' })
    eventBus.emit('ui:open:client-modal', { id: 'third' })
    expect(opened).toHaveBeenLastCalledWith({ id: 'third' })
    expect(opened).toHaveBeenCalledTimes(2)
    expect(load).toHaveBeenCalledOnce()
  })

  it('loads independently for reference and agent event buses', async () => {
    const reference = setup()
    const agent = setup()
    agent.eventBus.emit('ui:open:client-modal', { id: 'agent-request' })
    agent.deferred.resolve(agent.createClient)
    await flushPromises()
    expect(agent.opened).toHaveBeenCalledExactlyOnceWith({ id: 'agent-request' })
    expect(reference.load).not.toHaveBeenCalled()

    reference.eventBus.emit('ui:open:client-modal', { id: 'reference-request' })
    reference.deferred.resolve(reference.createClient)
    await flushPromises()
    expect(reference.opened).toHaveBeenCalledExactlyOnceWith({ id: 'reference-request' })
    expect(agent.opened).toHaveBeenCalledOnce()
  })

  it('cancels a pending open on close and allows another open later', async () => {
    const { eventBus, opened, deferred, createClient } = setup()
    eventBus.emit('ui:open:client-modal')
    eventBus.emit('ui:close:client-modal')
    deferred.resolve(createClient)
    await flushPromises()
    expect(createClient).not.toHaveBeenCalled()
    expect(opened).not.toHaveBeenCalled()
    eventBus.emit('ui:open:client-modal', { id: 'retry' })
    await flushPromises()
    expect(opened).toHaveBeenCalledExactlyOnceWith({ id: 'retry' })
  })

  it('does not mount after disposal or react to later open requests', async () => {
    const { eventBus, deferred, createClient, scope, load } = setup()
    eventBus.emit('ui:open:client-modal')
    scope.stop()
    deferred.resolve(createClient)
    await flushPromises()
    eventBus.emit('ui:open:client-modal')
    expect(createClient).not.toHaveBeenCalled()
    expect(load).toHaveBeenCalledOnce()
  })

  it('unmounts an initialized client when its owner is disposed', async () => {
    const { eventBus, deferred, createClient, scope, unmount } = setup()
    eventBus.emit('ui:open:client-modal')
    deferred.resolve(createClient)
    await flushPromises()
    scope.stop()
    expect(unmount).toHaveBeenCalledOnce()
  })

  it('reports a failed download and retries on the next open request', async () => {
    const { eventBus, deferred, createClient, load, opened } = setup()
    const error = new Error('Offline')
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    eventBus.emit('ui:open:client-modal')
    deferred.reject(error)
    await flushPromises()
    expect(log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('Could not load'), error)
    expect(createClient).not.toHaveBeenCalled()
    load.mockResolvedValueOnce(createClient)
    eventBus.emit('ui:open:client-modal', { id: 'retry' })
    await flushPromises()
    expect(opened).toHaveBeenCalledExactlyOnceWith({ id: 'retry' })
  })

  it('exposes loading and error states, then clears the error on retry', async () => {
    const { eventBus, deferred, load, createClient, status } = setup()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(status.value).toBe('idle')
    eventBus.emit('ui:open:client-modal')
    expect(status.value).toBe('loading')
    deferred.reject(new Error('Offline'))
    await flushPromises()
    expect(status.value).toBe('error')
    load.mockResolvedValueOnce(createClient)
    eventBus.emit('ui:open:client-modal')
    expect(status.value).toBe('loading')
    await flushPromises()
    expect(status.value).toBe('idle')
  })

  it('hides loading feedback on close and suppresses errors after cancellation', async () => {
    const { eventBus, deferred, status } = setup()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    eventBus.emit('ui:open:client-modal')
    eventBus.emit('ui:close:client-modal')
    expect(status.value).toBe('idle')
    deferred.reject(new Error('Offline'))
    await flushPromises()
    expect(status.value).toBe('idle')
  })

  it('creates the client without an active effect scope or Vue warnings', async () => {
    const eventBus = createWorkspaceEventBus()
    const client = { app: { unmount: vi.fn() } } as unknown as ApiClientModal
    const warn = vi.spyOn(console, 'warn')
    const opened = vi.fn()
    const result = useLazyApiClient({
      eventBus,
      load: () =>
        Promise.resolve(() => {
          eventBus.on('ui:open:client-modal', opened)
          return client
        }),
    })
    eventBus.emit('ui:open:client-modal', { id: 'outside-scope' })
    await flushPromises()
    expect(result.value).toBe(client)
    expect(opened).toHaveBeenCalledExactlyOnceWith({ id: 'outside-scope' })
    expect(warn).not.toHaveBeenCalled()
  })

  it('allows a retry when the mount element was unavailable', async () => {
    const { eventBus, deferred, createClient, load, opened } = setup()
    eventBus.emit('ui:open:client-modal')
    deferred.resolve(() => null)
    await flushPromises()
    load.mockResolvedValueOnce(createClient)
    eventBus.emit('ui:open:client-modal')
    await flushPromises()
    expect(opened).toHaveBeenCalledExactlyOnceWith(undefined)
  })

  it.each([
    undefined,
    { id: 'pet', exampleName: 'success', requestBodyCompositionSelection: { '/oneOf': 1 } },
    { method: 'get' as const, path: '/pets', exampleName: 'success' },
  ])('hands the delayed opening to present instead of replaying it: %j', async (payload) => {
    const present = vi.fn<Present>()
    const { eventBus, opened, deferred, createClient, result, client } = setup({ present })
    eventBus.emit('ui:open:client-modal', payload)
    // The request only starts the download, and there is nothing to open yet.
    expect(present).not.toHaveBeenCalled()
    deferred.resolve(createClient)
    await flushPromises()

    expect(result.value).toBe(client)
    expect(present).toHaveBeenCalledExactlyOnceWith(expect.any(Function), payload)
    const [open, presented] = present.mock.calls[0]!
    // The API reference recognizes its own request by identity when it is handed back, so a copy would not do.
    expect(presented).toBe(payload)
    // The caller decides when the client opens, for example inside a view transition that starts later.
    expect(opened).not.toHaveBeenCalled()

    open()
    await flushPromises()
    expect(opened).toHaveBeenCalledExactlyOnceWith(payload)
    // A presentation can only replay its request once.
    open()
    expect(opened).toHaveBeenCalledOnce()
    expect(createClient).toHaveBeenCalledOnce()
    expect(present).toHaveBeenCalledOnce()
  })

  it.each(['a newer open', 'close', 'disposal'] as const)('cancels the deferred opening after %s', async (event) => {
    const present = vi.fn<Present>()
    const { eventBus, opened, deferred, createClient, scope } = setup({ present })
    eventBus.emit('ui:open:client-modal', { id: 'original' })
    deferred.resolve(createClient)
    await flushPromises()

    const [open] = present.mock.calls[0]!
    const newer = { id: 'newer' }
    if (event === 'a newer open') {
      eventBus.emit('ui:open:client-modal', newer)
    } else if (event === 'close') {
      eventBus.emit('ui:close:client-modal')
    } else {
      scope.stop()
    }

    open()
    expect(opened.mock.calls).toStrictEqual(event === 'a newer open' ? [[newer]] : [])
  })

  it('reaches the mounted client when present opens right away', async () => {
    // A caller with nothing to animate opens at once, so the client has to be listening by then.
    const present = vi.fn<Present>((open) => open())
    const { eventBus, opened, deferred, createClient } = setup({ present })
    eventBus.emit('ui:open:client-modal', { id: 'pet' })
    deferred.resolve(createClient)
    await flushPromises()

    expect(present).toHaveBeenCalledOnce()
    expect(opened).toHaveBeenCalledExactlyOnceWith({ id: 'pet' })
  })

  it('stops reporting the download once the opening is handed to present', async () => {
    const present = vi.fn<Present>()
    const { eventBus, deferred, createClient, status } = setup({ present })
    eventBus.emit('ui:open:client-modal', { id: 'pet' })
    expect(status.value).toBe('loading')
    deferred.resolve(createClient)
    await flushPromises()

    // The download is over, even though the caller has yet to open the client.
    expect(present).toHaveBeenCalledOnce()
    expect(status.value).toBe('idle')

    // Opening the client later is not another download, so nothing may announce one.
    const [open] = present.mock.calls[0]!
    open()
    expect(status.value).toBe('idle')
  })

  it('calls present for the delayed opening only, and leaves later requests to the client', async () => {
    const present = vi.fn<Present>((open) => open())
    const { eventBus, opened, deferred, createClient } = setup({ present })
    eventBus.emit('ui:open:client-modal', { id: 'first' })
    deferred.resolve(createClient)
    await flushPromises()

    // A mounted client opens by itself, and whoever asks can animate that from the click.
    eventBus.emit('ui:open:client-modal', { id: 'second' })
    await flushPromises()
    expect(opened).toHaveBeenCalledTimes(2)
    expect(opened).toHaveBeenLastCalledWith({ id: 'second' })
    expect(present).toHaveBeenCalledOnce()
  })

  it('gives present the latest request when clicked repeatedly during loading', async () => {
    const present = vi.fn<Present>()
    const { eventBus, opened, deferred, createClient } = setup({ present })
    const second = { id: 'second' }
    eventBus.emit('ui:open:client-modal', { id: 'first' })
    eventBus.emit('ui:open:client-modal', second)
    deferred.resolve(createClient)
    await flushPromises()

    expect(present).toHaveBeenCalledExactlyOnceWith(expect.any(Function), second)
    const [open, presented] = present.mock.calls[0]!
    expect(presented).toBe(second)
    open()
    expect(opened).toHaveBeenCalledExactlyOnceWith(second)
  })

  it('does not call present for a request that was closed while loading', async () => {
    const present = vi.fn<Present>()
    const { eventBus, opened, deferred, createClient } = setup({ present })
    eventBus.emit('ui:open:client-modal', { id: 'closed' })
    eventBus.emit('ui:close:client-modal')
    deferred.resolve(createClient)
    await flushPromises()
    expect(present).not.toHaveBeenCalled()
    expect(opened).not.toHaveBeenCalled()

    // The next request is one of its own, and the only one that is presented.
    const retry = { id: 'retry' }
    eventBus.emit('ui:open:client-modal', retry)
    await flushPromises()
    expect(present).toHaveBeenCalledExactlyOnceWith(expect.any(Function), retry)
  })

  it('gives present the request that was made again after closing during the same download', async () => {
    const present = vi.fn<Present>()
    const { eventBus, deferred, createClient } = setup({ present })
    const reopened = { id: 'reopened' }
    eventBus.emit('ui:open:client-modal', { id: 'closed' })
    eventBus.emit('ui:close:client-modal')
    eventBus.emit('ui:open:client-modal', reopened)
    deferred.resolve(createClient)
    await flushPromises()
    expect(present).toHaveBeenCalledExactlyOnceWith(expect.any(Function), reopened)
  })

  it('does not call present when the download fails', async () => {
    const present = vi.fn<Present>()
    const { eventBus, opened, deferred, createClient, load } = setup({ present })
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    eventBus.emit('ui:open:client-modal', { id: 'lost' })
    deferred.reject(new Error('Offline'))
    await flushPromises()
    expect(present).not.toHaveBeenCalled()
    expect(opened).not.toHaveBeenCalled()

    // The request that failed is gone: only the retry is presented.
    const retry = { id: 'retry' }
    load.mockResolvedValueOnce(createClient)
    eventBus.emit('ui:open:client-modal', retry)
    await flushPromises()
    expect(present).toHaveBeenCalledExactlyOnceWith(expect.any(Function), retry)
  })

  it('does not call present when the mount element was unavailable', async () => {
    const present = vi.fn<Present>()
    const { eventBus, deferred, createClient, load } = setup({ present })
    eventBus.emit('ui:open:client-modal', { id: 'early' })
    deferred.resolve(() => null)
    await flushPromises()
    // Without a client there is nothing that the caller could open.
    expect(present).not.toHaveBeenCalled()

    const retry = { id: 'retry' }
    load.mockResolvedValueOnce(createClient)
    eventBus.emit('ui:open:client-modal', retry)
    await flushPromises()
    expect(present).toHaveBeenCalledExactlyOnceWith(expect.any(Function), retry)
  })

  it('does not call present after disposal', async () => {
    const present = vi.fn<Present>()
    const { eventBus, deferred, createClient, scope } = setup({ present })
    eventBus.emit('ui:open:client-modal', { id: 'pet' })
    scope.stop()
    deferred.resolve(createClient)
    await flushPromises()
    expect(present).not.toHaveBeenCalled()
  })
})
