import { ParameterListItem } from '@scalar/blocks/operation/reference'
import type { AsyncApiDocument } from '@scalar/types/asyncapi/3.1'
import { traverseAsyncApiDocument } from '@scalar/workspace-store/navigation'
import type { TraversedAsyncApiChannel, TraversedAsyncApiMessage } from '@scalar/workspace-store/schemas/navigation'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'

import { PLUGIN_MANAGER_SYMBOL, createPluginManager } from '@/plugins'

import Channel from './Channel.vue'
import Message from './Message.vue'

function createChannel(overrides: Partial<TraversedAsyncApiChannel> = {}): TraversedAsyncApiChannel {
  return {
    type: 'asyncapi-channel',
    id: 'doc/channel/userSignedUp',
    title: 'User signups',
    channelName: 'userSignedUp',
    channelAddress: 'user/signedup',
    ...overrides,
  }
}

function createDocument(channelDescription?: string): AsyncApiDocument {
  return {
    asyncapi: '3.0.0',
    info: { title: 'Streaming API', version: '1.0.0' },
    'x-scalar-original-document-hash': '',
    channels: {
      userSignedUp: {
        address: 'user/signedup',
        description: channelDescription,
      },
    },
  } as AsyncApiDocument
}

function createDocumentWithChannel(channel: Record<string, unknown>): AsyncApiDocument {
  return {
    asyncapi: '3.0.0',
    info: { title: 'Streaming API', version: '1.0.0' },
    'x-scalar-original-document-hash': '',
    channels: { userSignedUp: channel },
  } as AsyncApiDocument
}

vi.unmock('@/plugins/hooks/usePluginManager')

describe('Channel', () => {
  it.each(['modern', 'classic'] as const)('renders plugin header actions with the channel context in %s', (layout) => {
    const ConnectButton = {
      props: ['document', 'entry', 'channel', 'eventBus', 'options'],
      setup: (props: Record<string, any>) => () =>
        h('button', { class: 'connect' }, `Connect ${props.entry.channelName} ${props.channel.address}`),
    }
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        layout,
        isCollapsed: false,
        eventBus: null,
        document: createDocumentWithChannel({ address: 'orders' }),
      },
      global: {
        provide: {
          [PLUGIN_MANAGER_SYMBOL]: createPluginManager({
            plugins: [
              () => ({
                name: 'connect',
                extensions: [],
                views: {
                  'asyncapi.channel.actions': [{ component: ConnectButton }],
                  // Operation actions must not show up in the channel header
                  'asyncapi.operation.actions': [{ component: { render: () => h('button', { class: 'try' }, 'Try') } }],
                },
              }),
            ],
          }),
        },
      },
    })

    expect(wrapper.findAll('button.connect').map((button) => button.text())).toEqual(['Connect userSignedUp orders'])
    expect(wrapper.find('button.try').exists()).toBe(false)
  })

  it.each(['modern', 'classic'] as const)('renders selected referenced extensions in %s', async (layout) => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        layout,
        isCollapsed: false,
        eventBus: null,
        document: createDocumentWithChannel({
          $ref: '#/components/channels/orders',
          'x-meta': 'ignored sibling',
          '$ref-value': { address: 'orders', 'x-meta': { owner: 'orders-team' }, 'x-null': null, 'x-hidden': 'secret' },
        }),
        options: { showExtensions: ['x-null', 'x-meta'] },
      },
    })
    expect(wrapper.text()).toContain('orders-team')
    expect(wrapper.text()).toContain('x-null:null')
    expect(wrapper.text()).not.toContain('ignored sibling')
    expect(wrapper.text()).not.toContain('secret')
    await wrapper.setProps({ options: { showExtensions: [] } })
    expect(wrapper.text()).not.toContain('orders-team')
    expect(wrapper.text()).not.toContain('x-null')
  })

  it.each(['modern', 'classic'] as const)('omits redundant channel tags in %s', (layout) => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        layout,
        isCollapsed: false,
        eventBus: null,
        document: createDocumentWithChannel({
          address: 'orders',
          tags: [{ name: 'Orders', description: 'Follow the order lifecycle.' }],
        }),
      },
    })

    expect(wrapper.text()).not.toContain('Orders')
    expect(wrapper.text()).not.toContain('Follow the order lifecycle.')
  })

  it.each(['modern', 'classic'] as const)('renders referenced channel bindings in %s', (layout) => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        layout,
        isCollapsed: false,
        eventBus: null,
        document: createDocumentWithChannel({
          address: 'orders',
          bindings: {
            $ref: '#/components/channelBindings/common',
            '$ref-value': { kafka: { topic: 'orders', partitions: 3 } },
          },
        }),
      },
    })
    expect(wrapper.text()).toContain('Bindings')
    expect(wrapper.text()).toContain('partitions')
    expect(wrapper.text()).toContain('3')
  })

  it.each(['modern', 'classic'] as const)(
    'shows title, actual address and description without a redundant summary in %s',
    (layout) => {
      const wrapper = mount(Channel, {
        props: {
          channel: createChannel(),
          document: createDocumentWithChannel({
            title: 'User signups',
            address: 'users.{tenantId}.signedup',
            summary: 'Account lifecycle notifications',
            description: 'Read **every** signup.',
          }),
          layout,
          isCollapsed: false,
          eventBus: null,
        },
      })
      expect(wrapper.get('h1').text()).toBe('User signups')
      expect(wrapper.get('dt').text()).toBe('Address')
      expect(wrapper.get('dd code').text()).toBe('users.{tenantId}.signedup')
      expect(wrapper.text()).not.toContain('Account lifecycle notifications')
      expect(wrapper.get('strong').text()).toBe('every')
      wrapper.unmount()
    },
  )

  it.each(['modern', 'classic'] as const)('uses a summary once as the heading or body fallback in %s', (layout) => {
    for (const title of [undefined, 'User signups']) {
      const wrapper = mount(Channel, {
        props: {
          channel: createChannel(),
          document: createDocumentWithChannel({ title, summary: 'Account lifecycle notifications' }),
          layout,
          isCollapsed: false,
          eventBus: null,
        },
      })
      expect(wrapper.get('h1').text()).toBe(title ?? 'Account lifecycle notifications')
      expect(wrapper.text().split('Account lifecycle notifications').length - 1).toBe(1)
      wrapper.unmount()
    }
  })

  it.each(['modern', 'classic'] as const)('distinguishes unknown addresses from identifiers in %s', async (layout) => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel({ channelAddress: 'userSignedUp' }),
        document: createDocumentWithChannel({ summary: 'Account lifecycle notifications' }),
        layout,
        isCollapsed: false,
        eventBus: null,
      },
    })
    for (const address of [undefined, null, '', '  events  ']) {
      await wrapper.setProps({ document: createDocumentWithChannel({ address }) })
      expect(wrapper.get('dd code').element.textContent).toBe(address ?? 'Unknown')
      expect(wrapper.get('h1').text()).toBe('userSignedUp')
    }
    wrapper.unmount()
  })

  it.each(['modern', 'classic'] as const)('reads metadata from a resolved channel reference in %s', (layout) => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        document: createDocumentWithChannel({
          $ref: '#/components/channels/signups',
          '$ref-value': { title: 'Signup events', address: 'signup.events', summary: 'New accounts' },
        }),
        layout,
        isCollapsed: false,
        eventBus: null,
      },
    })
    expect(wrapper.get('h1').text()).toBe('Signup events')
    expect(wrapper.get('dd code').text()).toBe('signup.events')
    expect(wrapper.text()).toContain('New accounts')
    wrapper.unmount()
  })

  it.each(['modern', 'classic'] as const)('renders and expands direct messages in the %s layout', (layout) => {
    const id = 'doc/channel/userSignedUp/message/signup'
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel({
          children: [
            { type: 'asyncapi-message', id, title: 'Signup', messageName: 'signup', channelName: 'userSignedUp' },
          ],
        }),
        document: createDocumentWithChannel({
          address: 'user/signedup',
          messages: {
            signup: {
              title: 'Signup',
              description: 'A new account',
              payload: { type: 'string' },
              examples: [{ payload: 'alice' }],
            },
          },
        }),
        layout,
        isCollapsed: false,
        eventBus: null,
        expandedItems: { [id]: true },
      },
    })
    expect(wrapper.getComponent(Message).props('expandedItems')).toStrictEqual({ [id]: true })
    expect(wrapper.findAllComponents(Message).length).toBe(1)
    expect(wrapper.getComponent(Message).get('h3').text()).toBe('Signup')
    expect(wrapper.text()).toContain('A new account')
    expect(wrapper.text()).toContain('alice')
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(false)
  })

  // These mount a Channel on its own, so it is the top of its page and its
  // heading is an h1. Inside a full reference it resolves to h2 — see
  // features/document-outline.
  it('renders the channel address as the heading and the description below', () => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        document: createDocument('Fired whenever a user signs up.'),
        layout: 'modern',
        isCollapsed: false,
        eventBus: null,
      },
    })

    const heading = wrapper.find('h1')
    expect(heading.text()).toContain('user/signedup')
    expect(wrapper.text()).toContain('Fired whenever a user signs up.')
  })

  it('renders without a description when the channel has none', () => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        document: createDocument(),
        layout: 'modern',
        isCollapsed: false,
        eventBus: null,
      },
    })

    const heading = wrapper.find('h1')
    expect(heading.text()).toContain('user/signedup')
  })

  it('prefers channel.title over the address when present', () => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        document: createDocumentWithChannel({
          address: 'user/signedup',
          title: 'User signups',
        }),
        layout: 'modern',
        isCollapsed: false,
        eventBus: null,
      },
    })

    expect(wrapper.find('h1').text()).toContain('User signups')
    expect(wrapper.find('h1').text()).not.toContain('user/signedup')
  })

  it('falls back to the channel key when neither title nor address is set', () => {
    const wrapper = mount(Channel, {
      props: {
        // Simulate the traversal fallback: address-less channels get `channelName` as `channelAddress`.
        channel: createChannel({ channelAddress: 'userSignedUp' }),
        document: createDocumentWithChannel({}),
        layout: 'modern',
        isCollapsed: false,
        eventBus: null,
      },
    })

    expect(wrapper.find('h1').text()).toContain('userSignedUp')
  })

  it('renders an accordion wrapper for the classic layout', () => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        document: createDocument('Classic layout description.'),
        layout: 'classic',
        isCollapsed: false,
        eventBus: null,
      },
    })

    expect(wrapper.findComponent({ name: 'SectionContainerAccordion' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('user/signedup')
    expect(wrapper.text()).toContain('Classic layout description.')
  })

  it('renders channel address parameters', () => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel({ channelAddress: 'user/{userId}/signedup' }),
        document: createDocumentWithChannel({
          address: 'user/{userId}/signedup',
          parameters: {
            userId: { description: 'The unique user identifier' },
          },
        }),
        layout: 'modern',
        isCollapsed: false,
        eventBus: null,
      },
    })

    expect(wrapper.text()).toContain('Parameters')
    expect(wrapper.text()).toContain('userId')
    expect(wrapper.text()).toContain('The unique user identifier')
  })

  it.each(['modern', 'classic'] as const)('renders parameter locations as literal code in the %s layout', (layout) => {
    const payloadLocation = '$message.payload#/user/<id>`'
    const headerLocation = '$message.header#/tenant'
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel({ channelAddress: 'users/{userId}/{tenant}/{region}/{missing}' }),
        document: createDocumentWithChannel({
          address: 'users/{userId}/{tenant}/{region}/{missing}',
          parameters: {
            userId: {
              description: 'The unique user identifier',
              location: payloadLocation,
              enum: ['alice', 'bob'],
              default: 'alice',
              examples: ['bob'],
            },
            tenant: {
              $ref: '#/components/parameters/tenant',
              '$ref-value': { location: headerLocation },
            },
            region: { description: 'No location supplied' },
            missing: { $ref: '#/components/parameters/missing' },
          },
        }),
        layout,
        isCollapsed: false,
        eventBus: null,
      },
    })

    const rows = wrapper.findAllComponents(ParameterListItem)
    const locations = rows.map((row) =>
      row
        .findAll('code')
        .map((code) => code.text())
        .filter((text) => text.startsWith('$message.')),
    )
    expect(locations).toStrictEqual([[payloadLocation], [headerLocation], [], []])
    expect(rows.map((row) => row.text().includes('Location:'))).toStrictEqual([true, true, false, false])
    expect(rows[0]?.text()).toContain('The unique user identifier')
    expect(rows[0]?.text()).toContain('required')
    expect(rows[0]?.text()).toContain('alice')
    expect(rows[0]?.text()).toContain('bob')
    expect(wrapper.find('id').exists()).toBe(false)
    expect(rows[3]?.text()).toContain('missing')
  })

  it('does not render a parameters section when the channel has none', () => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        document: createDocument(),
        layout: 'modern',
        isCollapsed: false,
        eventBus: null,
      },
    })

    expect(wrapper.text()).not.toContain('Parameters')
  })

  const documentWithOperation = (): AsyncApiDocument =>
    ({
      asyncapi: '3.0.0',
      info: { title: 'Streaming API', version: '1.0.0' },
      'x-scalar-original-document-hash': '',
      channels: { userSignedUp: { address: 'user/signedup' } },
      operations: {
        onUserSignedUp: { action: 'receive', channel: { $ref: '#/channels/userSignedUp' } },
      },
    }) as unknown as AsyncApiDocument

  const channelWithOperation = (): TraversedAsyncApiChannel =>
    createChannel({
      children: [
        {
          type: 'asyncapi-operation',
          id: 'doc/channel/userSignedUp/operation/onUserSignedUp',
          title: 'On user signed up',
          operationName: 'onUserSignedUp',
          action: 'receive',
          channelName: 'userSignedUp',
          channelAddress: 'user/signedup',
        },
      ],
    })

  it('renders operation children nested under the channel in the modern layout', () => {
    const wrapper = mount(Channel, {
      props: {
        channel: channelWithOperation(),
        document: documentWithOperation(),
        layout: 'modern',
        isCollapsed: false,
        eventBus: null,
      },
    })

    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('On user signed up')
  })

  it('renders operation children nested under the channel in the classic layout', () => {
    const wrapper = mount(Channel, {
      props: {
        channel: channelWithOperation(),
        document: documentWithOperation(),
        layout: 'classic',
        isCollapsed: false,
        eventBus: null,
      },
    })

    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('On user signed up')
  })

  const documentWithServers = (channel: Record<string, unknown> = { address: 'user/signedup' }): AsyncApiDocument =>
    ({
      asyncapi: '3.0.0',
      info: { title: 'Streaming API', version: '1.0.0' },
      'x-scalar-original-document-hash': '',
      servers: {
        production: { host: 'galaxy.scalar.com', protocol: 'wss' },
        development: { host: 'localhost', protocol: 'ws' },
      },
      channels: { userSignedUp: channel },
    }) as unknown as AsyncApiDocument

  it.each(['modern', 'classic'] as const)(
    'renders server and protocol labels for every document server in the %s layout',
    (layout) => {
      const wrapper = mount(Channel, {
        props: {
          channel: createChannel(),
          document: documentWithServers(),
          layout,
          isCollapsed: false,
          eventBus: null,
        },
      })

      const text = wrapper.text()
      expect(text).toContain('production')
      expect(text).toContain('development')
      expect(text).toContain('wss')
      expect(text).toContain('ws')
    },
  )

  it('restricts labels to the servers the channel declares', () => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        document: documentWithServers({
          address: 'user/signedup',
          servers: [{ $ref: '#/servers/production' }],
        }),
        layout: 'modern',
        isCollapsed: false,
        eventBus: null,
      },
    })

    const text = wrapper.text()
    expect(text).toContain('production')
    expect(text).toContain('wss')
    expect(text).not.toContain('development')
  })

  it('de-duplicates protocols shared across servers', () => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        document: {
          asyncapi: '3.0.0',
          info: { title: 'Streaming API', version: '1.0.0' },
          'x-scalar-original-document-hash': '',
          servers: {
            primary: { host: 'a.example.com', protocol: 'wss' },
            secondary: { host: 'b.example.com', protocol: 'wss' },
          },
          channels: { userSignedUp: { address: 'user/signedup' } },
        } as unknown as AsyncApiDocument,
        layout: 'modern',
        isCollapsed: false,
        eventBus: null,
      },
    })

    // Both server names show, but the shared protocol only renders once.
    expect(wrapper.findAll('.async-api-label--protocol')).toHaveLength(1)
  })

  // Regression: both layouts must forward `expandedItems` to Operation so sidebar
  // navigation can expand the nested message accordions.
  it.each(['modern', 'classic'] as const)('forwards expandedItems to the operation in the %s layout', (layout) => {
    const expandedItems = { 'doc/channel/userSignedUp/operation/onUserSignedUp': true }
    const wrapper = mount(Channel, {
      props: {
        channel: channelWithOperation(),
        document: documentWithOperation(),
        layout,
        isCollapsed: false,
        eventBus: null,
        expandedItems,
      },
    })

    const operation = wrapper.findComponent({ name: 'Operation' })
    expect(operation.exists()).toBe(true)
    // The original bug passed a disconnected empty object here; assert the map is forwarded.
    expect(operation.props('expandedItems')).toEqual(expandedItems)
  })

  it.each(['modern', 'classic'] as const)(
    'renders and expands channel catalog messages without widening operation subsets in the %s layout',
    async (layout) => {
      const document = {
        asyncapi: '3.1.0',
        info: { title: 'Catalog', version: '1.0.0' },
        'x-scalar-original-document-hash': '',
        channels: {
          events: {
            address: '/events',
            messages: {
              eventA: { title: 'Event A', description: 'Supported by Listen' },
              eventB: { title: 'Event B', description: 'Channel-only details' },
            },
          },
        },
        operations: {
          listen: {
            action: 'receive',
            title: 'Listen',
            channel: { $ref: '#/channels/events' },
            messages: [{ $ref: '#/channels/events/messages/eventA' }],
          },
        },
      } satisfies AsyncApiDocument
      const navigation = traverseAsyncApiDocument('catalog', document)
      const channel = navigation.children?.find((entry) => entry.type === 'asyncapi-channel')
      if (channel?.type !== 'asyncapi-channel') {
        throw new Error('Expected the catalog channel')
      }
      const messageId = 'catalog/channel/events/message/eventb'
      const wrapper = mount(Channel, {
        props: { channel, document, layout, isCollapsed: false, eventBus: null },
      })

      expect(
        wrapper
          .getComponent({ name: 'Operation' })
          .findAllComponents(Message)
          .map((message) => (message.props('message') as TraversedAsyncApiMessage).messageName),
      ).toStrictEqual(['eventA'])
      expect(wrapper.findAllComponents(Message).map((message) => message.props('message').id)).toStrictEqual([
        'catalog/channel/events/operation/listen/message/eventa',
        messageId,
      ])
      expect(wrapper.text()).toContain('Other Channel Messages')
      expect(wrapper.text()).not.toContain('Channel-only details')
      await wrapper.setProps({ expandedItems: { [messageId]: false } })
      expect(wrapper.text()).not.toContain('Channel-only details')
      await wrapper.setProps({ expandedItems: { [messageId]: true } })
      expect(wrapper.text()).toContain('Channel-only details')
      expect(wrapper.findAll('h1,h2,h3,h4,h5,h6').map((heading) => heading.text())).toStrictEqual([
        '/events',
        'Listen',
        'Messages',
        'Event A',
        'Other Channel Messages',
        'Event B',
      ])
    },
  )

  it.each(['modern', 'classic'] as const)('renders message-only channels in the %s layout', (layout) => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel({
          children: [
            {
              type: 'asyncapi-message',
              id: 'catalog-message',
              title: 'Signup',
              channelName: 'userSignedUp',
              messageName: 'signup',
            },
          ],
        }),
        document: createDocumentWithChannel({ address: 'user/signedup', messages: { signup: { title: 'Signup' } } }),
        layout,
        isCollapsed: false,
        eventBus: null,
      },
    })
    expect(
      wrapper
        .findAllComponents(Message)
        .map((message) => (message.props('message') as TraversedAsyncApiMessage).messageName),
    ).toStrictEqual(['signup'])
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(false)
    expect(wrapper.findAll('h1,h2,h3').map((heading) => heading.text())).toStrictEqual([
      'user/signedup',
      'Messages',
      'Signup',
    ])
  })

  it('omits the channel catalog heading when there are no visible catalog messages', () => {
    const wrapper = mount(Channel, {
      props: {
        channel: createChannel(),
        document: createDocument(),
        layout: 'modern',
        isCollapsed: false,
        eventBus: null,
      },
    })
    expect(wrapper.text()).not.toContain('Other Channel Messages')
  })

  it.each(['modern', 'classic'] as const)(
    'supports default, custom, and empty actions while collapsed in %s',
    (layout) => {
      const props = { channel: createChannel(), document: createDocument(), layout, isCollapsed: true, eventBus: null }
      const wrapper = mount(Channel, { props })
      expect(wrapper.text()).toContain('Copy as Markdown')
      const copy = wrapper.findAll('button').find((item) => item.text() === 'Copy as Markdown')!
      expect(copy.element.parentElement?.closest('button')).toBeNull()
      wrapper.unmount()

      const custom = mount(Channel, { props, slots: { actions: '<button>Custom action</button>' } })
      expect(custom.text()).toContain('Custom action')
      expect(custom.text()).not.toContain('Copy as Markdown')
      custom.unmount()

      const hidden = mount(Channel, { props, slots: { actions: () => [] } })
      expect(hidden.text()).not.toContain('Copy as Markdown')
      hidden.unmount()
    },
  )
})
