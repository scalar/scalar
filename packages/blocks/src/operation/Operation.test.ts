import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { type VueWrapper, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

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
})
