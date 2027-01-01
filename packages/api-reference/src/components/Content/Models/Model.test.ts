import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { getBooleanSchema } from '@scalar/workspace-store/helpers/get-boolean-schema'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import Model from './Model.vue'

describe('Model', () => {
  it.each([
    { layout: 'classic', value: true },
    { layout: 'classic', value: false },
    { layout: 'modern', value: true },
    { layout: 'modern', value: false },
  ] as const)('explains a $value allOf model member in the $layout layout', ({ layout, value }) => {
    const wrapper = mount(Model, {
      props: {
        id: 'boolean-allof-model',
        name: 'Boolean allOf model',
        schema: { allOf: [value] } as unknown as SchemaObject,
        eventBus: createWorkspaceEventBus(),
        isCollapsed: false,
        options: layout === 'classic' ? mockConfigClassic : mockConfigModern,
      },
    })
    expect(wrapper.text()).toContain(value ? 'Accepts any value.' : 'Accepts no value.')
  })

  it.each([
    { layout: 'classic', value: true },
    { layout: 'classic', value: false },
    { layout: 'modern', value: true },
    { layout: 'modern', value: false },
  ] as const)('renders a $value boolean model in the $layout layout', ({ layout, value }) => {
    const wrapper = mount(Model, {
      props: {
        id: 'boolean-model',
        name: 'Boolean model',
        schema: getBooleanSchema(value),
        eventBus: createWorkspaceEventBus(),
        isCollapsed: false,
        options: {
          layout,
          hideModels: false,
          orderRequiredPropertiesFirst: false,
          orderSchemaPropertiesBy: 'alpha',
          expandAllSchemaProperties: false,
          schemaKeyboardNav: false,
        },
      },
    })
    expect(wrapper.text()).toContain('Boolean model')
    expect(wrapper.text()).toContain(value ? 'Accepts any value.' : 'Accepts no value.')
  })

  it.each(['classic', 'modern'] as const)('shows referenced schema metadata in the %s layout', async (layout) => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'referenced-schema',
      document: {
        openapi: '3.1.0',
        info: { title: 'Reference fixture', version: '1.0.0' },
        components: {
          schemas: {
            Alias: { $ref: '#/components/schemas/Target' },
            Target: { title: 'Target title', type: 'string' },
          },
        },
      },
    })
    const document = store.workspace.documents['referenced-schema']
    if (!isOpenApiDocument(document)) {
      throw new Error('Expected an OpenAPI document')
    }

    const wrapper = mount(Model, {
      props: {
        id: 'alias',
        name: 'Alias',
        schema: document.components?.schemas?.Alias as SchemaObject,
        document,
        eventBus,
        isCollapsed: false,
        options: layout === 'classic' ? mockConfigClassic : mockConfigModern,
      },
    })

    expect(wrapper.text()).toContain('Target title')
    expect(wrapper.get('.schema-type-icon').attributes('title')).toBe('string')
  })

  it.each(['classic', 'modern'] as const)('shows only property-level badges in the %s model layout', async (layout) => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'users',
      document: {
        openapi: '3.1.0',
        info: { title: 'Users', version: '1.0.0' },
        components: {
          schemas: {
            User: {
              type: 'object',
              properties: {
                manager: { $ref: '#/components/schemas/Manager' },
                reviewers: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Manager' },
                  'x-badges': [{ name: 'Optional reviewers' }],
                },
                supervisor: {
                  $ref: '#/components/schemas/Manager',
                  'x-badges': [{ name: 'Expandable' }],
                },
              },
            },
            Manager: {
              type: 'object',
              'x-badges': [{ name: 'Internal model' }],
              properties: { name: { type: 'string' } },
            },
          },
        },
      },
    })
    const document = store.workspace.documents.users
    if (!isOpenApiDocument(document)) {
      throw new Error('Expected an OpenAPI document')
    }

    const wrapper = mount(Model, {
      props: {
        id: 'user',
        name: 'User',
        schema: getResolvedRef(document.components?.schemas?.User),
        document,
        eventBus,
        isCollapsed: false,
        options: layout === 'classic' ? mockConfigClassic : mockConfigModern,
      },
    })

    expect(wrapper.text()).toContain('manager')
    expect(wrapper.text()).toContain('Optional reviewers')
    expect(wrapper.text()).toContain('Expandable')
    expect(wrapper.text()).not.toContain('Internal model')
  })

  const mockDocument = {
    'x-scalar-original-document-hash': 'test-hash',
    openapi: '3.1.0',
    info: {
      title: 'Test API',
      version: '1.0.0',
    },
    components: {
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'User ID',
            },
            name: {
              type: 'string',
              description: 'User name',
            },
          },
          required: ['id'],
        },
        Pet: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Pet ID',
            },
            name: {
              type: 'string',
              description: 'Pet name',
            },
          },
        },
      },
    },
  }

  const eventBus = createWorkspaceEventBus()

  const mockConfigClassic = {
    layout: 'classic' as const,
    hideModels: false,
    orderRequiredPropertiesFirst: false,
    orderSchemaPropertiesBy: 'alpha' as const,
    expandAllSchemaProperties: false,
    schemaKeyboardNav: false,
  }

  const mockConfigModern = {
    layout: 'modern' as const,
    hideModels: false,
    orderRequiredPropertiesFirst: false,
    orderSchemaPropertiesBy: 'alpha' as const,
    expandAllSchemaProperties: false,
    schemaKeyboardNav: false,
  }

  describe('layout rendering', () => {
    it('renders ClassicLayout when config.layout is classic', () => {
      const wrapper = mount(Model, {
        props: {
          id: 'user',
          name: 'User',
          eventBus,
          schema: mockDocument.components?.schemas?.User as SchemaObject,
          isCollapsed: false,
          options: mockConfigClassic,
        },
      })

      // Check that the component renders and contains "Models" text
      expect(wrapper.text()).toContain('User')

      // Check that it contains schema names
      expect(wrapper.text()).toContain('User')
      expect(wrapper.findComponent({ name: 'ClassicLayout' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'ModernLayout' }).exists()).toBe(false)
    })

    it('renders ModernLayout when config.layout is modern', () => {
      const wrapper = mount(Model, {
        props: {
          id: 'user',
          name: 'User',
          eventBus,
          schema: mockDocument.components?.schemas?.User as SchemaObject,
          isCollapsed: false,
          options: mockConfigModern,
        },
      })

      // Check that the component renders and contains "Models" text
      expect(wrapper.text()).toContain('User')

      // Check that it contains schema names
      expect(wrapper.text()).toContain('User')
      expect(wrapper.findComponent({ name: 'ClassicLayout' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'ModernLayout' }).exists()).toBe(true)
    })

    it('Hides content when isCollapsed is true', () => {
      const wrapper = mount(Model, {
        props: {
          id: 'user',
          name: 'User',
          eventBus,
          schema: mockDocument.components?.schemas?.User as SchemaObject,
          isCollapsed: true,
          options: mockConfigModern,
        },
      })

      expect(wrapper.findComponent({ name: 'CompactSection' }).props('modelValue')).toBe(false)
      expect(wrapper.findComponent({ name: 'CompactSection' }).text()).not.toContain('id')
      expect(wrapper.findComponent({ name: 'CompactSection' }).text()).not.toContain('name')
    })

    it('Shows content when isCollapsed is false', () => {
      const wrapper = mount(Model, {
        props: {
          id: 'user',
          name: 'User',
          eventBus,
          schema: mockDocument.components?.schemas?.User as SchemaObject,
          isCollapsed: false,
          options: mockConfigModern,
        },
      })

      expect(wrapper.findComponent({ name: 'CompactSection' }).props('modelValue')).toBe(true)
      expect(wrapper.findComponent({ name: 'CompactSection' }).text()).toContain('id')
      expect(wrapper.findComponent({ name: 'CompactSection' }).text()).toContain('name')
    })

    it('names the collapse trigger after the title it renders, not the schema key', () => {
      const wrapper = mount(Model, {
        props: {
          id: 'user',
          name: 'User',
          eventBus,
          schema: { title: 'UserDetailsHeader', type: 'object' } as SchemaObject,
          isCollapsed: false,
          options: mockConfigModern,
        },
      })

      // The trigger is named from the heading it renders (the title), so the accessible
      // name always matches the visible text and cannot regress to the schema key —
      // otherwise it would announce a label that never appears on screen, a WCAG 2.5.3
      // (Label in Name) failure.
      const trigger = wrapper.get('button')
      const labelledby = trigger.attributes('aria-labelledby')

      expect(labelledby).toBeTruthy()
      expect(wrapper.get(`[id="${labelledby}"]`).text()).toContain('UserDetailsHeader')
    })
  })
})
