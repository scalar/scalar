import type { ClientLauncher, ClientLoadingStatus, RequiredSecurity } from '@scalar/blocks/operation/reference'
import { CLIENT_LAUNCHER_SYMBOL, ModernOperationLayout as ModernLayout } from '@scalar/blocks/operation/reference'
import { REQUEST_BODY_COMPOSITION_INDEX_SYMBOL } from '@scalar/blocks/schema'
import { ScalarListbox } from '@scalar/components/listbox'
import { ScalarLoading } from '@scalar/components/loading'
import { useModal } from '@scalar/components/modal'
import type { ApiReferenceLocalization } from '@scalar/types/api-reference'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import type {
  OperationObject,
  ResponseObject,
  ServerObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import {
  OpenAPIDocumentSchema,
  PathItemObjectSchema,
  SchemaObjectSchema,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { type DOMWrapper, type VueWrapper, flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { type Ref, computed, defineComponent, h, nextTick, reactive, ref } from 'vue'

import { GENERATE_SDK_CONTEXT_SYMBOL, type GenerateSdkContext } from '@/features/generate-sdk/use-generate-sdk'
import { loadLocale, provideLocalization } from '@/features/localization'
import { createClientLauncher } from '@/features/test-request-button/client-launcher'

import ClassicLayout from './ClassicLayout.vue'

const requiredSecurity: RequiredSecurity = { state: 'none', requirements: [] }

type ExtractComponentProps<TComponent> = TComponent extends new () => { $props: infer Props } ? Props : never

const eventBus = createWorkspaceEventBus()

const selectedServer: ServerObject = {
  url: 'https://api.example.com',
}

const operation: OperationObject = {
  summary: 'Create widget',
  requestBody: {
    required: true,
    content: {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          anyOf: [
            {
              title: 'Primary',
              type: 'object',
              properties: {
                primaryOnlyField: {
                  type: 'string',
                },
              },
              required: ['primaryOnlyField'],
            },
            {
              title: 'Secondary',
              type: 'object',
              properties: {
                secondaryOnlyField: {
                  type: 'integer',
                },
              },
              required: ['secondaryOnlyField'],
            },
          ],
        }),
      },
    },
  },
}

const nestedOperation: OperationObject = {
  summary: 'Create nested widget',
  requestBody: {
    required: true,
    content: {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            payload: {
              anyOf: [
                {
                  title: 'Nested Primary',
                  type: 'object',
                  properties: {
                    nestedPrimaryOnlyField: {
                      type: 'string',
                    },
                  },
                  required: ['nestedPrimaryOnlyField'],
                },
                {
                  title: 'Nested Secondary',
                  type: 'object',
                  properties: {
                    nestedSecondaryOnlyField: {
                      type: 'integer',
                    },
                  },
                  required: ['nestedSecondaryOnlyField'],
                },
              ],
            },
          },
          required: ['payload'],
        }),
      },
    },
  },
}

const props: ExtractComponentProps<typeof ClassicLayout> = {
  id: 'create-widget',
  pathValue: undefined,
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
  eventBus,
  isCollapsed: false,
  isWebhook: false,
  method: 'post',
  operation,
  options: {
    expandAllParameters: true,
    expandAllResponses: false,
    expandAllSchemaProperties: false,
    maxVisibleRequestBodyProperties: 12,
    schemaKeyboardNav: false,
    hideModels: false,
    hideTestRequestButton: true,
    layout: 'classic',
    orderRequiredPropertiesFirst: false,
    orderSchemaPropertiesBy: 'alpha',
    showOperationId: false,
  },
  path: '/widgets',
  requiredSecurity,
  selectedClient: 'shell/curl',
  selectedExample: '',
  selectedSecuritySchemes: [],
  selectedServer,
}

const nestedProps: ExtractComponentProps<typeof ClassicLayout> = {
  ...props,
  id: 'create-nested-widget',
  operation: nestedOperation,
}

const getRequestBodyCompositionSelection = <T>(wrapper: VueWrapper<T>) =>
  (
    wrapper.vm.$ as unknown as {
      provides: Record<PropertyKey, unknown>
    }
  ).provides[REQUEST_BODY_COMPOSITION_INDEX_SYMBOL] as
    | {
        value: Record<string, number>
      }
    | undefined

describe('ClassicLayout', () => {
  it('mounts Paths and Path Item extension sections only when selected', async () => {
    const wrapper = mount(ClassicLayout, {
      props: {
        ...props,
        document: coerceValue(OpenAPIDocumentSchema, {
          openapi: '3.2.1',
          info: { title: 'Pets', version: '1' },
          paths: { 'x-owner': 'Paths owner' },
        }),
        pathValue: coerceValue(PathItemObjectSchema, { 'x-owner': 'Path owner' }),
      },
    })
    expect(wrapper.findAllComponents({ name: 'SpecificationExtension' }).length).toBe(0)
    await wrapper.setProps({ options: { ...props.options, showExtensions: ['x-owner'] } })
    expect(wrapper.findAllComponents({ name: 'SpecificationExtension' }).length).toBe(2)
    expect(wrapper.text()).toContain('Paths owner')
    expect(wrapper.text()).toContain('Path owner')
    await wrapper.setProps({ options: { ...props.options, showExtensions: ['x-missing'] } })
    expect(wrapper.findAllComponents({ name: 'SpecificationExtension' }).length).toBe(0)
    wrapper.unmount()
  })

  it.each([
    { name: 'classic', Layout: ClassicLayout },
    { name: 'modern', Layout: ModernLayout },
  ])('localizes request examples and missing linked samples in the $name layout', async ({ Layout }) => {
    await Promise.all([loadLocale('de'), loadLocale('fr')])
    const localization = ref<ApiReferenceLocalization>({ locale: 'de' })
    const wrapper = mount(
      defineComponent({
        setup() {
          provideLocalization(localization)
          const localizedProps = {
            ...props,
            selectedClient: 'custom/python',
            selectedExample: 'missing',
            operation: {
              'x-codeSamples': [{ lang: 'python', example: 'first', source: 'create()' }],
              requestBody: {
                content: { 'application/json': { examples: { first: { value: {} }, missing: { value: {} } } } },
              },
            },
          } satisfies typeof props
          return () => (Layout === ClassicLayout ? h(ClassicLayout, localizedProps) : h(ModernLayout, localizedProps))
        },
      }),
    )
    expect(wrapper.get('[role="status"]').text()).toBe('Für dieses Beispiel ist kein Codebeispiel verfügbar.')

    expect(wrapper.get('button[aria-label="Anfragebeispiel: missing"]').text()).toBe('missing')

    localization.value = { locale: 'fr' }
    await nextTick()
    expect(wrapper.get('[role="status"]').text()).toBe('Aucun extrait de code disponible pour cet exemple.')

    localization.value = {
      locale: 'fr',
      translations: {
        operation: {
          codeSampleUnavailable: 'Exemple indisponible.',
          codeSample: 'Extrait',
          requestExample: 'Choisir une requête',
        },
      },
    }
    await nextTick()
    expect(wrapper.get('[role="status"]').text()).toBe('Exemple indisponible.')
    expect(wrapper.get('button[aria-label="Choisir une requête: missing"]').text()).toBe('missing')
    // The accessible name of the focusable code sample follows the same dictionary
    expect(wrapper.findComponent({ name: 'CodeExample' }).props('codeSampleLabel')).toBe('Extrait')
    wrapper.unmount()
  })

  it('updates shared request body composition state when the root selection changes', async () => {
    const wrapper = mount(ClassicLayout, {
      props: props,
      global: {
        stubs: {
          RouterLink: {
            name: 'RouterLink',
            template: '<a><slot /></a>',
          },
        },
      },
    })

    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).exists()).toBe(true)

    const compositionSelector = wrapper.findComponent(ScalarListbox)
    const listboxOptions = compositionSelector.props('options')
    await compositionSelector.vm.$emit('update:modelValue', listboxOptions[1])
    await nextTick()
    await nextTick()

    expect(getRequestBodyCompositionSelection(wrapper)?.value).toStrictEqual({
      'requestBody.anyOf': 1,
    })
  })

  it('updates shared request body composition state when a nested selection changes', async () => {
    const wrapper = mount(ClassicLayout, {
      props: nestedProps,
      global: {
        stubs: {
          RouterLink: {
            name: 'RouterLink',
            template: '<a><slot /></a>',
          },
        },
      },
    })

    expect(wrapper.findComponent({ name: 'ScalarCodeBlock' }).exists()).toBe(true)

    const compositionSelector = wrapper.findComponent(ScalarListbox)
    const listboxOptions = compositionSelector.props('options')
    await compositionSelector.vm.$emit('update:modelValue', listboxOptions[1])
    await nextTick()
    await nextTick()

    expect(getRequestBodyCompositionSelection(wrapper)?.value).toStrictEqual({
      'requestBody.payload.anyOf': 1,
    })
  })
  it('updates the code sample when the body content type is changed', async () => {
    const multiContentProps: ExtractComponentProps<typeof ClassicLayout> = {
      ...props,
      id: 'create-widget-multi-content',
      operation: {
        ...operation,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                properties: { foo: { type: 'string' } },
              }),
            },
            'application/x-www-form-urlencoded': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                properties: { bar: { type: 'string' } },
              }),
            },
          },
        },
      },
    }

    const wrapper = mount(ClassicLayout, {
      props: multiContentProps,
      global: {
        stubs: {
          RouterLink: {
            name: 'RouterLink',
            template: '<a><slot /></a>',
          },
        },
      },
    })

    const requestBody = wrapper.findComponent({ name: 'RequestBody' })
    await requestBody.vm.$emit('update:selectedContentType', 'application/x-www-form-urlencoded')
    await nextTick()

    const codeSample = wrapper.findComponent({ name: 'CodeExample' })
    expect(codeSample.props('selectedContentType')).toBe('application/x-www-form-urlencoded')
  })

  it('opens the test request with the example shown in the snippet, even when the document-wide selection is missing', async () => {
    const exampleProps: ExtractComponentProps<typeof ClassicLayout> = {
      ...props,
      id: 'create-widget-examples',
      // The document-wide selection points at an example this operation does not define
      selectedExample: 'missing',
      options: { ...props.options, hideTestRequestButton: false },
      operation: {
        ...operation,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              examples: {
                first: { value: { foo: 'bar' } },
                second: { value: { foo: 'baz' } },
              },
            },
          },
        },
      },
    }

    const wrapper = mount(ClassicLayout, {
      props: exampleProps,
      global: {
        stubs: {
          RouterLink: {
            name: 'RouterLink',
            template: '<a><slot /></a>',
          },
        },
      },
    })

    await nextTick()

    const testButton = wrapper.findComponent({ name: 'TestRequestButton' })
    expect(testButton.exists()).toBe(true)
    // The button mirrors the snippet's resolved key (first example), not the missing document-wide one
    expect(testButton.props('exampleName')).toBe('first')
  })

  it('shows the test request button for an active webhook', async () => {
    const wrapper = mount(ClassicLayout, {
      props: {
        ...props,
        id: 'delivery-created',
        isWebhook: true,
        path: 'delivery.created',
        options: { ...props.options, hideTestRequestButton: false },
      },
      global: {
        stubs: {
          RouterLink: {
            name: 'RouterLink',
            template: '<a><slot /></a>',
          },
        },
      },
    })

    await nextTick()

    const testButton = wrapper.findComponent({ name: 'TestRequestButton' })
    expect(testButton.exists()).toBe(true)
    expect(testButton.props('path')).toBe('delivery.created')
  })

  describe('Test Request button of a collapsed operation', () => {
    type CollapsedOperation = {
      wrapper: VueWrapper
      /** The header of the operation, which shows Test Request while the pointer is on it */
      header: Omit<DOMWrapper<Element>, 'exists'>
      launcher: ClientLauncher
      status: Ref<ClientLoadingStatus>
    }

    /** The class is the hook themes style Test Request by, and the header holds other buttons too */
    const TEST_BUTTON = 'button.show-api-client-button'

    /**
     * A collapsed operation in a reference that has not downloaded its client yet, with the launcher ApiReference.vue
     * provides. There the lazy loader of the client keeps `status` up to date; here the tests set it.
     */
    /**
     * Mounts the operation on the page, because the layout keeps the button only while the control the
     * launcher recorded is still there. Pass a launcher to mount the operation again under the same one.
     */
    const mountCollapsed = async (
      shared?: Pick<CollapsedOperation, 'launcher' | 'status'>,
    ): Promise<CollapsedOperation> => {
      const status = shared?.status ?? ref<ClientLoadingStatus>('idle')
      const launcher =
        shared?.launcher ??
        createClientLauncher({ eventBus, status, isReady: () => false, isOpen: () => false }).launcher
      const wrapper = mount(ClassicLayout, {
        attachTo: document.body,
        props: { ...props, isCollapsed: true, options: { ...props.options, hideTestRequestButton: false } },
        global: {
          provide: { [CLIENT_LAUNCHER_SYMBOL as symbol]: launcher },
          stubs: { RouterLink: { name: 'RouterLink', template: '<a><slot /></a>' } },
        },
      })
      // On the page, a test that fails halfway would leave it there for the tests after it
      onTestFinished(() => {
        if (!wrapper.vm.$.isUnmounted) {
          wrapper.unmount()
        }
      })
      // The header starts to listen for the pointer a tick after it mounts
      await nextTick()

      return { wrapper, header: wrapper.get('.section-accordion-header'), launcher, status }
    }

    it('keeps the button that asked for the client, spinner and all, when the pointer leaves', async () => {
      const { wrapper, header, status } = await mountCollapsed()
      await header.trigger('mouseenter')
      const button = wrapper.get(TEST_BUTTON)

      await button.trigger('click')
      status.value = 'loading'
      await header.trigger('mouseleave')

      // The very element, so the wait goes on where the visitor saw it start
      const kept = wrapper.get(TEST_BUTTON)
      expect(kept.element).toBe(button.element)
      expect(kept.attributes('aria-busy')).toBe('true')
      expect(kept.findComponent(ScalarLoading).exists()).toBe(true)
      expect(wrapper.find('.endpoint-try-hint').exists()).toBe(false)
    })

    it.each<[string, ClientLoadingStatus]>([
      ['has arrived', 'idle'],
      ['could not be downloaded', 'error'],
    ])('shows the hint again once the client %s', async (_, settled) => {
      const { wrapper, header, status } = await mountCollapsed()
      await header.trigger('mouseenter')
      await wrapper.get(TEST_BUTTON).trigger('click')
      status.value = 'loading'
      await header.trigger('mouseleave')

      status.value = settled
      await nextTick()

      expect(wrapper.find(TEST_BUTTON).exists()).toBe(false)
      expect(wrapper.find('.endpoint-try-hint').exists()).toBe(true)
    })

    it('shows the hint on an operation mounted again while the client downloads, whose new button carries no wait', async () => {
      const first = await mountCollapsed()
      await first.header.trigger('mouseenter')
      await first.wrapper.get(TEST_BUTTON).trigger('click')
      first.status.value = 'loading'

      // Closing and opening its tag again mounts the operation anew
      first.wrapper.unmount()
      const { wrapper } = await mountCollapsed(first)

      expect(wrapper.find(TEST_BUTTON).exists()).toBe(false)
      expect(wrapper.find('.endpoint-try-hint').exists()).toBe(true)
    })

    it('lets the button go when the pointer leaves while another operation waits for the client', async () => {
      const { wrapper, header, launcher, status } = await mountCollapsed()
      await header.trigger('mouseenter')
      expect(wrapper.find(TEST_BUTTON).exists()).toBe(true)

      launcher.open({ id: 'another-operation' }, document.createElement('button'))
      status.value = 'loading'
      await header.trigger('mouseleave')

      expect(wrapper.find(TEST_BUTTON).exists()).toBe(false)
      expect(wrapper.find('.endpoint-try-hint').exists()).toBe(true)
    })
  })

  describe('Generate SDK', () => {
    const mountWithGenerateSdk = (Layout: typeof ClassicLayout | typeof ModernLayout, enabled: boolean) => {
      const context: GenerateSdkContext = { enabled: computed(() => enabled), dialog: useModal(), open: vi.fn() }
      const wrapper = mount(Layout, {
        props,
        global: {
          provide: { [GENERATE_SDK_CONTEXT_SYMBOL as symbol]: context },
          stubs: { RouterLink: { name: 'RouterLink', template: '<a><slot /></a>' } },
        },
      })
      return { context, wrapper }
    }

    // Generate SDK lives in the developer toolbar only, so offering it adds nothing to the request example
    it.each([
      { name: 'classic', Layout: ClassicLayout },
      { name: 'modern', Layout: ModernLayout },
    ])('keeps Generate SDK out of the request example in the $name layout', async ({ Layout }) => {
      const { wrapper } = mountWithGenerateSdk(Layout, true)
      await nextTick()

      const codeExample = wrapper.findComponent({ name: 'CodeExample' })
      expect(codeExample.findAll('button').some((button) => button.text() === 'Generate SDK')).toBe(false)
      wrapper.unmount()
    })

    it('adds no footer to the classic request example while Generate SDK is offered', async () => {
      // The classic layout has no other footer controls here, so a footer would be an empty bar
      const { wrapper } = mountWithGenerateSdk(ClassicLayout, true)
      await nextTick()

      expect(wrapper.findComponent({ name: 'CodeExample' }).findComponent({ name: 'ScalarCardFooter' }).exists()).toBe(
        false,
      )
      wrapper.unmount()
    })
  })

  const jsonMedia = {
    schema: coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: { jsonOnlyField: { type: 'string' } },
    }),
    example: { jsonOnlyField: 'from JSON' },
  }
  const xmlMedia = {
    schema: coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: { xmlOnlyField: { type: 'string' } },
    }),
    example: '<root><xmlOnlyField>from XML</xmlOnlyField></root>',
  }
  const csvMedia = {
    schema: coerceValue(SchemaObjectSchema, { type: 'string' }),
    example: 'id,name\n1,Ada',
  }

  const selectXml = async (picker: Pick<VueWrapper, 'get'>): Promise<void> => {
    await picker.get('button[aria-haspopup="listbox"]').trigger('click')
    await flushPromises()
    const xmlOption = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
      (option) => option.textContent?.trim() === 'application/xml',
    )
    if (!xmlOption) {
      throw new Error('The opened picker has no XML option')
    }
    xmlOption.click()
    await flushPromises()
  }

  it.each([
    { name: 'classic', Layout: ClassicLayout },
    { name: 'modern', Layout: ModernLayout },
  ])(
    'keeps the picker, schema, and example aligned after a media type is removed in the $name layout',
    async ({ Layout }) => {
      const makeOperation = (content: ResponseObject['content']): OperationObject => ({
        summary: 'Get widget',
        responses: { '200': { description: 'OK', content } },
      })
      const content = reactive<NonNullable<ResponseObject['content']>>({
        'application/json': jsonMedia,
        'application/xml': xmlMedia,
      })
      const wrapper = mount(Layout, {
        attachTo: document.body,
        props: {
          ...props,
          options: { ...props.options, expandAllResponses: true },
          operation: makeOperation(content),
        },
      })
      try {
        const row = (): Omit<VueWrapper, 'exists'> => wrapper.getComponent({ name: 'ParameterListItem' })
        const picker = (): Omit<VueWrapper, 'exists'> => row().getComponent({ name: 'ContentTypeSelect' })
        const exampleText = (): string => wrapper.getComponent({ name: 'ExampleResponse' }).props('content') as string
        await selectXml(picker())
        expect(picker().text()).toContain('application/xml')
        expect(row().text()).toContain('xmlOnlyField')
        expect(exampleText()).toContain('from XML')

        // A still-valid XML selection survives changes to the available types.
        content['text/csv'] = csvMedia
        await nextTick()
        expect(picker().text()).toContain('application/xml')
        expect(row().text()).toContain('xmlOnlyField')
        expect(exampleText()).toContain('from XML')

        delete content['application/xml']
        await nextTick()
        expect(picker().text()).toContain('application/json')
        expect(row().text()).toContain('jsonOnlyField')
        expect(row().text()).not.toContain('xmlOnlyField')
        expect(JSON.parse(exampleText())).toStrictEqual(jsonMedia.example)

        await wrapper.setProps({ operation: makeOperation({ 'text/csv': csvMedia }) })
        expect(picker().get('[role="group"]').text()).toBe('text/csv')
        expect(exampleText()).toBe(csvMedia.example)

        await wrapper.setProps({
          operation: makeOperation({
            'application/json': jsonMedia,
            'application/xml': xmlMedia,
            'text/csv': csvMedia,
          }),
        })
        expect(picker().text()).toContain('application/json')
        expect(row().text()).toContain('jsonOnlyField')
        expect(JSON.parse(exampleText())).toStrictEqual(jsonMedia.example)
      } finally {
        wrapper.unmount()
      }
    },
  )

  it('resets the schema and example to the same media type when a response status is restored', async () => {
    const originalOperation: OperationObject = {
      summary: 'Get widget',
      responses: {
        '200': {
          description: 'OK',
          content: { 'application/json': jsonMedia, 'application/xml': xmlMedia },
        },
      },
    }
    const wrapper = mount(ClassicLayout, {
      attachTo: document.body,
      props: {
        ...props,
        options: { ...props.options, expandAllResponses: true },
        operation: originalOperation,
      },
    })
    try {
      await selectXml(wrapper.getComponent({ name: 'ContentTypeSelect' }))
      expect(wrapper.getComponent({ name: 'ExampleResponse' }).props('content')).toContain('from XML')

      await wrapper.setProps({ operation: { ...originalOperation, responses: {} } })
      expect(wrapper.findComponent({ name: 'ContentTypeSelect' }).exists()).toBe(false)

      await wrapper.setProps({ operation: originalOperation })
      expect(wrapper.getComponent({ name: 'ContentTypeSelect' }).text()).toContain('application/json')
      expect(wrapper.getComponent({ name: 'ParameterListItem' }).text()).toContain('jsonOnlyField')
      expect(wrapper.getComponent({ name: 'ExampleResponse' }).props('content')).toContain('from JSON')
    } finally {
      wrapper.unmount()
    }
  })

  it('updates the request schema and code sample when their media type is removed', async () => {
    const wrapper = mount(ClassicLayout, {
      attachTo: document.body,
      props: {
        ...props,
        operation: {
          responses: {},
          requestBody: {
            content: { 'application/json': jsonMedia, 'application/xml': xmlMedia },
          },
        },
      },
    })
    try {
      const body = wrapper.getComponent({ name: 'RequestBody' })
      const picker = body.getComponent({ name: 'ContentTypeSelect' })
      await selectXml(picker)
      expect(picker.text()).toContain('application/xml')
      expect(body.text()).toContain('xmlOnlyField')

      await wrapper.setProps({
        operation: {
          responses: {},
          requestBody: {
            content: { 'application/json': jsonMedia, 'text/csv': csvMedia },
          },
        },
      })
      expect(picker.text()).toContain('application/json')
      expect(body.text()).not.toContain('xmlOnlyField')
      expect(body.text()).toContain('jsonOnlyField')
      expect(wrapper.getComponent({ name: 'CodeExample' }).props('selectedContentType')).toBe('application/json')

      await wrapper.setProps({
        operation: {
          responses: {},
          requestBody: {
            content: { 'text/csv': csvMedia, 'application/json': jsonMedia, 'application/xml': xmlMedia },
          },
        },
      })
      expect(picker.text()).toContain('text/csv')
      expect(body.text()).not.toContain('jsonOnlyField')
      expect(body.text()).not.toContain('xmlOnlyField')
      expect(wrapper.getComponent({ name: 'CodeExample' }).props('selectedContentType')).toBe('text/csv')

      await wrapper.setProps({ operation: { responses: {} } })
      expect(wrapper.getComponent({ name: 'CodeExample' }).props('selectedContentType')).toBeUndefined()
    } finally {
      wrapper.unmount()
    }
  })

  it('clears removed media types while a Classic operation is collapsed', async () => {
    const content = { 'application/json': jsonMedia, 'application/xml': xmlMedia }
    const originalOperation: OperationObject = {
      requestBody: { content },
      responses: { '200': { description: 'OK', content } },
    }
    const wrapper = mount(ClassicLayout, {
      attachTo: document.body,
      props: {
        ...props,
        options: { ...props.options, expandAllResponses: true },
        operation: originalOperation,
      },
    })
    try {
      const responsePicker = (): Omit<VueWrapper, 'exists'> =>
        wrapper.getComponent({ name: 'OperationResponses' }).getComponent({ name: 'ContentTypeSelect' })
      const requestPicker = (): Omit<VueWrapper, 'exists'> =>
        wrapper.getComponent({ name: 'RequestBody' }).getComponent({ name: 'ContentTypeSelect' })
      await selectXml(responsePicker())
      await selectXml(requestPicker())
      expect(wrapper.getComponent({ name: 'ExampleResponse' }).props('content')).toContain('from XML')
      expect(wrapper.getComponent({ name: 'CodeExample' }).props('selectedContentType')).toBe('application/xml')

      await wrapper.setProps({ isCollapsed: true })
      expect(wrapper.findComponent({ name: 'OperationResponses' }).exists()).toBe(false)
      await wrapper.setProps({ operation: { responses: {} } })
      await wrapper.setProps({ operation: originalOperation })
      await wrapper.setProps({ isCollapsed: false })

      expect(responsePicker().text()).toContain('application/json')
      expect(requestPicker().text()).toContain('application/json')
      expect(wrapper.getComponent({ name: 'ExampleResponse' }).props('content')).toContain('from JSON')
      expect(wrapper.getComponent({ name: 'CodeExample' }).props('selectedContentType')).toBe('application/json')
    } finally {
      wrapper.unmount()
    }
  })

  describe('responses', () => {
    const responsesFor = (expandAllResponses: boolean) =>
      mount(ClassicLayout, {
        props: { ...props, options: { ...props.options, expandAllResponses } },
        global: {
          stubs: {
            RouterLink: { name: 'RouterLink', template: '<a><slot /></a>' },
          },
        },
      }).findComponent({ name: 'OperationResponses' })

    it('renders responses as disclosures', () => {
      expect(responsesFor(false).props('collapsableItems')).toBe(true)
    })

    it('renders responses as static panels when every response is expanded', () => {
      // `expandAllResponses` is the reader's request to see everything at
      // once, so no disclosure may hide a response behind a click.
      expect(responsesFor(true).props('collapsableItems')).toBe(false)
    })
  })
})
