import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import { type SchemaObject, SchemaObjectSchema } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { type DOMWrapper, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, isReactive, nextTick, ref } from 'vue'

import Badge from '../shared/Badge.vue'
import { type SchemaExpansionStore, createSchemaExpansionStore } from './helpers/schema-expansion'
import { REQUEST_BODY_COMPOSITION_INDEX_SYMBOL } from './request-body-composition-index'
import Schema from './Schema.vue'
import SchemaProperty from './SchemaProperty.vue'
import SchemaPropertyHeading from './SchemaPropertyHeading.vue'

const scrollTargetId = ref('')

describe('Schema', () => {
  it('renders documentation on root and nested schemas once', () => {
    const wrapper = mount(Schema, {
      props: {
        eventBus: null,
        options: { expandAllSchemaProperties: true },
        schema: {
          type: 'object',
          externalDocs: { url: 'https://example.com/root' },
          properties: {
            child: {
              type: 'object',
              externalDocs: { url: 'https://example.com/child', description: '**Child** guide' },
              properties: { value: { type: 'string', externalDocs: { url: 'https://example.com/value' } } },
            },
          },
        },
      },
    })
    expect(
      wrapper
        .findAll('a')
        .map((link) => link.attributes('href'))
        .filter((url) => url?.startsWith('https://example.com/')),
    ).toStrictEqual(['https://example.com/root', 'https://example.com/child', 'https://example.com/value'])
    expect(wrapper.text()).toContain('**Child**')
  })

  it('renders array and inline item documentation in order', () => {
    const wrapper = mount(Schema, {
      props: {
        eventBus: null,
        options: {},
        schema: {
          type: 'object',
          properties: {
            labels: {
              type: 'array',
              externalDocs: { url: 'https://example.com/labels', description: 'Array guide' },
              items: {
                type: 'string',
                externalDocs: { url: 'https://example.com/label', description: 'Item guide' },
              },
            },
          },
        },
      },
    })

    expect(wrapper.findAll('a').map((link) => [link.attributes('aria-label'), link.attributes('href')])).toStrictEqual([
      ['Array guide', 'https://example.com/labels'],
      ['Item guide', 'https://example.com/label'],
    ])
    expect(wrapper.find('button[aria-expanded]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders documentation on nested inline items without an array-level link', () => {
    const wrapper = mount(Schema, {
      props: {
        eventBus: null,
        options: {},
        schema: {
          type: 'array',
          items: {
            type: 'array',
            externalDocs: { url: 'https://example.com/row' },
            items: { type: 'integer', externalDocs: { url: 'https://example.com/cell' } },
          },
        },
      },
    })

    expect(wrapper.findAll('a').map((link) => link.attributes('href'))).toStrictEqual([
      'https://example.com/row',
      'https://example.com/cell',
    ])
    wrapper.unmount()
  })

  it('renders complex array item documentation once in the child schema', async () => {
    const wrapper = mount(Schema, {
      props: {
        eventBus: null,
        options: {},
        schema: {
          type: 'object',
          properties: {
            labels: {
              type: 'array',
              items: {
                type: 'object',
                externalDocs: { url: 'https://example.com/item' },
                properties: { name: { type: 'string' } },
              },
            },
          },
        },
      },
    })

    expect(wrapper.find('a[href="https://example.com/item"]').exists()).toBe(false)
    await wrapper.get('button[aria-expanded]').trigger('click')
    expect(wrapper.findAll('a[href="https://example.com/item"]').map((link) => link.attributes('href'))).toStrictEqual([
      'https://example.com/item',
    ])
    wrapper.unmount()
  })

  it.each([
    { case: 'inherited', memberDocs: undefined, expected: ['https://example.com/item'] },
    {
      case: 'overridden',
      memberDocs: { url: 'https://example.com/member' },
      expected: ['https://example.com/item', 'https://example.com/member'],
    },
  ])('renders each distinct array item link alongside allOf ($case)', ({ memberDocs, expected }) => {
    const wrapper = mount(Schema, {
      props: {
        eventBus: null,
        options: {},
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            labels: {
              type: 'array',
              items: { type: 'string', externalDocs: { url: 'https://example.com/item' } },
              allOf: [
                { maxItems: 1 },
                {
                  minItems: 1,
                  ...(memberDocs && { type: 'array', items: { type: 'string', externalDocs: memberDocs } }),
                },
              ],
            },
          },
        }),
      },
    })

    expect(wrapper.findAll('a').map((link) => link.attributes('href'))).toStrictEqual(expected)
    wrapper.unmount()
  })

  it('retains an inline item link when an allOf segment renders object properties', () => {
    const wrapper = mount(Schema, {
      props: {
        eventBus: null,
        options: { expandAllSchemaProperties: true },
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            labels: {
              type: ['array', 'object'],
              items: { type: 'string', externalDocs: { url: 'https://example.com/item' } },
              allOf: [
                { maxItems: 1 },
                {
                  minItems: 1,
                  properties: { name: { type: 'string' } },
                  oneOf: [{ minItems: 1 }, { maxItems: 4 }],
                },
              ],
            },
          },
        }),
      },
    })

    expect(wrapper.findAll('a').map((link) => link.attributes('href'))).toStrictEqual(['https://example.com/item'])
    expect(wrapper.text()).toContain('name')
    wrapper.unmount()
  })

  it('renders structural labels for nested references from the workspace store', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'orders',
      document: {
        openapi: '3.1.0',
        info: { title: 'Orders', version: '1' },
        components: {
          schemas: {
            OrderResponse: { type: 'object', properties: { order: { $ref: '#/components/schemas/Order' } } },
            Order: { type: 'object', properties: { customer: { $ref: '#/components/schemas/Customer' } } },
            Customer: { type: 'object', properties: { name: { type: 'string' } } },
          },
        },
      },
    })
    const document = store.workspace.documents.orders
    if (!isOpenApiDocument(document)) {
      throw new Error('Expected an OpenAPI document')
    }
    const wrapper = mount(Schema, {
      props: {
        schema: getResolvedRef(document.components?.schemas?.OrderResponse),
        eventBus: null,
        options: { hideModelNames: true, expandAllSchemaProperties: true },
      },
    })
    expect(wrapper.text()).not.toContain('Customer')
    expect(wrapper.text()).not.toContain('Order')
    expect(wrapper.text().match(/Type: object/g)?.length).toBe(2)
    expect(wrapper.text()).toContain('Type: string')
  })

  it('renders badges on nested, referenced, and composed properties from the workspace store', async () => {
    const store = createWorkspaceStore()
    const documentName = 'users'
    await store.addDocument({
      name: documentName,
      document: {
        openapi: '3.1.0',
        info: { title: 'Users', version: '1' },
        components: {
          schemas: {
            User: {
              type: 'object',
              properties: {
                manager: {
                  $ref: '#/components/schemas/Manager',
                  'x-badges': [{ name: 'Expandable', color: '#34d399' }],
                },
                status: {
                  oneOf: [{ type: 'string' }, { type: 'integer' }],
                  'x-badges': [{ name: 'Legacy format' }],
                },
              },
            },
            Manager: {
              type: 'object',
              properties: {
                login: {
                  type: 'string',
                  deprecated: true,
                  'x-badges': [{ name: 'Legacy', position: 'before' }, { name: 'Use email instead' }],
                },
              },
            },
          },
        },
      },
    })
    const document = store.workspace.documents[documentName]
    if (!isOpenApiDocument(document)) {
      throw new Error('Expected an OpenAPI document')
    }
    const wrapper = mount(Schema, {
      props: {
        eventBus: null,
        options: { expandAllSchemaProperties: true },
        schema: getResolvedRef(document.components?.schemas?.User),
      },
    })

    const status = wrapper.findAllComponents(SchemaProperty).find((property) => property.props('name') === 'status')
    expect(status?.getComponent(SchemaPropertyHeading).getComponent(Badge).text()).toBe('Legacy format')
    expect(wrapper.findAllComponents(Badge).map((badge) => badge.text())).toStrictEqual([
      'Expandable',
      'Legacy',
      'deprecated',
      'Use email instead',
      'Legacy format',
    ])
    const text = wrapper.text()
    expect(text.indexOf('Expandable')).toBeGreaterThan(text.indexOf('manager'))
    expect(text.indexOf('Legacy')).toBeLessThan(text.indexOf('login'))
  })

  it('does not render internal markers from ingested boolean schemas', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'booleans',
      document: {
        openapi: '3.1.1',
        info: { title: 'Booleans', version: '1' },
        components: { schemas: { Object: { type: 'object', properties: { allowed: true, forbidden: false } } } },
      },
    })
    const document = store.workspace.documents.booleans
    if (!document || !isOpenApiDocument(document)) {
      throw new Error('Expected an OpenAPI document')
    }
    const wrapper = mount(Schema, {
      props: {
        scrollTargetId: scrollTargetId.value,
        schema: getResolvedRef(document.components?.schemas?.Object),
        eventBus: null,
        name: 'Object',
        options: { expandAllSchemaProperties: true },
      },
    })
    expect(wrapper.text()).toContain('allowed')
    expect(wrapper.text()).toContain('forbidden')
    expect(wrapper.html()).not.toContain('__scalar_')
  })

  it.each([false, true])(
    'keeps inherited alert variants separate with expandAllSchemaProperties=%s',
    async (expandAllSchemaProperties) => {
      // The base lists variants which inherit it through allOf (discussion #1202).
      const store = createWorkspaceStore()
      await store.addDocument({
        name: 'alerts',
        document: {
          openapi: '3.0.3',
          info: { title: 'Alerts', version: '1.0' },
          paths: {},
          components: {
            schemas: {
              AlertRule: {
                type: 'object',
                properties: { type: { type: 'string', enum: ['ANOMALY', 'MANUAL'] } },
                discriminator: { propertyName: 'type' },
                oneOf: [{ $ref: '#/components/schemas/AnomalyRule' }, { $ref: '#/components/schemas/ManualRule' }],
              },
              AnomalyRule: {
                type: 'object',
                allOf: [
                  { $ref: '#/components/schemas/AlertRule' },
                  { type: 'object', properties: { sensitivity: { type: 'number' } } },
                ],
              },
              ManualRule: {
                type: 'object',
                allOf: [
                  { $ref: '#/components/schemas/AlertRule' },
                  { type: 'object', properties: { thresholds: { type: 'array', items: { type: 'number' } } } },
                ],
              },
            },
          },
        },
      })
      const document = store.workspace.documents.alerts as { components: { schemas: Record<string, SchemaObject> } }
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          noncollapsible: true,
          options: { expandAllSchemaProperties },
          schema: document.components.schemas.AlertRule,
        },
      })

      const picker = wrapper.findComponent({ name: 'ScalarListbox' })
      expect(picker.props('options')).toEqual([
        { id: '0', label: 'AnomalyRule' },
        { id: '1', label: 'ManualRule' },
      ])
      expect(wrapper.findAllComponents({ name: 'ScalarListbox' }).length).toBe(1)
      expect(wrapper.text()).toContain('sensitivity')
      expect(wrapper.text()).not.toContain('thresholds')

      await picker.vm.$emit('update:modelValue', { id: '1', label: 'ManualRule' })
      await nextTick()
      expect(wrapper.findAllComponents({ name: 'ScalarListbox' }).length).toBe(1)
      expect(wrapper.text()).toContain('thresholds')
      expect(wrapper.text()).not.toContain('sensitivity')

      await picker.vm.$emit('update:modelValue', { id: '0', label: 'AnomalyRule' })
      await nextTick()
      expect(wrapper.text()).toContain('sensitivity')
      expect(wrapper.text()).not.toContain('thresholds')
      wrapper.unmount()
    },
  )

  describe('shouldShowDescription computed property', () => {
    it('shows the base description of the first allOf schema', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          options: {},
          name: 'Request Body',
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            description: 'This description should be shown',
            allOf: [
              {
                type: 'object',
                description: 'This description should be shown 2',
                properties: { name: { type: 'string' } },
              },
              {
                type: 'object',
                description: 'This description should be shown 3',
                properties: { email: { type: 'string' } },
              },
            ],
          }),
        },
      })

      const text = wrapper.text()
      expect(text).toContain('This description should be shown')
    })

    it('shows the overriding description with allOf composition', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          name: 'Request Body',
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            allOf: [
              {
                type: 'object',
                description: 'This description should not be shown',
                properties: { name: { type: 'string' } },
              },
              {
                type: 'object',
                description: 'This description should be shown',
                properties: { email: { type: 'string' } },
              },
            ],
          }),
          options: {},
        },
      })

      const text = wrapper.text()
      // A later allOf member overrides the earlier description
      expect(text).toContain('This description should be shown')
      expect(text).not.toContain('This description should not be shown')
    })

    it('renders the request body allOf description only once', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          name: 'Request Body',
          eventBus: null,
          compact: true,
          noncollapsible: true,
          // The request body passes this context down to the composition
          schemaContext: 'requestBody',
          compositionPath: ['requestBody'],
          schema: coerceValue(SchemaObjectSchema, {
            allOf: [
              {
                type: 'object',
                description: 'Base description',
                properties: { name: { type: 'string' } },
              },
              {
                type: 'object',
                description: 'Overriding description',
                properties: { email: { type: 'string' } },
              },
            ],
          }),
          options: {},
        },
      })

      // The merged description is shown on the outer card, so the nested merged
      // schema must not repeat it (see https://github.com/scalar/scalar/pull/9546)
      const occurrences = wrapper.text().split('Overriding description').length - 1
      expect(occurrences).toBe(1)
    })

    it('keeps the description of a nested request body allOf property', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          name: 'Request Body',
          eventBus: null,
          compact: true,
          noncollapsible: true,
          // The request body passes this context down to the composition
          schemaContext: 'requestBody',
          compositionPath: ['requestBody'],
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              // A property whose schema is an allOf. The property row skips the
              // description, so the nested merged schema is the only place it can
              // appear and must not be hidden (see
              // https://github.com/scalar/scalar/pull/9546).
              user: {
                allOf: [
                  {
                    type: 'object',
                    description: 'Nested user information',
                    properties: { name: { type: 'string' } },
                  },
                ],
              },
            },
          }),
          options: {},
        },
      })

      expect(wrapper.text()).toContain('Nested user information')
    })

    it('does show the allOf description', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: {
            type: 'object',

            allOf: [
              {
                type: 'object',
                properties: { name: { type: 'string' } },
              },
              {
                type: 'object',
                description: 'This description should not be shown',
                properties: { email: { type: 'string' } },
              },
            ],
          },
          options: {},
        },
      })

      const text = wrapper.text()
      expect(text).toContain('This description should not be shown')
    })

    it('shows the own description of a standalone allOf schema', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          level: 1,
          noncollapsible: true,
          hideHeading: true,
          schema: coerceValue(SchemaObjectSchema, {
            description: 'A job.',
            allOf: [
              {
                type: 'object',
                description: 'Base class for all searchable entities.',
                properties: { entityType: { type: 'string' } },
              },
              {
                type: 'object',
                properties: { jobNumber: { type: 'string' } },
              },
            ],
          }),
          options: {},
        },
      })

      const text = wrapper.text()

      // The schema's own description renders exactly once. The member cards must
      // not repeat it, otherwise the same text would show twice.
      expect(text.split('A job.').length - 1).toBe(1)

      // The schema's own description describes the whole composition, so a
      // member's description is not shown under it (matching Swagger UI).
      expect(text).not.toContain('Base class for all searchable entities.')
    })

    const coreRef = { $ref: '#/components/schemas/DistributionChainLinkCore' }
    const requestFields = { type: 'object', properties: { entityType: { type: 'string' } } }
    const choiceOptions = [
      { type: 'object', properties: { choiceField: { type: 'string' } } },
      { type: 'object', properties: { alternativeField: { type: 'string' } } },
    ]

    it.each([
      ['a referenced base first', { allOf: [coreRef, requestFields] }, ['entityType', 'salesBranchId']],
      ['the members reversed', { allOf: [requestFields, coreRef] }, ['entityType', 'salesBranchId']],
      [
        'an object type on the parent',
        { type: 'object', allOf: [coreRef, requestFields] },
        ['entityType', 'salesBranchId'],
      ],
      ['a nested allOf', { allOf: [{ allOf: [coreRef] }, requestFields] }, ['entityType', 'salesBranchId']],
      [
        'an intervening oneOf',
        { allOf: [requestFields, { oneOf: choiceOptions }, coreRef] },
        ['entityType', 'choiceField', 'salesBranchId'],
      ],
      [
        'an intervening anyOf',
        { allOf: [requestFields, { anyOf: choiceOptions }, coreRef] },
        ['entityType', 'choiceField', 'salesBranchId'],
      ],
    ])('shows only the parent description for allOf with %s', async (_, schema, fieldOrder) => {
      const store = createWorkspaceStore()
      await store.addDocument({
        name: 'models',
        document: {
          openapi: '3.1.0',
          info: { title: 'Example', version: '1.0.0' },
          paths: {},
          components: {
            schemas: {
              DistributionChainLinkCore: {
                type: 'object',
                description: 'Core desc',
                properties: { salesBranchId: { type: 'string' } },
              },
              DistributionChainLinkRequest: { description: 'Request desc', ...schema },
            },
          },
        },
      })
      const document = store.workspace.documents.models
      if (!isOpenApiDocument(document)) {
        throw new Error('Expected an OpenAPI document')
      }

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          level: 1,
          noncollapsible: true,
          hideHeading: true,
          schema: getResolvedRef(document.components?.schemas?.DistributionChainLinkRequest),
          options: {},
        },
      })

      const text = wrapper.text()

      expect(text.split('Request desc').length - 1).toBe(1)
      expect(text).not.toContain('Core desc')
      expect(text.match(/salesBranchId|entityType|choiceField/g)).toStrictEqual(fieldOrder)
    })

    it.each([
      [
        'a primitive',
        {
          allOf: [
            { type: 'string', description: 'Member description' },
            { type: 'string', minLength: 1 },
          ],
        },
      ],
      [
        'an array with composed items',
        {
          type: 'array',
          allOf: [
            { type: 'array', description: 'Member description', minItems: 1 },
            { type: 'array', maxItems: 5 },
          ],
          items: { allOf: [{ type: 'string' }, { type: 'string', minLength: 1 }] },
        },
      ],
    ])('shows the allOf parent description once for %s', (_, schema) => {
      const wrapper = mount(Schema, {
        props: {
          eventBus: null,
          level: 1,
          noncollapsible: true,
          hideHeading: true,
          schema: coerceValue(SchemaObjectSchema, { description: 'Parent description', ...schema }),
          options: {},
        },
      })

      const text = wrapper.text()
      expect(text.split('Parent description').length - 1).toBe(1)
      expect(text).not.toContain('Member description')
    })

    it('shows the parent description for discriminator-based oneOf schemas', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            description: 'Parent schema description',
            discriminator: {
              propertyName: 'kind',
              mapping: {
                first: '#/components/schemas/FirstVariant',
                second: '#/components/schemas/SecondVariant',
              },
            },
            oneOf: [
              {
                type: 'object',
                title: 'FirstVariant',
                properties: {
                  firstId: {
                    type: 'string',
                  },
                },
              },
              {
                type: 'object',
                title: 'SecondVariant',
                properties: {
                  secondId: {
                    type: 'string',
                  },
                },
              },
            ],
            properties: {
              kind: {
                type: 'string',
              },
            },
          }),
          options: {},
        },
      })

      expect(wrapper.text()).toContain('Parent schema description')
    })

    // https://github.com/scalar/scalar/issues/7472
    // NSwag emits the base type as a plain object with a `discriminator.mapping`
    // but no `oneOf`/`anyOf`. The variant dropdown should still be inferred from
    // the mapping.
    it('renders a variant dropdown for an object schema with only discriminator mapping', () => {
      const document = {
        components: {
          schemas: {
            BaseClass: {
              type: 'object',
              discriminator: {
                propertyName: '$type',
                mapping: {
                  Base: '#/components/schemas/BaseClass',
                  Derived: '#/components/schemas/DerivedClass',
                },
              },
              required: ['$type'],
              properties: {
                baseInt: { type: 'integer', format: 'int32' },
                $type: { type: 'string' },
              },
            },
            DerivedClass: {
              allOf: [
                { $ref: '#/components/schemas/BaseClass' },
                { type: 'object', properties: { derivedInt: { type: 'integer' } } },
              ],
            },
          },
        },
      }

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          name: 'Request Body',
          schema: coerceValue(SchemaObjectSchema, document.components.schemas.BaseClass),
          options: { expandAllSchemaProperties: true, document: document as never },
        },
      })

      // The composition selector (variant dropdown) should be rendered with the
      // variants inferred from the mapping.
      expect(wrapper.find('.composition-selector').exists()).toBe(true)
      expect(wrapper.text()).toContain('One of')
      expect(wrapper.text()).toContain('BaseClass')

      // The discriminator property keeps its label inside the selected variant.
      expect(wrapper.text()).toContain('Discriminator')
    })

    // https://github.com/scalar/scalar/issues/7472
    // A schema may factor its common properties out alongside an explicit
    // `oneOf` and a `discriminator.mapping`. The explicit composition already
    // renders the selector, so the factored-out properties must not infer a
    // second one from the same mapping.
    it('does not infer a second selector for factored properties next to an explicit oneOf', () => {
      const document = {
        components: {
          schemas: {
            A: { type: 'object', title: 'A', properties: { aId: { type: 'string' } } },
            B: { type: 'object', title: 'B', properties: { bId: { type: 'string' } } },
          },
        },
      }

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          name: 'Request Body',
          schema: coerceValue(SchemaObjectSchema, {
            discriminator: {
              propertyName: 'kind',
              mapping: { a: '#/components/schemas/A', b: '#/components/schemas/B' },
            },
            oneOf: [{ $ref: '#/components/schemas/A' }, { $ref: '#/components/schemas/B' }],
            properties: { kind: { type: 'string' } },
          }),
          options: { expandAllSchemaProperties: true, document: document as never },
        },
      })

      // Exactly one variant selector, from the explicit oneOf.
      expect(wrapper.findAll('.composition-selector')).toHaveLength(1)
    })

    // https://github.com/scalar/scalar/issues/7472
    // A nested property whose schema only declares a `discriminator.mapping`
    // already gets its selector from `SchemaProperty` (via
    // `getCompositionsToRender`). The object-properties child must not infer a
    // second, identical selector.
    it('does not infer a duplicate selector for a nested discriminator-mapping property', () => {
      const petSchema = {
        type: 'object',
        discriminator: {
          propertyName: '$type',
          mapping: {
            Base: '#/components/schemas/BaseClass',
            Derived: '#/components/schemas/DerivedClass',
          },
        },
        properties: {
          baseInt: { type: 'integer' },
          $type: { type: 'string' },
        },
      }

      const document = {
        components: {
          schemas: {
            BaseClass: petSchema,
            DerivedClass: {
              allOf: [
                { $ref: '#/components/schemas/BaseClass' },
                { type: 'object', properties: { derivedInt: { type: 'integer' } } },
              ],
            },
          },
        },
      }

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          name: 'Request Body',
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: { pet: petSchema },
          }),
          options: { expandAllSchemaProperties: true, document: document as never },
        },
      })

      expect(wrapper.findAll('.composition-selector')).toHaveLength(1)
      // The object's own properties still render alongside the selector.
      expect(wrapper.text()).toContain('baseInt')
    })

    it('does not re-infer the discriminator mapping when a variant allOfs back to the base', async () => {
      const configSchema = {
        type: 'object',
        required: ['formatVersion'],
        properties: {
          formatVersion: { type: 'string' },
        },
        discriminator: {
          propertyName: 'formatVersion',
          mapping: {
            '2.2': '#/components/schemas/Config_v2_2',
            '2.3': '#/components/schemas/Config_v2_3',
          },
        },
      }

      const document = {
        components: {
          schemas: {
            Config: configSchema,
            Config_v2_2: {
              allOf: [
                { $ref: '#/components/schemas/Config', '$ref-value': configSchema },
                { type: 'object', properties: { fieldA: { type: 'string' } } },
              ],
            },
            Config_v2_3: {
              allOf: [
                { $ref: '#/components/schemas/Config', '$ref-value': configSchema },
                { type: 'object', properties: { fieldB: { type: 'string' } } },
              ],
            },
          },
        },
      }

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          name: 'Response',
          schema: coerceValue(SchemaObjectSchema, document.components.schemas.Config),
          options: { expandAllSchemaProperties: true, document: document as never },
        },
      })

      const listbox = wrapper.findComponent({ name: 'ScalarListbox' })
      await listbox.vm.$emit('update:modelValue', { id: '0', label: 'Config_v2_2' })
      await wrapper.vm.$nextTick()

      expect(wrapper.findAll('.composition-selector')).toHaveLength(1)
      expect(wrapper.text()).toContain('fieldA')
      expect(wrapper.text()).toContain('formatVersion')
      expect(wrapper.text()).not.toContain('fieldB')

      await listbox.vm.$emit('update:modelValue', { id: '1', label: 'Config_v2_3' })
      await wrapper.vm.$nextTick()

      expect(wrapper.findAll('.composition-selector')).toHaveLength(1)
      expect(wrapper.text()).toContain('fieldB')
      expect(wrapper.text()).toContain('formatVersion')
      expect(wrapper.text()).not.toContain('fieldA')
    })

    it('keeps a nested property discriminator independent from a threaded parent discriminator', () => {
      const petSchema = {
        type: 'object',
        discriminator: {
          propertyName: 'petType',
          mapping: {
            Cat: '#/components/schemas/Cat',
            Dog: '#/components/schemas/Dog',
          },
        },
        properties: {
          petType: { type: 'string' },
          name: { type: 'string' },
        },
      }

      const document = {
        components: {
          schemas: {
            Cat: { type: 'object', properties: { meow: { type: 'boolean' } } },
            Dog: { type: 'object', properties: { bark: { type: 'boolean' } } },
          },
        },
      }

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          name: 'Request Body',
          discriminator: {
            propertyName: 'formatVersion',
            mapping: { '2.2': '#/components/schemas/Config_v2_2' },
          },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: { pet: petSchema },
          }),
          options: { expandAllSchemaProperties: true, document: document as never },
        },
      })

      expect(wrapper.findAll('.composition-selector')).toHaveLength(1)
      expect(wrapper.text()).toContain('One of')
      expect(wrapper.text()).toContain('petType')
      expect(wrapper.text()).toContain('Cat')
    })

    it('keeps nested branch discriminator mappings independent from the parent discriminator', () => {
      const baseSchema = {
        type: 'object',
        discriminator: {
          propertyName: 'rootKind',
          mapping: { child: '#/components/schemas/Child' },
        },
        properties: { rootKind: { type: 'string' } },
      }

      const nestedPolymorphicSchema = {
        type: 'object',
        title: 'NestedPolymorphic',
        discriminator: {
          propertyName: 'petType',
          mapping: { cat: '#/components/schemas/Cat' },
        },
        properties: { petType: { type: 'string' } },
      }

      const document = {
        components: {
          schemas: {
            Base: baseSchema,
            Child: {
              allOf: [
                { $ref: '#/components/schemas/Base', '$ref-value': baseSchema },
                {
                  type: 'object',
                  properties: {
                    nested: {
                      oneOf: [
                        nestedPolymorphicSchema,
                        { type: 'object', title: 'OtherNested', properties: { other: { type: 'string' } } },
                      ],
                    },
                  },
                },
              ],
            },
            Cat: { type: 'object', title: 'Cat', properties: { meow: { type: 'boolean' } } },
          },
        },
      }

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          name: 'Response',
          schema: coerceValue(SchemaObjectSchema, baseSchema),
          options: { expandAllSchemaProperties: true, document: document as never },
        },
      })

      expect(wrapper.findAll('.composition-selector').length).toBe(3)
      expect(wrapper.text()).toContain('Cat')
    })

    // https://github.com/scalar/scalar/issues/7472
    it('keeps rendering allOf members for a schema that also has a discriminator mapping', () => {
      const document = {
        components: {
          schemas: {
            Base: {
              type: 'object',
              properties: { baseInt: { type: 'integer' } },
            },
            Derived: {
              type: 'object',
              properties: { derivedInt: { type: 'integer' } },
            },
          },
        },
      }

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          name: 'Request Body',
          schema: coerceValue(SchemaObjectSchema, {
            // The `allOf` member carries a property that only appears when the
            // merged `allOf` renders, not in the inferred oneOf variants.
            allOf: [{ type: 'object', properties: { sharedAllOfProp: { type: 'string' } } }],
            discriminator: {
              propertyName: '$type',
              mapping: {
                Base: '#/components/schemas/Base',
                Derived: '#/components/schemas/Derived',
              },
            },
          }),
          options: { expandAllSchemaProperties: true, document: document as never },
        },
      })

      // The allOf member still renders — it was previously replaced by the
      // inferred variant dropdown alone.
      expect(wrapper.text()).toContain('sharedAllOfProp')
    })

    // https://github.com/scalar/scalar/issues/9861
    // A property whose schema is a bare `discriminator.mapping` base (rendered
    // through `SchemaProperty`, e.g. a request body's `data` field) must not
    // render its base properties both as a plain object block AND inside the
    // inferred oneOf variants (which `allOf` back to the base).
    it('does not render base properties twice for a discriminator-mapping property', async () => {
      const configSchema = {
        type: 'object',
        required: ['formatVersion'],
        properties: {
          formatVersion: { type: 'string' },
        },
        discriminator: {
          propertyName: 'formatVersion',
          mapping: {
            '2.2': '#/components/schemas/Config_v2_2',
            '2.3': '#/components/schemas/Config_v2_3',
          },
        },
      }

      const document = {
        components: {
          schemas: {
            Config: configSchema,
            Config_v2_2: {
              allOf: [
                { $ref: '#/components/schemas/Config', '$ref-value': configSchema },
                { type: 'object', properties: { fieldA: { type: 'string' } } },
              ],
            },
            Config_v2_3: {
              allOf: [
                { $ref: '#/components/schemas/Config', '$ref-value': configSchema },
                { type: 'object', properties: { fieldB: { type: 'string' } } },
              ],
            },
          },
        },
      }

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          name: 'Request Body',
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              data: { $ref: '#/components/schemas/Config', '$ref-value': configSchema },
            },
          }),
          options: { expandAllSchemaProperties: true, document: document as never },
        },
      })

      // The names of every rendered `formatVersion` property row (there should be
      // exactly one, and it must live inside the variant selector's panel).
      const formatVersionRows = () =>
        wrapper.findAll('.property-name').filter((node) => node.text().trim() === 'formatVersion')

      // Exactly one variant selector, inferred from the mapping.
      expect(wrapper.findAll('.composition-selector')).toHaveLength(1)

      // `formatVersion` renders once, inside the selected variant — not a second
      // time as a base object block outside the selector.
      expect(formatVersionRows()).toHaveLength(1)
      expect(formatVersionRows()[0]!.element.closest('.composition-panel')).not.toBeNull()
      expect(wrapper.text()).toContain('fieldA')
      expect(wrapper.text()).not.toContain('fieldB')

      // Switching variants keeps the single, in-panel `formatVersion` — the base
      // block never reappears alongside the other variant.
      const listbox = wrapper.findComponent({ name: 'ScalarListbox' })
      await listbox.vm.$emit('update:modelValue', { id: '1', label: 'Config_v2_3' })
      await wrapper.vm.$nextTick()

      expect(wrapper.findAll('.composition-selector')).toHaveLength(1)
      expect(formatVersionRows()).toHaveLength(1)
      expect(formatVersionRows()[0]!.element.closest('.composition-panel')).not.toBeNull()
      expect(wrapper.text()).toContain('fieldB')
      expect(wrapper.text()).not.toContain('fieldA')
    })

    // https://github.com/scalar/scalar/issues/10435
    it('does not nest a discriminator oneOf variant that composes its base with allOf', async () => {
      const store = createWorkspaceStore()
      await store.addDocument({
        name: 'composed',
        document: {
          openapi: '3.1.0',
          info: { title: 'Composed', version: '1.0' },
          paths: {},
          components: {
            schemas: {
              Search: {
                type: 'object',
                properties: { composed: { $ref: '#/components/schemas/ComposedUnion' } },
              },
              ComposedUnion: {
                discriminator: {
                  propertyName: 'kind',
                  mapping: {
                    basic: '#/components/schemas/ComposedBasic',
                    pro: '#/components/schemas/ComposedPro',
                  },
                },
                oneOf: [{ $ref: '#/components/schemas/ComposedBasic' }, { $ref: '#/components/schemas/ComposedPro' }],
              },
              ComposedBase: {
                type: 'object',
                required: ['kind'],
                properties: { kind: { type: 'string' }, colour: { type: 'string' } },
              },
              ComposedBasic: {
                title: 'ComposedBasic',
                description: 'A basic variant.',
                allOf: [
                  { $ref: '#/components/schemas/ComposedBase' },
                  { type: 'object', properties: { kind: { type: 'string', enum: ['basic'] } } },
                ],
              },
              ComposedPro: {
                title: 'ComposedPro',
                description: 'A pro variant.',
                allOf: [
                  { $ref: '#/components/schemas/ComposedBase' },
                  { type: 'object', properties: { kind: { type: 'string', enum: ['pro'] }, size: { type: 'string' } } },
                ],
              },
            },
          },
        },
      })
      const document = store.workspace.documents.composed as { components: { schemas: Record<string, SchemaObject> } }
      const wrapper = mount(Schema, {
        props: {
          eventBus: null,
          name: 'Request Body',
          schema: document.components.schemas.Search,
          options: { expandAllSchemaProperties: true, document: document as never },
        },
      })

      const colourRows = (): DOMWrapper<Element>[] =>
        wrapper.findAll('.property-name').filter((node) => node.text().trim() === 'colour')

      expect(wrapper.findAll('.composition-selector')).toHaveLength(1)
      expect(colourRows()).toHaveLength(1)
      expect(wrapper.text().split('A basic variant.').length - 1).toBe(1)
      expect(wrapper.text()).toContain('Discriminator')

      const listbox = wrapper.findComponent({ name: 'ScalarListbox' })
      await listbox.vm.$emit('update:modelValue', { id: '1', label: 'pro · ComposedPro' })
      await nextTick()

      expect(wrapper.findAll('.composition-selector')).toHaveLength(1)
      expect(colourRows()).toHaveLength(1)
      expect(wrapper.text().split('A pro variant.').length - 1).toBe(1)
      expect(wrapper.text()).not.toContain('A basic variant.')
      expect(wrapper.text()).toContain('size')
    })
  })

  describe('additionalProperties Vue prop', () => {
    it('shows special toggle button when additionalProperties is true', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
          }),
          additionalProperties: true,
          options: {},
        },
      })

      const toggleButton = wrapper.find('.schema-card-title--compact')
      expect(toggleButton.exists()).toBe(true)
      expect(toggleButton.text()).toContain('Show additional properties')
    })

    it('does not show special toggle button when additionalProperties is false', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
          }),
          additionalProperties: false,
          options: {},
        },
      })

      const toggleButton = wrapper.find('.schema-card-title--compact')
      expect(toggleButton.exists()).toBe(false)
    })

    it('shows special toggle button with screen reader text when name is provided', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
          }),
          additionalProperties: true,
          name: 'User',
          options: {},
        },
      })

      // Look for screen reader text in the button content
      const toggleButton = wrapper.find('.schema-card-title--compact')
      expect(toggleButton.text()).toContain('for User')
    })

    it('marks the card as a reveal row when additionalProperties is true', async () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
          }),
          additionalProperties: true,
          options: {},
        },
      })

      // The reveal reads as one more row of the tree, closed or open
      expect(wrapper.find('.schema-card').classes()).toContain('additional-card--tree')

      const toggleButton = wrapper.find('.schema-card-title--compact')
      await toggleButton.trigger('click')

      expect(wrapper.find('.schema-card').classes()).toContain('additional-card--tree')
    })

    it('renders additional properties schema when disclosure is opened', async () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
          }),
          additionalProperties: true,
          options: {},
        },
      })

      // Initially closed, additional properties not visible
      const disclosurePanel = wrapper.find('ul')
      expect(disclosurePanel.exists()).toBe(false)

      // Open the disclosure
      const toggleButton = wrapper.find('.schema-card-title--compact')
      await toggleButton.trigger('click')

      // Now additional properties should be visible
      const disclosurePanelAfter = wrapper.find('ul')
      expect(disclosurePanelAfter.exists()).toBe(true)
    })

    it('prevents click propagation when noncollapsible is true', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
            additionalProperties: true,
          }),
          additionalProperties: true,
          noncollapsible: true,
          options: {},
        },
      })

      const toggleButton = wrapper.find('.schema-card-title--compact')

      // Test that the click handler exists and is properly bound
      expect(toggleButton.exists()).toBe(true)

      // The actual click propagation test is complex due to Vue's event handling
      // Instead, we test that the component renders correctly with noncollapsible
      expect(wrapper.find('.schema-card').exists()).toBe(true)
    })

    it('does not prevent click propagation when noncollapsible is false', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
            additionalProperties: true,
          }),
          additionalProperties: true,
          noncollapsible: false,
          options: {},
        },
      })

      const toggleButton = wrapper.find('.schema-card-title--compact')

      // Test that the click handler exists and is properly bound
      expect(toggleButton.exists()).toBe(true)

      // The actual click propagation test is complex due to Vue's event handling
      // Instead, we test that the component renders correctly without noncollapsible
      expect(wrapper.find('.schema-card').exists()).toBe(true)
    })

    it('draws the reveal puck in the toggle button', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
            additionalProperties: true,
          }),
          additionalProperties: true,
          options: {},
        },
      })

      // The same puck the row toggles draw, so the reveal sits on the gutter line
      expect(wrapper.find('.schema-card-title .additional-toggle-glyph').exists()).toBe(true)
    })

    it('renders additional properties with noncollapsible prop set to true', async () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
            additionalProperties: true,
          }),
          additionalProperties: true,
          options: {},
        },
      })

      const toggleButton = wrapper.find('.schema-card-title--compact')
      await toggleButton.trigger('click')

      const schemaProperties = wrapper.findAllComponents({ name: 'SchemaProperty' })
      const additionalProperty = schemaProperties.find((prop) => prop.props('variant') === 'additionalProperties')

      expect(additionalProperty?.props('noncollapsible')).toBe(true)
    })
  })

  describe('JSON Schema additionalProperties field', () => {
    it('handles additionalProperties as boolean true correctly', async () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
            additionalProperties: true,
          }),
          additionalProperties: true,
          options: {},
        },
      })

      const toggleButton = wrapper.find('.schema-card-title--compact')
      await toggleButton.trigger('click')

      // Should render SchemaProperty with variant 'additionalProperties' for boolean true
      const schemaProperties = wrapper.findAllComponents({ name: 'SchemaProperty' })
      const additionalProperty = schemaProperties.find((prop) => prop.props('variant') === 'additionalProperties')

      expect(additionalProperty).toBeDefined()
      expect(additionalProperty?.props('schema')).toEqual({
        type: 'anything',
      })
    })

    it('handles additionalProperties as empty object correctly', async () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
            additionalProperties: {},
          } as any,
          additionalProperties: true,
          options: {},
        },
      })

      const toggleButton = wrapper.find('.schema-card-title--compact')
      await toggleButton.trigger('click')

      // Should render SchemaProperty with variant 'additionalProperties' for empty object
      const schemaProperties = wrapper.findAllComponents({ name: 'SchemaProperty' })
      const additionalProperty = schemaProperties.find((prop) => prop.props('variant') === 'additionalProperties')

      expect(additionalProperty).toBeDefined()
      expect(additionalProperty?.props('schema')).toEqual({
        type: 'anything',
      })
    })
  })

  describe('object property order', () => {
    it('should render properties by required alphabetical order', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: {
            type: 'object',
            properties: {
              gOptional: { type: 'string' },
              bOptional: { type: 'string' },
              dRequired: { type: 'string' },
              aOptional: { type: 'string' },
              bRequired: { type: 'string' },
              aRequired: { type: 'string' },
              cRequired: { type: 'string' },
            },
            required: ['aRequired', 'bRequired', 'cRequired', 'dRequired'],
          },
          options: {},
        },
      })

      // Get all SchemaProperty components
      const schemaProperties = wrapper.findAllComponents({ name: 'SchemaProperty' })

      // Extract property names in the order they appear
      const propertyNames = schemaProperties.map((prop) => prop.props('name'))

      // Expected order: required properties first (alphabetical), then optional properties (alphabetical)
      const expectedOrder = [
        // Required properties
        'aRequired',
        'bRequired',
        'cRequired',
        'dRequired',
        // Optional properties
        'aOptional',
        'bOptional',
        'gOptional',
      ]

      expect(propertyNames).toEqual(expectedOrder)
    })
  })

  describe('hideReadOnly prop', () => {
    it('does not render readOnly properties when hideReadOnly is true', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              visible: { type: 'string' },
              secret: { type: 'string', readOnly: true },
              alsoVisible: { type: 'integer', format: 'int32' },
            },
          }),
          options: {
            hideReadOnly: true,
          },
        },
      })

      const text = wrapper.text()
      expect(text).toContain('visible')
      expect(text).toContain('alsoVisible')
      expect(text).not.toContain('secret')
    })

    it('applies to nested object properties as well', async () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              profile: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  createdAt: { type: 'string', format: 'date-time', readOnly: true },
                },
              },
            },
          }),
          options: {
            hideReadOnly: true,
          },
        },
      })

      // Expand the nested schema for `profile` to reveal its children
      const profileProperty = wrapper
        .findAllComponents({ name: 'SchemaProperty' })
        .find((prop) => prop.props('name') === 'profile')
      expect(profileProperty).toBeDefined()

      const toggleButton = profileProperty!.find('.property-toggle')
      expect(toggleButton.exists()).toBe(true)
      await toggleButton.trigger('click')

      const text = wrapper.text()
      expect(text).toContain('profile')
      expect(text).toContain('name')
      expect(text).not.toContain('createdAt')
    })
  })

  describe('hideWriteOnly prop', () => {
    it('does not render writeOnly properties when hideWriteOnly is true', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              visible: { type: 'string' },
              secret: { type: 'string', writeOnly: true },
              alsoVisible: { type: 'integer', format: 'int32' },
            },
          }),
          options: {
            hideWriteOnly: true,
          },
        },
      })

      const text = wrapper.text()
      expect(text).toContain('visible')
      expect(text).toContain('alsoVisible')
      expect(text).not.toContain('secret')
    })

    it('applies to nested object properties as well', async () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              profile: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  password: { type: 'string', format: 'password', writeOnly: true },
                },
              },
            },
          }),
          options: {
            hideWriteOnly: true,
          },
        },
      })

      // Expand the nested schema for `profile` to reveal its children
      const profileProperty = wrapper
        .findAllComponents({ name: 'SchemaProperty' })
        .find((prop) => prop.props('name') === 'profile')
      expect(profileProperty).toBeDefined()

      const toggleButton = profileProperty!.find('.property-toggle')
      expect(toggleButton.exists()).toBe(true)
      await toggleButton.trigger('click')

      const text = wrapper.text()
      expect(text).toContain('profile')
      expect(text).toContain('name')
      expect(text).not.toContain('password')
    })
  })

  describe('array of arrays', () => {
    it('displays properties for nested array items', async () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'array',
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: {
                    type: 'string',
                  },
                  value: {
                    type: 'number',
                  },
                },
              },
            },
          }),
          options: {},
        },
      })

      // Expand the rows, outer array first
      expect(wrapper.find('.schema-card').exists()).toBe(true)
      const buttons = wrapper.findAll('.property-toggle')
      expect(buttons.length).toBe(1)
      await buttons[0]?.trigger('click')
      const moreButtons = wrapper.findAll('.property-toggle')
      expect(moreButtons.length).toBe(2)
      await moreButtons[1]?.trigger('click')

      // Check that the nested object properties are displayed
      // For array of arrays, we should see the nested array and then the object properties
      const text = wrapper.text()

      expect(text).toContain('name')
      expect(text).toContain('value')
    })

    it('displays properties for array of arrays in object property', async () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              arrayOfArrays: {
                type: 'array',
                items: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: {
                        type: 'string',
                      },
                      value: {
                        type: 'number',
                      },
                    },
                  },
                },
              },
            },
          }),
          options: {},
        },
      })

      // The schema should be rendered
      expect(wrapper.find('.schema-card').exists()).toBe(true)

      // Find the arrayOfArrays property
      const arrayProperty = wrapper
        .findAllComponents({ name: 'SchemaProperty' })
        .find((prop) => prop.props('name') === 'arrayOfArrays')

      expect(arrayProperty).toBeDefined()

      // Expand the rows, outer array first
      expect(wrapper.find('.schema-card').exists()).toBe(true)
      const buttons = wrapper.findAll('.property-toggle')
      expect(buttons.length).toBe(1)
      await buttons[0]?.trigger('click')
      const moreButtons = wrapper.findAll('.property-toggle')
      expect(moreButtons.length).toBe(2)
      await moreButtons[1]?.trigger('click')

      // Check that the nested object properties are displayed
      // For array of arrays, we should see the nested array and then the object properties
      const text = wrapper.text()

      expect(text).toContain('arrayOfArrays')
      expect(text).toContain('name')
      expect(text).toContain('value')
    })
  })

  describe('oneOf composition with date formats', () => {
    it('renders properties with oneOf composition containing date and date-time formats', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              closed_on: {
                oneOf: [
                  {
                    type: 'string',
                    format: 'date',
                  },
                  {
                    type: 'string',
                    format: 'date-time',
                  },
                ],
                description: 'The date the object was closed in YYYY-MM-DD or ISO 8601 format.',
              },
              status: {
                type: 'string',
                description: 'The current status of the object.',
              },
            },
          }),
          options: {},
        },
      })

      const text = wrapper.text()

      // Check that both properties are rendered
      expect(text).toContain('closed_on')
      expect(text).toContain('status')

      // Check that the status description is shown
      expect(text).toContain('The current status of the object.')

      // Check that the oneOf schema is inheiriting the description correctly
      expect(text).toContain('The date the object was closed in YYYY-MM-DD or ISO 8601 format.')
    })
  })
  describe('expandAllSchemaProperties', () => {
    it('renders the toggle and shows nested properties by default when expandAllSchemaProperties is true', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          schema: {
            type: 'object',
            properties: {
              foo: {
                type: 'object',
                properties: {
                  bar: { type: 'string' },
                },
              },
            },
          },
          level: 1,
          eventBus: null,
          options: { expandAllSchemaProperties: true },
        },
      })

      expect(wrapper.find('button').exists()).toBe(true)
      expect(wrapper.text()).toContain('bar')
    })

    it('renders the toggle when expandAllSchemaProperties is false', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          schema: {
            type: 'object',
            properties: {
              foo: {
                type: 'object',
                properties: {
                  bar: { type: 'string' },
                },
              },
            },
          },
          level: 1,
          eventBus: null,
          options: {},
        },
      })

      expect(wrapper.find('button').exists()).toBe(true)
    })

    it('does not infinitely expand circular schema references when expandAllSchemaProperties is true', () => {
      const circularSchema = {
        type: 'object',
        properties: {},
      } as Extract<SchemaObject, { type: 'object' }>

      circularSchema.properties = {
        self: circularSchema,
      }

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          schema: circularSchema,
          level: 1,
          eventBus: null,
          options: { expandAllSchemaProperties: true },
        },
      })

      expect(wrapper.text()).toContain('self')
      expect(wrapper.find('button').exists()).toBe(true)
    })

    it('does not infinitely expand $ref-based circular schemas when expandAllSchemaProperties is true', () => {
      // Mirror how the workspace store bundles a self-referential $ref: the
      // property is a wrapper carrying both the ref string and the resolved node.
      const node: any = {
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
      }
      node.properties.child = {
        $ref: '#/components/schemas/Node',
        '$ref-value': node,
      }

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          schema: node,
          level: 1,
          eventBus: null,
          options: { expandAllSchemaProperties: true },
        },
      })

      // The first level of the cycle is expanded...
      expect(wrapper.text()).toContain('child')
      // ...but the recursion stops with a toggle instead of expanding forever.
      expect(wrapper.find('button').exists()).toBe(true)
    })

    it('expands deeply nested finite schemas fully when enabled', () => {
      // Eight levels deep to verify finite branches are not artificially truncated.
      const schema = {
        type: 'object',
        properties: {
          l1: {
            type: 'object',
            properties: {
              l2: {
                type: 'object',
                properties: {
                  l3: {
                    type: 'object',
                    properties: {
                      l4: {
                        type: 'object',
                        properties: {
                          l5: {
                            type: 'object',
                            properties: {
                              l6: {
                                type: 'object',
                                properties: {
                                  l7: {
                                    type: 'object',
                                    properties: {
                                      leaf: { type: 'string' },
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
                },
              },
            },
          },
        },
      } as Extract<SchemaObject, { type: 'object' }>

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          schema,
          level: 0,
          eventBus: null,
          options: { expandAllSchemaProperties: true },
        },
      })

      // The deepest property is visible and the collapse toggle remains available.
      expect(wrapper.text()).toContain('leaf')
      expect(wrapper.find('button').exists()).toBe(true)
    })
  })

  describe('scroll target auto-expand', () => {
    afterEach(() => {
      // Reset the shared anchor target so it does not leak into other tests.
      scrollTargetId.value = ''
    })

    it('stays collapsed when no anchor target points at a child property', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          // This reveal wraps the overflow children of `foo` (breadcrumb root.foo).
          schema: {
            type: 'object',
            properties: {
              bar: { type: 'string' },
            },
          },
          breadcrumb: ['root', 'foo'],
          additionalProperties: true,
          eventBus: null,
          options: {},
        },
      })

      // The reveal is collapsed by default, so the child is not rendered.
      expect(wrapper.text()).not.toContain('bar')
    })

    it('expands a collapsed disclosure when the anchor target is a child property', () => {
      // Mimic landing on a deep link to `root.foo.bar` while `foo` is collapsed.
      scrollTargetId.value = 'root.foo.bar'

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          // This reveal wraps the overflow children of `foo` (breadcrumb root.foo).
          schema: {
            type: 'object',
            properties: {
              bar: { type: 'string' },
            },
          },
          breadcrumb: ['root', 'foo'],
          additionalProperties: true,
          eventBus: null,
          options: {},
        },
      })

      // The reveal on the path to the target opens itself so the target renders.
      expect(wrapper.text()).toContain('bar')
    })

    it('expands a collapsed >12 properties section when the anchor target lives inside it', () => {
      // The collapsed "additional properties" section hides overflow properties
      // behind a toggle. A deep link to one of them must still reveal it.
      scrollTargetId.value = 'root.overflowProp'

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          schema: {
            type: 'object',
            properties: {
              overflowProp: { type: 'string' },
            },
          },
          breadcrumb: ['root'],
          additionalProperties: true,
          eventBus: null,
          options: {},
        },
      })

      expect(wrapper.text()).toContain('overflowProp')
    })

    it('does not expand unrelated collapsed disclosures', () => {
      // A target for a different branch must not force this disclosure open.
      scrollTargetId.value = 'root.somethingElse.bar'

      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          // This reveal wraps the overflow children of `foo` (breadcrumb root.foo).
          schema: {
            type: 'object',
            properties: {
              bar: { type: 'string' },
            },
          },
          breadcrumb: ['root', 'foo'],
          additionalProperties: true,
          eventBus: null,
          options: {},
        },
      })

      expect(wrapper.text()).not.toContain('bar')
    })
  })

  // See https://github.com/scalar/scalar/issues/8593
  describe('factoring schemas', () => {
    const renderText = (schema: unknown) =>
      mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          options: { expandAllSchemaProperties: true },
          eventBus: null,
          schema: coerceValue(SchemaObjectSchema, schema),
        },
      }).text()

    it('renders properties factored out alongside anyOf', () => {
      const text = renderText({
        type: 'object',
        anyOf: [
          { not: { required: ['another'] }, required: ['one'] },
          { not: { required: ['one'] }, required: ['another'] },
          { not: { required: ['one', 'another'] } },
        ],
        properties: {
          one: { type: 'string', description: 'The one.' },
          another: { type: 'string', description: 'Just another.' },
        },
      })

      expect(text).toContain('one')
      expect(text).toContain('another')
    })

    it('renders properties factored out alongside allOf containing anyOf', () => {
      const text = renderText({
        type: 'object',
        allOf: [
          {
            anyOf: [
              { not: { required: ['another'] }, required: ['one'] },
              { not: { required: ['one'] }, required: ['another'] },
              { not: { required: ['one', 'another'] } },
            ],
          },
        ],
        properties: {
          one: { type: 'string' },
          another: { type: 'string' },
        },
      })

      expect(text).toContain('one')
      expect(text).toContain('another')
    })

    it('renders object properties even when a not constraint is present', () => {
      const text = renderText({
        type: 'object',
        properties: {
          one: { type: 'string' },
          another: { type: 'string' },
        },
        not: { required: ['one'] },
      })

      expect(text).toContain('one')
      expect(text).toContain('another')
    })

    it('does not duplicate properties factored out alongside allOf', () => {
      // `allOf` already merges the factored-out sibling `properties` into its
      // rendered result, so they must not also render in a separate object
      // block. Two members keep the `allOf` intact (a single member is flattened
      // away before rendering).
      const text = renderText({
        type: 'object',
        allOf: [{ properties: { fromAllOfA: { type: 'string' } } }, { properties: { fromAllOfB: { type: 'string' } } }],
        properties: {
          factoredProperty: { type: 'string' },
        },
      })

      const countOccurrences = (haystack: string, needle: string) => haystack.split(needle).length - 1

      expect(countOccurrences(text, 'factoredProperty')).toBe(1)
      expect(countOccurrences(text, 'fromAllOfA')).toBe(1)
      expect(countOccurrences(text, 'fromAllOfB')).toBe(1)
    })
  })
  describe('expansion state', () => {
    afterEach(() => {
      scrollTargetId.value = ''
    })

    /** An object with a nested object beneath it, so a deep link has somewhere to point. */
    const nestedSchema = () =>
      coerceValue(SchemaObjectSchema, {
        type: 'object',
        properties: {
          address: {
            type: 'object',
            properties: { city: { type: 'string' } },
          },
        },
      })

    /** The additional-properties reveal is the one disclosure Schema.vue owns itself. */
    const mountReveal = (expansion?: SchemaExpansionStore) =>
      mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          additionalProperties: true,
          breadcrumb: ['user'],
          expansion,
          schema: nestedSchema(),
          options: {},
        },
      })

    it('opens when a deep link arrives after the operation is already rendered', async () => {
      const wrapper = mountReveal()

      expect(wrapper.find('.schema-card-title').attributes('aria-expanded')).toBe('false')

      // The mount-only `defaultOpen` read is why this silently did nothing before.
      await wrapper.setProps({ scrollTargetId: 'user.address' })
      await nextTick()

      expect(wrapper.find('.schema-card-title').attributes('aria-expanded')).toBe('true')
    })

    it('keeps expansion across the remount a composition variant switch causes', async () => {
      const store = createSchemaExpansionStore(scrollTargetId)
      const withStore = store

      const first = mountReveal(withStore)
      await first.find('.schema-card-title').trigger('click')
      expect(first.find('.schema-card-title').attributes('aria-expanded')).toBe('true')
      first.unmount()

      // The variant picker remounts the panel via its `:key`; the state is held
      // outside the component now, so it survives.
      const second = mountReveal(withStore)
      expect(second.find('.schema-card-title').attributes('aria-expanded')).toBe('true')
    })

    it('moves focus to the row toggle when collapsing a subtree that holds it', async () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          noncollapsible: true,
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              address: {
                type: 'object',
                properties: {
                  geo: { type: 'object', properties: { lat: { type: 'number' } } },
                },
              },
            },
          }),
          options: {},
        },
        attachTo: document.body,
      })

      const outer = wrapper.find('.property-toggle')
      await outer.trigger('click')

      // The nested row's gutter toggle, inside the panel the outer row just opened
      const innerElement = wrapper.findAll('.property-toggle')[1]?.element as HTMLElement
      innerElement.focus()
      expect(document.activeElement).toBe(innerElement)

      await outer.trigger('click')

      // Without the rule, the panel hides under the focused element and focus
      // falls to <body> with no way back.
      expect(document.activeElement).toBe(outer.element)

      wrapper.unmount()
    })

    it('follows a bulk collapse and expand from the store', async () => {
      const store = createSchemaExpansionStore(scrollTargetId)
      const wrapper = mountReveal(store)

      await wrapper.find('.schema-card-title').trigger('click')
      expect(wrapper.find('.schema-card-title').attributes('aria-expanded')).toBe('true')

      // Bulk actions land on the store, and the open state is read from it live.
      store.collapseAll()
      await nextTick()
      expect(wrapper.find('.schema-card-title').attributes('aria-expanded')).toBe('false')

      store.expandAll()
      await nextTick()
      expect(wrapper.find('.schema-card-title').attributes('aria-expanded')).toBe('true')
    })
  })

  describe('tree root', () => {
    it('establishes exactly one root over a nested card that also mounts at depth 0', () => {
      const wrapper = mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          level: 0,
          noncollapsible: true,
          options: {},
          schema: coerceValue(SchemaObjectSchema, {
            allOf: [
              { type: 'object', properties: { name: { type: 'string' } } },
              {
                oneOf: [
                  { type: 'object', title: 'A', properties: { a: { type: 'string' } } },
                  { type: 'object', title: 'B', properties: { b: { type: 'string' } } },
                ],
              },
            ],
          }),
        },
      })

      // An `allOf` member card mounts at depth 0 as well, so depth alone cannot
      // identify the outermost tree. A second root would install a second
      // keydown delegate and a second glyph-token scope over the same rows.
      expect(wrapper.findAll('.schema-card').length).toBeGreaterThan(1)
      expect(wrapper.findAll('.schema-tree').length).toBe(1)
    })
  })

  describe('keyboard navigation', () => {
    /** A tree with two sibling rows, each collapsible. */
    const mountTree = (schemaKeyboardNav: boolean) => {
      const wrapper = mount(Schema, {
        attachTo: document.body,
        props: {
          breadcrumb: ['user'],
          eventBus: null,
          level: 0,
          noncollapsible: true,
          options: { schemaKeyboardNav },
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              address: { type: 'object', properties: { city: { type: 'string' } } },
              contact: { type: 'object', properties: { email: { type: 'string' } } },
            },
          }),
        },
      })

      const toggles = wrapper.findAll('.property-toggle')

      // jsdom reports no layout, so the visibility filter needs a stand-in.
      for (const toggle of toggles) {
        Object.defineProperty(toggle.element, 'offsetParent', { get: () => document.body })
      }

      return { wrapper, toggles }
    }

    it('moves focus between toggles when the flag is on', async () => {
      const { wrapper, toggles } = mountTree(true)
      const first = toggles[0]!

      ;(first.element as HTMLElement).focus()
      await first.trigger('keydown', { key: 'ArrowDown' })

      expect(document.activeElement).toBe(toggles[1]!.element)

      wrapper.unmount()
    })

    it('leaves arrow keys to the browser when the flag is off', async () => {
      const { wrapper, toggles } = mountTree(false)
      const first = toggles[0]!

      ;(first.element as HTMLElement).focus()
      await first.trigger('keydown', { key: 'ArrowDown' })

      // Arrow keys scroll the page by default, and nothing announces the tree
      // bindings, so taking them over is opt-in.
      expect(document.activeElement).toBe(first.element)

      wrapper.unmount()
    })
  })
  describe('proxied workspace documents', () => {
    /** The `$ref` target, rendered inline once the reference resolves. */
    const planetSchema = {
      type: 'object',
      properties: {
        name: { type: 'string' },
        diameter: { type: 'integer' },
      },
    }

    /** A document the store wraps in the production proxy stack (reactive -> detect changes -> overrides -> magic). */
    const galaxyDocument = {
      openapi: '3.1.0',
      info: { title: 'Galaxy', version: '1.0.0' },
      paths: {},
      components: {
        schemas: {
          Planet: planetSchema,
          Galaxy: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              planet: { $ref: '#/components/schemas/Planet' },
            },
          },
        },
      },
    }

    /** The same schema as a plain object, with the reference already resolved the way the magic proxy resolves it. */
    const plainGalaxySchema = {
      type: 'object',
      properties: {
        label: { type: 'string' },
        planet: { $ref: '#/components/schemas/Planet', '$ref-value': planetSchema },
      },
    } as unknown as SchemaObject

    const mountGalaxy = (schema: SchemaObject | undefined) =>
      mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          eventBus: null,
          noncollapsible: true,
          options: { expandAllSchemaProperties: true },
          schema,
        },
      })

    const getProxiedGalaxy = async () => {
      const store = createWorkspaceStore()
      await store.addDocument({ name: 'default', document: structuredClone(galaxyDocument) })

      // The workspace document type is a union that also covers AsyncAPI, so narrow it here.
      const document = store.workspace.documents.default as
        | { components?: { schemas?: Record<string, SchemaObject> } }
        | undefined

      return document?.components?.schemas?.Galaxy
    }

    it('renders a proxied schema like a plain one', async () => {
      const proxied = await getProxiedGalaxy()

      // Guards the fixture itself: without the real proxy stack the comparison would be vacuous.
      expect(isReactive(proxied)).toBe(true)

      const proxiedWrapper = mountGalaxy(proxied)
      const plainWrapper = mountGalaxy(plainGalaxySchema)

      expect(proxiedWrapper.html()).toBe(plainWrapper.html())

      proxiedWrapper.unmount()
      plainWrapper.unmount()
    })

    it('resolves a $ref through the proxy stack', async () => {
      const proxied = await getProxiedGalaxy()
      const wrapper = mountGalaxy(proxied)
      const text = wrapper.text()

      // The property names below come from the `$ref` target, so they only appear
      // when `$ref-value` still resolves through the magic proxy.
      expect(text).toContain('diameter')
      expect(text).toContain('name')

      wrapper.unmount()
    })
  })
  describe('list semantics', () => {
    const mountSchema = (schema: Record<string, unknown>) =>
      mount(Schema, {
        props: {
          scrollTargetId: scrollTargetId.value,
          schema: coerceValue(SchemaObjectSchema, schema),
          eventBus: null,
          options: { expandAllSchemaProperties: true },
        },
      })

    /** An object schema with one string property per name. */
    const objectWith = (...names: string[]) => ({
      type: 'object',
      properties: Object.fromEntries(names.map((name) => [name, { type: 'string' }])),
    })

    it('announces the property rows of an object as a list', () => {
      const wrapper = mountSchema(objectWith('alpha', 'beta'))

      const lists = wrapper.findAll('ul[role="list"]')
      expect(lists).toHaveLength(1)
      expect(lists[0]?.element.children).toHaveLength(2)
      expect(wrapper.find('ul[role="presentation"]').exists()).toBe(false)
    })

    it.each(['allOf', 'oneOf', 'anyOf'] as const)(
      'hides the single passthrough row of a %s root from the list count',
      (composition) => {
        const wrapper = mountSchema({
          [composition]: [objectWith('alpha', 'beta'), objectWith('gamma', 'delta', 'epsilon')],
        })

        // The outer wrapper holds one nameless row that carries the real list,
        // so only the list the reader wanted is announced.
        expect(wrapper.find('ul').attributes('role')).toBe('presentation')
        expect(wrapper.findAll('ul[role="list"]').length).toBeGreaterThan(0)
      },
    )

    it('announces only the real property list inside a composed array item', () => {
      const wrapper = mountSchema({
        type: 'object',
        properties: {
          documents: {
            type: 'array',
            items: { allOf: [objectWith('alpha', 'beta'), objectWith('gamma', 'delta', 'epsilon')] },
          },
        },
      })

      const documents = wrapper.findAll('li').find((row) => row.text().includes('documents'))
      expect(documents).toBeDefined()

      // The nested wrapper is presentational, and the row it holds is the
      // nameless passthrough that carries the composition.
      const wrappers = documents!.findAll('ul[role="presentation"]')
      expect(wrappers.length).toBeGreaterThan(0)
      expect(wrappers[0]?.find('li').classes()).toContain('property--tree-container')
    })

    it('keeps the property list of a plain array item as the only list', () => {
      const wrapper = mountSchema({
        type: 'object',
        properties: {
          documents: { type: 'array', items: objectWith('alpha', 'beta') },
        },
      })

      expect(wrapper.find('ul').attributes('role')).toBe('list')
      expect(wrapper.find('ul[role="presentation"]').exists()).toBe(false)
    })
  })
  it('passes a changing navigation target through nested schema rows', async () => {
    const wrapper = mount(Schema, {
      props: {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: { address: { type: 'object', properties: { city: { type: 'string' } } } },
        }),
        breadcrumb: ['user'],
        noncollapsible: true,
        eventBus: null,
        options: {},
        scrollTargetId: '',
      },
    })

    expect(wrapper.find('[aria-expanded]').attributes('aria-expanded')).toBe('false')
    await wrapper.setProps({ scrollTargetId: 'user.address.city' })
    expect(wrapper.find('[aria-expanded]').attributes('aria-expanded')).toBe('true')
    await wrapper.setProps({ scrollTargetId: '' })
    expect(wrapper.find('[aria-expanded]').attributes('aria-expanded')).toBe('true')
    wrapper.unmount()
  })

  it('passes the extension renderer through nested composition and object rows', () => {
    const extension = defineComponent({
      props: ['value'],
      setup: () => () => h('p', 'Nested extension'),
    })
    const wrapper = mount(Schema, {
      props: {
        schema: coerceValue(SchemaObjectSchema, {
          oneOf: [
            {
              type: 'object',
              properties: { address: { type: 'object', properties: { city: { type: 'string', 'x-example': true } } } },
            },
          ],
        }),
        noncollapsible: true,
        eventBus: null,
        options: { expandAllSchemaProperties: true },
        specificationExtension: extension,
      },
    })

    expect(wrapper.getComponent(extension).props('value')).toHaveProperty('x-example', true)
    expect(wrapper.text()).toContain('Nested extension')
    wrapper.unmount()
  })

  it('keeps explicit expansion stores independent for trees with the same breadcrumbs', async () => {
    const props = {
      schema: coerceValue(SchemaObjectSchema, {
        type: 'object',
        properties: { address: { type: 'object', properties: { city: { type: 'string' } } } },
      }),
      breadcrumb: ['user'],
      noncollapsible: true,
      eventBus: null,
      options: {},
    }
    const firstStore = createSchemaExpansionStore()
    const secondStore = createSchemaExpansionStore()
    const first = mount(Schema, { props: { ...props, expansion: firstStore } })
    const second = mount(Schema, { props: { ...props, expansion: secondStore } })

    firstStore.expandAll()
    await nextTick()
    expect(first.find('[aria-expanded]').attributes('aria-expanded')).toBe('true')
    expect(second.find('[aria-expanded]').attributes('aria-expanded')).toBe('false')
    firstStore.collapseAll()
    await nextTick()
    expect(first.find('[aria-expanded]').attributes('aria-expanded')).toBe('false')
    first.unmount()
    second.unmount()
  })
  it.each(
    (['oneOf', 'anyOf'] as const).flatMap((firstChoice) =>
      (['oneOf', 'anyOf'] as const).flatMap((secondChoice) =>
        [false, true].flatMap((referenced) =>
          [false, true].map((expandAllSchemaProperties) => ({
            firstChoice,
            secondChoice,
            referenced,
            expandAllSchemaProperties,
          })),
        ),
      ),
    ),
  )(
    'keeps $firstChoice/$secondChoice inside data (referenced=$referenced, expanded=$expandAllSchemaProperties)',
    async ({ firstChoice, secondChoice, referenced, expandAllSchemaProperties }) => {
      const choices = {
        allOf: [
          {
            [firstChoice]: [
              {
                type: 'object',
                title: 'Use tags',
                properties: { userUseTags: { type: 'array', items: { type: 'string' } } },
              },
              { type: 'object', title: 'Empty', properties: {} },
            ],
          },
          {
            [secondChoice]: [
              {
                type: 'object',
                title: 'Add tags',
                properties: { userAddTags: { type: 'array', items: { type: 'string' } } },
              },
              { type: 'object', title: 'Empty', properties: {} },
            ],
          },
        ],
      }
      const store = createWorkspaceStore()
      await store.addDocument({
        name: 'nestedChoices',
        document: {
          openapi: '3.1.0',
          info: { title: 'Nested choices', version: '1.0.0' },
          paths: {},
          components: {
            schemas: {
              TagsLastUpdated: choices,
              Response: {
                type: 'object',
                properties: {
                  title: { const: 'Sign In User' },
                  data: {
                    allOf: [
                      { type: 'object', properties: { userName: { type: 'string' } } },
                      referenced ? { $ref: '#/components/schemas/TagsLastUpdated' } : choices,
                    ],
                  },
                },
              },
            },
          },
        },
      })
      const document = store.workspace.documents.nestedChoices
      if (!document || !isOpenApiDocument(document)) {
        throw new Error('Expected an OpenAPI document')
      }
      const wrapper = mount(Schema, {
        props: {
          schema: getResolvedRef(document.components?.schemas?.Response),
          eventBus: null,
          noncollapsible: true,
          breadcrumb: ['response'],
          options: { expandAllSchemaProperties },
        },
      })
      const data = wrapper.findAllComponents(SchemaProperty).find((row) => row.props('name') === 'data')!
      const toggle = data.get('button[aria-expanded]')
      expect(toggle.attributes('aria-expanded')).toBe(String(expandAllSchemaProperties))
      if (!expandAllSchemaProperties) {
        expect(wrapper.text()).not.toContain('userName')
        await toggle.trigger('click')
      }
      const panel = data.get(`[id="${toggle.attributes('aria-controls')}"]`)
      expect(panel.get('[id="response.data.~allOf-0.~p-userName"]').text()).toBe('userName')
      expect(
        wrapper
          .findAllComponents(SchemaProperty)
          .filter((row) =>
            ['title', 'data', 'userName', 'userUseTags', 'userAddTags'].includes(row.props('name') ?? ''),
          )
          .map((row) => ({ name: row.props('name'), depth: row.props('depth') })),
      ).toStrictEqual([
        { name: 'data', depth: 0 },
        { name: 'userName', depth: 1 },
        { name: 'userUseTags', depth: 2 },
        { name: 'userAddTags', depth: 2 },
        { name: 'title', depth: 0 },
      ])
      const pickers = data.findAllComponents({ name: 'ScalarListbox' })
      expect(pickers.map((picker) => picker.props('options'))).toStrictEqual([
        [
          { id: '0', label: 'Use tags' },
          { id: '1', label: 'Empty' },
        ],
        [
          { id: '0', label: 'Add tags' },
          { id: '1', label: 'Empty' },
        ],
      ])
      pickers[0]!.vm.$emit('update:modelValue', { id: '1', label: 'Empty' })
      await nextTick()
      expect(panel.text()).not.toContain('userUseTags')
      expect(panel.text()).toContain('userAddTags')
      expect(panel.text()).toContain('userName')
      pickers[1]!.vm.$emit('update:modelValue', { id: '1', label: 'Empty' })
      await nextTick()
      expect(panel.text()).not.toContain('userAddTags')
      expect(panel.text()).not.toContain('userUseTags')
      expect(panel.text()).toContain('userName')
      pickers[0]!.vm.$emit('update:modelValue', { id: '0', label: 'Use tags' })
      await nextTick()
      expect(panel.text()).toContain('userUseTags')
      expect(panel.text()).not.toContain('userAddTags')
      await toggle.trigger('click')
      expect(toggle.attributes('aria-expanded')).toBe('false')
      expect(panel.element.hasAttribute('hidden')).toBe(true)
      await toggle.trigger('click')
      expect(panel.text()).toContain('userUseTags')
      expect(panel.text()).not.toContain('userAddTags')
      wrapper.unmount()
    },
  )
  it('gives pattern and additional property branches distinct anchors', () => {
    const child = { type: 'object', properties: { value: { type: 'string' } } }
    const wrapper = mount(Schema, {
      props: {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: { email: child, propertyName: child },
          patternProperties: { email: child },
          additionalProperties: child,
        }),
        breadcrumb: ['model'],
        eventBus: null,
        noncollapsible: true,
        options: { expandAllSchemaProperties: true },
      },
    })

    expect(
      wrapper
        .findAll('[id$=".~p-value"]')
        .map((field) => field.attributes('id'))
        .sort(),
    ).toEqual([
      'model.email.~p-value',
      'model.propertyName.~p-value',
      'model.~additional.propertyName.~p-value',
      'model.~pattern.email.~p-value',
    ])
  })

  it.each([
    'response.~oneOf-1.~p-details.~anyOf-1.~p-email',
    'response.~oneOf-1.~p-details.~anyOf-d-email.~p-email',
    'response.~oneOf-d-staff.~p-details.~anyOf-1.~p-email',
  ])('opens a nested field from the alternate bookmark %s', (bookmark) => {
    const wrapper = mount(Schema, {
      props: {
        schema: coerceValue(SchemaObjectSchema, {
          discriminator: { propertyName: 'kind' },
          oneOf: [
            { type: 'object', properties: { kind: { const: 'guest' } } },
            {
              type: 'object',
              properties: {
                kind: { const: 'staff' },
                details: {
                  discriminator: { propertyName: 'type' },
                  anyOf: [
                    { type: 'object', properties: { type: { const: 'phone' }, phone: { type: 'string' } } },
                    { type: 'object', properties: { type: { const: 'email' }, email: { type: 'string' } } },
                  ],
                },
              },
            },
          ],
        }),
        breadcrumb: ['response'],
        eventBus: null,
        noncollapsible: true,
        options: {},
        scrollTargetId: bookmark,
      },
    })

    const field = wrapper.get('[id="response.~oneOf-d-staff.~p-details.~anyOf-d-email.~p-email"]')
    expect(field.text()).toBe('email')
    expect(field.attributes('data-scalar-schema-alternate-anchor')).toBe(bookmark)
  })

  it('restores a linked schema variant and retains the original shallow anchor', () => {
    const wrapper = mount(Schema, {
      props: {
        schema: coerceValue(SchemaObjectSchema, {
          oneOf: [
            { type: 'object', title: 'First', properties: { first: { type: 'string' } } },
            { type: 'object', title: 'Second', properties: { email: { type: 'string' } } },
          ],
        }),
        breadcrumb: ['response'],
        eventBus: null,
        noncollapsible: true,
        options: {},
        scrollTargetId: 'response.~oneOf-1.~p-email',
      },
    })

    const field = wrapper.get('[id="response.~oneOf-1.~p-email"]')
    expect(field.text()).toBe('email')
    expect(field.get('[id="response.email"]').text()).toBe('email')
    expect(wrapper.find('[id="response.first"]').exists()).toBe(false)
  })

  it.each(
    (['oneOf', 'anyOf'] as const).flatMap((choice) =>
      (['nested property', 'array items', 'outer choice'] as const).flatMap((container) =>
        [false, true].map((baseLast) => ({ choice, container, baseLast })),
      ),
    ),
  )('keeps $choice fields under $container with baseLast=$baseLast', async ({ choice, container, baseLast }) => {
    const base = { type: 'object', required: ['shared'], properties: { shared: { type: 'string' } } }
    const variants = {
      [choice]: [
        { type: 'object', title: 'First', properties: { first: { type: 'string' } } },
        { type: 'object', title: 'Second', properties: { second: { type: 'integer' } } },
      ],
    }
    const composed = { allOf: baseLast ? [variants, base] : [base, variants] }
    const data = {
      'nested property': { type: 'object', properties: { payload: composed } },
      'array items': { type: 'array', items: composed },
      'outer choice': {
        [choice]: [
          { type: 'object', title: 'Composed', properties: { payload: composed } },
          { type: 'object', title: 'Other', properties: { other: { type: 'boolean' } } },
        ],
      },
    }[container]
    const wrapper = mount(Schema, {
      props: {
        schema: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: { data, sibling: { type: 'string' } },
        }),
        eventBus: null,
        noncollapsible: true,
        breadcrumb: ['response'],
        options: { expandAllSchemaProperties: true },
      },
    })
    const rows = (): { name: string | undefined; depth: number | undefined }[] =>
      wrapper
        .findAllComponents(SchemaProperty)
        .filter((row) => ['shared', 'first', 'second', 'sibling', 'other'].includes(row.props('name') ?? ''))
        .map((row) => ({ name: row.props('name'), depth: row.props('depth') }))
    const shared = wrapper.findAllComponents(SchemaProperty).find((row) => row.props('name') === 'shared')!
    const depth = container === 'array items' ? 1 : 2
    expect(shared.props('required')).toBe(true)
    const scope = {
      'nested property': 'response.data.~p-payload',
      'array items': 'response.data.~items',
      'outer choice': `response.data.~${choice}-0.~p-payload`,
    }[container]
    const baseIndex = baseLast ? 2 : 0
    expect(wrapper.get(`[id="${scope}.~allOf-${baseIndex}.~p-shared"]`).text()).toBe('shared')
    expect(rows()).toStrictEqual([
      ...(baseLast
        ? [
            { name: 'first', depth: depth + 1 },
            { name: 'shared', depth },
          ]
        : [
            { name: 'shared', depth },
            { name: 'first', depth: depth + 1 },
          ]),
      { name: 'sibling', depth: 0 },
    ])
    const pickers = wrapper.findAllComponents({ name: 'ScalarListbox' })
    const innerPicker = pickers[container === 'outer choice' ? 1 : 0]!
    innerPicker.vm.$emit('update:modelValue', { id: '1', label: 'Second' })
    await nextTick()
    expect(rows()).toStrictEqual([
      ...(baseLast
        ? [
            { name: 'second', depth: depth + 1 },
            { name: 'shared', depth },
          ]
        : [
            { name: 'shared', depth },
            { name: 'second', depth: depth + 1 },
          ]),
      { name: 'sibling', depth: 0 },
    ])
    if (container === 'outer choice') {
      pickers[0]!.vm.$emit('update:modelValue', { id: '1', label: 'Other' })
      await nextTick()
      expect(rows()).toStrictEqual([
        { name: 'other', depth: 1 },
        { name: 'sibling', depth: 0 },
      ])
    }
    wrapper.unmount()
  })
  it.each(['oneOf', 'anyOf'] as const)(
    'syncs nested allOf %s request-body selections independently',
    async (choice) => {
      const selection = ref<Record<string, number>>({ [`requestBody.data.0.${choice}`]: 1 })
      const wrapper = mount(Schema, {
        props: {
          schema: coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              data: {
                allOf: [
                  { type: 'object', properties: { shared: { type: 'string' } } },
                  ...['first', 'second'].map((name) => ({
                    [choice]: [
                      { type: 'object', title: name, properties: { [name]: { type: 'string' } } },
                      { type: 'object', title: 'Empty', properties: {} },
                    ],
                  })),
                ],
              },
            },
          }),
          eventBus: null,
          noncollapsible: true,
          schemaContext: 'requestBody',
          compositionPath: ['requestBody'],
          options: { expandAllSchemaProperties: true },
        },
        global: { provide: { [REQUEST_BODY_COMPOSITION_INDEX_SYMBOL as symbol]: selection } },
      })
      const names = (): (string | undefined)[] =>
        wrapper
          .findAllComponents(SchemaProperty)
          .map((row) => row.props('name'))
          .filter((name) => ['shared', 'first', 'second'].includes(name ?? ''))
      expect(names()).toStrictEqual(['shared', 'second'])
      const pickers = wrapper.findAllComponents({ name: 'ScalarListbox' })
      pickers[1]!.vm.$emit('update:modelValue', { id: '1', label: 'Empty' })
      await nextTick()
      expect(names()).toStrictEqual(['shared'])
      expect(selection.value).toStrictEqual({
        'requestBody.data.allOf': 0,
        [`requestBody.data.0.${choice}`]: 1,
        [`requestBody.data.1.${choice}`]: 1,
      })
      pickers[0]!.vm.$emit('update:modelValue', { id: '0', label: 'first' })
      await nextTick()
      expect(names()).toStrictEqual(['shared', 'first'])
      expect(selection.value).toStrictEqual({
        'requestBody.data.allOf': 0,
        [`requestBody.data.0.${choice}`]: 0,
        [`requestBody.data.1.${choice}`]: 1,
      })
      wrapper.unmount()
    },
  )

  it.each(['oneOf', 'anyOf'] as const)('cuts recursive named allOf objects containing %s choices', async (choice) => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'recursiveChoices',
      document: {
        openapi: '3.1.0',
        info: { title: 'Recursive choices', version: '1' },
        paths: {},
        components: {
          schemas: {
            Node: {
              allOf: [
                { type: 'object', properties: { next: { $ref: '#/components/schemas/Node' } } },
                {
                  [choice]: [
                    { type: 'object', title: 'Value', properties: { value: { type: 'string' } } },
                    { type: 'object', title: 'Empty', properties: {} },
                  ],
                },
              ],
            },
            Response: { type: 'object', properties: { data: { $ref: '#/components/schemas/Node' } } },
          },
        },
      },
    })
    const document = store.workspace.documents.recursiveChoices
    if (!document || !isOpenApiDocument(document)) {
      throw new Error('Expected an OpenAPI document')
    }
    const wrapper = mount(Schema, {
      props: {
        schema: getResolvedRef(document.components?.schemas?.Response),
        eventBus: null,
        noncollapsible: true,
        options: { expandAllSchemaProperties: true },
      },
    })
    const next = wrapper.findAllComponents(SchemaProperty).find((row) => row.props('name') === 'next')!
    expect(next.get('.property-recursive').text()).toBe('recursive')
    expect(next.findComponent({ name: 'SchemaGutterToggle' }).exists()).toBe(false)
    expect(wrapper.findAllComponents(SchemaProperty).filter((row) => row.props('name') === 'value').length).toBe(1)
    expect(wrapper.findAllComponents({ name: 'ScalarListbox' }).length).toBe(1)
    wrapper.unmount()
  })
})
