import { getExampleContent } from '@scalar/blocks/operation/reference'
import { SchemaProperty } from '@scalar/blocks/schema'
import { consoleErrorSpy, consoleWarnSpy } from '@scalar/helpers/testing/console-spies'
import { apiReferenceConfigurationSchema } from '@scalar/schemas/api-reference'
import { coerce } from '@scalar/validation'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { getResolvedPathItem } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { unpackProxyShallow } from '@scalar/workspace-store/helpers/unpack-proxy'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas'
import type {
  TraversedEntry,
  TraversedOperation,
  TraversedSchema,
  TraversedTag,
  TraversedWebhook,
} from '@scalar/workspace-store/schemas/navigation'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import {
  type OpenApiDocument,
  type SchemaObject,
  ServerObjectSchema,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { createServerWorkspaceStore } from '@scalar/workspace-store/server'
import { dynamicReferencesDocument } from '@test/fixtures/dynamic-references'
import type { ComponentProps } from '@test/utils/types'
import { renderToString } from '@vue/server-renderer'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type App, computed, createSSRApp, h, ref } from 'vue'

vi.mock('@/plugins/hooks/usePluginManager', () => ({
  usePluginManager: () => ({
    getSpecificationExtensions: vi.fn(),
  }),
}))

vi.mock('@/helpers/lazy-bus', () => ({
  getLazyPlaceholderHeight: () => undefined,
  requestLazyRender: () => undefined,
  setLazyPlaceholderHeight: () => undefined,
  scrollTargetId: ref(''),
  useLazyBus: () => ({
    isReady: computed(() => true),
  }),
}))

const { default: TraversedEntryComponent } = await import('./TraversedEntry.vue')

const mockDocument = {
  'x-scalar-original-document-hash': 'test-hash',
  openapi: '3.1.0' as const,
  info: {
    title: 'Test API',
    version: '1.0.0',
  },
  paths: {
    '/users': {
      get: {
        tags: ['users'],
        summary: 'Get Users',
        responses: { '200': { description: 'OK' } },
      },
      post: {
        tags: ['users'],
        summary: 'Create User',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/planets': {
      get: {
        tags: ['planets'],
        summary: 'Get Planets',
        responses: { '200': { description: 'OK' } },
      },
      post: {
        tags: ['planets'],
        summary: 'Create Planet',
        responses: { '201': { description: 'Created' } },
      },
    },
  },
  webhooks: {
    'user.created': {
      post: {
        summary: 'User Created',
        responses: { '200': { description: 'OK' } },
      },
    },
    'user.updated': {
      put: {
        summary: 'User Updated',
        responses: { '200': { description: 'OK' } },
      },
    },
  },
  tags: [
    {
      name: 'users',
      description: 'User management operations',
    },
    {
      name: 'planets',
      description: 'Planet management operations',
    },
  ],
  components: {
    schemas: {},
  },
  security: [],
}

const mockConfig = coerce(apiReferenceConfigurationSchema, {
  layout: 'modern',
  theme: 'default',
  hideModels: false,
  tagsSorter: 'alpha',
  operationsSorter: 'alpha',
})

const mockServer = coerceValue(ServerObjectSchema, {
  name: 'Test Server',
  url: 'https://api.example.com',
})

// Mock WorkspaceStore with documents
const mockStore = createWorkspaceStore({
  meta: {
    'x-scalar-active-document': 'default',
  },
})

await mockStore.addDocument({
  name: 'default',
  document: mockDocument,
})

const eventBus = createWorkspaceEventBus()

const makeMockProps = (entries: TraversedEntry[]): ComponentProps<typeof TraversedEntryComponent> => ({
  entries,
  selectedServer: mockServer,
  selectedClient: mockStore.workspace['x-scalar-default-client'],
  selectedExample: mockStore.workspace['x-scalar-default-example'],
  expandedItems: {},
  securitySchemes: {},
  eventBus,
  authStore: mockStore.auth,
  options: mockConfig,
  document: mockDocument,
  clientOptions: [],
})

const createMockOperation = (overrides: Partial<TraversedOperation> = {}): TraversedOperation => ({
  type: 'operation',
  id: 'operation-1',
  title: 'Get Users',
  method: 'get',
  path: '/users',
  ref: '#/paths/users/get',
  ...overrides,
})

const createMockWebhook = (overrides: Partial<TraversedWebhook> = {}): TraversedWebhook => ({
  type: 'webhook',
  id: 'webhook-1',
  title: 'User Created',
  method: 'post',
  name: 'user.created',
  ref: '#/webhooks/user.created/post',
  ...overrides,
})

const createMockTag = (overrides: Partial<TraversedTag> = {}): TraversedTag => ({
  type: 'tag',
  id: 'tag-1',
  title: 'Users',
  children: [],
  isGroup: false,
  name: 'users',
  ...overrides,
})

const createMockTagGroup = (overrides: Partial<TraversedTag> = {}): TraversedTag => ({
  type: 'tag',
  id: 'tag-group-1',
  title: 'Content Management',
  children: [],
  name: 'content-management',
  isGroup: true,
  ...overrides,
})

const createMockWebhookGroup = (overrides: Partial<TraversedTag> = {}): TraversedTag => ({
  type: 'tag',
  id: 'webhook-group-1',
  title: 'Webhooks',
  children: [],
  name: 'webhooks',
  isGroup: false,
  isWebhooks: true,
  ...overrides,
})

afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('TraversedEntry', () => {
  it('renders a single operation correctly', () => {
    const operation = createMockOperation()
    const entries: TraversedEntry[] = [operation]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    // Check that Operation component is rendered
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('Get Users')
  })

  it('renders multiple operations correctly', () => {
    const operations: TraversedEntry[] = [
      createMockOperation({ id: 'op-1', title: 'Get Users', path: '/users', method: 'get' }),
      createMockOperation({ id: 'op-2', title: 'Create User', path: '/users', method: 'post' }),
    ]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(operations),
    })

    const operationComponents = wrapper.findAllComponents({ name: 'Operation' })
    expect(operationComponents).toHaveLength(2)
    expect(wrapper.text()).toContain('Get Users')
    expect(wrapper.text()).toContain('Create User')
  })

  it('renders a single webhook correctly', () => {
    const webhook = createMockWebhook()
    const entries: TraversedEntry[] = [webhook]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    // Check that Operation component is rendered for webhooks
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('User Created')
  })

  it('renders multiple webhooks correctly', () => {
    const webhooks: TraversedEntry[] = [
      createMockWebhook({ id: 'webhook-1', name: 'user.created', method: 'post' }),
      createMockWebhook({ id: 'webhook-2', name: 'user.updated', method: 'put' }),
    ]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(webhooks),
    })

    const operationComponents = wrapper.findAllComponents({ name: 'Operation' })
    expect(operationComponents).toHaveLength(2)
    expect(wrapper.text()).toContain('User Created')
    expect(wrapper.text()).toContain('User Updated')
  })

  it('renders a regular tag correctly', () => {
    const tag = createMockTag()
    const entries: TraversedEntry[] = [tag]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    // Check that Tag component is rendered
    expect(wrapper.findComponent({ name: 'Tag' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('Users')
  })

  it('renders tag with children correctly', () => {
    const tag = createMockTag({
      children: [createMockOperation({ id: 'child-op-1', title: 'Get Users', path: '/users', method: 'get' })],
    })
    const entries: TraversedEntry[] = [tag]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    expect(wrapper.findComponent({ name: 'Tag' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('Get Users')
  })

  it('does not render tag when it has no children', () => {
    const tag = createMockTag({ children: [] })
    const entries: TraversedEntry[] = [tag]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    expect(wrapper.findComponent({ name: 'Tag' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(false)
  })

  it('renders tag group correctly', () => {
    const tagGroup = createMockTagGroup({
      children: [createMockOperation({ id: 'group-op-1', title: 'Get Users', path: '/users', method: 'get' })],
    })
    const entries: TraversedEntry[] = [tagGroup]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    // Tag groups render their children directly without a Tag wrapper
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('Get Users')
  })

  it('exposes the tag group id as a scroll anchor', () => {
    // Modern layout flattens tag groups, so the group needs its own anchor
    // element. Without it, selecting the group from search or the sidebar has
    // nothing to scroll to.
    const tagGroup = createMockTagGroup({
      id: 'tag-group/auth',
      children: [createMockOperation({ id: 'group-op-1', title: 'Get Users', path: '/users', method: 'get' })],
    })
    const entries: TraversedEntry[] = [tagGroup]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    expect(wrapper.find('#tag-group\\/auth').exists()).toBe(true)
  })

  it('renders empty tag group correctly', () => {
    const tagGroup = createMockTagGroup({ children: [] })
    const entries: TraversedEntry[] = [tagGroup]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    // Empty tag groups should not render anything
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(false)
  })

  it('renders webhook group correctly', () => {
    const webhookGroup = createMockWebhookGroup({
      children: [createMockWebhook({ id: 'group-webhook-1', name: 'user.created', method: 'post' })],
    })
    const entries: TraversedEntry[] = [webhookGroup]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    expect(wrapper.findComponent({ name: 'Tag' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('User Created')
  })

  it('renders empty webhook group correctly', () => {
    const webhookGroup = createMockWebhookGroup({ children: [] })
    const entries: TraversedEntry[] = [webhookGroup]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    expect(wrapper.findComponent({ name: 'Tag' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(false)
  })

  it('renders mixed entry types correctly', () => {
    const entries: TraversedEntry[] = [
      createMockOperation({ id: 'op-1', title: 'Get Users', path: '/users', method: 'get' }),
      createMockWebhook({ id: 'webhook-1', name: 'user.created', method: 'post' }),
      createMockTag({
        id: 'tag-1',
        title: 'Users',
        children: [createMockOperation({ id: 'tag-op-1', title: 'Create User', path: '/users', method: 'post' })],
      }),
    ]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    const operationComponents = wrapper.findAllComponents({ name: 'Operation' })
    expect(operationComponents).toHaveLength(3)
    expect(wrapper.text()).toContain('Get Users')
    expect(wrapper.text()).toContain('User Created')
    expect(wrapper.text()).toContain('Create User')

    expect(wrapper.findComponent({ name: 'Tag' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('Users')
  })

  it('passes moreThanOneTag as true when multiple tags exist', () => {
    const entries: TraversedEntry[] = [
      createMockTag({ id: 'tag-1', title: 'Users' }),
      createMockTag({ id: 'tag-2', title: 'Posts' }),
    ]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    const tagComponents = wrapper.findAllComponents({ name: 'Tag' })
    expect(tagComponents).toHaveLength(2)

    // Check that moreThanOneTag prop is passed correctly
    tagComponents.forEach((tagComponent) => {
      expect(tagComponent.props('moreThanOneTag')).toBe(true)
    })
  })

  it('passes moreThanOneTag as false when only one tag exists', () => {
    const entries: TraversedEntry[] = [createMockTag({ id: 'tag-1', title: 'Users' })]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    const tagComponent = wrapper.findComponent({ name: 'Tag' })
    expect(tagComponent.exists()).toBe(true)
    expect(tagComponent.props('moreThanOneTag')).toBe(false)
  })

  it('handles empty entries array', () => {
    const entries: TraversedEntry[] = []

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    expect(wrapper.findComponent({ name: 'Tag' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(false)
  })

  it('does not reserve space for description entries, which the introduction renders', () => {
    const entries: TraversedEntry[] = [
      {
        type: 'text',
        id: 'description/introduction',
        title: 'Introduction',
        children: [{ type: 'text', id: 'description/getting-started', title: 'Getting started' }],
      },
      createMockTag({ children: [createMockOperation()] }),
    ]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    // Only the tag gets a lazy container. An empty one for the introduction would stand in for it
    // with a placeholder above the first tag and collapse once rendered, shifting the page (#11513).
    const lazyContainers = wrapper.findAll('[data-testid="lazy-container"]')
    expect(lazyContainers).toHaveLength(2)
    expect(wrapper.findComponent({ name: 'Tag' }).exists()).toBe(true)
    expect(wrapper.find('[id="description/introduction"]').exists()).toBe(false)
  })

  it('handles undefined children in tag', () => {
    const tag = createMockTag({ children: undefined as any })
    const entries: TraversedEntry[] = [tag]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    expect(wrapper.findComponent({ name: 'Tag' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(false)
  })

  it('handles undefined children in tag group', () => {
    const tagGroup = createMockTagGroup({ children: undefined as any })
    const entries: TraversedEntry[] = [tagGroup]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    expect(wrapper.findComponent({ name: 'Operation' }).exists()).toBe(false)
  })

  it('passes correct props to Operation component', () => {
    const operation = createMockOperation()
    const entries: TraversedEntry[] = [operation]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    const operationComponent = wrapper.findComponent({ name: 'Operation' })
    expect(operationComponent.props('path')).toBe('/users')
    expect(operationComponent.props('method')).toBe('get')
    expect(operationComponent.props('id')).toBe('operation-1')
    expect(operationComponent.props('server')).toStrictEqual(mockServer)
  })

  it('hands each operation and webhook, nested ones too, the prompt the host makes for it', () => {
    const nested = createMockOperation({ id: 'operation-2', title: 'Create User', method: 'post' })
    const entries: TraversedEntry[] = [
      createMockOperation(),
      createMockWebhook(),
      createMockTag({ children: [nested] }),
    ]
    const openInPrompt = (entry: TraversedOperation | TraversedWebhook): string => `Read the page about ${entry.title}`

    const wrapper = mount(TraversedEntryComponent, {
      props: { ...makeMockProps(entries), openInPrompt },
    })

    expect(
      wrapper.findAllComponents({ name: 'Operation' }).map((operation) => operation.props('openInPrompt')),
    ).toEqual(['Read the page about Get Users', 'Read the page about User Created', 'Read the page about Create User'])
  })

  it('renders Open in alike on the server and in the browser when the host makes the prompt', async () => {
    const entries: TraversedEntry[] = [createMockOperation()]
    const openInPrompt = (entry: TraversedOperation | TraversedWebhook): string => `Read the page about ${entry.title}`
    const createApp = (apiDocument: typeof mockDocument & { 'x-scalar-original-source-url'?: string }): App =>
      createSSRApp({
        render: () => h(TraversedEntryComponent, { ...makeMockProps(entries), document: apiDocument, openInPrompt }),
      })
    const hydrationMessages = (): string[] =>
      [...consoleWarnSpy.mock.calls, ...consoleErrorSpy.mock.calls]
        .map((args) => args.map(String).join(' '))
        .filter((message) => message.includes('Hydration'))

    // A host can render on the server from a document it has at hand, where the browser loads it from a URL
    // that the store records as its source, which is enough for Open in to show
    const serverHtml = await renderToString(createApp(mockDocument))
    const container = document.createElement('div')
    container.innerHTML = serverHtml
    document.body.append(container)
    consoleWarnSpy.mockClear()
    consoleErrorSpy.mockClear()

    const app = createApp({ ...mockDocument, 'x-scalar-original-source-url': 'https://docs.example.com/openapi.json' })
    try {
      app.mount(container)
      await flushPromises()

      expect(serverHtml).toContain('operation-open-in')
      expect(hydrationMessages()).toEqual([])
    } finally {
      app.unmount()
      container.remove()
    }
  })

  it('passes correct props to Tag component', () => {
    const tag = createMockTag()
    const entries: TraversedEntry[] = [tag]

    const wrapper = mount(TraversedEntryComponent, {
      props: makeMockProps(entries),
    })

    const tagComponent = wrapper.findComponent({ name: 'Tag' })
    expect(tagComponent.props('tag')).toEqual(tag)
    expect(tagComponent.props('moreThanOneTag')).toBe(false)
  })

  it('renders the target schema of a plain reference alias model', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'aliases',
      document: {
        openapi: '3.1.0',
        info: { title: 'Alias models', version: '1' },
        components: {
          schemas: {
            User: {
              type: 'object',
              description: 'The aliased user record',
              properties: { email: { type: 'string', description: 'The user contact address' } },
            },
            UserAlias: { $ref: '#/components/schemas/User' },
          },
        },
      },
    })
    const model: TraversedSchema = {
      type: 'model',
      id: 'model-user-alias',
      title: 'UserAlias',
      name: 'UserAlias',
      ref: '#/components/schemas/UserAlias',
    }
    const wrapper = mount(TraversedEntryComponent, {
      props: {
        ...makeMockProps([model]),
        document: store.workspace.documents.aliases as OpenApiDocument,
        expandedItems: { 'model-user-alias': true },
      },
    })

    expect(wrapper.text()).toContain('UserAlias')
    expect(wrapper.text()).toContain('The aliased user record')
    expect(wrapper.text()).toContain('email')
    expect(wrapper.text()).toContain('The user contact address')
  })

  it('does not render an unresolved sparse model reference', async () => {
    const model: TraversedSchema = {
      type: 'model',
      id: 'sparse-model',
      title: 'SparseModel',
      name: 'SparseModel',
      ref: '#/components/schemas/SparseModel',
    }
    const props = makeMockProps([model])
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'sparse',
      document: { openapi: '3.1.0', info: { title: 'Sparse models', version: '1' }, components: { schemas: {} } },
    })
    const document = store.workspace.documents.sparse as OpenApiDocument
    // Sparse chunks arrive before their referenced document has been loaded. Workspace proxies
    // expose a virtual $ref-value property even when its target is still unavailable.
    Object.assign(document.components?.schemas ?? {}, { SparseModel: { $ref: './unloaded.json' } })
    const sparse = document.components!.schemas!.SparseModel!
    expect('$ref-value' in sparse).toBe(true)
    expect(Reflect.get(sparse, '$ref-value')).toBeUndefined()
    const wrapper = mount(TraversedEntryComponent, { props: { ...props, document } })
    expect(wrapper.findComponent({ name: 'Model' }).exists()).toBe(false)
  })

  // A model whose item type is bound with a `$dynamicRef`/`$dynamicAnchor` (a named `Paginated<User>`).
  // The model must render the bound `User` shape, not the template's empty placeholder. See #9883.
  it('renders the bound item type for a named $dynamicRef binding schema', async () => {
    const store = createWorkspaceStore({ meta: { 'x-scalar-active-document': 'default' } })
    await store.addDocument({
      name: 'default',
      document: {
        openapi: '3.1.0',
        info: { title: 'DynamicRef', version: '1.0.0' },
        components: {
          schemas: {
            User: {
              description: 'Bound user record',
              type: 'object',
              required: ['id', 'email'],
              properties: { id: { type: 'string' }, email: { type: 'string', format: 'email' } },
            },
            PaginatedTemplate: {
              $id: 'https://example.com/schemas/PaginatedTemplate',
              $defs: { itemType: { $dynamicAnchor: 'itemType', not: true } },
              type: 'object',
              required: ['items'],
              properties: { items: { type: 'array', items: { $dynamicRef: '#itemType' } } },
            },
            PaginatedUserResponse: {
              $id: 'https://example.com/schemas/PaginatedUserResponse',
              // The key differs from the anchor: binding depends on $dynamicAnchor, not the $defs key.
              $defs: { boundItemType: { $dynamicAnchor: 'itemType', $ref: '#/components/schemas/User' } },
              $ref: '#/components/schemas/PaginatedTemplate',
            },
          },
        },
      },
    })

    const model: TraversedSchema = {
      type: 'model',
      id: 'model-paginated-user-response',
      title: 'PaginatedUserResponse',
      name: 'PaginatedUserResponse',
      ref: '#/components/schemas/PaginatedUserResponse',
    }

    const wrapper = mount(TraversedEntryComponent, {
      props: {
        entries: [model],
        selectedServer: mockServer,
        selectedClient: store.workspace['x-scalar-default-client'],
        selectedExample: store.workspace['x-scalar-default-example'],
        // Expand the model and its properties so the nested item type renders without driving disclosures.
        expandedItems: { 'model-paginated-user-response': true },
        securitySchemes: {},
        eventBus,
        authStore: store.auth,
        options: coerce(apiReferenceConfigurationSchema, {
          layout: 'modern',
          hideModels: false,
          expandAllSchemaProperties: true,
        }),
        document: store.workspace.documents['default'] as OpenApiDocument,
        clientOptions: [],
      },
    })

    expect(wrapper.text()).toContain('PaginatedUserResponse')
    expect(wrapper.text()).toContain('Bound user record')
    expect(wrapper.text()).toContain('email')
  })

  it('renders the same URI-qualified dynamic bindings and static fallbacks as JSON and XML examples', async () => {
    const store = createWorkspaceStore({ meta: { 'x-scalar-active-document': 'default' } })
    await store.addDocument({ name: 'default', document: dynamicReferencesDocument })
    const document = store.workspace.documents.default as OpenApiDocument
    const result = document.components!.schemas!.Result as SchemaObject
    expect(result.$id).toBe('https://example.com/bindings/result.json')
    const wrapper = mount(TraversedEntryComponent, {
      props: {
        document,
        selectedServer: mockServer,
        selectedClient: store.workspace['x-scalar-default-client'],
        selectedExample: store.workspace['x-scalar-default-example'],
        securitySchemes: {},
        eventBus,
        authStore: store.auth,
        clientOptions: [],
        entries: [
          createMockOperation({ id: 'get-items', title: 'Get items', path: '/items', ref: '#/paths/~1items/get' }),
        ],
        expandedItems: { 'get-items': true },
        options: coerce(apiReferenceConfigurationSchema, {
          layout: 'modern',
          expandAllResponses: true,
          expandAllSchemaProperties: true,
        }),
      },
    })

    const responseSchema = wrapper.getComponent({ name: 'ParameterListItem' })
    expect(
      responseSchema.findAllComponents(SchemaProperty).filter((row) => row.props('name') === 'bound'),
    ).toHaveLength(3)
    const schemaText = responseSchema.text()
    expect(schemaText).toContain('ordinary anchor')
    expect(schemaText).toContain('pointer value')
    const path = getResolvedPathItem(document.paths?.['/items'])
    const response = getResolvedRef(getResolvedRef(path?.get)?.responses?.['200'])
    expect(JSON.parse(getExampleContent(response?.content?.['application/json'], undefined)!)).toStrictEqual({
      fragment: { bound: 'selected' },
      relative: { bound: 'selected' },
      absolute: { bound: 'selected' },
      ordinary: 'ordinary anchor',
      pointer: 'pointer value',
      alias: 'pointer value',
      indirect: 'pointer value',
    })
    expect(
      getExampleContent(response?.content?.['application/xml'], undefined, {
        openapiVersion: '3.2.0',
        contentType: 'application/xml',
      }),
    ).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<result>\n' +
        '  <fragment bound="selected"/>\n' +
        '  <relative bound="selected"/>\n' +
        '  <absolute bound="selected"/>\n' +
        '  <ordinary>ordinary anchor</ordinary>\n' +
        '  <pointer>pointer value</pointer>\n' +
        '  <alias>pointer value</alias>\n' +
        '  <indirect>pointer value</indirect>\n' +
        '</result>',
    )
  })

  it('renders paginated planet examples and item fields after a server workspace round trip', async () => {
    const binding = {
      $defs: { itemType: { $dynamicAnchor: 'itemType', $ref: 'https://example.com/schemas/Planet' } },
      $ref: 'https://example.com/schemas/PaginatedResource',
    }
    const server = await createServerWorkspaceStore({
      mode: 'static',
      documents: [
        {
          name: 'galaxy',
          document: {
            openapi: '3.1.1',
            info: { title: 'Galaxy', version: '1.0.0' },
            paths: {
              '/planets': {
                get: {
                  responses: {
                    '200': {
                      description: 'OK',
                      content: {
                        'application/json': {
                          schema: { $id: 'https://example.com/schemas/PaginatedPlanets', ...binding },
                        },
                        'application/xml': {
                          schema: {
                            $id: 'https://example.com/schemas/PaginatedPlanetsXml',
                            xml: { name: 'planets' },
                            ...binding,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            components: {
              schemas: {
                PaginatedResource: {
                  $id: 'https://example.com/schemas/PaginatedResource',
                  $defs: { itemType: { $dynamicAnchor: 'itemType', not: {} } },
                  type: 'object',
                  properties: { data: { type: 'array', items: { $dynamicRef: '#itemType' } } },
                },
                Planet: {
                  $id: 'https://example.com/schemas/Planet',
                  type: 'object',
                  xml: { name: 'planet' },
                  properties: {
                    id: { type: 'integer', examples: [1], description: 'Planet identifier' },
                    name: { type: 'string', examples: ['Mars'], description: 'Planet name' },
                  },
                },
              },
            },
          },
        },
      ],
    })

    // Guides serializes the server document and reloads it into the rendering workspace.
    const store = createWorkspaceStore({ reactive: false })
    store.loadWorkspace({
      meta: {},
      documents: { galaxy: JSON.parse(JSON.stringify(unpackProxyShallow(server.getResolvedDocument('galaxy')))) },
      originalDocuments: {},
      intermediateDocuments: {},
      overrides: {},
      history: {},
      auth: {},
    })
    const document = store.workspace.documents.galaxy
    if (!isOpenApiDocument(document)) {
      throw new Error('Expected an OpenAPI document after the workspace round trip')
    }

    const path = getResolvedPathItem(document.paths?.['/planets'])
    const response = getResolvedRef(getResolvedRef(path?.get)?.responses?.['200'])
    expect(JSON.parse(getExampleContent(response?.content?.['application/json'], undefined)!)).toStrictEqual({
      data: [{ id: 1, name: 'Mars' }],
    })
    expect(
      getExampleContent(response?.content?.['application/xml'], undefined, {
        openapiVersion: '3.1.1',
        contentType: 'application/xml',
      }),
    ).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<planets>\n' +
        '  <planet>\n' +
        '    <id>1</id>\n' +
        '    <name>Mars</name>\n' +
        '  </planet>\n' +
        '</planets>',
    )

    const operation = createMockOperation({
      id: 'get-planets',
      title: 'Get planets',
      path: '/planets',
      ref: '#/paths/~1planets/get',
    })
    const wrapper = mount(TraversedEntryComponent, {
      props: {
        ...makeMockProps([operation]),
        document,
        authStore: store.auth,
        expandedItems: { 'get-planets': true },
        options: coerce(apiReferenceConfigurationSchema, {
          layout: 'modern',
          expandAllResponses: true,
          expandAllSchemaProperties: true,
        }),
      },
    })

    const schemaText = wrapper.getComponent({ name: 'ParameterListItem' }).text()
    expect(schemaText).toContain('Planet identifier')
    expect(schemaText).toContain('Planet name')
  })
})
