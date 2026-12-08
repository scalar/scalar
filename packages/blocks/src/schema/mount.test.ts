import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { createSchema } from './index'

const openApiDocument = (schemas: Record<string, unknown>): Record<string, unknown> => ({
  openapi: '3.1.0',
  info: { title: 'Users API', version: '1.0.0' },
  components: { schemas },
})

describe('mount', () => {
  const mounted: ReturnType<typeof createSchema>[] = []

  afterEach(() => {
    mounted.splice(0).forEach((block) => block.destroy())
    document.body.replaceChildren()
  })

  it('mounts a referenced schema by selector and unmounts it on destroy', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'default',
      document: openApiDocument({
        User: { $ref: '#/components/schemas/UserRecord', description: 'A signed-in user.' },
        UserRecord: {
          type: 'object',
          properties: { profile: { $ref: '#/components/schemas/Profile' } },
        },
        Profile: {
          type: 'object',
          properties: { displayName: { type: 'string', description: 'The public display name.' } },
        },
      }),
    })
    const element = document.createElement('div')
    element.id = 'user-schema'
    document.body.append(element)

    const block = createSchema('#user-schema', {
      store,
      schemaName: 'User',
      schemaOptions: { expandAllSchemaProperties: true },
      darkMode: true,
    })
    mounted.push(block)
    await nextTick()

    expect(element.querySelector('.scalar-app')?.classList.contains('dark-mode')).toBe(true)
    expect(element.textContent).toContain('A signed-in user.')
    expect(element.textContent).toContain('The public display name.')

    const disclosure = element.querySelector<HTMLButtonElement>('button[aria-expanded]')
    expect(disclosure?.getAttribute('aria-expanded')).toBe('true')
    disclosure?.click()
    await nextTick()
    expect(disclosure?.getAttribute('aria-expanded')).toBe('false')

    mounted.pop()?.destroy()
    expect(element.childNodes.length).toBe(0)
  })

  it('stops expansion at the first recursive property when the schema name needs JSON Pointer escaping', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'default',
      document: openApiDocument({
        'a/b~c': {
          type: 'object',
          properties: { child: { $ref: '#/components/schemas/a~1b~0c' } },
        },
      }),
    })

    const element = document.createElement('div')
    mounted.push(
      createSchema(element, { store, schemaName: 'a/b~c', schemaOptions: { expandAllSchemaProperties: true } }),
    )
    await nextTick()

    expect(element.textContent).toContain('child')
    expect(element.textContent).toContain('recursive')
    expect(element.querySelector('button[aria-expanded]')).toBeNull()
  })

  it('follows the active OpenAPI document and keeps the last schema across other document types', async () => {
    const store = createWorkspaceStore({
      documentTypes: [{ type: 'custom', detect: (document) => document.format === 'custom', traverse: () => [] }],
    })
    await store.addDocument({
      name: 'first',
      document: openApiDocument({ User: { type: 'object', properties: { firstName: { type: 'string' } } } }),
    })
    await store.addDocument({
      name: 'second',
      document: openApiDocument({ User: { type: 'object', properties: { lastName: { type: 'string' } } } }),
    })
    await store.addDocument({
      name: 'custom',
      document: {
        ...openApiDocument({ User: { type: 'object', properties: { customField: { type: 'string' } } } }),
        format: 'custom',
      },
    })
    store.update('x-scalar-active-document', 'first')

    const element = document.createElement('div')
    mounted.push(createSchema(element, { store, schemaName: 'User' }))
    expect(element.querySelector('.scalar-app')?.matches('.dark-mode, .light-mode')).toBe(false)
    expect(element.textContent).toContain('firstName')

    store.update('x-scalar-active-document', 'custom')
    await nextTick()
    expect(element.textContent).toContain('firstName')
    expect(element.textContent).not.toContain('customField')

    store.update('x-scalar-active-document', 'second')
    await nextTick()
    expect(element.textContent).toContain('lastName')
    expect(element.textContent).not.toContain('firstName')
  })

  it('throws when the target or named schema is missing', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({ name: 'default', document: openApiDocument({ User: { type: 'object' } }) })

    expect(() => createSchema('#missing', { store, schemaName: 'User' })).toThrow('Element not found: #missing')
    expect(() => createSchema(document.createElement('div'), { store, schemaName: 'toString' })).toThrow(
      'Schema not found: toString',
    )
  })
})
