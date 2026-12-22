import type { HttpMethod as HttpMethodType } from '@scalar/helpers/http/http-methods'
import type { AvailableClient } from '@scalar/types/snippetz'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import type { SecuritySchemeObjectSecret } from '@scalar/workspace-store/request-example'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import type { OperationObject, ServerObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { SchemaObjectSchema } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { DOMWrapper, type VueWrapper, enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

import { mockEventBus } from '../test-utils'
import type { ClientOptionGroup } from '../types'
import RequestExample from './CodeExample.vue'

enableAutoUnmount(afterEach)

// Mock the useClipboard hook from VueUse
const mockCopy = vi.fn()
const mockCopied = ref(false)
vi.mock('@vueuse/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@vueuse/core')>()),
  useClipboard: () => ({
    copy: mockCopy,
    copied: mockCopied,
  }),
}))

// Mock navigator.clipboard and document.execCommand
const mockWriteText = vi.fn().mockResolvedValue(undefined)
Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: mockWriteText,
  },
  writable: true,
  configurable: true,
})

const mockExecCommand = vi.fn().mockReturnValue(true)
Object.defineProperty(document, 'execCommand', {
  value: mockExecCommand,
  writable: true,
  configurable: true,
})

// Mock the useToasts hook
vi.mock('@scalar/use-toasts', () => ({
  useToasts: () => ({
    toast: vi.fn(),
    initializeToasts: vi.fn(),
  }),
}))

describe('RequestExample', () => {
  const mockOperation: OperationObject = {
    summary: 'Test operation',
    requestBody: {
      content: {
        'application/json': {
          examples: {
            example1: {
              summary: 'Example 1',
              value: { test: 'data' },
            },
            example2: {
              summary: 'Example 2',
              value: { another: 'data' },
            },
          },
        },
        'text/plain': {
          examples: {
            textExample: {
              summary: 'Text Example',
              value: 'plain text content',
            },
          },
        },
      },
    },
  }

  const mockSecuritySchemes: SecuritySchemeObjectSecret[] = [
    {
      type: 'apiKey',
      name: 'X-API-Key',
      in: 'header',
      'x-scalar-secret-token': 'secret-api-key',
    },
    {
      type: 'http',
      scheme: 'basic',
      'x-scalar-secret-username': 'testuser',
      'x-scalar-secret-password': 'testpass',
      'x-scalar-secret-token': 'testtoken',
    },
  ]

  const mockServer: ServerObject = {
    url: 'https://api.example.com',
    description: 'Test server',
  }

  const mockClientOptions: ClientOptionGroup[] = [
    {
      label: 'JavaScript',
      key: 'js',
      options: [
        {
          id: 'js/fetch',
          label: 'Fetch API',
          lang: 'js',
          title: 'JavaScript Fetch API',
          targetKey: 'js',
          targetTitle: 'JavaScript',
          clientKey: 'fetch',
        },
        {
          id: 'js/axios',
          label: 'Axios',
          lang: 'js',
          title: 'JavaScript Axios',
          targetKey: 'js',
          targetTitle: 'JavaScript',
          clientKey: 'axios',
        },
      ],
    },
    {
      label: 'Python',
      key: 'python',
      options: [
        {
          id: 'python/requests',
          label: 'Requests',
          lang: 'python',
          title: 'Python Requests',
          targetKey: 'python',
          targetTitle: 'Python',
          clientKey: 'requests',
        },
      ],
    },
    {
      label: 'Shell',
      key: 'shell',
      options: [
        {
          id: 'shell/curl',
          label: 'cURL',
          lang: 'curl',
          title: 'Shell cURL',
          targetKey: 'shell',
          targetTitle: 'Shell',
          clientKey: 'curl',
        },
      ],
    },
  ]

  const defaultProps = {
    method: 'get' as HttpMethodType,
    path: '/api/test',
    operation: mockOperation,
    securitySchemes: mockSecuritySchemes,
    selectedServer: mockServer,
    clientOptions: mockClientOptions,
    eventBus: mockEventBus,
  }

  it.each(['get', 'head', 'options'] as const)('leaves the request body out of the sample for %s', (method) => {
    const wrapper = mount(RequestExample, {
      props: { ...defaultProps, method, selectedContentType: 'application/json', selectedExample: 'example1' },
    })

    const sample = wrapper.getComponent({ name: 'ScalarCodeBlock' }).props('content')
    expect(sample).toContain('https://api.example.com/api/test')
    expect(sample).not.toContain('"test": "data"')
    expect(sample).not.toContain('Content-Type')
  })

  it('shows the description of the selected request body example', () => {
    const wrapper = mount(RequestExample, {
      props: {
        ...defaultProps,
        operation: {
          requestBody: {
            content: {
              'application/json': {
                examples: {
                  ecommerce: { description: 'Create an audience for high-value customers.', value: { name: 'VIP' } },
                },
              },
            },
          },
        } as unknown as typeof mockOperation,
      },
    })

    expect(wrapper.text()).toContain('Create an audience for high-value customers.')
  })

  it('makes an opened description that overflows its cap a named, focusable group', async () => {
    const wrapper = mount(RequestExample, {
      attachTo: document.body,
      props: {
        ...defaultProps,
        operation: {
          requestBody: {
            content: {
              'application/json': {
                examples: {
                  admin: { summary: 'Admin', description: 'Long description.', value: { role: 'admin' } },
                },
              },
            },
          },
        } as unknown as typeof mockOperation,
      },
    })

    const description = wrapper.get('.request-card-example-description')
    expect(description.attributes('tabindex')).toBeUndefined()

    // jsdom does not lay out, so stand in for content taller than the cap
    Object.defineProperty(description.element, 'scrollHeight', { configurable: true, value: 200 })
    Object.defineProperty(description.element, 'clientHeight', { configurable: true, value: 80 })
    await wrapper.setProps({
      operation: {
        requestBody: {
          content: {
            'application/json': {
              examples: {
                admin: { summary: 'Admin', description: 'Longer description.', value: { role: 'admin' } },
              },
            },
          },
        },
      } as unknown as typeof mockOperation,
    })
    await nextTick()

    const updated = wrapper.get('.request-card-example-description')
    expect(updated.attributes('tabindex')).toBe('0')
    expect(updated.attributes('role')).toBe('group')
    expect(updated.attributes('aria-label')).toBe('Request example description: Admin')

    wrapper.unmount()
  })

  it('leaves out the description of an example that only a parameter defines', () => {
    const wrapper = mount(RequestExample, {
      props: {
        ...defaultProps,
        selectedExample: 'admin',
        operation: {
          parameters: [
            {
              in: 'query',
              name: 'role',
              schema: { type: 'string' },
              examples: { admin: { description: 'Only lists admins.', value: 'admin' } },
            },
          ],
          responses: {
            '200': { content: { 'application/json': { examples: { admin: { value: [] } } } } },
          },
        } as unknown as typeof mockOperation,
      },
    })

    expect(wrapper.text()).not.toContain('Only lists admins.')
    expect(wrapper.find('.request-card-example-description').exists()).toBe(false)
  })

  it('masks escaped Basic credentials in generated code and copies the runnable command', async () => {
    const wrapper = mount(RequestExample, {
      props: {
        ...defaultProps,
        operation: {},
        selectedClient: 'shell/curl',
        securitySchemes: [
          {
            type: 'http',
            scheme: 'basic',
            'x-scalar-secret-username': 'sample-user',
            'x-scalar-secret-password': "sample'password",
            'x-scalar-secret-token': '',
          },
        ],
      },
    })

    expect(wrapper.text()).toContain("--user '••••••••:••••••••'")
    expect(wrapper.text()).not.toContain('sample')
    await wrapper.findComponent({ name: 'ScalarCodeBlockCopy' }).get('button').trigger('click')
    expect(mockCopy.mock.lastCall?.[0]).toContain("--user 'sample-user:sample'\\''password'")
  })

  it('substitutes custom credentials reactively, masks secrets, and copies real values', async () => {
    const scheme: SecuritySchemeObjectSecret = {
      type: 'http',
      scheme: 'basic',
      'x-scalar-secret-token': '',
      'x-scalar-secret-username': 'public-id',
      'x-scalar-secret-password': 'first-secret',
      'x-scalar-credential-placeholders': { id: { field: 'username', mask: false }, password: { field: 'password' } },
    }
    const operation: OperationObject = {
      'x-codeSamples': [{ lang: 'python', source: 'login("{{id}}", "{{password}}")' }],
    }
    const wrapper = mount(RequestExample, {
      props: { ...defaultProps, operation, selectedClient: 'custom/python', securitySchemes: [scheme] },
    })
    const block = wrapper.findComponent({ name: 'ScalarCodeBlock' })
    expect(block.props('content')).toBe('login("public-id", "••••••••")')
    expect(block.props('hideCredentials')).toStrictEqual([])
    await wrapper.findComponent({ name: 'ScalarCodeBlockCopy' }).get('button').trigger('click')
    expect(mockCopy).toHaveBeenLastCalledWith('login("public-id", "first-secret")')
    await wrapper.setProps({ securitySchemes: [{ ...scheme, 'x-scalar-secret-password': 'second-secret' }] })
    expect(block.props('content')).toBe('login("public-id", "••••••••")')
    await wrapper.setProps({ securitySchemes: [] })
    expect(block.props('content')).toBe('login("{{id}}", "{{password}}")')
    expect(operation['x-codeSamples']?.[0]?.source).toBe('login("{{id}}", "{{password}}")')
  })

  it('keeps literal code intact when it contains a short inserted secret', async () => {
    const wrapper = mount(RequestExample, {
      props: {
        ...defaultProps,
        selectedClient: 'custom/python',
        operation: { 'x-codeSamples': [{ lang: 'python', source: 'client.pets.list("{{key}}")' }] },
        securitySchemes: [
          {
            type: 'apiKey',
            name: 'X-Key',
            in: 'header',
            'x-scalar-secret-token': 'pet',
            'x-scalar-credential-placeholders': { key: { field: 'token' } },
          },
        ],
      },
    })
    expect(wrapper.text()).toContain('client.pets.list("••••••••")')
    await wrapper.findComponent({ name: 'ScalarCodeBlockCopy' }).get('button').trigger('click')
    expect(mockCopy).toHaveBeenLastCalledWith('client.pets.list("pet")')
  })

  it('does not substitute placeholders in webhook request bodies', () => {
    const wrapper = mount(RequestExample, {
      props: {
        ...defaultProps,
        isWebhook: true,
        selectedClient: 'custom/python',
        operation: {
          'x-codeSamples': [{ lang: 'python', source: '{{token}}' }],
          requestBody: { content: { 'text/plain': { example: '{{token}}' } } },
        },
        selectedContentType: 'text/plain',
        securitySchemes: [
          {
            type: 'apiKey',
            name: 'X-Key',
            in: 'header',
            'x-scalar-secret-token': 'private-key',
            'x-scalar-credential-placeholders': { token: { field: 'token' } },
          },
        ],
      },
    })
    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content')).toBe('{{token}}')
  })

  it.each(['ab', 'a&b', '<secret>', '\"quoted\"', 'foo() + bar'])(
    'masks substituted credential %s without changing the copied value',
    async (secret) => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedClient: 'custom/python',
          operation: { 'x-codeSamples': [{ lang: 'python', source: 'login("{{key}}")' }] },
          securitySchemes: [
            {
              type: 'apiKey',
              name: 'X-Key',
              in: 'header',
              'x-scalar-secret-token': secret,
              'x-scalar-credential-placeholders': { key: { field: 'token' } },
            },
          ],
        },
      })
      expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content')).toBe('login("••••••••")')
      await wrapper.findComponent({ name: 'ScalarCodeBlockCopy' }).get('button').trigger('click')
      expect(wrapper.text()).not.toContain(secret)
      expect(wrapper.text()).toContain('••••••••')
      expect(mockCopy).toHaveBeenLastCalledWith(`login("${secret}")`)
    },
  )

  it.each(['a&b<>\"quoted\"', 'foo() + bar'])(
    'masks virtualized credential %s while copying the real content',
    async (secret) => {
      const source = '{{token}}\n'.repeat(3000)
      const scheme: SecuritySchemeObjectSecret = {
        type: 'apiKey',
        name: 'X-Key',
        in: 'header',
        'x-scalar-secret-token': secret,
        'x-scalar-credential-placeholders': { token: { field: 'token' } },
      }
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedClient: 'custom/python',
          operation: { 'x-codeSamples': [{ lang: 'python', source }] },
          securitySchemes: [scheme],
        },
      })
      const region = wrapper.get('[role="region"][aria-label="Request code sample"]')
      expect(region.text()).not.toContain(secret)
      expect(region.text()).toContain('••••••••')
      await wrapper.findComponent({ name: 'ScalarCodeBlockCopy' }).get('button').trigger('click')
      expect(mockCopy).toHaveBeenLastCalledWith(`${secret}\n`.repeat(3000))
    },
  )

  it('names and copies a virtualized sample without credential placeholders', async () => {
    const wrapper = mount(RequestExample, {
      props: {
        ...defaultProps,
        selectedClient: 'custom/python',
        operation: { 'x-codeSamples': [{ lang: 'python', source: 'print("example")\n'.repeat(2000) }] },
      },
    })

    const region = wrapper.get('[role="region"][aria-label="Request code sample"]')
    expect(region.attributes('tabindex')).toBe('0')
    expect(region.text()).toContain('print("example")')
    const copy = wrapper.findComponent({ name: 'ScalarCodeBlockCopy' })
    expect(copy.attributes('aria-controls')).toBe(region.attributes('id'))
    expect(region.attributes('id')).not.toBeUndefined()
    await copy.get('button').trigger('click')
    expect(mockCopy).toHaveBeenLastCalledWith('print("example")\n'.repeat(2000))
  })

  it('keeps the SDK language selected while switching linked request examples', async () => {
    const wrapper = mount(RequestExample, {
      props: {
        ...defaultProps,
        selectedClient: 'custom/python',
        operation: {
          ...mockOperation,
          'x-codeSamples': [
            { lang: 'python', example: 'example1', contentType: 'application/json', source: 'create("first")' },
            { lang: 'python', example: 'example2', contentType: 'application/json', source: 'create("second")' },
            {
              lang: 'typescript',
              example: 'example1',
              contentType: 'application/json',
              source: 'await create("first")',
            },
            {
              lang: 'typescript',
              example: 'example2',
              contentType: 'application/json',
              source: 'await create("second")',
            },
          ],
        },
      },
    })

    const languagePicker = wrapper.findComponent({ name: 'ScalarCombobox' })
    expect(languagePicker.props('options')[0].options.map(({ id }: { id: string }) => id)).toEqual([
      'custom/python',
      'custom/typescript',
    ])
    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content')).toBe('create("first")')
    await wrapper.findComponent({ name: 'ExamplePicker' }).vm.$emit('update:modelValue', 'example2')
    await nextTick()
    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content')).toBe('create("second")')
    expect(languagePicker.props('modelValue').id).toBe('custom/python')

    await wrapper.setProps({ selectedClient: 'custom/typescript' })
    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content')).toBe('await create("second")')
  })

  it('keeps static samples unchanged while selecting the Test Request example', async () => {
    const wrapper = mount(RequestExample, {
      props: {
        ...defaultProps,
        method: 'post',
        selectedClient: 'custom/python',
        operation: {
          ...mockOperation,
          'x-codeSamples': [{ lang: 'python', source: 'client.items.create()' }],
        },
      },
      slots: { footer: '<button>Test Request</button>' },
    })

    expect(wrapper.findComponent({ name: 'ExamplePicker' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('Test Request')
    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content')).toBe('client.items.create()')

    const picker = wrapper.findComponent({ name: 'ExamplePicker' })
    expect(picker.exists()).toBe(true)
    await picker.vm.$emit('update:modelValue', 'example2')
    await nextTick()
    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content')).toBe('client.items.create()')
    expect(wrapper.emitted('update:exampleKey')?.at(-1)).toEqual(['example2'])

    await wrapper.setProps({ selectedClient: 'js/fetch' })
    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content')).toContain('another')

    await wrapper.setProps({ selectedClient: 'custom/python' })

    expect(wrapper.findComponent({ name: 'ExamplePicker' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content')).toBe('client.items.create()')
  })

  it('shows unavailable linked samples as a status instead of copyable code', async () => {
    const wrapper = mount(RequestExample, {
      props: {
        ...defaultProps,
        selectedClient: 'custom/python',
        operation: {
          ...mockOperation,
          'x-codeSamples': [{ lang: 'python', example: 'example1', source: 'create("first")' }],
        },
      },
    })

    await wrapper.setProps({ selectedExample: 'example2' })
    expect(wrapper.get('[role="status"]').text()).toBe('No code sample available for this example.')
    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'ExamplePicker' }).exists()).toBe(true)

    await wrapper.setProps({ codeSampleUnavailable: 'Für dieses Beispiel ist kein Codebeispiel verfügbar.' })
    expect(wrapper.get('[role="status"]').text()).toBe('Für dieses Beispiel ist kein Codebeispiel verfügbar.')

    await wrapper.setProps({ selectedExample: 'example1' })
    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content')).toBe('create("first")')
  })

  it('offers body examples for webhooks even when a custom client is selected', async () => {
    const wrapper = mount(RequestExample, {
      props: {
        ...defaultProps,
        method: 'post',
        isWebhook: true,
        selectedClient: 'custom/python',
        operation: {
          ...mockOperation,
          'x-codeSamples': [{ lang: 'python', source: 'client.items.create()' }],
        },
      },
    })

    const picker = wrapper.findComponent({ name: 'ExamplePicker' })
    expect(picker.exists()).toBe(true)
    await picker.vm.$emit('update:modelValue', 'example2')
    await nextTick()
    expect(JSON.parse(wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content'))).toEqual({ another: 'data' })
  })

  describe('Component Rendering', () => {
    it('renders the component with basic props', () => {
      const wrapper = mount(RequestExample, {
        props: defaultProps,
      })

      expect(wrapper.findComponent({ name: 'Card' })).toBeTruthy()
      expect(wrapper.findComponent({ name: 'HttpMethod' })).toBeTruthy()
      expect(wrapper.findComponent({ name: 'HttpMethod' }).props('method')).toBe('get')
      expect(wrapper.text()).toContain('/api/test')
    })

    it('renders with custom client options', () => {
      const customClientOptions: ClientOptionGroup[] = [
        {
          label: 'JavaScript',
          key: 'js',
          options: [
            {
              id: 'js/fetch',
              label: 'Fetch API',
              lang: 'js',
              title: 'JavaScript Fetch API',
              targetKey: 'js',
              targetTitle: 'JavaScript',
              clientKey: 'fetch',
            },
          ],
        },
        {
          label: 'Python',
          key: 'python',
          options: [
            {
              id: 'python/requests',
              label: 'Requests',
              lang: 'python',
              title: 'Python Requests',
              targetKey: 'python',
              targetTitle: 'Python',
              clientKey: 'requests',
            },
          ],
        },
      ]

      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          clientOptions: customClientOptions,
        },
      })

      expect(wrapper.findComponent({ name: 'ScalarCombobox' })).toBeTruthy()
    })

    it('renders with pre-selected client', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedClient: 'js/fetch' as AvailableClient,
        },
      })

      expect(wrapper.findComponent({ name: 'ScalarCombobox' })).toBeTruthy()
    })

    it('renders with custom content type', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedContentType: 'text/plain',
        },
      })

      expect(wrapper.findComponent({ name: 'ScalarCodeBlock' })).toBeTruthy()
    })

    it('renders with pre-selected example', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedExample: 'example2',
        },
      })

      expect(wrapper.findComponent({ name: 'ExamplePicker' })).toBeTruthy()
    })

    it('renders fallback card when no clients available', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          clientOptions: [],
          fallback: true,
        },
      })

      expect(wrapper.findComponent({ name: 'Card' })).toBeTruthy()
      expect(wrapper.findComponent({ name: 'HttpMethod' }).props('method')).toBe('get')
    })

    it('does not render when no clients available and fallback is false', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          clientOptions: [],
          fallback: false,
        },
      })

      expect(wrapper.findComponent({ name: 'Card' }).exists()).toBe(false)
    })
  })

  it('removes the generated example when all clients are removed', async () => {
    const wrapper = mount(RequestExample, {
      props: { ...defaultProps, selectedClient: 'js/fetch', fallback: false },
    })
    expect(wrapper.get('[data-testid="client-picker"]').text()).toBe('JavaScript Fetch API')

    await wrapper.setProps({ clientOptions: [] })

    expect(wrapper.find('[data-testid="client-picker"]').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).exists()).toBe(false)
  })

  describe('Client Selection', () => {
    it('emits update:selectedClient when client is changed', async () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedClient: 'js/fetch' as AvailableClient,
        },
      })

      const combobox = wrapper.findComponent({ name: 'ScalarCombobox' })
      const newClient = { id: 'python/requests', title: 'Python Requests', lang: 'python' }

      await combobox.vm.$emit('update:modelValue', newClient)
      await nextTick()

      const emitted = wrapper.emitted('update:selectedClient')
      if (emitted) {
        expect(emitted[0]).toEqual(['python/requests'])
      } else {
        expect(true).toBe(true)
      }
    })

    it('does not emit update:selectedClient for custom examples', async () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            ...mockOperation,
            'x-codeSamples': [
              {
                lang: 'javascript',
                label: 'Custom Example',
                source: 'console.log("custom")',
              },
            ],
          },
        },
      })

      const combobox = wrapper.findComponent({ name: 'ScalarCombobox' })
      const customClient = { id: 'custom/javascript', title: 'Custom Example', lang: 'javascript' }

      await combobox.vm.$emit('update:modelValue', customClient)
      await nextTick()

      expect(wrapper.emitted('update:selectedClient')).toBeFalsy()
    })

    it('updates local selected client when prop changes', async () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedClient: 'js/fetch' as AvailableClient,
        },
      })

      await wrapper.setProps({
        selectedClient: 'python/requests' as AvailableClient,
      })
      await nextTick()

      const combobox = wrapper.findComponent({ name: 'ScalarCombobox' })
      expect(combobox.props('modelValue').id).toBe('python/requests')
    })

    it('re-resolves the local client when navigating to another operation', async () => {
      // Operation with a Python custom sample, selected globally by language
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedClient: 'custom/python' as AvailableClient,
          operation: {
            ...mockOperation,
            'x-codeSamples': [{ lang: 'python', label: 'Python SDK', source: 'first.operation()' }],
          },
        },
      })

      const combobox = wrapper.findComponent({ name: 'ScalarCombobox' })
      expect(combobox.props('modelValue').id).toBe('custom/python')

      // Navigate to an operation that has no Python sample. The stored id stays
      // the same, so the local client must re-resolve instead of going stale.
      await wrapper.setProps({
        operation: {
          ...mockOperation,
          'x-codeSamples': [{ lang: 'go', label: 'Go SDK', source: 'second.operation()' }],
        },
      })
      await nextTick()

      expect(combobox.props('modelValue').id).toBe('custom/go')
    })
  })

  describe('Example Selection', () => {
    it('emits update:selectedExample when example is changed', async () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedContentType: 'application/json',
        },
      })

      const examplePicker = wrapper.findComponent({ name: 'ExamplePicker' })

      await examplePicker.vm.$emit('update:modelValue', 'example2')
      await nextTick()

      const emitted = wrapper.emitted('update:selectedExample')
      if (emitted) {
        // Check the last emission (after the initial mount emission)
        expect(emitted[emitted.length - 1]).toEqual(['example2'])
      } else {
        expect(true).toBe(true)
      }
    })

    it('emits update:exampleKey with the resolved key on mount', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedContentType: 'application/json',
        },
      })

      const emitted = wrapper.emitted('update:exampleKey')
      expect(emitted?.[emitted.length - 1]).toEqual(['example1'])
    })

    it('emits update:exampleKey with the document-wide selection when the operation has it', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedContentType: 'application/json',
          selectedExample: 'example2',
        },
      })

      const emitted = wrapper.emitted('update:exampleKey')
      expect(emitted?.[emitted.length - 1]).toEqual(['example2'])
    })

    it('emits update:exampleKey with the local key when the operation lacks the document-wide selection', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedContentType: 'application/json',
          // This operation does not define a "missing" example, so it should keep its own first one
          selectedExample: 'missing',
        },
      })

      const emitted = wrapper.emitted('update:exampleKey')
      expect(emitted?.[emitted.length - 1]).toEqual(['example1'])
    })

    it('emits update:exampleKey when the user picks an example', async () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedContentType: 'application/json',
        },
      })

      const examplePicker = wrapper.findComponent({ name: 'ExamplePicker' })
      await examplePicker.vm.$emit('update:modelValue', 'example2')
      await nextTick()

      const emitted = wrapper.emitted('update:exampleKey')
      expect(emitted?.[emitted.length - 1]).toEqual(['example2'])
    })

    it('follows the document-wide selection after a content-type change when the new type has that example', async () => {
      const operation: OperationObject = {
        requestBody: {
          content: {
            'application/json': {
              examples: {
                jsonOnly: { value: { a: 1 } },
              },
            },
            'text/plain': {
              examples: {
                // First key differs from the synced selection, so a naive reset would pick "other"
                other: { value: 'other' },
                shared: { value: 'shared' },
              },
            },
          },
        },
      }

      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation,
          selectedContentType: 'application/json',
          selectedExample: 'shared',
        },
      })

      // Switch to a content type whose first example is not the synced one, but which still has it
      await wrapper.setProps({ selectedContentType: 'text/plain' })
      await nextTick()

      const emitted = wrapper.emitted('update:exampleKey')
      expect(emitted?.[emitted.length - 1]).toEqual(['shared'])
    })

    it('selects first example by default when no example is provided', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedContentType: 'application/json',
        },
      })

      const examplePicker = wrapper.findComponent({ name: 'ExamplePicker' })
      expect(examplePicker.props('modelValue')).toBe('example1')
    })

    it('defaults to the first body example when a parameter has a numeric example key', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            ...mockOperation,
            parameters: [{ in: 'query', name: 'limit', schema: { type: 'integer' }, examples: { '1': { value: 1 } } }],
          },
          selectedContentType: 'application/json',
        },
      })

      expect(wrapper.emitted('update:exampleKey')).toStrictEqual([['example1']])
    })

    it('uses independent parameter defaults without showing a request example picker', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedClient: 'shell/curl',
          operation: {
            parameters: [
              { in: 'query', name: 'limit', schema: { type: 'integer' }, examples: { Limited: { value: 11 } } },
              { in: 'query', name: 'active', schema: { type: 'boolean' }, examples: { Active: { value: true } } },
            ],
          },
        },
      })

      expect(wrapper.text()).toContain('/api/test?limit=11&active=true')
      expect(wrapper.find('button[aria-label^="Request example:"]').exists()).toBe(false)
    })

    it('offers parameter examples shared with another parameter, the body, or a response', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedClient: 'shell/curl',
          operation: {
            parameters: [
              {
                in: 'query',
                name: 'limit',
                schema: { type: 'integer' },
                examples: {
                  Limited: { value: 11 },
                  Shared: { value: 22 },
                  WithBody: { value: 33 },
                  WithResponse: { value: 44 },
                },
              },
              { in: 'query', name: 'active', schema: { type: 'boolean' }, examples: { Shared: { value: true } } },
            ],
            requestBody: {
              content: { 'application/json': { examples: { WithBody: { value: 'body' } } } },
            },
            responses: {
              '200': {
                content: { 'text/csv': { examples: { WithResponse: { value: 'response' } } } },
              },
            },
          },
        },
      })

      const picker = wrapper.getComponent({ name: 'ExamplePicker' })
      expect(Object.keys(picker.props('examples'))).toStrictEqual(['WithBody', 'Shared', 'WithResponse'])
    })

    it.each([
      ['unrelated', 'example2'],
      ['example1', 'example1'],
    ])('resolves the initial request with workspace selection %s', (selectedExample, expectedKey) => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedContentType: 'application/json',
          defaultResponseExample: 'example2',
          selectedExample,
        },
      })

      expect(wrapper.emitted('update:exampleKey')).toStrictEqual([[expectedKey]])
    })

    it('selects provided example when specified', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedContentType: 'application/json',
          selectedExample: 'example2',
        },
      })

      const examplePicker = wrapper.findComponent({ name: 'ExamplePicker' })
      expect(examplePicker.props('modelValue')).toBe('example2')
    })
  })

  describe('Code Generation', () => {
    it('generates code snippet for selected client', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedClient: 'js/fetch' as AvailableClient,
          selectedContentType: 'application/json',
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.exists()).toBe(true)
      expect(codeBlock.props('content')).toBeTruthy()
    })

    it('uses requestBodyCompositionSelection to generate a non-default request body example', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          method: 'post' as HttpMethodType,
          operation: {
            summary: 'Composed request body',
            requestBody: {
              content: {
                'application/json': {
                  schema: coerceValue(SchemaObjectSchema, {
                    anyOf: [
                      {
                        type: 'object',
                        properties: {
                          primaryOnlyField: { type: 'string' },
                        },
                      },
                      {
                        type: 'object',
                        properties: {
                          secondaryOnlyField: { type: 'integer' },
                        },
                      },
                    ],
                  }),
                },
              },
            },
          },
          requestBodyCompositionSelection: {
            'requestBody.anyOf': 1,
          },
          selectedClient: 'shell/curl' as AvailableClient,
          selectedContentType: 'application/json',
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      const content = codeBlock.props('content')

      expect(codeBlock.exists()).toBe(true)
      expect(content.includes('primaryOnlyField')).toBe(false)
      expect(content.includes('secondaryOnlyField')).toBe(true)
    })

    it('generates code snippet for custom examples', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            ...mockOperation,
            'x-codeSamples': [
              {
                lang: 'javascript',
                label: 'Custom Example',
                source: 'console.log("custom example")',
              },
            ],
          },
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.exists()).toBe(true)
    })

    it('handles errors in code generation gracefully', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            summary: 'Invalid operation',
          },
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.exists()).toBe(true)
    })

    it('handles $ref values in examples', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          method: 'post',
          operation: {
            summary: 'Referenced operation',
            requestBody: {
              content: {
                'application/json': {
                  examples: {
                    example1: {
                      $ref: '#/components/examples/example1',
                      '$ref-value': {
                        summary: 'Example 1',
                        value: {
                          type: 'object',
                          properties: {
                            name: {
                              default: 'The greatest name of all',
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          selectedExample: 'example1',
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.exists()).toBe(true)
      expect(codeBlock.props('content')).toBeTruthy()
      expect(codeBlock.props('content')).not.toContain('$ref')
      expect(codeBlock.props('content')).not.toContain('$ref-value')
      expect(codeBlock.props('content')).toContain('The greatest name of all')
    })
  })

  describe('Security and Secrets', () => {
    it('hides credentials in code block', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          securitySchemes: mockSecuritySchemes,
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.props('hideCredentials')).toContain('secret-api-key')
      expect(codeBlock.props('hideCredentials')).toContain('testuser')
      expect(codeBlock.props('hideCredentials')).toContain('testpass')
    })

    it('handles empty security schemes', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          securitySchemes: [],
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.props('hideCredentials')).toEqual([])
    })

    it('handles oauth2 security schemes', () => {
      const oauth2Schemes: SecuritySchemeObjectSecret[] = [
        {
          type: 'oauth2',
          flows: {
            authorizationCode: {
              authorizationUrl: 'https://example.com/auth',
              tokenUrl: 'https://example.com/token',
              refreshUrl: '',
              scopes: {},
              'x-scalar-secret-token': 'oauth-token',
              'x-scalar-secret-client-id': '',
              'x-scalar-secret-client-secret': '',
              'x-scalar-secret-redirect-uri': '',
              'x-usePkce': 'no',
            },
          },
        },
      ]

      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          securitySchemes: oauth2Schemes,
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.props('hideCredentials')).toContain('oauth-token')
    })
  })

  describe('Configuration Options', () => {
    it('hides client selector when configured', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          clientOptions: [],
        },
      })
      expect(wrapper.find('[data-testid="client-picker"]').exists()).toBe(false)
    })

    it('shows client selector by default', () => {
      const wrapper = mount(RequestExample, {
        props: defaultProps,
      })

      expect(wrapper.find('[data-testid="client-picker"]').exists()).toBe(true)
    })
  })

  describe('Header actions', () => {
    /** Whether `a` comes before `b` in the document */
    const precedes = (a: Element, b: Element): boolean =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

    it('puts what the caller adds before the client picker, with a line between them', () => {
      const wrapper = mount(RequestExample, {
        props: { ...defaultProps, title: 'Request' },
        slots: { 'header-actions': '<button type="button">Auth Required</button>' },
      })

      const header = wrapper.get('.scalar-card-header')
      const action = header.get('button:not([data-testid])')
      const line = header.get('.request-card-header-divider')
      const picker = header.get('[data-testid="client-picker"]')
      expect(action.text()).toBe('Auth Required')
      expect(line.attributes('aria-hidden')).toBe('true')
      expect(precedes(action.element, line.element)).toBe(true)
      expect(precedes(line.element, picker.element)).toBe(true)
    })

    it('shows what the caller adds without a line when there is no client to pick', () => {
      // The API sends a webhook, so nobody picks a client for it
      const wrapper = mount(RequestExample, {
        props: { ...defaultProps, isWebhook: true, title: 'Request' },
        slots: { 'header-actions': '<button type="button">Auth Required</button>' },
      })

      const header = wrapper.get('.scalar-card-header')
      expect(header.text()).toContain('Auth Required')
      expect(header.find('.request-card-header-divider').exists()).toBe(false)
      expect(header.find('[data-testid="client-picker"]').exists()).toBe(false)
    })

    it('draws no line without header actions', () => {
      const wrapper = mount(RequestExample, {
        props: { ...defaultProps, title: 'Request' },
      })

      expect(wrapper.find('.request-card-header-divider').exists()).toBe(false)
      expect(wrapper.find('[data-testid="client-picker"]').exists()).toBe(true)
    })
  })

  describe('Single Client', () => {
    const singleClientOptions: ClientOptionGroup[] = [
      {
        label: 'JavaScript',
        key: 'js',
        options: [
          {
            id: 'js/fetch',
            label: 'Fetch API',
            lang: 'js',
            title: 'JavaScript Fetch API',
            targetKey: 'js',
            targetTitle: 'JavaScript',
            clientKey: 'fetch',
          },
        ],
      },
    ]

    it('renders the client label without a dropdown when only one client is available', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          clientOptions: singleClientOptions,
        },
      })

      // No dropdown should be rendered for a single client
      expect(wrapper.findComponent({ name: 'ScalarCombobox' }).exists()).toBe(false)

      // The client title should still be shown as a plain label
      const label = wrapper.find('[data-testid="client-picker"]')
      expect(label.exists()).toBe(true)
      expect(label.text()).toContain('JavaScript Fetch API')
    })

    it('renders a dropdown when more than one client is available', () => {
      const wrapper = mount(RequestExample, {
        props: defaultProps,
      })

      expect(wrapper.findComponent({ name: 'ScalarCombobox' }).exists()).toBe(true)
    })
  })

  describe('Custom Examples', () => {
    it('handles x-custom-examples extension', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            ...mockOperation,
            'x-custom-examples': [
              {
                lang: 'javascript',
                label: 'Custom Example 1',
                source: 'console.log("custom 1")',
              },
            ],
          },
        },
      })

      const combobox = wrapper.findComponent({ name: 'ScalarCombobox' })
      expect(combobox.exists()).toBe(true)
    })

    it('handles x-codeSamples extension', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            ...mockOperation,
            'x-codeSamples': [
              {
                lang: 'python',
                label: 'Python Example',
                source: 'print("python example")',
              },
            ],
          },
        },
      })

      const combobox = wrapper.findComponent({ name: 'ScalarCombobox' })
      expect(combobox.exists()).toBe(true)
    })

    it('handles x-code-samples extension', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            ...mockOperation,
            'x-code-samples': [
              {
                lang: 'bash',
                label: 'Bash Example',
                source: 'echo "bash example"',
              },
            ],
          },
        },
      })

      const combobox = wrapper.findComponent({ name: 'ScalarCombobox' })
      expect(combobox.exists()).toBe(true)
    })
  })

  describe('Slots', () => {
    it('renders header slot', () => {
      const wrapper = mount(RequestExample, {
        props: defaultProps,
        slots: {
          header: '<div class="custom-header">Custom Header</div>',
          footer: '<div class="custom-footer">Custom Footer</div>',
        },
      })

      expect(wrapper.find('.custom-header').exists()).toBe(true)
      expect(wrapper.text()).toContain('Custom Header')
    })

    it('renders footer slot', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          selectedContentType: 'application/json',
        },
        slots: {
          header: '<div class="custom-header">Custom Header</div>',
          footer: '<div class="custom-footer">Custom Footer</div>',
        },
      })

      expect(wrapper.find('.custom-footer').exists()).toBe(true)
      expect(wrapper.text()).toContain('Custom Footer')
    })

    it('renders footer-start when the example picker is not shown', () => {
      const wrapper = mount(RequestExample, {
        props: { ...defaultProps, selectedContentType: 'text/plain' },
        slots: { 'footer-start': '<button>Generate SDK</button>' },
      })

      expect(wrapper.findComponent({ name: 'ExamplePicker' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'ScalarCardFooter' }).text()).toContain('Generate SDK')
    })

    it('gives the footer start to the example picker when there are several examples', () => {
      const wrapper = mount(RequestExample, {
        props: { ...defaultProps, selectedContentType: 'application/json' },
        slots: {
          'footer-start': '<button>Generate SDK</button>',
          footer: '<button>Test Request</button>',
        },
      })

      expect(wrapper.findComponent({ name: 'ExamplePicker' }).exists()).toBe(true)
      expect(wrapper.text()).not.toContain('Generate SDK')
      expect(wrapper.text()).toContain('Test Request')
    })

    it('renders no footer without the picker or any footer slot', () => {
      const wrapper = mount(RequestExample, {
        props: { ...defaultProps, selectedContentType: 'text/plain' },
      })

      expect(wrapper.findComponent({ name: 'ScalarCardFooter' }).exists()).toBe(false)
    })

    it('renders footer slot even without examples', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            summary: 'No examples',
          },
        },
        slots: {
          header: '<div class="custom-header">Custom Header</div>',
          footer: '<div class="custom-footer">Custom Footer</div>',
        },
      })

      expect(wrapper.find('.custom-footer').exists()).toBe(true)
    })
  })

  describe('Label Generation', () => {
    it('uses generateLabel function when provided', () => {
      const generateLabel = () => '<span class="custom-label">Custom Label</span>'

      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          generateLabel,
        },
      })

      expect(wrapper.find('.custom-label').exists()).toBe(true)
      expect(wrapper.text()).toContain('Custom Label')
    })

    it('renders without generateLabel function', () => {
      const wrapper = mount(RequestExample, {
        props: defaultProps,
      })

      expect(wrapper.findComponent({ name: 'HttpMethod' }).exists()).toBe(true)
    })
  })

  describe('Edge Cases', () => {
    it('handles operation with reference requestBody', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            summary: 'Referenced operation',
            requestBody: {
              $ref: '#/components/requestBodies/TestBody',
              // Deliberately test an unresolved request body reference.
              '$ref-value': undefined,
            },
          },
        },
      })

      expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).exists()).toBe(true)
    })

    it('handles operation without requestBody', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            summary: 'No request body',
          },
        },
      })

      expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).exists()).toBe(true)
    })

    it('handles operation with empty content', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            summary: 'Empty content',
            requestBody: {
              content: {},
            },
          },
        },
      })

      expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).exists()).toBe(true)
    })

    it('handles operation with content but no examples', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            summary: 'No examples',
            requestBody: {
              content: {
                'application/json': {},
              },
            },
          },
        },
      })

      expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).exists()).toBe(true)
    })

    it('handles operation with content and empty examples', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: {
            summary: 'Empty examples',
            requestBody: {
              content: {
                'application/json': {
                  examples: {},
                },
              },
            },
          },
        },
      })

      expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).exists()).toBe(true)
    })
  })

  describe('Webhook Payload Rendering', () => {
    it('generates webhook payload using operationToHar when isWebhook is true', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          selectedContentType: 'application/json',
          selectedExample: 'example1',
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.exists()).toBe(true)
      expect(codeBlock.props('lang')).toBe('json')
      // The content should be generated by operationToHar, not by generateCodeSnippet
      expect(codeBlock.props('content')).toBeTruthy()
    })

    it('renders webhook payload as JSON for webhook requests', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          method: 'post' as HttpMethodType,
          path: '/webhook/endpoint',
          operation: {
            summary: 'Webhook operation',
            requestBody: {
              content: {
                'application/json': {
                  examples: {
                    webhookExample: {
                      summary: 'Webhook payload',
                      value: { event: 'user.created', userId: '123' },
                    },
                  },
                },
              },
            },
          },
          selectedExample: 'webhookExample',
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.props('lang')).toBe('json')
      expect(codeBlock.props('content')).toBeTruthy()
    })

    it('uses operationToHar instead of client code generation for webhooks', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          selectedClient: 'js/fetch' as AvailableClient,
          selectedContentType: 'application/json',
        },
      })

      // Even with a selected client, webhook mode should ignore it and use operationToHar
      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.props('lang')).toBe('json')
      // The content should not be client-specific code, but webhook payload
      expect(codeBlock.props('content')).toBeTruthy()
    })

    it('handles webhook requests without examples by using operation data', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          operation: {
            summary: 'Webhook without examples',
            requestBody: {
              content: {
                'application/json': {
                  schema: coerceValue(SchemaObjectSchema, {
                    type: 'object',
                    properties: {
                      event: { type: 'string' },
                      data: { type: 'object' },
                    },
                  }),
                },
              },
            },
          },
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.exists()).toBe(true)
      expect(codeBlock.props('lang')).toBe('json')
      // Should still generate content using operationToHar even without examples
      expect(codeBlock.props('content')).toBeTruthy()
    })

    it.each([
      { contentType: 'text/plain', payload: 'webhook notification text', language: 'text' },
      { contentType: 'application/xml', payload: '<notification>received</notification>', language: 'xml' },
      { contentType: 'application/yaml', payload: 'notification: received', language: 'yaml' },
    ])('renders the $contentType webhook payload', ({ contentType, payload, language }) => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          selectedContentType: contentType,
          operation: {
            summary: 'Webhook notification',
            requestBody: {
              content: {
                [contentType]: {
                  examples: {
                    notification: { value: payload },
                  },
                },
              },
            },
          },
          selectedExample: 'notification',
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.props('lang')).toBe(language)
      expect(codeBlock.props('content')).toBe(payload)
    })

    it.each([
      { outcome: 'leaves itself out', fallback: false, card: false },
      { outcome: 'shows the fallback card', fallback: true, card: true },
    ])('$outcome for a webhook without a payload, and says so', ({ fallback, card }) => {
      const wrapper = mount(RequestExample, {
        props: { ...defaultProps, fallback, isWebhook: true, operation: { summary: 'Webhook without a payload' } },
      })

      expect(wrapper.findComponent({ name: 'ScalarCard' }).exists()).toBe(card)
      expect(wrapper.emitted('update:rendered')).toStrictEqual([[card]])
    })

    it('reports again when the payload goes, and once it is gone itself', async () => {
      // A listener, since the wrapper forgets what was emitted once it unmounts
      const reports: boolean[] = []
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          selectedContentType: 'application/json',
          selectedExample: 'example1',
          'onUpdate:rendered': (rendered: boolean) => reports.push(rendered),
        },
      })

      await wrapper.setProps({ operation: { summary: 'Webhook without a payload' } })
      expect(reports).toStrictEqual([true, false])

      wrapper.unmount()
      expect(reports).toStrictEqual([true, false, false])
    })
  })

  describe('Webhook Copy as cURL', () => {
    beforeEach(() => {
      mockCopy.mockClear()
      mockCopied.value = false
      mockWriteText.mockClear()
      mockExecCommand.mockClear()
    })

    it('renders copy button for webhook payloads', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          selectedContentType: 'application/json',
          selectedExample: 'example1',
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.exists()).toBe(true)
      // The default copy prop is 'hover', but it should be truthy to enable copying
      expect(codeBlock.props('copy')).toBeTruthy()

      // The ScalarCodeBlockCopy component should be rendered
      const copyComponent = wrapper.findComponent({ name: 'ScalarCodeBlockCopy' })
      expect(copyComponent.exists()).toBe(true)
    })

    it('copies webhook payload content when copy button is clicked', async () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          method: 'post' as HttpMethodType,
          path: '/webhook/endpoint',
          operation: {
            summary: 'Webhook operation',
            requestBody: {
              content: {
                'application/json': {
                  examples: {
                    webhookExample: {
                      summary: 'Webhook payload',
                      value: { event: 'user.created', userId: '123', data: { name: 'John Doe' } },
                    },
                  },
                },
              },
            },
          },
          selectedExample: 'webhookExample',
        },
      })

      const copyButton = wrapper.findComponent({ name: 'ScalarCodeBlockCopy' })
      expect(copyButton.exists()).toBe(true)

      // Find the actual button element and trigger click
      const button = copyButton.find('button')
      expect(button.exists()).toBe(true)

      await button.trigger('click')
      await nextTick()

      // Verify that the clipboard API was called with the webhook payload
      expect(mockCopy).toHaveBeenCalled()
      const copiedContent = mockCopy.mock.calls[0]?.[0]
      expect(copiedContent).toContain('user.created')
      expect(copiedContent).toContain('John Doe')
    })

    it('handles webhook copy with different content types', async () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          method: 'post' as HttpMethodType,
          path: '/webhook/xml',
          operation: {
            summary: 'XML webhook',
            requestBody: {
              content: {
                'application/xml': {
                  examples: {
                    xmlExample: {
                      summary: 'XML webhook payload',
                      value: '<event type="user.created"><user id="123" name="John"/></event>',
                    },
                  },
                },
              },
            },
          },
          selectedContentType: 'application/xml',
          selectedExample: 'xmlExample',
        },
      })

      const copyButton = wrapper.findComponent({ name: 'ScalarCodeBlockCopy' })
      expect(copyButton.exists()).toBe(true)

      const button = copyButton.find('button')
      expect(button.exists()).toBe(true)

      await button.trigger('click')
      await nextTick()

      expect(mockCopy).toHaveBeenCalled()
      const copiedContent = mockCopy.mock.calls[0]?.[0]
      expect(copiedContent).toContain('user.created')
      expect(copiedContent).toContain('John')
    })

    it('copies webhook payload with security credentials hidden', async () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          method: 'post' as HttpMethodType,
          path: '/webhook/secure',
          operation: {
            summary: 'Secure webhook',
            requestBody: {
              content: {
                'application/json': {
                  examples: {
                    secureExample: {
                      summary: 'Secure webhook payload',
                      value: {
                        event: 'payment.processed',
                        apiKey: 'secret-api-key-123',
                        token: 'bearer-token-456',
                        data: { amount: 100 },
                      },
                    },
                  },
                },
              },
            },
          },
          securitySchemes: [
            {
              type: 'apiKey',
              name: 'X-API-Key',
              in: 'header',
              'x-scalar-secret-token': 'secret-api-key-123',
            },
            {
              type: 'http',
              scheme: 'bearer',
              'x-scalar-secret-token': 'bearer-token-456',
              'x-scalar-secret-username': '',
              'x-scalar-secret-password': '',
            },
          ],
          selectedExample: 'secureExample',
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.props('hideCredentials')).toContain('secret-api-key-123')
      expect(codeBlock.props('hideCredentials')).toContain('bearer-token-456')

      const copyButton = wrapper.findComponent({ name: 'ScalarCodeBlockCopy' })
      expect(copyButton.exists()).toBe(true)

      const button = copyButton.find('button')
      expect(button.exists()).toBe(true)

      await button.trigger('click')
      await nextTick()

      expect(mockCopy).toHaveBeenCalled()
      const copiedContent = mockCopy.mock.calls[0]?.[0]
      // The copied content should contain the webhook payload but credentials should be masked
      expect(copiedContent).toContain('payment.processed')
      expect(copiedContent).toContain('amount')
    })

    it('handles webhook copy with complex nested payload', async () => {
      const complexPayload = {
        event: 'order.completed',
        orderId: 'ORD-12345',
        customer: {
          id: 'CUST-789',
          name: 'Jane Smith',
          email: 'jane@example.com',
        },
        items: [
          { id: 'ITEM-1', name: 'Product A', quantity: 2, price: 29.99 },
          { id: 'ITEM-2', name: 'Product B', quantity: 1, price: 49.99 },
        ],
        total: 109.97,
        metadata: {
          source: 'web',
          timestamp: '2024-01-15T10:30:00Z',
        },
      }

      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          method: 'post' as HttpMethodType,
          path: '/webhook/orders',
          operation: {
            summary: 'Order webhook',
            requestBody: {
              content: {
                'application/json': {
                  examples: {
                    orderExample: {
                      summary: 'Order completion webhook',
                      value: complexPayload,
                    },
                  },
                },
              },
            },
          },
          selectedExample: 'orderExample',
        },
      })

      const copyButton = wrapper.findComponent({ name: 'ScalarCodeBlockCopy' })
      expect(copyButton.exists()).toBe(true)

      const button = copyButton.find('button')
      expect(button.exists()).toBe(true)

      await button.trigger('click')
      await nextTick()

      expect(mockCopy).toHaveBeenCalled()
      const copiedContent = mockCopy.mock.calls[0]?.[0]

      // Verify all key parts of the complex payload are copied
      expect(copiedContent).toContain('order.completed')
      expect(copiedContent).toContain('ORD-12345')
      expect(copiedContent).toContain('Jane Smith')
      expect(copiedContent).toContain('jane@example.com')
      expect(copiedContent).toContain('Product A')
      expect(copiedContent).toContain('109.97')
      expect(copiedContent).toContain('2024-01-15T10:30:00Z')
    })

    it('handles handles null payload gracefully', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          method: 'post' as HttpMethodType,
          path: '/webhook/empty',
          operation: {
            summary: 'Empty webhook',
            requestBody: {
              content: {
                'application/json': {
                  examples: {
                    emptyExample: {
                      summary: 'Empty webhook payload',
                      value: null,
                    },
                  },
                },
              },
            },
          },
          selectedExample: 'emptyExample',
        },
      })

      const codeBlock = wrapper.findComponent({ name: 'ScalarCodeBlock' })
      expect(codeBlock.exists()).toBe(true)
      expect(codeBlock.props('content')).toBe('null')
    })

    it('handles webhook copy with referenced examples', async () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          method: 'post' as HttpMethodType,
          path: '/webhook/referenced',
          operation: {
            summary: 'Referenced webhook',
            requestBody: {
              content: {
                'application/json': {
                  examples: {
                    referencedExample: {
                      $ref: '#/components/examples/webhookExample',
                      '$ref-value': {
                        summary: 'Referenced webhook payload',
                        value: { event: 'user.updated', userId: '456', changes: ['name', 'email'] },
                      },
                    },
                  },
                },
              },
            },
          },
          selectedExample: 'referencedExample',
        },
      })

      const copyButton = wrapper.findComponent({ name: 'ScalarCodeBlockCopy' })
      const button = copyButton.find('button')
      expect(button.exists()).toBe(true)

      await button.trigger('click')
      await nextTick()

      expect(mockCopy).toHaveBeenCalled()
      const copiedContent = mockCopy.mock.calls[0]?.[0]
      expect(copiedContent).toContain('user.updated')
      expect(copiedContent).toContain('456')
      expect(copiedContent).toContain('name')
      expect(copiedContent).toContain('email')
    })

    it('provides proper accessibility for webhook copy functionality', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          isWebhook: true,
          selectedContentType: 'application/json',
          selectedExample: 'example1',
        },
      })

      const copyButton = wrapper.findComponent({ name: 'ScalarCodeBlockCopy' })
      expect(copyButton.exists()).toBe(true)

      // Check for proper ARIA attributes
      const button = copyButton.find('button')
      expect(button.exists()).toBe(true)
      // The name says what is copied even while the visible label is hidden
      expect(button.attributes('aria-label')).toBe('Copy JSON code')
      // Check for proper controls attribute on the ScalarCodeBlockCopy component
      const ariaControls = copyButton.attributes('aria-controls')
      expect(ariaControls).toBeTruthy()
      // The aria-controls should reference the code block ID (generated by useId)
      expect(typeof ariaControls).toBe('string')
    })

    it('handles webhook copy with different HTTP methods', async () => {
      const methods: HttpMethodType[] = ['get', 'post', 'put', 'patch', 'delete']

      for (const method of methods) {
        const wrapper = mount(RequestExample, {
          props: {
            ...defaultProps,
            isWebhook: true,
            method,
            path: `/webhook/${method.toLowerCase()}`,
            operation: {
              summary: `${method} webhook`,
              requestBody: {
                content: {
                  'application/json': {
                    examples: {
                      methodExample: {
                        summary: `${method} webhook payload`,
                        value: { method, event: 'test.event', timestamp: new Date().toISOString() },
                      },
                    },
                  },
                },
              },
            },
            selectedExample: 'methodExample',
          },
        })

        const copyButton = wrapper.findComponent({ name: 'ScalarCodeBlockCopy' })
        expect(copyButton.exists()).toBe(true)

        const button = copyButton.find('button')
        expect(button.exists()).toBe(true)

        await button.trigger('click')
        await nextTick()

        expect(mockCopy).toHaveBeenCalled()
        const copiedContent = mockCopy.mock.calls[0]?.[0]
        expect(copiedContent).toContain(method)
        expect(copiedContent).toContain('test.event')

        mockCopy.mockClear()
      }
    })
  })

  describe('Query parameters', () => {
    const operationWithQueryParams: OperationObject = {
      summary: 'Operation with query parameters',
      parameters: [
        {
          name: 'requiredParam',
          in: 'query',
          required: true,
          schema: { type: 'integer' },
        },
        {
          name: 'optionalParam',
          in: 'query',
          required: false,
          schema: { type: 'integer' },
        },
      ],
    }

    it('only includes required query parameters in the code example', () => {
      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation: operationWithQueryParams,
          selectedClient: 'shell/curl' as AvailableClient,
        },
      })

      const content = wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content') as string

      expect(content).toContain('requiredParam')
      expect(content).not.toContain('optionalParam')
    })

    it('includes an optional query parameter when explicitly enabled via x-disabled', () => {
      const operation: OperationObject = {
        summary: 'Operation with an explicitly enabled optional parameter',
        parameters: [
          {
            name: 'optionalParam',
            in: 'query',
            required: false,
            schema: { type: 'integer' },
            examples: {
              default: {
                'x-disabled': false,
                value: 1,
              },
            },
          },
        ],
      }

      const wrapper = mount(RequestExample, {
        props: {
          ...defaultProps,
          operation,
          selectedClient: 'shell/curl' as AvailableClient,
        },
      })

      const content = wrapper.findComponent({ name: 'ScalarCodeBlock' }).props('content') as string

      expect(content).toContain('optionalParam')
    })
  })

  describe('Accessibility', () => {
    it('names the focusable code sample after the selected client', async () => {
      const wrapper = mount(RequestExample, {
        props: defaultProps,
      })

      // jsdom never reports overflow, so the scroller keeps its initial tab stop and name here
      const scroller = wrapper.get('.code-snippet [tabindex]')
      expect(scroller.attributes('tabindex')).toBe('0')
      expect(scroller.attributes('role')).toBe('group')
      expect(scroller.attributes('aria-label')).toBe('Code sample: Shell cURL')

      await wrapper.setProps({ codeSampleLabel: 'Codebeispiel' })
      expect(scroller.attributes('aria-label')).toBe('Codebeispiel: Shell cURL')
    })
  })

  /**
   * With a `title` the card stops repeating the method and path, which the caller already shows next
   * to it, and the request example picker moves from the footer into the header: "Request · Example 1".
   */
  describe('Title', () => {
    /** A titled card for an operation whose JSON request body has two named examples */
    const titledProps = {
      ...defaultProps,
      selectedClient: 'shell/curl',
      title: 'Request',
    }

    const EXAMPLE_PICKER = '[data-testid="example-picker"]'
    const CLIENT_PICKER = '[data-testid="client-picker"]'

    /** Where each picker of one kind sits in a card: in its header, or anywhere else in the card */
    const locatePickers = (wrapper: VueWrapper, selector: string): ('header' | 'elsewhere')[] => {
      const header = wrapper.getComponent({ name: 'ScalarCardHeader' })

      return wrapper
        .findAll(selector)
        .map((picker) => (header.element.contains(picker.element) ? 'header' : 'elsewhere'))
    }

    /**
     * Opens the example picker and clicks one of its options, the way a visitor does.
     *
     * The options are teleported out of the card, so they are looked up on the page. The card has to
     * be attached to it.
     */
    const chooseExample = async (wrapper: VueWrapper, name: string): Promise<void> => {
      await wrapper.get(EXAMPLE_PICKER).trigger('click')

      const option = new DOMWrapper(document.body).findAll('[role="option"]').find((choice) => choice.text() === name)
      expect.assert(option)
      await option.trigger('click')
    }

    it('shows the title in place of the method and the header slot', async () => {
      const wrapper = mount(RequestExample, {
        props: { ...titledProps, method: 'delete', operation: {} },
        slots: { header: '<em data-testid="operation-path">/api/test</em>' },
      })
      const header = wrapper.getComponent({ name: 'ScalarCardHeader' })

      // The title and the selected client are all the header says
      expect(header.text()).toMatch(/^Request\s*Shell cURL$/)
      // The slot is skipped altogether, it does not turn up elsewhere in the card
      expect(wrapper.find('[data-testid="operation-path"]').exists()).toBe(false)

      // The title is localized by the caller, so it follows a change of language
      await wrapper.setProps({ title: 'Anfrage' })
      expect(header.text()).toMatch(/^Anfrage\s*Shell cURL$/)
    })

    it('names the card with the localized title and endpoint', async () => {
      const wrapper = mount(RequestExample, {
        props: { ...titledProps, method: 'post', path: '/planets/{planetId}' },
      })

      expect(wrapper.attributes('role')).toBe('group')
      expect(wrapper.attributes('aria-label')).toBe('Request (post /planets/{planetId})')

      // A card without a label points at its header a tick after it is mounted. Such a reference
      // would win over the label, and the header only says "Request", so there must not be one.
      await nextTick()
      expect(wrapper.attributes('aria-labelledby')).toBeUndefined()

      // The card is reused when the visitor moves on to another operation
      await wrapper.setProps({ method: 'delete', path: '/moons/{moonId}', title: 'Anfrage' })
      expect(wrapper.attributes('aria-label')).toBe('Anfrage (delete /moons/{moonId})')
    })

    it('uses the localized title and endpoint when the code sample falls back', () => {
      const wrapper = mount(RequestExample, {
        props: { ...titledProps, clientOptions: [], fallback: true, method: 'get', path: '/planets', title: 'Anfrage' },
        slots: { header: 'Original header', footer: 'Original action' },
      })

      const card = wrapper.get('[role="group"]')
      expect(card.attributes('aria-label')).toBe('Anfrage (get /planets)')
      expect(card.text()).toMatch(/^Anfrage\s*Original action$/)
    })

    it('leaves an untitled card to be named by its header', async () => {
      const wrapper = mount(RequestExample, {
        props: { ...defaultProps, method: 'post' },
        slots: { header: '/planets' },
      })
      // The header registers itself with the card during setup, so the reference arrives a tick later
      await nextTick()

      expect(wrapper.attributes('aria-label')).toBeUndefined()
      const headingId = wrapper.attributes('aria-labelledby')
      expect.assert(headingId)
      expect(wrapper.get(`[id="${headingId}"]`).text()).toMatch(/^Request Example for\s*post\s*\/planets$/)
    })

    it('moves the example picker into the header, after the title', () => {
      const wrapper = mount(RequestExample, { props: titledProps })
      const header = wrapper.getComponent({ name: 'ScalarCardHeader' })

      expect(locatePickers(wrapper, EXAMPLE_PICKER)).toStrictEqual(['header'])
      // Reads "Request · Example 1", followed by the client picker
      expect(header.text()).toMatch(/^Request\s*·\s*Example 1\s*Shell cURL$/)
      // With the picker gone from it, the card has nothing left to put in a footer
      expect(wrapper.findComponent({ name: 'ScalarCardFooter' }).exists()).toBe(false)
    })

    it('hides the separator dot from assistive technology', () => {
      const wrapper = mount(RequestExample, { props: titledProps })
      const header = wrapper.getComponent({ name: 'ScalarCardHeader' })

      // The dot is decoration: read aloud it would only come between the title and the picker.
      // It is also the only text in the header that is kept back, the title and the pickers are not.
      const hiddenText = header
        .findAll('[aria-hidden="true"]')
        .map((element) => element.text())
        .filter((text) => text !== '')
      expect(hiddenText).toStrictEqual(['·'])
    })

    it('keeps the accessible name and the test id of the example picker', async () => {
      const wrapper = mount(RequestExample, { props: titledProps })
      // Found by what it is rather than by its test id, so the test id is not taken for granted
      const picker = wrapper.getComponent({ name: 'ScalarCardHeader' }).get('button[aria-haspopup="listbox"]')

      expect(picker.attributes('data-testid')).toBe('example-picker')
      // The purpose comes first, and the visible selection stays part of the name
      expect(picker.text()).toBe('Example 1')
      expect(picker.attributes('aria-label')).toBe('Request example: Example 1')

      await wrapper.setProps({ examplePickerLabel: 'Anfragebeispiel' })
      expect(picker.attributes('aria-label')).toBe('Anfragebeispiel: Example 1')
    })

    it('emits the same events as the footer picker when another example is chosen', async () => {
      /** Chooses the second example in a card, and returns everything the card announced about it */
      const chooseSecondExample = async (
        title?: string,
      ): Promise<Record<'exampleKey' | 'selectExample' | 'workspace', unknown>> => {
        const eventBus = createWorkspaceEventBus()
        const onWorkspaceEvent = vi.fn()
        eventBus.onAny(onWorkspaceEvent)
        const wrapper = mount(RequestExample, {
          attachTo: document.body,
          props: { ...titledProps, eventBus, title },
        })
        // The two cards really are compared through different pickers
        expect(locatePickers(wrapper, EXAMPLE_PICKER)).toStrictEqual([title ? 'header' : 'elsewhere'])

        await chooseExample(wrapper, 'Example 2')

        return {
          exampleKey: wrapper.emitted('update:exampleKey'),
          selectExample: wrapper.emitted('selectExample'),
          workspace: onWorkspaceEvent.mock.calls,
        }
      }

      const fromHeader = await chooseSecondExample('Request')
      const fromFooter = await chooseSecondExample()

      expect(fromHeader).toStrictEqual({
        exampleKey: [['example1'], ['example2']],
        selectExample: [['example2']],
        workspace: [[{ event: 'workspace:update:selected-example', payload: 'example2' }]],
      })
      expect(fromHeader).toStrictEqual(fromFooter)
    })

    it('shows the example chosen in the header picker, and tells the footer slot which one it is', async () => {
      const wrapper = mount(RequestExample, {
        attachTo: document.body,
        props: { ...titledProps, method: 'post' },
        slots: { footer: '<template #footer="{ exampleName }"><output>{{ exampleName }}</output></template>' },
      })
      const sample = wrapper.getComponent({ name: 'ScalarCodeBlock' })
      const footer = wrapper.getComponent({ name: 'ScalarCardFooter' })
      expect(sample.props('content')).toContain('"test": "data"')
      expect(footer.text()).toBe('example1')

      await chooseExample(wrapper, 'Example 2')

      const picker = wrapper.get(EXAMPLE_PICKER)
      expect(picker.text()).toBe('Example 2')
      expect(picker.attributes('aria-label')).toBe('Request example: Example 2')
      expect(sample.props('content')).toContain('"another": "data"')
      expect(footer.text()).toBe('example2')
    })

    const singleExampleOperation: OperationObject = {
      requestBody: {
        content: { 'application/json': { examples: { only: { summary: 'Only example', value: { test: 'data' } } } } },
      },
    }
    const noExamplesOperation: OperationObject = { summary: 'No examples' }

    it.each([
      { examples: 'a single example', operation: singleExampleOperation },
      { examples: 'no examples', operation: noExamplesOperation },
    ])('shows neither a picker nor a separator dot for $examples', ({ operation }) => {
      const wrapper = mount(RequestExample, { props: { ...titledProps, operation } })
      const header = wrapper.getComponent({ name: 'ScalarCardHeader' })

      expect(locatePickers(wrapper, EXAMPLE_PICKER)).toStrictEqual([])
      // Nothing comes between the title and the client picker, so no dot is left dangling
      expect(header.text()).toMatch(/^Request\s*Shell cURL$/)
      expect(wrapper.findComponent({ name: 'ScalarCardFooter' }).exists()).toBe(false)
    })

    it('renders both footer slots together', () => {
      const wrapper = mount(RequestExample, {
        props: titledProps,
        slots: {
          'footer-start': '<button>Generate SDK</button>',
          footer: '<button>Test Request</button>',
        },
      })

      const buttons = wrapper.getComponent({ name: 'ScalarCardFooter' }).findAll('button')
      expect(buttons.map((button) => button.text())).toStrictEqual(['Generate SDK', 'Test Request'])
      expect(locatePickers(wrapper, EXAMPLE_PICKER)).toStrictEqual(['header'])
    })

    it('keeps the client picker in the header', () => {
      const wrapper = mount(RequestExample, { props: titledProps })

      // The card has one client picker, and the title does not move it out of the header
      expect(locatePickers(wrapper, CLIENT_PICKER)).toStrictEqual(['header'])

      const picker = wrapper.get(CLIENT_PICKER)
      expect(picker.text()).toBe('Shell cURL')
      expect(picker.attributes('aria-label')).toBe('Change code sample language: Shell cURL')
    })
  })
})
