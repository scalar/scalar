import { REQUEST_BAR_THEME } from '@scalar/blocks/operation/reference'
import { enableConsoleError, enableConsoleWarn } from '@scalar/helpers/testing/console-spies'
import { apiReferenceConfigurationSchema } from '@scalar/schemas/api-reference'
import { coerce } from '@scalar/validation'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import {
  OpenAPIDocumentSchema,
  type OpenApiDocument,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type Component, computed, defineComponent, h, inject, markRaw, ref } from 'vue'

import OpenInButton from '@/features/operation-actions/OpenInButton.vue'
import { AGENT_CONTEXT_SYMBOL, type useAgent } from '@/hooks/use-agent'
import { PLUGIN_MANAGER_SYMBOL } from '@/plugins/hooks/usePluginManager'
import { createPluginManager } from '@/plugins/plugin-manager'

import Operation from './Operation.vue'

vi.unmock('@/plugins/hooks/usePluginManager')

type ExtractComponentProps<TComponent> = TComponent extends new () => { $props: infer P } ? P : never

const eventBus = createWorkspaceEventBus()
const workspaceStore = createWorkspaceStore()

/** The document every test mounts the operation from, unless it brings its own */
const createDefaultDocument = (): OpenApiDocument =>
  coerceValue(OpenAPIDocumentSchema, {
    openapi: '3.1.0',
    info: {
      title: 'Test API',
      version: '1.0.0',
    },
    paths: {
      '/users/{userId}': {
        get: {
          responses: {},
          operationId: 'getUserById',
          summary: 'Get user by ID',
        },
      },
    },
    components: {
      schemas: {},
    },
  })

/**
 * Helper function to mount the Operation component with default configuration.
 * Allows overriding specific props for testing different scenarios.
 */
const mountOperationWithConfig = (
  overrides: {
    specificationExtension?: Component
    plugins?: Parameters<typeof createPluginManager>[0]['plugins']
    /** A template, or a component such as one made with `defineComponent` */
    slots?: { actions?: string | (new () => unknown) }
    path?: string
    method?: string
    pathValue?: any
    server?: any
    options?: Partial<ExtractComponentProps<typeof Operation>['options']>
    document?: any
    clientOptions?: ExtractComponentProps<typeof Operation>['clientOptions']
    /** Values the API reference provides to its operations */
    provide?: Record<symbol, unknown>
    /** The Markdown of a host that publishes its own, for Copy as Markdown */
    getMarkdown?: () => Promise<string>
    /** The prompt of a host that publishes a page of its own, for Open in */
    openInPrompt?: string
  } = {},
) => {
  const defaultDocument = createDefaultDocument()

  const defaultConfig = coerce(apiReferenceConfigurationSchema, {
    layout: 'modern',
    theme: 'default',
    hideModels: false,
    showOperationId: false,
    hideTestRequestButton: false,
    expandAllResponses: false,
    expandAllSchemaProperties: false,
    orderRequiredPropertiesFirst: false,
    orderSchemaPropertiesBy: 'alpha',
    ...overrides.options,
  })

  const props: ExtractComponentProps<typeof Operation> = {
    specificationExtension: overrides.specificationExtension,
    id: 'test-operation',
    method: (overrides.method || 'get') as any,
    securitySchemes: {},
    options: defaultConfig,
    document: overrides.document || defaultDocument,
    path: overrides.path || '/users/{userId}',
    pathValue: overrides.pathValue !== undefined ? overrides.pathValue : defaultDocument.paths?.['/users/{userId}'],
    server: overrides.server !== undefined ? overrides.server : null,
    clientOptions: overrides.clientOptions ?? [],
    isCollapsed: false,
    authStore: workspaceStore.auth,
    isWebhook: false,
    selectedClient: 'c/fetch',
    selectedExample: '',
    eventBus,
    getMarkdown: overrides.getMarkdown,
    openInPrompt: overrides.openInPrompt,
  }

  return mount(Operation, {
    props: props,
    slots: overrides.slots,
    global: {
      provide: {
        [PLUGIN_MANAGER_SYMBOL]: createPluginManager({ plugins: overrides.plugins ?? [] }),
        ...overrides.provide,
      },
      stubs: {
        RouterLink: {
          name: 'RouterLink',
          template: '<a><slot /></a>',
        },
      },
    },
  })
}

describe('Operation', () => {
  it.each(['modern', 'classic'] as const)('keeps path and operation extensions separate in %s', (layout) => {
    const pathValue = {
      'x-owner': 'path-team',
      get: { 'x-owner': 'get-team', responses: { '200': { description: 'Success' } } },
      post: { 'x-owner': 'post-team', responses: { '200': { description: 'Success' } } },
    }
    for (const method of ['get', 'post']) {
      const wrapper = mountOperationWithConfig({ pathValue, method, options: { layout, showExtensions: ['x-owner'] } })
      expect(wrapper.text()).toContain('path-team')
      expect(wrapper.text()).not.toContain('Path: /users/{userId}')
      expect(wrapper.text()).toContain(`${method}-team`)
      wrapper.unmount()
    }
  })

  it.each(['modern', 'classic'] as const)('omits unselected path extensions in %s', (layout) => {
    const wrapper = mountOperationWithConfig({
      pathValue: { 'x-private': 'hidden', get: { responses: { '200': { description: 'Success' } } } },
      options: { layout },
    })
    expect(wrapper.text()).not.toContain('hidden')
  })

  it.each(['modern', 'classic'] as const)(
    'renders selected Paths Object extensions in each operation in %s',
    async (layout) => {
      const store = createWorkspaceStore()
      await store.addDocument({
        name: 'pets',
        document: {
          openapi: '3.0.1',
          info: { title: 'Pets', version: '1' },
          paths: {
            'x-origins': ['https://example.com'],
            'x-owner': 'Pet platform team',
            'x-hidden': 'secret',
            '/pet': {
              get: { responses: { '200': { description: 'Success' } } },
              post: { responses: { '200': { description: 'Success' } } },
            },
          },
        },
      })
      const document = store.workspace.documents.pets as OpenApiDocument
      for (const method of ['get', 'post']) {
        const wrapper = mountOperationWithConfig({
          document,
          path: '/pet',
          pathValue: document.paths?.['/pet'],
          method,
          options: { layout, showExtensions: ['x-origins', 'x-owner'] },
        })
        expect(wrapper.text()).toContain('https://example.com')
        expect(wrapper.text()).toContain('Pet platform team')
        expect(wrapper.text()).not.toContain('secret')
        await wrapper.setProps({ options: { ...wrapper.props('options'), showExtensions: [] } })
        expect(wrapper.text()).not.toContain('https://example.com')
        await wrapper.setProps({
          options: { ...wrapper.props('options'), showExtensions: ['x-origins', 'x-owner'] },
          isWebhook: true,
        })
        expect(wrapper.text()).not.toContain('https://example.com')
        wrapper.unmount()
      }
    },
  )

  beforeEach(() => {
    enableConsoleWarn()
    enableConsoleError()
  })

  const extensionPath = {
    get: {
      responses: { '200': { description: 'Success' } },
      parameters: [
        {
          name: 'userId',
          in: 'query',
          schema: { type: 'string' },
          'x-owner': 'selected-team',
          'x-hidden': 'hidden-team',
        },
      ],
    },
  }

  it.each(['modern', 'classic'] as const)('renders selected parameter extensions by default in %s', (layout) => {
    const wrapper = mountOperationWithConfig({
      options: { layout, showExtensions: ['x-owner'] },
      pathValue: extensionPath,
    })

    expect(wrapper.text()).toContain('selected-team')
    expect(wrapper.text()).not.toContain('hidden-team')
    wrapper.unmount()
  })

  it.each(['modern', 'classic'] as const)('uses configured extension plugins by default in %s', (layout) => {
    const wrapper = mountOperationWithConfig({
      options: { layout, showExtensions: ['x-owner'] },
      pathValue: extensionPath,
      plugins: [
        () => ({
          name: 'owner',
          extensions: [{ name: 'x-owner', component: defineComponent({ render: () => h('span', 'Plugin owner') }) }],
        }),
      ],
    })

    expect(wrapper.text()).toContain('Plugin owner')
    expect(wrapper.text()).not.toContain('selected-team')
    wrapper.unmount()
  })

  it.each(['modern', 'classic'] as const)('preserves explicit extension renderer overrides in %s', (layout) => {
    const wrapper = mountOperationWithConfig({
      options: { layout, showExtensions: ['x-owner'] },
      pathValue: extensionPath,
      specificationExtension: markRaw(defineComponent({ render: () => h('span', 'Custom owner') })),
    })

    expect(wrapper.text()).toContain('Custom owner')
    expect(wrapper.text()).not.toContain('selected-team')
    wrapper.unmount()
  })

  it('keeps the default copy action in the classic layout', () => {
    const wrapper = mountOperationWithConfig({ options: { layout: 'classic' } })

    expect(wrapper.text()).toContain('Copy as Markdown')
  })

  it('keeps the default copy action in the modern layout, as an icon named for what it does', () => {
    const wrapper = mountOperationWithConfig({ options: { layout: 'modern' } })

    expect(wrapper.find('button[aria-label="Copy as Markdown"]').exists()).toBe(true)
  })

  it.each(['modern', 'classic'] as const)('replaces the copy action in the %s layout', (layout) => {
    const wrapper = mountOperationWithConfig({
      options: { layout },
      slots: { actions: '<button>Copy Page</button>' },
    })

    expect(wrapper.text()).toContain('Copy Page')
    expect(wrapper.text()).not.toContain('Copy as Markdown')
    expect(wrapper.find('button[aria-label="Copy as Markdown"]').exists()).toBe(false)
  })

  it.each(['modern', 'classic'] as const)('allows hiding actions in the %s layout', (layout) => {
    const wrapper = mountOperationWithConfig({
      options: { layout },
      slots: { actions: '<span v-if="false">Hidden action</span>' },
    })

    expect(wrapper.text()).not.toContain('Copy as Markdown')
    expect(wrapper.find('button[aria-label="Copy as Markdown"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Hidden action')
  })

  const createMockDocument = (): OpenApiDocument =>
    coerceValue(OpenAPIDocumentSchema, {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      servers: [
        {
          url: 'https://root.example.com',
        },
      ],
      paths: {
        '/users/{userId}': {
          servers: [
            {
              url: 'https://path.example.com',
            },
          ],
          parameters: [
            {
              in: 'path',
              name: 'userId',
              schema: {
                type: 'string',
              },
              required: true,
              deprecated: false,
            },
          ],
          get: {
            responses: {},
            summary: 'Get user by ID',
            servers: [
              {
                url: 'https://op.example.com',
              },
            ],
            parameters: [
              {
                in: 'query',
                name: 'include',
                schema: {
                  type: 'string',
                },
                required: false,
                deprecated: false,
              },
            ],
          },
        },
      },
      components: {
        schemas: {},
      },
    })

  it('renders path parameters from pathItem parameters', () => {
    const document = createMockDocument()
    const wrapper = mountOperationWithConfig({
      path: '/users/{userId}',
      method: 'get',
      pathValue: document.paths?.['/users/{userId}'],
      server: null,
    })

    // Check that the component renders
    expect(wrapper.exists()).toBe(true)

    // Get the ModernLayout component and check its parameters prop
    const modernLayout = wrapper.findComponent({ name: 'ModernLayout' })
    expect(modernLayout.exists()).toBe(true)

    // The parameters should include both path and query parameters
    const operation = modernLayout.props('operation')
    expect(operation.parameters).toHaveLength(2)

    // Check that path parameters are included
    const pathParameters = operation.parameters.filter((p: any) => p.in === 'path')
    expect(pathParameters).toHaveLength(1)
    expect(pathParameters[0].name).toBe('userId')
    expect(pathParameters[0].required).toBe(true)

    // Check that query parameters are included
    const queryParameters = operation.parameters.filter((p: any) => p.in === 'query')
    expect(queryParameters).toHaveLength(1)
    expect(queryParameters[0].name).toBe('include')
    expect(queryParameters[0].required).toBe(false)
  })

  it('renders path parameters from operation parameters only when no pathItem parameters', () => {
    const documentWithOnlyOperationParams = coerceValue(OpenAPIDocumentSchema, {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/users/{userId}': {
          get: {
            responses: {},
            summary: 'Get user by ID',
            parameters: [
              {
                in: 'path',
                name: 'userId',
                schema: {
                  type: 'string',
                },
                required: true,
                deprecated: false,
              },
            ],
          },
        },
      },
      components: {
        schemas: {},
      },
    })

    const wrapper = mountOperationWithConfig({
      path: '/users/{userId}',
      method: 'get',
      pathValue: documentWithOnlyOperationParams.paths?.['/users/{userId}'],
      server: null,
    })

    const modernLayout = wrapper.findComponent({ name: 'ModernLayout' })
    const operation = modernLayout.props('operation')

    // Should have one path parameter
    expect(operation.parameters).toHaveLength(1)
    expect(operation.parameters[0].in).toBe('path')
    expect(operation.parameters[0].name).toBe('userId')
  })

  it('handles webhook path parameters correctly', () => {
    const documentWithWebhooks = coerceValue(OpenAPIDocumentSchema, {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      webhooks: {
        '/webhook/user-updated': {
          parameters: [
            {
              in: 'path',
              name: 'webhookId',
              schema: {
                type: 'string',
              },
              required: true,
              deprecated: false,
            },
          ],
          post: {
            responses: {},
            summary: 'User updated webhook',
          },
        },
      },
    })

    const wrapper = mountOperationWithConfig({
      path: '/webhook/user-updated',
      method: 'post',
      pathValue: documentWithWebhooks.webhooks?.['/webhook/user-updated'],
      server: null,
    })

    const modernLayout = wrapper.findComponent({ name: 'ModernLayout' })
    const operation = modernLayout.props('operation')

    // Should have one path parameter from webhook
    expect(operation.parameters).toHaveLength(1)
    expect(operation.parameters[0].in).toBe('path')
    expect(operation.parameters[0].name).toBe('webhookId')
  })

  it('overrides path parameters with operation parameters of the same name', () => {
    const documentWithOverridingParams = coerceValue(OpenAPIDocumentSchema, {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/users/{userId}': {
          parameters: [
            {
              in: 'path',
              name: 'userId',
              schema: {
                type: 'string',
              },
              required: true,
              deprecated: false,
              description: 'Path parameter description',
            },
            {
              in: 'query',
              name: 'include',
              schema: {
                type: 'string',
              },
              required: false,
              deprecated: false,
              description: 'Path query parameter',
            },
          ],
          get: {
            responses: {},
            summary: 'Get user by ID',
            parameters: [
              {
                in: 'path',
                name: 'userId',
                schema: {
                  type: 'string',
                },
                required: false,
                deprecated: true,
                description: 'Operation parameter description - should override',
              },
              {
                in: 'query',
                name: 'include',
                schema: {
                  type: 'array',
                  items: {
                    type: 'string',
                  },
                },
                required: true,
                deprecated: false,
                description: 'Operation query parameter - should override',
              },
            ],
          },
        },
      },
      components: {
        schemas: {},
      },
    })

    const wrapper = mountOperationWithConfig({
      path: '/users/{userId}',
      method: 'get',
      pathValue: documentWithOverridingParams.paths?.['/users/{userId}'],
      server: null,
    })

    const modernLayout = wrapper.findComponent({ name: 'ModernLayout' })
    const operation = modernLayout.props('operation')

    // Should have 2 parameters (path and query)
    expect(operation.parameters).toHaveLength(2)

    // Check that the path parameter is overridden by operation parameter
    const pathParameter = operation.parameters.find((p: any) => p.in === 'path' && p.name === 'userId')
    expect(pathParameter).toBeDefined()
    expect(pathParameter.required).toBe(false) // Overridden from true
    expect(pathParameter.deprecated).toBe(true) // Overridden from false
    expect(pathParameter.description).toBe('Operation parameter description - should override')

    // Check that the query parameter is overridden by operation parameter
    const queryParameter = operation.parameters.find((p: any) => p.in === 'query' && p.name === 'include')
    expect(queryParameter).toBeDefined()
    expect(queryParameter.required).toBe(true) // Overridden from false
    expect(queryParameter.schema.type).toBe('array') // Overridden from string
    expect(queryParameter.description).toBe('Operation query parameter - should override')
  })

  it('renders classic layout when specified', () => {
    const document = createMockDocument()
    const wrapper = mountOperationWithConfig({
      path: '/users/{userId}',
      method: 'get',
      pathValue: document.paths?.['/users/{userId}'],
      server: null,
      options: {
        layout: 'classic',
      },
    })

    // Should render ClassicLayout instead of ModernLayout
    const classicLayout = wrapper.findComponent({ name: 'ClassicLayout' })
    const modernLayout = wrapper.findComponent({ name: 'ModernLayout' })

    expect(classicLayout.exists()).toBe(true)
    expect(modernLayout.exists()).toBe(false)

    // Check that parameters are passed correctly
    const operation = classicLayout.props('operation')
    expect(operation.parameters).toHaveLength(2)

    const pathParameters = operation.parameters.filter((p: any) => p.in === 'path')
    expect(pathParameters).toHaveLength(1)
    expect(pathParameters[0].name).toBe('userId')
  })

  it('does not render when operation is not available', () => {
    const documentWithoutOperation = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/users/{userId}': {
          // No get operation
        },
      },
    }

    const wrapper = mountOperationWithConfig({
      path: '/users/{userId}',
      method: 'get',
      pathValue: documentWithoutOperation.paths?.['/users/{userId}'],
      server: null,
    })

    // Should not render anything when operation is not available
    expect(wrapper.find('[data-scalar-operation]').exists()).toBe(false)
    expect(wrapper.text()).toBe('')
  })

  it('passes expandAllResponses config to OperationResponses component', () => {
    const documentWithResponses = coerceValue(OpenAPIDocumentSchema, {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/users/{userId}': {
          get: {
            summary: 'Get user by ID',
            responses: {
              '200': {
                description: 'Successful response',
                content: {
                  'application/json': {
                    schema: {
                      type: 'string',
                      default: 'This is the testing string and it is in the document',
                    },
                  },
                },
              },
              '404': {
                description: 'User not found',
              },
            },
          },
        },
      },
    })

    const wrapper = mountOperationWithConfig({
      path: '/users/{userId}',
      method: 'get',
      pathValue: documentWithResponses.paths?.['/users/{userId}'],
      server: null,
      options: {
        layout: 'modern',
        expandAllResponses: true,
      },
    })

    const modernLayout = wrapper.findComponent({ name: 'ModernLayout' })
    expect(modernLayout.exists()).toBe(true)

    // Find the OperationResponses component within ModernLayout
    const operationResponses = modernLayout.findComponent({ name: 'OperationResponses' })
    expect(operationResponses.text()).toContain('This is the testing string and it is in the document')
  })

  it('passes operation-level server to ModernLayout', () => {
    const doc = createMockDocument()

    const wrapper = mountOperationWithConfig({
      path: '/users/{userId}',
      method: 'get',
      pathValue: doc.paths?.['/users/{userId}'],
      server: null,
    })

    const modernLayout = wrapper.findComponent({ name: 'ModernLayout' })
    expect(modernLayout.exists()).toBe(true)
    const server = modernLayout.props('selectedServer') as { url?: string } | undefined
    expect(server?.url).toBe('https://op.example.com')
  })

  it('falls back to path-level server when operation servers are missing', () => {
    const doc = coerceValue(OpenAPIDocumentSchema, {
      openapi: '3.1.0',
      info: { title: 'Test API', version: '1.0.0' },
      servers: [
        {
          url: 'https://root.example.com',
        },
      ],
      paths: {
        '/users': {
          servers: [
            {
              url: 'https://path.example.com',
            },
          ],
          get: {
            responses: {},
            summary: 'List users',
          },
        },
      },
    })

    const wrapper = mountOperationWithConfig({
      path: '/users',
      method: 'get',
      pathValue: doc.paths?.['/users'],
      server: null,
    })

    const modernLayout = wrapper.findComponent({ name: 'ModernLayout' })
    expect(modernLayout.exists()).toBe(true)
    const server = modernLayout.props('selectedServer') as { url?: string } | undefined
    expect(server?.url).toBe('https://path.example.com')
  })

  describe('x-badges in the modern layout', () => {
    const mountWithBadges = (security?: Record<string, string[]>[]) => {
      const document = coerceValue(OpenAPIDocumentSchema, {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        components: {
          securitySchemes: {
            oauth: {
              type: 'oauth2',
              flows: {
                clientCredentials: {
                  tokenUrl: 'https://example.com/token',
                  scopes: { 'write:planets': 'Change planets' },
                },
              },
            },
          },
        },
        paths: {
          '/planets': {
            post: {
              summary: 'Create a planet',
              ...(security ? { security } : {}),
              'x-badges': [{ name: 'write:planets' }, { name: 'Beta', position: 'before' }],
              responses: {},
            },
          },
        },
      })

      return mountOperationWithConfig({
        document,
        path: '/planets',
        method: 'post',
        pathValue: document.paths?.['/planets'],
        // A client, so the header of the request example has a picker to sit beside
        clientOptions: [
          {
            label: 'Shell',
            key: 'shell',
            options: [
              {
                clientKey: 'curl',
                id: 'shell/curl',
                label: 'cURL',
                lang: 'curl',
                targetKey: 'shell',
                targetTitle: 'Shell',
                title: 'Shell cURL',
              },
            ],
          },
        ],
      })
    }

    /** Whether `a` comes before `b` in the document */
    const precedes = (a: Element, b: Element): boolean =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

    it('shows after badges in the row, with a line between them and the buttons', () => {
      const row = mountWithBadges([{ oauth: ['write:planets'] }]).find('.operation-auth')

      const badges = row.find('.operation-after-badges')
      expect(badges.text()).toContain('write:planets')
      // The styles draw the line after the badges, and take it away when the buttons wrap
      expect(badges.classes()).toContain('operation-auth-divided')
      expect(row.find('.operation-auth-buttons').classes()).toContain('operation-auth-buttons--divided')
    })

    it('shows the authentication in the header of the request example, before the client picker', () => {
      const wrapper = mountWithBadges([{ oauth: ['write:planets'] }])

      expect(wrapper.find('.operation-auth .security-requirement-badge').exists()).toBe(false)

      const header = wrapper.find('.operation-request-example .scalar-card-header')
      const auth = header.find('.security-requirement-badge')
      const line = header.find('.request-card-header-divider')
      const picker = header.find('[data-testid="client-picker"]')
      expect(auth.attributes('aria-label')).toBe('Auth Required')
      expect(line.attributes('aria-hidden')).toBe('true')
      expect(precedes(auth.element, line.element)).toBe(true)
      expect(precedes(line.element, picker.element)).toBe(true)
    })

    it('keeps before badges above the title', () => {
      const wrapper = mountWithBadges([{ oauth: ['write:planets'] }])

      const badge = wrapper.findAll('.badge').find((element) => element.text() === 'Beta')
      expect(badge?.exists()).toBe(true)
      expect(precedes(badge!.element, wrapper.find('.operation-title').element)).toBe(true)
      expect(wrapper.find('.operation-auth').text()).not.toContain('Beta')
    })

    it('leaves the authentication and its line out when the operation needs no auth', () => {
      const wrapper = mountWithBadges()
      const header = wrapper.find('.operation-request-example .scalar-card-header')

      expect(wrapper.find('.operation-auth').text()).toContain('write:planets')
      expect(wrapper.find('.security-requirement-badge').exists()).toBe(false)
      expect(header.find('.request-card-header-divider').exists()).toBe(false)
      expect(header.find('[data-testid="client-picker"]').exists()).toBe(true)
    })
  })

  describe('the color mode of the request bar', () => {
    /**
     * Records what the request bar hears about the palette, from the row of actions. Content in a
     * slot asks the components that render it, so it hears what the bar hears.
     */
    const listenToTheme = (): { heard: (readonly string[] | undefined)[]; Probe: new () => unknown } => {
      const heard: (readonly string[] | undefined)[] = []
      const Probe = defineComponent({
        setup() {
          const theme = inject(REQUEST_BAR_THEME, undefined)
          return () => {
            heard.push(theme?.value)
            return h('span')
          }
        },
      })

      return { heard, Probe }
    }

    it('tells the request bar when a host page that tells it nothing switches its color mode', async () => {
      const { heard, Probe } = listenToTheme()
      mountOperationWithConfig({ slots: { actions: Probe } })
      await flushPromises()
      const before = heard.at(-1)

      try {
        // How Scalar Docs switches modes: a class on its page
        document.body.classList.add('dark-mode')
        await flushPromises()

        expect(before).toBeDefined()
        expect(heard.at(-1)).not.toStrictEqual(before)
      } finally {
        document.body.classList.remove('dark-mode')
      }
    })

    it('leaves the color mode to the API reference, which tells the request bar itself', async () => {
      const { heard, Probe } = listenToTheme()
      const fromTheReference = ref(['light'])
      mountOperationWithConfig({ slots: { actions: Probe }, provide: { [REQUEST_BAR_THEME]: fromTheReference } })
      await flushPromises()

      expect(heard.at(-1)).toStrictEqual(['light'])
      fromTheReference.value = ['dark']
      await flushPromises()
      expect(heard.at(-1)).toStrictEqual(['dark'])
    })
  })

  describe('the row of actions in the modern layout', () => {
    /** The document of the other tests, loaded from a public address the apps of Open in can fetch */
    const documentWithSource = (): OpenApiDocument => ({
      ...createDefaultDocument(),
      'x-scalar-original-source-url': 'https://example.com/openapi.json',
    })

    /**
     * What the API reference provides once Ask AI is enabled. It is written out here because `useAgent`
     * also keeps its state in a module variable, which would turn Ask AI on for every later test.
     */
    const agent: ReturnType<typeof useAgent> = {
      showAgent: ref(false),
      agentEnabled: computed(() => true),
      prefilledMessage: ref(''),
      openAgent: () => undefined,
      closeAgent: () => undefined,
      toggleAgent: () => undefined,
    }

    /**
     * The name assistive technology announces for a control: its `aria-label`, or else its text without
     * the parts that are hidden from it. jsdom builds no accessibility tree, so this stands in for a
     * query by role and name.
     */
    const accessibleName = (element: Element): string => {
      const label = element.getAttribute('aria-label')
      if (label) {
        return label
      }

      const announced = element.cloneNode(true) as Element
      announced.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove())

      return (announced.textContent ?? '').replace(/\s+/g, ' ').trim()
    }

    /** The controls in the row of actions beside the request bar, by name and in keyboard order */
    const actionNames = (root: Element): string[] =>
      Array.from(root.querySelectorAll('.operation-auth button, .operation-auth input')).map(accessibleName)

    it('offers to open the operation in another app when the document has a public address', async () => {
      const wrapper = mountOperationWithConfig({ document: documentWithSource() })
      // The address of the page is only known in the browser, so the button comes after the first render
      await flushPromises()

      expect(actionNames(wrapper.element)).toStrictEqual(['Open in', 'Copy as Markdown'])
    })

    it('offers to copy the URL of a configured MCP server, and to install it from the menu', async () => {
      const wrapper = mountOperationWithConfig({
        options: { mcp: { name: 'Widgets', url: 'https://mcp.example.com' } },
      })
      await flushPromises()

      expect(actionNames(wrapper.element)).toStrictEqual(['Open in', 'Copy MCP URL', 'Copy as Markdown'])
    })

    it('creates Open in only when there is a source or an MCP server to offer', () => {
      // Every operation of a document passed in inline: nothing to open, so nothing is created
      expect(mountOperationWithConfig().findComponent(OpenInButton).exists()).toBe(false)

      expect(mountOperationWithConfig({ document: documentWithSource() }).findComponent(OpenInButton).exists()).toBe(
        true,
      )
      expect(
        mountOperationWithConfig({ options: { mcp: { url: 'https://mcp.example.com' } } })
          .findComponent(OpenInButton)
          .exists(),
      ).toBe(true)

      // The actions of a caller replace it
      expect(
        mountOperationWithConfig({
          document: documentWithSource(),
          options: { mcp: { url: 'https://mcp.example.com' } },
          slots: { actions: '<button>Copy Page</button>' },
        })
          .findComponent(OpenInButton)
          .exists(),
      ).toBe(false)
    })

    it('leaves the MCP server out of the row when it is disabled', async () => {
      const wrapper = mountOperationWithConfig({
        options: { mcp: { url: 'https://mcp.example.com', disabled: true } },
      })
      await flushPromises()

      expect(actionNames(wrapper.element)).toStrictEqual(['Copy as Markdown'])
    })

    it('offers Open in for a document passed in inline when the host brings a prompt of its own', async () => {
      const prompt = 'Read from https://docs.example.com/users/get/index.md so I can ask questions about it.'
      const wrapper = mountOperationWithConfig({ openInPrompt: prompt })
      await flushPromises()

      expect(actionNames(wrapper.element)).toStrictEqual(['Open in', 'Copy as Markdown'])
      expect(wrapper.findComponent(OpenInButton).props('prompt')).toBe(prompt)
    })

    it('leaves the prompt of the host to the actions of the caller, which replace Open in', async () => {
      const wrapper = mountOperationWithConfig({
        openInPrompt: 'Read from https://docs.example.com/users/get/index.md so I can ask questions about it.',
        slots: { actions: '<button>Copy Page</button>' },
      })
      await flushPromises()

      expect(actionNames(wrapper.element)).toStrictEqual(['Copy Page'])
      expect(wrapper.findComponent(OpenInButton).exists()).toBe(false)
    })

    it.each(['modern', 'classic'] as const)('copies the Markdown of the host in the %s layout', async (layout) => {
      const writeText = vi.fn().mockResolvedValue(undefined)
      vi.stubGlobal('navigator', { clipboard: { writeText } })
      vi.stubGlobal('ClipboardItem', undefined)

      try {
        const wrapper = mountOperationWithConfig({
          options: { layout },
          getMarkdown: () => Promise.resolve('# From the host'),
        })
        // The modern layout names its icon, the classic layout labels its button
        const copy = wrapper
          .findAll('button')
          .find(
            (button) => button.attributes('aria-label') === 'Copy as Markdown' || button.text() === 'Copy as Markdown',
          )

        await copy?.trigger('click')
        await vi.waitFor(() => expect(writeText.mock.calls[0]?.[0]).toBe('# From the host'))
      } finally {
        vi.unstubAllGlobals()
      }
    })

    it('leaves opening in another app and the MCP server to the actions of the caller', async () => {
      const wrapper = mountOperationWithConfig({
        document: documentWithSource(),
        options: { mcp: { url: 'https://mcp.example.com' } },
        slots: { actions: '<button>Copy Page</button>' },
      })
      await flushPromises()

      // A caller that replaces the copy control brings a menu of its own
      expect(actionNames(wrapper.element)).toStrictEqual(['Copy Page'])
    })

    it('puts Ask AI in the row of actions, and no longer in the request example card', () => {
      const wrapper = mountOperationWithConfig({
        // A client to show, so there is a request example card that Ask AI could be in
        clientOptions: [
          {
            label: 'Shell',
            key: 'shell',
            options: [
              {
                clientKey: 'curl',
                id: 'shell/curl',
                label: 'cURL',
                lang: 'curl',
                targetKey: 'shell',
                targetTitle: 'Shell',
                title: 'Shell cURL',
              },
            ],
          },
        ],
        provide: { [AGENT_CONTEXT_SYMBOL as symbol]: agent },
      })

      // The field and its send button, then Copy as Markdown
      expect(actionNames(wrapper.element)).toStrictEqual(['Ask AI Agent', 'Send', 'Copy as Markdown'])
      expect(wrapper.getComponent({ name: 'CodeExample' }).find('input').exists()).toBe(false)
    })
  })

  describe('showOperationId', () => {
    describe('ModernLayout', () => {
      it('shows operationId when showOperationId is true', () => {
        const wrapper = mountOperationWithConfig({ options: { showOperationId: true } })
        const modernLayout = wrapper.findComponent({ name: 'ModernLayout' })

        expect(modernLayout.html()).toContain('getUserById')
      })

      it('does not show operationId by default', () => {
        const wrapper = mountOperationWithConfig({})
        const modernLayout = wrapper.findComponent({ name: 'ModernLayout' })

        expect(modernLayout.html()).not.toContain('getUserById')
      })
    })

    describe('ClassicLayout', () => {
      it('shows operationId when showOperationId is true', () => {
        const wrapper = mountOperationWithConfig({ options: { showOperationId: true, layout: 'classic' } })
        const classicLayout = wrapper.findComponent({ name: 'ClassicLayout' })

        expect(classicLayout.html()).toContain('getUserById')
      })

      it('does not show operationId by default', () => {
        const wrapper = mountOperationWithConfig({ options: { layout: 'classic' } })
        const classicLayout = wrapper.findComponent({ name: 'ClassicLayout' })

        expect(classicLayout.html()).not.toContain('getUserById')
      })
    })
  })
})
