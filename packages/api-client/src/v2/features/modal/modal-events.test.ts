import { useModal } from '@scalar/components/modal'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed, nextTick, ref } from 'vue'

import 'fake-indexeddb/auto'

import { createMockEventBus } from '@/v2/helpers/test-utils'

import { useModalSidebar } from './hooks/use-modal-sidebar'
import { initializeModalEvents } from './modal-events'

/**
 * Creates a test document with sensible defaults.
 */
const getDocument = (overrides: Partial<OpenApiDocument> = {}): OpenApiDocument => ({
  openapi: '3.0.0',
  info: { title: 'Test API', version: '1.0.0' },
  paths: {},
  'x-scalar-original-document-hash': 'test-hash',
  ...overrides,
})

/**
 * Helper to wait for async operations and Vue updates.
 */
const waitForUpdates = async () => {
  await nextTick()
  await flushPromises()
}

/**
 * Wires the modal events up to a real sidebar and returns the pieces the tests assert on.
 *
 * The mock event bus records the handlers that are registered, so a test can call them the same way
 * the workspace event bus would when the event is emitted.
 */
const createTestSetup = async ({ dismiss }: { dismiss?: (close: () => void) => void } = {}) => {
  /** Stands for `open()` of the modal, which counts its opens here instead of on the event bus */
  const openRequests = ref(0)
  const store = createWorkspaceStore()

  await store.addDocument({
    name: 'test-doc',
    document: getDocument({
      paths: {
        '/pets': { post: { operationId: 'createPet' } },
        '/users': { post: { operationId: 'createUser' } },
      },
      webhooks: {
        newPet: { post: { operationId: 'newPetWebhook' } },
      },
    }),
  })

  store.update('x-scalar-active-document', 'test-doc')

  const path = ref<string | undefined>(undefined)
  const method = ref<string | undefined>(undefined)
  const exampleName = ref<string | undefined>(undefined)
  const isWebhook = ref(false)

  const route = vi.fn((payload: { path?: string; method?: string; example?: string; isWebhook?: boolean }) => {
    path.value = payload.path
    method.value = payload.method
    exampleName.value = payload.example
    isWebhook.value = payload.isWebhook ?? false
  })

  const sidebarState = useModalSidebar({
    workspaceStore: store,
    documentSlug: computed(() => 'test-doc'),
    path: computed(() => path.value),
    method: computed(() => method.value),
    exampleName: computed(() => exampleName.value),
    isWebhook: computed(() => isWebhook.value),
    route,
  })

  const handlers: Record<string, (payload?: unknown) => void> = {}
  const eventBus = createMockEventBus()
  vi.mocked(eventBus.on).mockImplementation((event, handler) => {
    handlers[event] = handler as (payload?: unknown) => void
    return vi.fn()
  })

  const requestBodyCompositionSelection = ref<Record<string, number>>({})
  const modalState = useModal()

  initializeModalEvents({
    eventBus,
    isSidebarOpen: ref(false),
    requestBodyCompositionSelection,
    sidebarState,
    modalState,
    store,
    dismiss,
    openRequests,
  })

  const getEntryId = (location: { path?: string; method?: string; isWebhook?: boolean }) =>
    sidebarState.getEntryByLocation({ document: 'test-doc', method: 'post', ...location })?.id ?? ''

  const openClientModal = async (payload: Record<string, unknown>) => {
    handlers['ui:open:client-modal']?.(payload)
    await waitForUpdates()
  }

  return { getEntryId, handlers, modalState, openClientModal, openRequests, requestBodyCompositionSelection, route }
}

describe('modal-events', () => {
  it('selects a newly created example after rebuilding the sidebar', async () => {
    const { getEntryId, handlers, openClientModal, requestBodyCompositionSelection, route } = await createTestSetup()
    await openClientModal({
      id: getEntryId({ path: '/pets' }),
      requestBodyCompositionSelection: { 'requestBody.oneOf': 1 },
    })

    handlers['operation:create:draft-example']?.({
      documentName: 'test-doc',
      meta: { path: '/pets', method: 'post' },
      exampleName: 'Generated from schema',
    })
    await waitForUpdates()

    expect(route).toHaveBeenLastCalledWith({
      documentSlug: 'test-doc',
      path: '/pets',
      method: 'post',
      example: 'Generated from schema',
    })
    expect(requestBodyCompositionSelection.value).toEqual({ 'requestBody.oneOf': 1 })
  })

  it('keeps the request body composition selection when the operation is already open', async () => {
    const { getEntryId, openClientModal, requestBodyCompositionSelection, route } = await createTestSetup()
    const id = getEntryId({ path: '/pets' })

    await openClientModal({ id, requestBodyCompositionSelection: { 'requestBody.oneOf': 0 } })

    expect(route).toHaveBeenCalledTimes(1)
    expect(requestBodyCompositionSelection.value).toEqual({ 'requestBody.oneOf': 0 })

    await openClientModal({ id, requestBodyCompositionSelection: { 'requestBody.oneOf': 1 } })

    /**
     * Nothing was routed, so the operation still shows the body the user was working on and the
     * selection that produced it has to survive the second open.
     */
    expect(route).toHaveBeenCalledTimes(1)
    expect(requestBodyCompositionSelection.value).toEqual({ 'requestBody.oneOf': 0 })
  })

  it('keeps the request body composition selection when the webhook is already open', async () => {
    const { getEntryId, openClientModal, requestBodyCompositionSelection } = await createTestSetup()
    const id = getEntryId({ path: 'newPet', isWebhook: true })

    await openClientModal({ id, requestBodyCompositionSelection: { 'requestBody.oneOf': 0 } })
    await openClientModal({ id, requestBodyCompositionSelection: { 'requestBody.oneOf': 1 } })

    /**
     * Webhooks re-route with the same path, method and example instead of bailing out early, so the
     * body on screen does not change either.
     */
    expect(requestBodyCompositionSelection.value).toEqual({ 'requestBody.oneOf': 0 })
  })

  it('applies the request body composition selection when another operation is opened', async () => {
    const { getEntryId, openClientModal, requestBodyCompositionSelection } = await createTestSetup()

    await openClientModal({
      id: getEntryId({ path: '/pets' }),
      requestBodyCompositionSelection: { 'requestBody.oneOf': 0 },
    })
    await openClientModal({
      id: getEntryId({ path: '/users' }),
      requestBodyCompositionSelection: { 'requestBody.oneOf': 1 },
    })

    expect(requestBodyCompositionSelection.value).toEqual({ 'requestBody.oneOf': 1 })
  })

  it('applies the request body composition selection when the modal is closed in between', async () => {
    const { getEntryId, modalState, openClientModal, requestBodyCompositionSelection } = await createTestSetup()
    const id = getEntryId({ path: '/pets' })

    await openClientModal({ id, requestBodyCompositionSelection: { 'requestBody.oneOf': 0 } })

    modalState.hide()

    await openClientModal({ id, requestBodyCompositionSelection: { 'requestBody.oneOf': 1 } })

    expect(requestBodyCompositionSelection.value).toEqual({ 'requestBody.oneOf': 1 })
  })

  describe('closing', () => {
    it('closes at once without a hook', async () => {
      const { getEntryId, handlers, modalState, openClientModal } = await createTestSetup()
      await openClientModal({ id: getEntryId({ path: '/pets' }) })

      handlers['ui:close:client-modal']?.()

      expect(modalState.open).toBe(false)
    })

    it('hands the close to the hook, and stays open until the hook uses it', async () => {
      const dismiss = vi.fn()
      const { getEntryId, handlers, modalState, openClientModal } = await createTestSetup({ dismiss })
      await openClientModal({ id: getEntryId({ path: '/pets' }) })

      handlers['ui:close:client-modal']?.()

      expect(dismiss).toHaveBeenCalledOnce()
      expect(modalState.open).toBe(true)

      dismiss.mock.calls[0]?.[0]()

      expect(modalState.open).toBe(false)
    })

    it('does not ask the hook to close a modal that is closed already', async () => {
      const dismiss = vi.fn()
      const { handlers, modalState } = await createTestSetup({ dismiss })

      handlers['ui:close:client-modal']?.()

      expect(dismiss).not.toHaveBeenCalled()
      expect(modalState.open).toBe(false)
    })

    it('asks the hook once while it holds a close', async () => {
      const dismiss = vi.fn()
      const { getEntryId, handlers, modalState, openClientModal } = await createTestSetup({ dismiss })
      await openClientModal({ id: getEntryId({ path: '/pets' }) })

      handlers['ui:close:client-modal']?.()
      handlers['ui:close:client-modal']?.()

      expect(dismiss).toHaveBeenCalledOnce()

      dismiss.mock.calls[0]?.[0]()
      await openClientModal({ id: getEntryId({ path: '/pets' }) })
      handlers['ui:close:client-modal']?.()

      // Once the close is used, the next request is a close of its own
      expect(dismiss).toHaveBeenCalledTimes(2)
      expect(modalState.open).toBe(true)
    })

    it('keeps the modal open when it is opened again before the hook closes it', async () => {
      const dismiss = vi.fn()
      const { getEntryId, handlers, modalState, openClientModal } = await createTestSetup({ dismiss })
      await openClientModal({ id: getEntryId({ path: '/pets' }) })

      handlers['ui:close:client-modal']?.()
      await openClientModal({ id: getEntryId({ path: '/users' }) })
      dismiss.mock.calls[0]?.[0]()

      expect(modalState.open).toBe(true)
    })

    it('closes once, however often the close is used', async () => {
      const dismiss = vi.fn()
      const { getEntryId, handlers, modalState, openClientModal } = await createTestSetup({ dismiss })
      await openClientModal({ id: getEntryId({ path: '/pets' }) })

      handlers['ui:close:client-modal']?.()
      const close = dismiss.mock.calls[0]?.[0]
      close()
      modalState.show()
      close()

      expect(modalState.open).toBe(true)
    })

    it('closes the modal when the hook throws', async () => {
      const error = new Error('The hook failed')
      const dismiss = vi.fn(() => {
        throw error
      })
      const { getEntryId, handlers, modalState, openClientModal } = await createTestSetup({ dismiss })
      await openClientModal({ id: getEntryId({ path: '/pets' }) })

      expect(() => handlers['ui:close:client-modal']?.()).toThrow(error)
      expect(modalState.open).toBe(false)
    })

    it('keeps holding the newer close when the hook uses one an open has called off', async () => {
      const dismiss = vi.fn()
      const { getEntryId, handlers, modalState, openClientModal } = await createTestSetup({ dismiss })
      await openClientModal({ id: getEntryId({ path: '/pets' }) })

      handlers['ui:close:client-modal']?.()
      await openClientModal({ id: getEntryId({ path: '/users' }) })
      handlers['ui:close:client-modal']?.()
      const calledOff = dismiss.mock.calls[0]?.[0]
      const held = dismiss.mock.calls[1]?.[0]
      calledOff()
      handlers['ui:close:client-modal']?.()

      // The hook still holds the second close, so the third request is part of it
      expect(dismiss).toHaveBeenCalledTimes(2)
      expect(modalState.open).toBe(true)

      held()

      expect(modalState.open).toBe(false)
    })

    it('lets go of a held close when the modal state closes the modal', async () => {
      const dismiss = vi.fn()
      const { getEntryId, handlers, modalState, openClientModal } = await createTestSetup({ dismiss })
      await openClientModal({ id: getEntryId({ path: '/pets' }) })
      handlers['ui:close:client-modal']?.()

      modalState.hide()
      modalState.show()
      handlers['ui:close:client-modal']?.()

      // The modal that opened again is asked about on its own, and the close from before leaves it open
      expect(dismiss).toHaveBeenCalledTimes(2)
      dismiss.mock.calls[0]?.[0]()
      expect(modalState.open).toBe(true)

      dismiss.mock.calls[1]?.[0]()
      expect(modalState.open).toBe(false)
    })

    it('keeps the modal open when open() opens it again before the hook closes it', async () => {
      const dismiss = vi.fn()
      const { getEntryId, handlers, modalState, openClientModal, openRequests } = await createTestSetup({ dismiss })
      await openClientModal({ id: getEntryId({ path: '/pets' }) })
      handlers['ui:close:client-modal']?.()

      // The modal is still open, so only the count tells this open apart
      openRequests.value += 1
      dismiss.mock.calls[0]?.[0]()

      expect(modalState.open).toBe(true)

      handlers['ui:close:client-modal']?.()

      expect(dismiss).toHaveBeenCalledTimes(2)
    })
  })
})
