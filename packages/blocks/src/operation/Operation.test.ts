import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { type VueWrapper, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref, shallowRef } from 'vue'

import { CLIENT_LAUNCHER_SYMBOL, type ClientLauncher, type ClientLoadingStatus } from './client-launcher'
import Operation from './Operation.vue'

/**
 * jsdom has no canvas to read colors from, so every measurement returns the next shade. A new
 * shade on the method of the request bar shows that the bar measured it again.
 */
const measurements = vi.hoisted(() => ({ count: 0 }))
vi.mock('./helpers/get-readable-method-color', () => ({
  getReadableMethodColor: () => `rgb(${++measurements.count} 0 0)`,
}))

const createStore = async (): Promise<ReturnType<typeof createWorkspaceStore>> => {
  const store = createWorkspaceStore()
  await store.addDocument({
    name: 'users',
    document: {
      openapi: '3.1.0',
      info: { title: 'Users API', version: '1.0.0' },
      paths: {
        '/users': {
          get: {
            summary: 'List users',
            responses: { '200': { description: 'The users' } },
          },
          post: {
            requestBody: {
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/CreateUserRequest' } },
              },
            },
            responses: { '201': { description: 'User created' } },
          },
        },
      },
      components: {
        schemas: {
          CreateUserRequest: { type: 'object', properties: { email: { type: 'string' } } },
        },
      },
    },
  })
  return store
}

/** The readable color the request bar picked for its method */
const methodColor = (wrapper: VueWrapper): string =>
  wrapper
    .get<HTMLElement>('.operation-request-bar-method')
    .element.style.getPropertyValue('--operation-request-bar-method-readable')

describe('Operation', () => {
  afterEach(() => {
    document.body.classList.remove('dark-mode')
  })

  it('picks a readable color for the method of the request bar again when the color mode changes', async () => {
    const wrapper = mount(Operation, {
      props: { store: await createStore(), path: '/users', method: 'get', darkMode: false },
      attachTo: document.body,
    })
    await flushPromises()
    const light = methodColor(wrapper)
    expect(light).not.toBe('')

    await wrapper.setProps({ darkMode: true })
    await flushPromises()

    expect(methodColor(wrapper)).not.toBe(light)
    wrapper.unmount()
  })

  it('picks it again when the host page switches the color mode the block inherits', async () => {
    const wrapper = mount(Operation, {
      props: { store: await createStore(), path: '/users', method: 'get' },
      attachTo: document.body,
    })
    await flushPromises()
    const light = methodColor(wrapper)
    expect(light).not.toBe('')

    // A theme toggle on the host page, which the block takes its mode from without `darkMode`
    document.body.classList.add('dark-mode')
    await flushPromises()

    expect(methodColor(wrapper)).not.toBe(light)
    wrapper.unmount()
  })

  it('shows the request body model as plain text in a standalone operation', async () => {
    const wrapper = mount(Operation, {
      props: { store: await createStore(), path: '/users', method: 'post', headingLevel: 2 },
    })
    await flushPromises()

    const heading = wrapper.get('[role="group"][aria-label="Request Body"] h3')
    expect(heading.text()).toMatch(/^Body\s+CreateUserRequest$/)
    expect(heading.find('button, a[href], [role="button"], [role="link"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('hands Test Request to onTestRequest, not to the launcher of an API reference around it', async () => {
    // An API reference provides its launcher to everything it renders, its slots and plugin views included
    const open = vi.fn<ClientLauncher['open']>()
    const launcher: ClientLauncher = {
      status: ref<ClientLoadingStatus>('idle'),
      origin: shallowRef<HTMLElement | null>(null),
      open,
    }
    const onTestRequest = vi.fn()
    const wrapper = mount(Operation, {
      props: { store: await createStore(), path: '/users', method: 'get', onTestRequest },
      global: { provide: { [CLIENT_LAUNCHER_SYMBOL]: launcher } },
    })
    await flushPromises()

    // The class is the hook themes style Test Request by
    await wrapper.get('button.show-api-client-button').trigger('click')

    expect(onTestRequest).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ path: '/users', method: 'get' }))
    expect(open).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
