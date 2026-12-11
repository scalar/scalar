import { EditorView } from '@scalar/use-codemirror'
import { DOCUMENT_ROOT_SYMBOL } from '@scalar/use-hooks/useDocumentRoot'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { App } from 'vue'
import { inject, nextTick, ref, toValue } from 'vue'

import 'fake-indexeddb/auto'

import { deepClone } from '@scalar/workspace-store/helpers/deep-clone'

import { loadLocale } from '@/v2/features/localization'
import Modal, { type ModalProps } from '@/v2/features/modal/Modal.vue'
import type { ApiClientOptions, ApiClientOptionsRef } from '@/v2/types/options'

import { createApiClientModal } from './create-api-client-modal'

enableAutoUnmount(afterEach)

/** Creates a minimal OpenAPI document for testing */
const createTestDocument = (overrides: Partial<OpenApiDocument> = {}): OpenApiDocument => ({
  openapi: '3.1.0',
  info: { title: 'Test API', version: '1.0.0' },
  'x-scalar-original-document-hash': 'test-hash',
  paths: {
    '/users': {
      get: { summary: 'Get users', operationId: 'getUsers' },
      post: { summary: 'Create user', operationId: 'createUser' },
    },
    '/pets': {
      get: { summary: 'Get pets', operationId: 'getPets' },
    },
  },
  ...overrides,
})

/** Creates an event bus with debug disabled to prevent pending setTimeout in tests */
const createTestEventBus = () => createWorkspaceEventBus({ debug: false })

/** Sets up a workspace store with a test document */
const setupWorkspaceStore = async () => {
  const store = createWorkspaceStore()
  await store.addDocument({
    name: 'test-doc',
    document: createTestDocument(),
  })
  store.update('x-scalar-active-document', 'test-doc')
  return store
}

describe('createApiClientModal', () => {
  let mountElement: HTMLElement
  /** Track Vue apps created in tests to ensure proper cleanup */
  const createdApps: App[] = []
  type MountedModalProps = Omit<ModalProps, 'options'> & {
    options: ApiClientOptionsRef
  }

  /** Accesses the root props passed to the modal app instance */
  const getModalProps = (app: App) => app._props as unknown as MountedModalProps

  beforeEach(() => {
    // Create a DOM element for mounting.
    mountElement = document.createElement('div')
    mountElement.id = 'test-modal-mount'
    document.body.appendChild(mountElement)
  })

  afterEach(() => {
    // Unmount any Vue apps created during tests to prevent pending async operations
    for (const app of createdApps) {
      try {
        app.unmount()
      } catch {
        // Ignore unmount errors - app may already be unmounted
      }
    }
    createdApps.length = 0

    // Clean up DOM
    document.body.innerHTML = ''
  })

  it('stops syncing proxy options after the modal unmounts', async () => {
    const workspaceStore = createWorkspaceStore()
    const options = ref<ApiClientOptions>({ proxyUrl: 'https://proxy.example.test/initial' })
    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore,
      eventBus: createTestEventBus(),
      options,
    })
    expect(workspaceStore.workspace['x-scalar-active-proxy']).toBe('https://proxy.example.test/initial')

    options.value = { proxyUrl: 'https://proxy.example.test/active' }
    await nextTick()
    expect(workspaceStore.workspace['x-scalar-active-proxy']).toBe('https://proxy.example.test/active')

    modal.app.unmount()
    options.value = { proxyUrl: 'https://proxy.example.test/after-unmount' }
    await nextTick()
    expect(workspaceStore.workspace['x-scalar-active-proxy']).toBe('https://proxy.example.test/active')
  })

  it('cleans up proxy syncing and plugins when an unmounted modal is discarded', async () => {
    const workspaceStore = createWorkspaceStore()
    const eventBus = createTestEventBus()
    const options = ref<ApiClientOptions>({ proxyUrl: 'https://proxy.example.test/initial' })
    const onEvent = vi.fn()
    const onDestroy = vi.fn()
    const modal = createApiClientModal({
      el: mountElement,
      mountOnInitialize: false,
      workspaceStore,
      eventBus,
      options,
      plugins: [{ on: onEvent, lifecycle: { onDestroy } }],
    })

    eventBus.emit('log:save-document', undefined)
    expect(onEvent).toHaveBeenCalledExactlyOnceWith({ event: 'log:save-document', payload: undefined })
    expect(workspaceStore.workspace['x-scalar-active-proxy']).toBe('https://proxy.example.test/initial')

    modal.app.unmount()
    modal.app.unmount()
    options.value = { proxyUrl: 'https://proxy.example.test/after-unmount' }
    eventBus.emit('log:save-document', undefined)
    await nextTick()

    expect(workspaceStore.workspace['x-scalar-active-proxy']).toBe('https://proxy.example.test/initial')
    expect(onEvent).toHaveBeenCalledTimes(1)
    expect(onDestroy).toHaveBeenCalledTimes(1)
  })

  it('updates localized labels and direction in the separately mounted modal app', async () => {
    await Promise.all([loadLocale('de'), loadLocale('ar')])
    const options = ref<ApiClientOptions>({
      localization: {
        locale: 'de',
      },
    })
    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore: createWorkspaceStore(),
      eventBus: createTestEventBus(),
      options,
    })
    createdApps.push(modal.app)
    expect(mountElement.textContent).toContain('Kein Dokument ausgewählt')
    expect(mountElement.querySelector('dialog')?.getAttribute('lang')).toBe('de')

    options.value = { localization: { locale: 'ar' } }
    await nextTick()
    expect(mountElement.textContent).toContain('لم يتم تحديد مستند')
    expect(mountElement.querySelector('dialog')?.getAttribute('dir')).toBe('rtl')

    modal.updateOptions({
      localization: {
        locale: 'en',
        translations: { apiClient: { modal: { noDocumentSelected: 'Choose a document' } } },
      },
    })
    await nextTick()
    expect(mountElement.textContent).toContain('Choose a document')
    expect(mountElement.querySelector('dialog')?.getAttribute('dir')).toBe('ltr')
  })

  it('provides the shadow root it is mounted in', () => {
    const shadowRoot = mountElement.attachShadow({ mode: 'open' })
    const el = document.createElement('div')
    shadowRoot.append(el)

    const modal = createApiClientModal({
      el,
      workspaceStore: createWorkspaceStore(),
      eventBus: createTestEventBus(),
    })
    createdApps.push(modal.app)

    expect(modal.app.runWithContext(() => inject(DOCUMENT_ROOT_SYMBOL))).toBe(shadowRoot)
  })

  it('announces closing with Escape on the event bus', async () => {
    const eventBus = createTestEventBus()
    const onClose = vi.fn()
    eventBus.on('ui:close:client-modal', onClose)
    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore: createWorkspaceStore(),
      eventBus,
    })
    createdApps.push(modal.app)
    modal.open()
    await nextTick()

    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    new DOMWrapper(mountElement).get('dialog').element.dispatchEvent(event)
    await nextTick()

    expect(onClose.mock.calls).toStrictEqual([[{ event }]])
    expect(onClose.mock.calls[0]?.[0].event).toBe(event)
    expect(modal.modalState.open).toBe(false)
  })

  it('leaves closing to the dismiss hook and tells it which request it closes on', async () => {
    const dismiss = vi.fn()
    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore: await setupWorkspaceStore(),
      eventBus: createTestEventBus(),
      dismiss,
    })
    createdApps.push(modal.app)
    modal.open({ path: '/users', method: 'post' })
    await nextTick()

    new DOMWrapper(mountElement)
      .get('dialog')
      .element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await nextTick()

    expect(dismiss).toHaveBeenCalledExactlyOnceWith(expect.any(Function), { method: 'post', path: '/users' })
    expect(modal.modalState.open).toBe(true)

    dismiss.mock.calls[0]?.[0]()

    expect(modal.modalState.open).toBe(false)
  })

  it('keeps the modal open when open() opens it again while the dismiss hook holds a close', async () => {
    const dismiss = vi.fn()
    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore: await setupWorkspaceStore(),
      eventBus: createTestEventBus(),
      dismiss,
    })
    createdApps.push(modal.app)
    modal.open({ path: '/users', method: 'post' })
    await nextTick()
    new DOMWrapper(mountElement)
      .get('dialog')
      .element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await nextTick()

    modal.open({ path: '/pets', method: 'get' })
    dismiss.mock.calls[0]?.[0]()

    expect(modal.modalState.open).toBe(true)
  })

  it('creates modal and mounts automatically when mountOnInitialize is true', async () => {
    const workspaceStore = await setupWorkspaceStore()

    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore,
      mountOnInitialize: true,
      eventBus: createTestEventBus(),
    })
    createdApps.push(modal.app)

    await nextTick()

    // The modal should be mounted immediately when mountOnInitialize is true.
    expect(modal.app).toBeDefined()
    expect(mountElement.innerHTML).not.toBe('')
  })

  it('creates modal without mounting when mountOnInitialize is false', async () => {
    const workspaceStore = await setupWorkspaceStore()

    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore,
      mountOnInitialize: false,
      eventBus: createTestEventBus(),
    })
    createdApps.push(modal.app)

    // When mountOnInitialize is false, the modal should be created but not mounted.
    expect(modal.app).toBeDefined()
    expect(modal.app._instance).toBeNull()
    expect(mountElement.innerHTML).toBe('')
  })

  it('opens modal and routes to specified operation', async () => {
    const workspaceStore = await setupWorkspaceStore()

    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore,
      mountOnInitialize: true,
      eventBus: createTestEventBus(),
    })
    createdApps.push(modal.app)

    await nextTick()

    modal.open({
      path: '/users',
      method: 'post',
      example: 'default',
    })

    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(modal.modalState.open).toBe(true)

    const wrapper = mount(Modal, {
      attachTo: mountElement,
      props: getModalProps(modal.app),
    })

    const operationBlock = wrapper.findComponent({ name: 'OperationBlock' })
    expect(operationBlock.exists()).toBe(true)
    expect(operationBlock.props('path')).toBe('/users')
    expect(operationBlock.props('method')).toBe('post')
    expect(operationBlock.props('exampleKey')).toBe('default')
  })

  it('preserves an edited request body when reopening the same operation', async () => {
    const workspaceStore = createWorkspaceStore()
    await workspaceStore.addDocument({
      name: 'test-doc',
      document: createTestDocument({
        paths: {
          '/widgets': {
            post: {
              summary: 'Create widget',
              requestBody: {
                content: {
                  'application/json': {
                    schema: { type: 'object', properties: { name: { type: 'string' } } },
                    example: { name: 'Original widget' },
                  },
                },
              },
            },
          },
        },
      }),
    })
    workspaceStore.update('x-scalar-active-document', 'test-doc')
    const eventBus = createTestEventBus()
    const modal = createApiClientModal({ el: mountElement, workspaceStore, eventBus })
    createdApps.push(modal.app)
    const wrapper = new DOMWrapper(mountElement)
    const dialogSelector = 'dialog[aria-label="API Client"]'

    /** Exclude read-only response and code-sample editors when locating the request body. */
    const getBodyEditor = (): EditorView => {
      const content = wrapper.get(`${dialogSelector} .cm-content[contenteditable="true"]`).element as HTMLElement
      const editor = EditorView.findFromDOM(content)
      if (!editor) {
        throw new Error('The request body editor has not initialized')
      }
      return editor
    }

    eventBus.emit('ui:open:client-modal', { method: 'post', path: '/widgets' })
    await vi.waitFor(() => {
      expect(modal.modalState.open).toBe(true)
      expect(JSON.parse(getBodyEditor().state.doc.toString())).toStrictEqual({ name: 'Original widget' })
    })

    const editor = getBodyEditor()
    const editedBody = JSON.stringify({ name: 'Edited widget' }, null, 2)
    const onBodyUpdate = vi.fn()
    eventBus.on('operation:update:requestBody:value', onBodyUpdate)

    // Exercise the real editor update and blur handlers, including persistence into the store.
    editor.focus()
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: editedBody } })
    await wrapper.get(`${dialogSelector} .cm-content[contenteditable="true"]`).trigger('blur')
    await vi.waitFor(() => {
      expect(onBodyUpdate).toHaveBeenCalledWith({
        payload: editedBody,
        contentType: 'application/json',
        meta: { path: '/widgets', method: 'post', exampleKey: 'default' },
      })
      expect(getBodyEditor().state.doc.toString()).toBe(editedBody)
    })

    eventBus.emit('ui:close:client-modal')
    await flushPromises()
    expect(modal.modalState.open).toBe(false)

    eventBus.emit('ui:open:client-modal', { method: 'post', path: '/widgets' })
    await vi.waitFor(async () => {
      await flushPromises()
      expect(modal.modalState.open).toBe(true)
      const dialog = wrapper.get(dialogSelector)
      expect(dialog.get('[data-testid="code-input-disabled"]').text()).toBe('/widgets')
      expect(dialog.findAll('[type="button"]').some((button) => button.text() === 'POST')).toBe(true)
      expect(getBodyEditor().state.doc.toString()).toBe(editedBody)
    })
  })

  it('applies request body composition selection from the open-client-modal event', async () => {
    const workspaceStore = await setupWorkspaceStore()
    const eventBus = createWorkspaceEventBus()

    const modal = createApiClientModal({
      el: mountElement,
      eventBus,
      workspaceStore,
      mountOnInitialize: true,
    })

    await nextTick()

    eventBus.emit('ui:open:client-modal', {
      method: 'post',
      path: '/users',
      requestBodyCompositionSelection: {
        anyOf: 1,
        'payload.transform.oneOf': 0,
      },
    } as never)

    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 100))

    const wrapper = mount(Modal, {
      attachTo: mountElement,
      props: getModalProps(modal.app),
    })

    const operationBlock = wrapper.findComponent({ name: 'OperationBlock' })
    expect(operationBlock.exists()).toBe(true)
    expect(operationBlock.props('requestBodyCompositionSelection')).toEqual({
      anyOf: 1,
      'payload.transform.oneOf': 0,
    })
  })

  it('reacts to changes in options.authentication', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'test-doc',
      document: createTestDocument({
        components: {
          securitySchemes: {
            apiKey: {
              type: 'apiKey',
              name: 'X-API-Key',
              in: 'header',
            },
            bearerAuth: {
              type: 'http',
              scheme: 'bearer',
            },
          },
        },
      }),
    })
    store.update('x-scalar-active-document', 'test-doc')

    const options = ref<ApiClientOptions>({
      authentication: {
        securitySchemes: {
          oauth2: {
            type: 'oauth2' as const,
            flows: {
              authorizationCode: {
                authorizationUrl: 'https://example.com/oauth/authorize',
                tokenUrl: 'https://example.com/oauth/token',
                scopes: {
                  'read:users': 'Read user data',
                  'write:users': 'Write user data',
                },
              },
            },
          },
        },
      },
    })

    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore: store,
      mountOnInitialize: true,
      options,
      eventBus: createTestEventBus(),
    })
    createdApps.push(modal.app)

    modal.open({
      path: '/users',
      method: 'get',
      example: 'default',
    })

    await nextTick()

    const wrapper = mount(Modal, {
      attachTo: mountElement,
      props: getModalProps(modal.app),
    })

    const operationBlock = wrapper.findComponent({ name: 'OperationBlock' })

    // Verify the OperationBlock exists and receives the merged security schemes
    expect(operationBlock.exists()).toBe(true)
    const securitySchemes = operationBlock.props('securitySchemes')

    // Verify that document security schemes are present
    expect(securitySchemes).toHaveProperty('apiKey')
    expect(securitySchemes.apiKey).toMatchObject({
      type: 'apiKey',
      name: 'X-API-Key',
      in: 'header',
    })
    expect(securitySchemes).toHaveProperty('bearerAuth')
    expect(securitySchemes.bearerAuth).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    })

    // Verify that config security schemes are merged in.
    expect(securitySchemes).toHaveProperty('oauth2')
    expect(securitySchemes.oauth2).toMatchObject({
      type: 'oauth2',
      flows: {
        authorizationCode: {
          authorizationUrl: 'https://example.com/oauth/authorize',
          tokenUrl: 'https://example.com/oauth/token',
          scopes: {
            'read:users': 'Read user data',
            'write:users': 'Write user data',
          },
        },
      },
    })

    // Verify the options ref is reactive when mutated in place.
    const oauth2Scheme = options.value.authentication?.securitySchemes?.oauth2 as {
      flows: {
        authorizationCode: {
          authorizationUrl: string
        }
      }
    }
    expect(oauth2Scheme).toBeDefined()
    oauth2Scheme.flows.authorizationCode.authorizationUrl = 'https://new-auth.test'
    await nextTick()
    expect(operationBlock.props('securitySchemes')).toHaveProperty('oauth2')
    expect(operationBlock.props('securitySchemes').oauth2).toMatchObject({
      flows: {
        authorizationCode: { authorizationUrl: 'https://new-auth.test' },
      },
    })
  })

  it('reacts when the options ref value is replaced', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'test-doc',
      document: createTestDocument({
        components: {
          securitySchemes: {
            apiKey: {
              type: 'apiKey',
              name: 'X-API-Key',
              in: 'header',
            },
          },
        },
      }),
    })
    store.update('x-scalar-active-document', 'test-doc')

    const options = ref<ApiClientOptions>({
      authentication: {
        securitySchemes: {
          oauth2: {
            type: 'oauth2' as const,
            flows: {
              authorizationCode: {
                authorizationUrl: 'https://example.com/oauth/authorize',
                tokenUrl: 'https://example.com/oauth/token',
                scopes: {
                  'read:users': 'Read user data',
                },
              },
            },
          },
        },
      },
    })

    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore: store,
      mountOnInitialize: true,
      options,
      eventBus: createTestEventBus(),
    })
    createdApps.push(modal.app)

    modal.open({
      path: '/users',
      method: 'get',
      example: 'default',
    })

    await nextTick()

    const wrapper = mount(Modal, {
      attachTo: mountElement,
      props: getModalProps(modal.app),
    })
    const operationBlock = wrapper.findComponent({ name: 'OperationBlock' })
    expect(operationBlock.exists()).toBe(true)

    options.value = {
      authentication: {
        securitySchemes: {
          oauth2: {
            type: 'oauth2',
            flows: {
              authorizationCode: {
                authorizationUrl: 'https://updated-auth.test',
                tokenUrl: 'https://updated-token.test',
                scopes: {
                  'read:users': 'Read user data',
                  'write:users': 'Write user data',
                },
              },
            },
          },
        },
      },
    }
    await nextTick()

    expect(operationBlock.props('securitySchemes').oauth2).toMatchObject({
      flows: {
        authorizationCode: {
          authorizationUrl: 'https://updated-auth.test',
          tokenUrl: 'https://updated-token.test',
          scopes: {
            'read:users': 'Read user data',
            'write:users': 'Write user data',
          },
        },
      },
    })

    // Also verify the same update flows through the root options prop.
    expect(toValue(getModalProps(modal.app).options).authentication?.securitySchemes).toMatchObject({
      oauth2: {
        flows: {
          authorizationCode: {
            authorizationUrl: 'https://updated-auth.test',
            tokenUrl: 'https://updated-token.test',
          },
        },
      },
    })
  })

  it('reacts when updateOptions merges new authentication settings', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'test-doc',
      document: createTestDocument(),
    })
    store.update('x-scalar-active-document', 'test-doc')

    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore: store,
      mountOnInitialize: true,
      options: {
        authentication: {
          securitySchemes: {
            oauth2: {
              type: 'oauth2',
              flows: {
                authorizationCode: {
                  authorizationUrl: 'https://initial-auth.test',
                  tokenUrl: 'https://initial-token.test',
                  scopes: {
                    'read:users': 'Read user data',
                  },
                },
              },
            },
          },
        },
      },
      eventBus: createTestEventBus(),
    })
    createdApps.push(modal.app)

    modal.open({
      path: '/users',
      method: 'get',
      example: 'default',
    })
    await nextTick()

    const wrapper = mount(Modal, {
      attachTo: mountElement,
      props: getModalProps(modal.app),
    })
    const operationBlock = wrapper.findComponent({ name: 'OperationBlock' })
    expect(operationBlock.exists()).toBe(true)

    expect(operationBlock.props('securitySchemes').oauth2).toMatchObject({
      flows: {
        authorizationCode: {
          authorizationUrl: 'https://initial-auth.test',
        },
      },
    })

    modal.updateOptions({
      authentication: {
        securitySchemes: {
          oauth2: {
            type: 'oauth2',
            flows: {
              authorizationCode: {
                authorizationUrl: 'https://merged-auth.test',
                tokenUrl: 'https://merged-token.test',
                scopes: {
                  'read:users': 'Read user data',
                  'write:users': 'Write user data',
                },
              },
            },
          },
        },
      },
    })
    await nextTick()

    expect(operationBlock.props('securitySchemes').oauth2).toMatchObject({
      flows: {
        authorizationCode: {
          authorizationUrl: 'https://merged-auth.test',
          tokenUrl: 'https://merged-token.test',
          scopes: {
            'read:users': 'Read user data',
            'write:users': 'Write user data',
          },
        },
      },
    })
    expect(toValue(getModalProps(modal.app).options).authentication?.securitySchemes).toMatchObject({
      oauth2: {
        flows: {
          authorizationCode: {
            authorizationUrl: 'https://merged-auth.test',
            tokenUrl: 'https://merged-token.test',
          },
        },
      },
    })
  })

  it('reacts when updateOptions overwrites previous authentication settings', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'test-doc',
      document: createTestDocument(),
    })
    store.update('x-scalar-active-document', 'test-doc')

    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore: store,
      mountOnInitialize: true,
      options: {
        authentication: {
          securitySchemes: {
            oauth2: {
              type: 'oauth2',
              flows: {
                authorizationCode: {
                  authorizationUrl: 'https://initial-auth.test',
                  tokenUrl: 'https://initial-token.test',
                  scopes: {
                    'read:users': 'Read user data',
                  },
                },
              },
            },
          },
        },
      },
      eventBus: createTestEventBus(),
    })
    createdApps.push(modal.app)

    modal.open({
      path: '/users',
      method: 'get',
      example: 'default',
    })
    await nextTick()

    const wrapper = mount(Modal, {
      attachTo: mountElement,
      props: getModalProps(modal.app),
    })
    const operationBlock = wrapper.findComponent({ name: 'OperationBlock' })
    expect(operationBlock.exists()).toBe(true)

    expect(operationBlock.props('securitySchemes').oauth2).toMatchObject({
      flows: {
        authorizationCode: {
          authorizationUrl: 'https://initial-auth.test',
        },
      },
    })

    modal.updateOptions(
      {
        authentication: {
          securitySchemes: {
            oauth2: {
              type: 'oauth2',
              flows: {
                authorizationCode: {
                  authorizationUrl: 'https://overwrite-auth.test',
                  tokenUrl: 'https://overwrite-token.test',
                  scopes: {
                    'admin:users': 'Admin users',
                  },
                },
              },
            },
          },
        },
      },
      true,
    )
    await nextTick()

    expect(operationBlock.props('securitySchemes').oauth2).toMatchObject({
      flows: {
        authorizationCode: {
          authorizationUrl: 'https://overwrite-auth.test',
          tokenUrl: 'https://overwrite-token.test',
          scopes: {
            'admin:users': 'Admin users',
          },
        },
      },
    })
    expect(toValue(getModalProps(modal.app).options).authentication?.securitySchemes).toMatchObject({
      oauth2: {
        flows: {
          authorizationCode: {
            authorizationUrl: 'https://overwrite-auth.test',
            tokenUrl: 'https://overwrite-token.test',
            scopes: {
              'admin:users': 'Admin users',
            },
          },
        },
      },
    })
  })

  it('keeps the changes when the modal closes', async () => {
    const workspaceStore = await setupWorkspaceStore()

    const modal = createApiClientModal({
      el: mountElement,
      workspaceStore,
      mountOnInitialize: true,
      eventBus: createTestEventBus(),
    })
    createdApps.push(modal.app)

    modal.open({
      path: '/users',
      method: 'get',
      example: 'default',
    })

    await nextTick()

    // Get the active document
    const documentSlug = workspaceStore.workspace['x-scalar-active-document']
    const document = workspaceStore.workspace.documents[documentSlug || ''] as OpenApiDocument | undefined
    expect(document).toBeDefined()

    const snapshot = deepClone(document)

    // Modify the document while modal is open
    document!.info.title = 'Modified Title'
    document!.info.version = '2.0.0'

    // Also modify servers (should be preserved)
    document!.servers = [{ url: 'https://api.example.com', description: 'Production server' }]

    await nextTick()

    // Close the modal
    modal.modalState.open = false
    await nextTick()

    // Get the document again
    const restoredDocument = workspaceStore.workspace.documents[documentSlug || '']
    expect(restoredDocument).toBeDefined()

    expect(restoredDocument).toEqual({
      ...snapshot,
      info: {
        title: 'Modified Title',
        version: '2.0.0',
      },
      servers: [{ url: 'https://api.example.com', description: 'Production server' }],
      'x-scalar-is-dirty': true,
    })
  })

  it('assigns a unique id prefix to each modal app instance', async () => {
    const workspaceStore = await setupWorkspaceStore()

    const first = createApiClientModal({
      el: mountElement,
      workspaceStore,
      mountOnInitialize: false,
      eventBus: createTestEventBus(),
    })
    const second = createApiClientModal({
      el: mountElement,
      workspaceStore,
      mountOnInitialize: false,
      eventBus: createTestEventBus(),
    })
    createdApps.push(first.app, second.app)

    // Each app needs its own id namespace. Vue derives `useId()` (and our teleport
    // target ids) from `idPrefix`, so a shared prefix makes two client apps emit
    // colliding ids and a teleported popover can resolve to the wrong (hidden) app.
    expect(first.app.config.idPrefix).toMatch(/^scalar-client-\d+$/)
    expect(second.app.config.idPrefix).toMatch(/^scalar-client-\d+$/)
    expect(first.app.config.idPrefix).not.toBe(second.app.config.idPrefix)
  })
})
