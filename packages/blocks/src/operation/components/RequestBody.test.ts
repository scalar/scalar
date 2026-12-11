import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { createNavigation } from '@scalar/workspace-store/navigation'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import {
  OpenAPIDocumentSchema,
  type RequestBodyObject,
  type SchemaObject,
  SchemaObjectSchema,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { mount } from '@vue/test-utils'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { defineComponent, h, shallowRef } from 'vue'

import { Schema } from '../../schema'
import { provideLocalization } from '../../schema/localization'
import { NAVIGATION_URLS } from '../navigation-urls'
import { OperationSpecificationExtension } from './OperationSpecificationExtension'
import RequestBody from './RequestBody.vue'

describe('RequestBody', () => {
  it.each([1, 13])('uses structural types in a request with %s properties', (count) => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: createWorkspaceEventBus(),
        options: {
          hideModels: false,
          hideModelNames: true,
          expandAllSchemaProperties: true,
          orderRequiredPropertiesFirst: false,
          orderSchemaPropertiesBy: 'alpha',
          schemaKeyboardNav: false,
        },
        requestBody: {
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                title: 'OrderRequest',
                properties: Object.fromEntries(
                  Array.from({ length: count }, (_, index) => [
                    `customer${index}`,
                    { type: 'object', title: 'Customer', properties: { name: { type: 'string' } } },
                  ]),
                ),
              }),
            },
          },
        },
      },
      slots: { title: 'Body' },
    })
    expect(wrapper.get('h1').text()).toMatch(/^Body\s+object$/)
    expect(wrapper.text()).toContain('customer0')
    expect(wrapper.text()).not.toContain('OrderRequest')
    expect(wrapper.text()).not.toContain('Customer')
  })

  const defaultRequestOptions = {
    hideModels: false,
    orderRequiredPropertiesFirst: false,
    orderSchemaPropertiesBy: 'alpha' as const,
    expandAllSchemaProperties: false,
    schemaKeyboardNav: false,
  }

  it('renders selected extensions on request body fields', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        specificationExtension: OperationSpecificationExtension,
        options: { ...defaultRequestOptions, showExtensions: ['x-owner'] },
        requestBody: {
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                properties: { name: { type: 'string', 'x-owner': 'Directory team' } },
              }),
            },
          },
        },
      },
    })
    expect(wrapper.text()).toContain('"Directory team"')
  })

  it.each([
    [undefined, 12, 'Show 38 more properties'],
    [1, 1, 'Show 49 more properties'],
    [49, 49, 'Show 1 more property'],
    [50, 50, undefined],
    [100, 50, undefined],
    [0, 50, undefined],
  ])('shows the configured number of request properties with limit %s', async (limit, visibleCount, label) => {
    const properties = Object.fromEntries(
      Array.from({ length: 50 }, (_, index) => [
        `property${String(index + 1).padStart(2, '0')}`,
        { type: 'object', properties: { child: { type: 'string' } } },
      ]),
    )
    const wrapper = mount(RequestBody, {
      attachTo: document.body,
      props: {
        eventBus: null,
        specificationExtension: OperationSpecificationExtension,
        options: { ...defaultRequestOptions, maxVisibleRequestBodyProperties: limit },
        requestBody: {
          content: {
            'application/json': { schema: coerceValue(SchemaObjectSchema, { type: 'object', properties }) },
          },
        },
      },
    })

    onTestFinished(() => {
      wrapper.unmount()
      document.body.replaceChildren()
    })

    // Child names can appear in collapsed previews, so assert actual property rows.
    const propertyNames = (): string[] => wrapper.findAll('.property-name').map((row) => row.text())
    expect(propertyNames()).toStrictEqual(Object.keys(properties).slice(0, visibleCount))
    const reveal = wrapper.findAll('button').find((button) => button.text().startsWith('Show '))
    expect(reveal?.text()).toBe(label ? `${label} for Request Body` : undefined)
    if (reveal) {
      await reveal.trigger('click')
      expect(propertyNames()).toStrictEqual(Object.keys(properties))
      expect(reveal.isVisible()).toBe(false)
    }
  })

  it('counts only request properties and preserves required-first ordering', async () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: { ...defaultRequestOptions, maxVisibleRequestBodyProperties: 1, orderRequiredPropertiesFirst: true },
        requestBody: {
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                required: ['zebra', 'serverId'],
                properties: {
                  alpha: { type: 'string' },
                  serverId: { type: 'string', readOnly: true },
                  zebra: { type: 'string' },
                },
              }),
            },
          },
        },
      },
    })
    expect(wrapper.findAll('.property-name').map((row) => row.text())).toStrictEqual(['zebra'])
    const reveal = wrapper.findAll('button').find((button) => button.text().startsWith('Show 1 more property'))!
    await reveal.trigger('click')
    expect(wrapper.findAll('.property-name').map((row) => row.text())).toStrictEqual(['zebra', 'alpha'])
    wrapper.unmount()
  })

  it('updates the overflow count when the selected content type changes', async () => {
    const schema = (count: number): SchemaObject =>
      coerceValue(SchemaObjectSchema, {
        type: 'object',
        properties: Object.fromEntries(
          Array.from({ length: count }, (_, index) => [`field${index}`, { type: 'string' }]),
        ),
      })
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: { ...defaultRequestOptions, maxVisibleRequestBodyProperties: 1 },
        requestBody: {
          content: {
            'application/json': { schema: schema(3) },
            'application/xml': { schema: schema(2) },
          },
        },
      },
    })
    expect(wrapper.text()).toContain('Show 2 more properties')
    await wrapper.setProps({ selectedContentType: 'application/xml' })
    expect(wrapper.text()).toContain('Show 1 more property')
    expect(wrapper.text()).not.toContain('Show 2 more properties')
    wrapper.unmount()
  })

  it('still expands nested and overflow properties when expandAllSchemaProperties is enabled', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: { ...defaultRequestOptions, maxVisibleRequestBodyProperties: 1, expandAllSchemaProperties: true },
        requestBody: {
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                properties: {
                  first: { type: 'string' },
                  second: { type: 'object', properties: { child: { type: 'string' } } },
                },
              }),
            },
          },
        },
      },
    })
    expect(wrapper.findAll('.property-name').map((row) => row.text())).toStrictEqual(['first', 'second', 'child'])
    wrapper.unmount()
  })

  it.each([
    [1, '1 weitere Eigenschaft anzeigen'],
    [2, '2 weitere Eigenschaften anzeigen'],
  ])('localizes the overflow label for %s hidden properties', (count, label) => {
    const wrapper = mount(
      defineComponent({
        setup() {
          provideLocalization({ locale: 'de' })
          return () =>
            h(RequestBody, {
              eventBus: null,
              options: { ...defaultRequestOptions, maxVisibleRequestBodyProperties: 1 },
              requestBody: {
                content: {
                  'application/json': {
                    schema: coerceValue(SchemaObjectSchema, {
                      type: 'object',
                      properties: Object.fromEntries(
                        Array.from({ length: count + 1 }, (_, index) => [`field${index}`, { type: 'string' }]),
                      ),
                    }),
                  },
                },
              },
            })
        },
      }),
    )
    expect(wrapper.findAll('button').some((button) => button.text().startsWith(label))).toBe(true)
    wrapper.unmount()
  })

  it('renders request body with schema properties', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: defaultRequestOptions,
        requestBody: {
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  age: { type: 'integer' },
                },
              }),
            },
          },
        },
      },
      slots: {
        title: 'Body',
      },
    })

    expect(wrapper.text()).toContain('Body')
    expect(wrapper.text()).toContain('name')
    expect(wrapper.text()).toContain('age')
  })

  it('displays schema model name from title', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: defaultRequestOptions,
        requestBody: {
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                title: 'Pet',
                properties: {
                  name: { type: 'string' },
                },
              }),
            },
          },
        },
      },
      slots: {
        title: 'Body',
      },
    })

    expect(wrapper.text()).toContain('Pet')
  })

  const referencedRequestBody = {
    content: {
      'application/json': {
        schema: {
          '$ref': '#/components/schemas/CreateUserRequest',
          '$ref-value': {
            type: 'object',
            properties: { email: { type: 'string' } },
          },
        },
      },
    },
  } satisfies RequestBodyObject

  it('shows the referenced model beside Body and opens it when selected', async () => {
    const eventBus = createWorkspaceEventBus()
    const navigateToModel = vi.fn()
    eventBus.on('scroll-to:model-by-name', navigateToModel)

    const wrapper = mount(RequestBody, {
      props: {
        eventBus,
        options: defaultRequestOptions,
        requestBody: referencedRequestBody,
      },
      slots: {
        title: 'Body',
      },
    })

    const heading = wrapper.get('h1')
    expect(heading.text()).toMatch(/^Body\s+CreateUserRequest$/)

    const modelButton = heading.get('button')
    expect(modelButton.text()).toBe('CreateUserRequest')
    await modelButton.trigger('click')
    expect(navigateToModel).toHaveBeenCalledExactlyOnceWith({ name: 'CreateUserRequest' })
  })

  it('shows the model name as plain text when navigation is unavailable', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: defaultRequestOptions,
        requestBody: referencedRequestBody,
      },
      slots: { title: 'Body' },
    })

    const heading = wrapper.get('h1')
    expect(heading.text()).toMatch(/^Body\s+CreateUserRequest$/)
    expect(heading.find('button, a[href], [role="button"], [role="link"]').exists()).toBe(false)
  })

  it('does not display schema model name when not available', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: defaultRequestOptions,
        requestBody: {
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                properties: {
                  data: { type: 'string' },
                },
              }),
            },
          },
        },
      },
      slots: {
        title: 'Body',
      },
    })

    expect(wrapper.find('[data-testid="request-body-schema-name"]').exists()).toBe(false)
  })

  it('renders required badge when request body is required', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: defaultRequestOptions,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                },
              }),
            },
          },
        },
      },
      slots: {
        title: 'Body',
      },
    })

    expect(wrapper.text()).toContain('required')
  })

  it('does not render when request body content is empty', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: defaultRequestOptions,
        requestBody: {
          content: {},
        },
      },
      slots: {
        title: 'Body',
      },
    })

    expect(wrapper.find('.request-body').exists()).toBe(false)
  })

  it('renders description when provided', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: defaultRequestOptions,
        requestBody: {
          description: 'The user data to create',
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                },
              }),
            },
          },
        },
      },
      slots: {
        title: 'Body',
      },
    })

    expect(wrapper.text()).toContain('The user data to create')
  })

  it('renders overflow schema descriptions once', () => {
    const properties = Object.fromEntries(
      Array.from({ length: 13 }, (_, index) => [`property${index + 1}`, { type: 'string' }]),
    )

    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: defaultRequestOptions,
        requestBody: {
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                description: 'The object schema description',
                properties,
              }),
            },
          },
        },
      },
      slots: {
        title: 'Body',
      },
    })

    expect(wrapper.text()).toContain('Show 1 more property')
    expect(wrapper.text().match(/The object schema description/g)).toHaveLength(1)
  })

  it('keeps operation model names visible when hideModels is enabled', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: {
          ...defaultRequestOptions,
          hideModels: true,
        },
        requestBody: {
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                },
              }),
            },
          },
        },
      },
      slots: {
        title: 'Body',
      },
    })

    const schema = wrapper.findComponent(Schema)
    expect(schema.props('hideModelNames')).toBe(false)
  })

  it('follows the host URL when the request body has no local models section', async () => {
    const eventBus = createWorkspaceEventBus()
    const navigate = vi.fn()
    eventBus.on('scroll-to:model-by-name', navigate)
    const document = coerceValue(OpenAPIDocumentSchema, {
      openapi: '3.2.0',
      info: { title: 'Catalog', version: '1' },
      components: { schemas: { Planet: { type: 'object' } } },
    })
    document['x-scalar-navigation'] = createNavigation('catalog', document)
    const wrapper = mount(RequestBody, {
      global: {
        provide: {
          [NAVIGATION_URLS]: shallowRef(new Map([['catalog/models/Planet', '/guides/catalog/planets']])),
        },
      },
      props: {
        document,
        eventBus,
        options: { ...defaultRequestOptions, hideModels: true },
        requestBody: {
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Planet', '$ref-value': { type: 'object' } },
            },
          },
        },
      },
    })
    onTestFinished(() => wrapper.unmount())

    const link = wrapper.get('[data-testid="request-body-schema-name"] a')
    expect(link.text()).toBe('Planet')
    expect(link.attributes('href')).toBe('/guides/catalog/planets')
    let prevented: boolean | undefined
    link.element.addEventListener(
      'click',
      (event) => {
        prevented = event.defaultPrevented
        event.preventDefault()
      },
      { once: true },
    )

    await link.trigger('click')
    expect(prevented).toBe(false)
    expect(navigate).not.toHaveBeenCalled()
  })

  it('renders the model name as plain text when hideModels is enabled', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: createWorkspaceEventBus(),
        options: {
          ...defaultRequestOptions,
          hideModels: true,
        },
        requestBody: referencedRequestBody,
      },
      slots: {
        title: 'Body',
      },
    })

    const modelName = wrapper.find('[data-testid="request-body-schema-name"]')
    expect(modelName.text()).toContain('CreateUserRequest')
    expect(modelName.find('button').exists()).toBe(false)
  })

  it('renders the model name as plain text when the referenced model is hidden', () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: createWorkspaceEventBus(),
        options: defaultRequestOptions,
        document: coerceValue(OpenAPIDocumentSchema, {
          openapi: '3.1.0',
          info: { title: 'Test', version: '1.0.0' },
          components: {
            schemas: { CreateUserRequest: { type: 'object', 'x-internal': true } },
          },
        }),
        requestBody: referencedRequestBody,
      },
      slots: {
        title: 'Body',
      },
    })

    const modelName = wrapper.find('[data-testid="request-body-schema-name"]')
    expect(modelName.text()).toContain('CreateUserRequest')
    expect(modelName.find('button').exists()).toBe(false)
  })
  it('updates selectedContentType via v-model when changing the content type', async () => {
    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        options: defaultRequestOptions,
        requestBody: {
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, { type: 'object' }),
            },
            'application/x-www-form-urlencoded': {
              schema: coerceValue(SchemaObjectSchema, { type: 'object' }),
            },
          },
        },
        'selectedContentType': 'application/json',
        'onUpdate:selectedContentType': (e: string) => wrapper.setProps({ selectedContentType: e }),
      },
      slots: {
        title: 'Body',
      },
    })

    const select = wrapper.findComponent({ name: 'ContentTypeSelect' })
    expect(select.exists()).toBe(true)

    await select.vm.$emit('update:modelValue', 'application/x-www-form-urlencoded')

    expect(wrapper.props('selectedContentType')).toBe('application/x-www-form-urlencoded')
  })

  // https://github.com/scalar/scalar/issues/7472
  // A discriminator base renders as a single variant selector. When it has more
  // than twelve properties the body is normally split into visible/collapsed
  // blocks, but a discriminator schema must not be split, otherwise each block
  // would render its own duplicate selector.
  it('renders a single variant selector for a discriminator schema with many properties', () => {
    const properties: Record<string, { type: string }> = { $type: { type: 'string' } }
    for (let index = 0; index < 13; index++) {
      properties[`prop${index}`] = { type: 'string' }
    }

    const baseClass = {
      type: 'object',
      discriminator: {
        propertyName: '$type',
        mapping: {
          Base: '#/components/schemas/BaseClass',
          Derived: '#/components/schemas/DerivedClass',
        },
      },
      properties,
    }

    const document = {
      components: {
        schemas: {
          BaseClass: baseClass,
          DerivedClass: {
            allOf: [
              { $ref: '#/components/schemas/BaseClass' },
              { type: 'object', properties: { derivedInt: { type: 'integer' } } },
            ],
          },
        },
      },
    }

    const wrapper = mount(RequestBody, {
      props: {
        eventBus: null,
        // Expand everything so a duplicate selector in the collapsed block would
        // also be rendered (and therefore caught) rather than hidden.
        options: { ...defaultRequestOptions, expandAllSchemaProperties: true },
        document: document as never,
        requestBody: {
          content: {
            'application/json': {
              schema: coerceValue(SchemaObjectSchema, baseClass),
            },
          },
        },
      },
      slots: { title: 'Body' },
    })

    expect(wrapper.findAll('.composition-selector')).toHaveLength(1)
  })
})
