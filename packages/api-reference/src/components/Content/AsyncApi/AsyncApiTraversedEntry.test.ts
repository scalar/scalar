import type { AsyncApiDocument } from '@scalar/types/asyncapi/3.1'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { traverseAsyncApiDocument } from '@scalar/workspace-store/navigation'
import type { TraversedEntry } from '@scalar/workspace-store/schemas/navigation'
import { isAsyncApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import AsyncApiTraversedEntry from './AsyncApiTraversedEntry.vue'
import Message from './Message.vue'
import SchemaSource from './SchemaSource.vue'

const document = {
  asyncapi: '3.0.0',
  info: { title: 'Streaming API', version: '1.0.0' },
  'x-scalar-original-document-hash': '',
  channels: {},
} as unknown as AsyncApiDocument

describe('AsyncApiTraversedEntry', () => {
  it.each(['classic', 'modern'] as const)('renders model constraints in %s layout', (layout) => {
    const wrapper = mount(AsyncApiTraversedEntry, {
      props: {
        entries: [{ type: 'model', id: 'model-user', ref: '#/components/schemas/User', name: 'User', title: 'User' }],
        document: {
          ...document,
          components: {
            schemas: {
              User: {
                type: 'object',
                if: true,
                then: { required: ['id'] },
                dependencies: { card: ['address'] },
                properties: { values: { type: 'array', contains: { type: 'integer' } } },
              },
            },
          },
        } as AsyncApiDocument,
        expandedItems: { 'model-user': true },
        options: {
          layout,
          hideModels: false,
          expandAllSchemaProperties: true,
          schemaKeyboardNav: false,
          orderSchemaPropertiesBy: 'preserve',
          orderRequiredPropertiesFirst: true,
        },
        eventBus: createWorkspaceEventBus(),
      },
    })
    expect(wrapper.text()).toContain('Conditional constraints')
    expect(wrapper.text()).toContain('Required properties: id')
    expect(wrapper.text()).toContain('When card is present')
    expect(wrapper.text()).toContain('Contains at least one matching item')
  })

  it.each(['classic', 'modern'] as const)(
    'renders native models and keeps their anchors in %s layout',
    async (layout) => {
      const schema = 'message User { string id = 1; }'
      const wrapper = mount(AsyncApiTraversedEntry, {
        props: {
          entries: [{ type: 'model', id: 'model-user', ref: '#/components/schemas/User', name: 'User', title: 'User' }],
          document: {
            ...document,
            components: { schemas: { User: { schemaFormat: 'application/vnd.google.protobuf;version=3', schema } } },
          },
          expandedItems: { 'model-user': true },
          options: {
            layout,
            hideModels: false,
            expandAllSchemaProperties: false,
            schemaKeyboardNav: false,
            orderSchemaPropertiesBy: 'preserve',
            orderRequiredPropertiesFirst: true,
          },
          eventBus: createWorkspaceEventBus(),
        },
      })
      expect(wrapper.text()).toContain('User')
      await vi.waitFor(() => expect(wrapper.text()).toContain('#1'))
      expect(wrapper.findComponent(SchemaSource).exists()).toBe(false)
      expect(wrapper.find('[id="model-user"]').exists()).toBe(true)
    },
  )

  it.each(['modern', 'classic'] as const)(
    'renders documentation across an AsyncAPI document in %s layout',
    async (layout) => {
      const store = createWorkspaceStore()
      await store.addDocument({
        name: 'events',
        document: {
          asyncapi: '3.1.0',
          info: { title: 'Events', version: '1' },
          channels: {
            events: {
              address: 'events',
              externalDocs: { $ref: '#/components/externalDocs/channel' },
              tags: [{ $ref: '#/components/tags/events' }],
              messages: { notice: { $ref: '#/components/messages/notice' } },
            },
          },
          operations: {
            receive: {
              action: 'receive',
              channel: { $ref: '#/channels/events' },
              externalDocs: { $ref: '#/components/externalDocs/operation' },
              traits: [{ $ref: '#/components/operationTraits/documentation' }],
            },
          },
          components: {
            operationTraits: {
              documentation: { tags: [{ $ref: '#/components/tags/operation' }] },
            },
            externalDocs: {
              channel: { $ref: '#/components/externalDocs/guide' },
              guide: { url: 'https://example.com/channel', description: '**Channel** guide' },
              operation: { url: 'https://example.com/operation' },
              message: { url: 'https://example.com/message' },
              tag: { url: 'https://example.com/channel-tag' },
            },
            tags: {
              events: { name: 'Events', externalDocs: { $ref: '#/components/externalDocs/tag' } },
              operation: {
                name: 'Operation tag',
                externalDocs: { url: 'https://example.com/operation-tag', description: '*Trait tag* guide' },
              },
            },
            messages: {
              notice: {
                externalDocs: { $ref: '#/components/externalDocs/message' },
                tags: [{ name: 'Message tag', externalDocs: { url: 'https://example.com/message-tag' } }],
              },
            },
            schemas: { Notice: { type: 'object', externalDocs: { url: 'https://example.com/model' } } },
          },
        },
      })
      const document = store.workspace.documents.events
      if (!isAsyncApiDocument(document)) {
        throw new Error('Expected an AsyncAPI document')
      }
      const navigation = traverseAsyncApiDocument('events', document)
      const expandedItems: Record<string, boolean> = {}
      const expand = (entries: TraversedEntry[]): void => {
        for (const entry of entries) {
          expandedItems[entry.id] = true
          if ('children' in entry && entry.children) {
            expand(entry.children)
          }
        }
      }
      expand(navigation.children ?? [])
      const wrapper = mount(AsyncApiTraversedEntry, {
        props: {
          document,
          entries: navigation.children ?? [],
          expandedItems,
          eventBus: createWorkspaceEventBus(),
          options: {
            layout,
            hideModels: false,
            expandAllSchemaProperties: true,
            schemaKeyboardNav: false,
            orderSchemaPropertiesBy: 'preserve',
            orderRequiredPropertiesFirst: true,
          },
        },
      })
      // In jsdom, the lazy loader requests channel content on mount without a viewport observer.
      await nextTick()

      const urls = wrapper
        .findAll('a')
        .map((link) => link.attributes('href'))
        .filter((url) => url?.startsWith('https://example.com/'))
      expect(urls.sort()).toStrictEqual([
        'https://example.com/channel',
        // Tag documentation is available in its navigation section.
        'https://example.com/channel-tag',
        // Messages owned by an operation are rendered once, with their documentation.
        'https://example.com/message',
        // The reusable message also appears in the Messages components section.
        'https://example.com/message',
        'https://example.com/model',
        'https://example.com/operation',
      ])
      expect(wrapper.text()).toContain('**Channel** guide')
      expect(wrapper.text()).not.toContain('*Trait tag* guide')
    },
  )

  it.each(['modern', 'classic'] as const)(
    'renders reusable messages with inherited traits in %s layout',
    async (layout) => {
      const document = {
        asyncapi: '3.1.0',
        info: { title: 'Components', version: '1' },
        'x-scalar-original-document-hash': '',
        channels: {},
        components: {
          messages: {
            PlanetUpdated: {
              title: 'Planet updated',
              traits: [{ $ref: '#/components/messageTraits/Tracing' }],
              payload: { type: 'object', properties: { planetId: { type: 'string' } } },
            },
          },
          messageTraits: {
            Tracing: {
              title: 'Tracing',
              headers: { type: 'object', properties: { traceId: { type: 'string' } } },
              examples: [{ headers: { traceId: 'example-trace' } }],
            },
          },
          operationTraits: {
            Kafka: { title: 'Kafka defaults' },
          },
        },
      } as unknown as AsyncApiDocument
      const store = createWorkspaceStore()
      await store.addDocument({ name: 'components', document: document as unknown as Record<string, unknown> })
      const resolved = store.workspace.documents.components
      if (!isAsyncApiDocument(resolved)) {
        throw new Error('Expected an AsyncAPI document')
      }
      const navigation = traverseAsyncApiDocument('components', resolved)
      const expandedItems: Record<string, boolean> = {}
      const expand = (entries: TraversedEntry[]): void => {
        for (const entry of entries) {
          expandedItems[entry.id] = true
          if ('children' in entry && entry.children) {
            expand(entry.children)
          }
        }
      }
      expand(navigation.children ?? [])

      const wrapper = mount(AsyncApiTraversedEntry, {
        props: {
          document: resolved,
          entries: navigation.children ?? [],
          expandedItems,
          eventBus: createWorkspaceEventBus(),
          options: {
            layout,
            hideModels: false,
            expandAllSchemaProperties: true,
            schemaKeyboardNav: false,
            orderSchemaPropertiesBy: 'preserve',
            orderRequiredPropertiesFirst: true,
          },
        },
      })

      expect(wrapper.find('[aria-label="Message Traits"]').exists()).toBe(false)
      expect(wrapper.find('[aria-label="Operation Traits"]').exists()).toBe(false)
      const messagesSection = wrapper.get('[id="components/~components/messages"]')
      expect(messagesSection.attributes('aria-label')).toBe('Messages')
      if (layout === 'classic') {
        const toggle = messagesSection.get('button[aria-labelledby]')
        expect(toggle.attributes('aria-expanded')).toBe('true')
      }

      const message = messagesSection.getComponent(Message)
      expect(message.text()).toContain('planetId')
      expect(message.text()).toContain('traceId')
      expect(message.get('pre').text()).toBe('{\n  "traceId": "example-trace"\n}')
    },
  )

  /**
   * Tag groups are rendered through the flatten branch in modern layout, so they
   * must not count toward the sibling-tag total. If they did, a lone regular tag
   * sitting next to a tag group would get `moreThanOneTag = true` and `ModernLayout`
   * would hide its body behind a "Show more" button while collapsed.
   */
  it('does not count sibling tag groups when computing moreThanOneTag', () => {
    const entries: TraversedEntry[] = [
      {
        id: 'tag',
        type: 'tag',
        title: 'Only Tag',
        name: 'only-tag',
        isGroup: false,
        children: [],
      },
      {
        id: 'group',
        type: 'tag',
        title: 'A Group',
        name: 'a-group',
        isGroup: true,
        children: [],
      },
    ]

    const wrapper = mount(AsyncApiTraversedEntry, {
      props: {
        entries,
        document,
        // `Lazy` only renders its slot when the entry is expanded; mark both
        // so the assertion can see the rendered `<Tag>` for the regular tag.
        expandedItems: { tag: true, group: true },
        options: {
          layout: 'modern',
          hideModels: false,
          expandAllSchemaProperties: false,
          schemaKeyboardNav: false,
          orderSchemaPropertiesBy: 'preserve',
          orderRequiredPropertiesFirst: true,
        },
        eventBus: null as never,
      },
    })

    const tagComponents = wrapper.findAllComponents({ name: 'Tag' })
    expect(tagComponents).toHaveLength(1)
    expect(tagComponents[0]?.props('moreThanOneTag')).toBe(false)
  })
})
