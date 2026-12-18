import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import { createOperation } from './mount'

const setup = async (store = createWorkspaceStore()) => {
  await store.addDocument({
    name: 'users',
    document: {
      openapi: '3.1.0',
      info: { title: 'Users API', version: '1.0.0' },
      servers: [{ url: 'https://api.example.com' }],
      paths: {
        '/users/{group}': {
          parameters: [
            {
              name: 'group',
              in: 'path',
              required: true,
              description: 'Inherited group parameter',
              schema: { type: 'string' },
            },
          ],
          post: {
            summary: 'Create a user',
            description: 'Create an account in this group.',
            requestBody: {
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      email: { type: 'string' },
                      contacts: {
                        type: 'array',
                        items: { type: 'object', properties: { name: { type: 'string' } } },
                      },
                    },
                  },
                },
              },
            },
            responses: {
              '201': {
                description: 'User created',
                links: { ListUsers: { operationId: 'listUsers' } },
                content: { 'application/json': { example: { userId: 42 } } },
              },
              '400': {
                description: 'Invalid email',
                content: { 'application/json': { example: { error: 'invalid_email' } } },
              },
            },
          },
          get: { operationId: 'listUsers' },
        },
      },
    },
  })
  return { store, path: '/users/{group}', method: 'post', element: document.createElement('div') }
}

describe('mount', () => {
  it('renders the operation, inherited parameters, request schema, and selectable response examples', async () => {
    const { element, ...options } = await setup()
    const { destroy } = createOperation(element, { ...options, headingLevel: 2 })
    try {
      expect(element.querySelector('.scalar-app')?.classList.contains('light-mode')).toBe(false)
      expect(element.querySelector('h2')?.textContent?.trim()).toBe('Create a user')
      expect(element.textContent).toContain('Create an account in this group.')
      expect(element.textContent).toContain('Inherited group parameter')
      expect(element.textContent).toContain('email')
      expect(element.textContent).toContain('https://api.example.com')
      expect(element.textContent).toContain('"userId"')

      const invalid = Array.from(element.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find((tab) =>
        tab.textContent?.includes('400'),
      )
      expect(invalid?.getAttribute('aria-selected')).toBe('false')
      invalid?.click()
      await nextTick()
      expect(invalid?.getAttribute('aria-selected')).toBe('true')
      expect(element.textContent).toContain('invalid_email')
    } finally {
      destroy()
    }
    expect(element.childElementCount).toBe(0)
  })

  it.each([true, false])('enables response link navigation when a host event bus is supplied (%s)', async (hasBus) => {
    const { element, ...options } = await setup()
    const navigationEventBus = createWorkspaceEventBus()
    const navigate = vi.fn()
    navigationEventBus.on('scroll-to:nav-item', navigate)
    const { destroy } = createOperation(element, {
      ...options,
      navigationEventBus: hasBus ? navigationEventBus : undefined,
    })
    try {
      const status = Array.from(element.querySelectorAll<HTMLButtonElement>('button[aria-expanded]')).find((button) =>
        button.textContent?.includes('201'),
      )
      expect(status?.getAttribute('aria-expanded')).toBe('false')
      status?.click()
      await nextTick()
      const linksToggle = Array.from(element.querySelectorAll<HTMLButtonElement>('button[aria-labelledby]')).find(
        (button) => {
          const labelId = button.getAttribute('aria-labelledby')
          return labelId && element.querySelector(`[id="${labelId}"]`)?.textContent === 'Links'
        },
      )
      expect(linksToggle?.getAttribute('aria-expanded')).toBe('false')
      linksToggle?.click()
      await nextTick()
      expect(element.textContent).toContain('ListUsers')
      const responseLink = Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find(
        (button) => button.textContent?.trim() === 'ListUsers',
      )
      expect(Boolean(responseLink)).toBe(hasBus)
      responseLink?.click()
      expect(navigate.mock.calls).toStrictEqual(hasBus ? [[{ id: 'users/GET/users/{group}' }]] : [])
    } finally {
      destroy()
    }
  })

  it.each(['#create-user.body.contacts.~items.~p-name', '#create-user::body.contacts.name'])(
    'reveals and focuses the embedded operation field linked by %s',
    async (fragment) => {
      const { element, ...options } = await setup()
      const previousUrl = window.location.href
      document.body.append(element)
      const target = 'create-user.body.contacts.~items.~p-name'
      window.history.replaceState(null, '', fragment)
      const { destroy } = createOperation(element, { ...options, id: 'create-user' })
      try {
        await flushPromises()
        expect(document.activeElement?.id).toBe(target)
        expect(document.activeElement?.textContent?.trim()).toBe('name')
      } finally {
        destroy()
        element.remove()
        window.history.replaceState(null, '', previousUrl)
      }
    },
  )

  it('passes the selected operation to the host when Test Request is activated', async () => {
    const { element, ...options } = await setup()
    const onTestRequest = vi.fn()
    const { destroy } = createOperation(element, { ...options, onTestRequest })
    try {
      const button = Array.from(element.querySelectorAll('button')).find((button) =>
        button.textContent?.includes('Test Request'),
      )
      expect(button).toBeDefined()
      button?.click()
      expect(onTestRequest).toHaveBeenCalledWith(expect.objectContaining({ path: options.path, method: 'post' }))
    } finally {
      destroy()
    }
  })

  it('rejects an active AsyncAPI document', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'events',
      document: { asyncapi: '3.0.0', info: { title: 'Events', version: '1.0.0' } },
    })
    expect(() => createOperation(document.createElement('div'), { store, path: '/users', method: 'post' })).toThrow(
      'Operation not found: POST /users',
    )
  })

  it('announces whether copying the heading link succeeded', async () => {
    const { element, ...options } = await setup()
    const { destroy } = createOperation(element, { ...options, id: 'create-user' })
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('Denied'))
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    try {
      const copyLink = Array.from(element.querySelectorAll('button')).find(
        (button) => button.textContent?.trim() === 'Copy link',
      )
      const status = element.querySelector('h1')?.closest('.operation-title')?.querySelector('[role="status"]')
      expect(status?.textContent?.trim()).toBe('')

      copyLink?.click()
      await flushPromises()
      expect(writeText).toHaveBeenCalledWith(new URL('#create-user', window.location.href).href)
      expect(status?.textContent?.trim()).toBe('Copied to the clipboard')

      copyLink?.click()
      await flushPromises()
      expect(status?.textContent?.trim()).toBe('Failed to copy to clipboard')
    } finally {
      destroy()
      consoleError.mockRestore()
      vi.unstubAllGlobals()
    }
  })

  it('keeps the previous OpenAPI operation until another document matches', async () => {
    const store = createWorkspaceStore({
      documentTypes: [{ type: 'workflows', detect: (document) => document.format === 'workflows', traverse: () => [] }],
    })
    const { element, ...options } = await setup(store)
    const { destroy } = createOperation(element, options)
    try {
      expect(element.querySelector('h1')?.textContent?.trim()).toBe('Create a user')
      await store.addDocument({
        name: 'workflows',
        document: {
          format: 'workflows',
          openapi: '3.1.0',
          info: { title: 'Workflows', version: '1.0.0' },
          paths: { [options.path]: { post: { summary: 'Plugin-specific item' } } },
        },
      })
      store.update('x-scalar-active-document', 'workflows')
      await nextTick()

      expect(element.querySelector('h1')?.textContent?.trim()).toBe('Create a user')
      expect(element.textContent).toContain('https://api.example.com')
      expect(() => createOperation(element, options)).toThrow('Operation not found: POST /users/{group}')

      await store.addDocument({
        name: 'other-users',
        document: {
          openapi: '3.1.0',
          info: { title: 'Other Users', version: '1.0.0' },
          servers: [{ url: 'https://other.example.com' }],
          paths: { [options.path]: { post: { summary: 'Create another user', responses: {} } } },
        },
      })
      store.update('x-scalar-active-document', 'other-users')
      await nextTick()
      expect(element.querySelector('h1')?.textContent?.trim()).toBe('Create another user')
      expect(element.textContent).toContain('https://other.example.com')
    } finally {
      destroy()
    }
  })
})
