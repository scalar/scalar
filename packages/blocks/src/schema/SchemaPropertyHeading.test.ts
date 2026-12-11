import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { createNavigation } from '@scalar/workspace-store/navigation'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import { OpenAPIDocumentSchema, SchemaObjectSchema } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { shallowRef } from 'vue'

import { NAVIGATION_URLS } from '../operation/navigation-urls'
import { type ProtobufSchema, protobufFieldNumber, protobufPresence } from './protobuf-metadata'
import { type RecursiveSchema, schemaRecursiveTarget } from './recursive-metadata'
import SchemaPropertyHeading from './SchemaPropertyHeading.vue'

describe('SchemaPropertyHeading', () => {
  it.each(['explicit', 'implicit'] as const)('renders %s presence as an optional label with a tooltip', (presence) => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: { value: { type: 'string', [protobufPresence]: presence } as ProtobufSchema },
      slots: { name: 'email' },
    })
    const label = wrapper.getComponent({ name: 'ScalarTooltip' })
    expect(label.text()).toContain(`Optional (${presence} presence)`)
    expect(label.find('[tabindex="0"]').exists()).toBe(false)
    expect(wrapper.getComponent({ name: 'ScalarTooltip' }).props('content')).toContain(
      presence === 'explicit' ? 'Protobuf distinguishes' : 'Protobuf does not distinguish',
    )
    wrapper.unmount()
  })

  it('uses the existing recursive indicator for native schema cycles', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: { value: { type: 'object', title: 'User', [schemaRecursiveTarget]: 'User' } as RecursiveSchema },
      slots: { name: 'parent' },
    })
    expect(wrapper.text()).toContain('recursive')
    expect(wrapper.get('.property-recursive').attributes('title')).toContain('User')
    expect(wrapper.text()).not.toContain('Recursive reference')
    wrapper.unmount()
  })

  it('renders native Protobuf field numbers with an accessible tooltip target', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: { value: { type: 'string', [protobufFieldNumber]: 2 } as ProtobufSchema },
      slots: { name: 'email' },
    })
    const tag = wrapper.getComponent({ name: 'ScalarTooltip' })
    expect(tag.text()).toContain('Protobuf field number: 2')
    expect(tag.find('[tabindex="0"]').exists()).toBe(false)
    expect(wrapper.getComponent({ name: 'ScalarTooltip' }).props('content')).toBe('Protobuf field number')
    wrapper.unmount()
  })

  it('does not invent field numbers for ordinary schemas', () => {
    const wrapper = mount(SchemaPropertyHeading, { props: { value: { type: 'string' } }, slots: { name: 'email' } })
    expect(wrapper.find('[aria-label^="Protobuf field number:"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it.each([
    { examples: ['array sample'], expected: ['Copy example value: array sample'] },
    { examples: [], expected: ['Copy example value: item sample'] },
    { examples: undefined, expected: ['Copy example value: item sample'] },
  ])('uses array examples before falling back to the item example: $examples', ({ examples, expected }) => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'array',
          examples,
          items: { type: 'string', example: 'item sample' },
        }),
      },
    })

    expect(
      wrapper.findAll('button[aria-label^="Copy example value:"]').map((button) => button.attributes('aria-label')),
    ).toStrictEqual(expected)
    wrapper.unmount()
  })

  it('renders falsy default values', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'boolean',
          default: false,
        }),
      },
    })

    const defaultValueElement = wrapper.find('.property-heading')
    expect(defaultValueElement.text()).toContain('Default')
    expect(defaultValueElement.text()).toContain('false')
  })

  it('renders required property', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      // @ts-expect-error - not really sure what this is testing
      props: {
        required: true,
      },
    })

    const requiredElement = wrapper.find('.property-required')
    expect(requiredElement.exists()).toBe(true)
    expect(requiredElement.text()).toBe('required')
  })

  it('renders property type and format', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'string',
          format: 'date-time',
        }),
      },
    })

    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('string')
    expect(detailsElement.text()).toContain('date-time')
  })

  it('renders the format of primitive array items', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'array',
          items: {
            type: 'string',
            format: 'uuid',
          },
        }),
      },
    })

    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('array of string')
    expect(detailsElement.text()).toContain('uuid')
  })

  it('renders string constraints of primitive array items', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'array',
          items: {
            type: 'string',
            minLength: 2,
            maxLength: 8,
            pattern: '^[a-z]+$',
          },
        }),
      },
    })

    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('2')
    expect(detailsElement.text()).toContain('8')

    // The pattern of primitive array items is surfaced on the array heading via
    // the SchemaPropertyPattern popup (the items are not rendered on their own).
    const patternComponent = wrapper.findComponent({ name: 'SchemaPropertyPattern' })
    expect(patternComponent.exists()).toBe(true)
    expect(patternComponent.props('pattern')).toBe('^[a-z]+$')
  })

  it('renders numeric constraints of primitive array items', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'array',
          items: {
            type: 'integer',
            minimum: 1,
            maximum: 10,
            multipleOf: 2,
          },
        }),
      },
    })

    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('1')
    expect(detailsElement.text()).toContain('10')
    expect(detailsElement.text()).toContain('2')
  })

  describe('const', () => {
    it('renders const value', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            const: 'example',
          }),
        },
      })

      const constElement = wrapper.find('.property-const')
      expect(constElement.text()).toContain('const:')
      expect(constElement.text()).toContain('example')
    })

    it('renders const value: false', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            const: false,
          }),
        },
      })
      const constElement = wrapper.find('.property-const')
      expect(constElement.text()).toContain('const:')
      expect(constElement.text()).toContain('false')
    })

    it('renders const value: 0', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            const: 0,
          }),
        },
      })
      const constElement = wrapper.find('.property-const')
      expect(constElement.text()).toContain('const:')
      expect(constElement.text()).toContain('0')
    })

    it('renders const value: empty string', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            const: '',
          }),
        },
      })
      const constElement = wrapper.find('.property-const')
      expect(constElement.text()).toContain('const:')
      expect(constElement.text()).toContain('')
    })

    it('renders const value: null', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            const: null,
          }),
        },
      })

      const constElement = wrapper.find('.property-const')
      expect(constElement.exists()).toBe(true)
    })

    it('renders const value in array items', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'array',
            items: {
              const: 'foo',
            },
          }),
        },
      })

      const typeElement = wrapper.find('.property-detail')
      expect(typeElement.text()).toContain('array')

      const constElement = wrapper.find('.property-const')
      expect(constElement.text()).toContain('const:')
      expect(constElement.text()).toContain('foo')
    })
  })

  it('renders default value: null', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          default: null,
        }),
      },
    })
    const defaultValueElement = wrapper.find('.property-heading')
    expect(defaultValueElement.text()).toContain('Default')
    expect(defaultValueElement.text()).toContain('null')
  })

  it('renders default value: empty', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          default: '',
        }),
      },
    })
    const defaultValueElement = wrapper.find('.property-heading')
    expect(defaultValueElement.text()).toContain('Default')
  })

  it('renders default value without type being present', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          enum: ['bar', 'foo'],
          default: 'foo',
        }),
      },
    })
    const defaultValueElement = wrapper.find('.property-heading')
    expect(defaultValueElement.text()).toContain('Default')
    expect(defaultValueElement.text()).toContain('foo')
  })

  it('formats array type with model reference', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'array',
          items: {
            '$ref': '#/components/schemas/FooModel',
            '$ref-value': { type: 'object', title: 'FooModel' },
          },
        }),
      },
    })
    const detailsElement = wrapper.find('.property-heading')
    // The referenced model IS the item type, so the signature reads as a sentence
    expect(detailsElement.text()).toContain('array of FooModel')
    expect(detailsElement.text()).not.toContain('[]')
  })

  it('formats object type with direct model reference', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'object',
          title: 'BarModel',
        }),
      },
    })
    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('BarModel')
    expect(detailsElement.text()).not.toContain('[]')
  })

  it('displays plain type when no model name is present', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'string',
        }),
      },
    })
    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('string')
    expect(detailsElement.text()).not.toContain('[]')
  })

  it('displays model name for schema references a component schema', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            title: { type: 'string' },
            pages: { type: 'integer' },
          },
        }),
      },
      slots: {
        name: 'Planet',
      },
    })
    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('object')
  })

  it("doesn't show model name when hideModelNames is true", () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          title: 'Planet',
          type: 'object',
        }),
        hideModelNames: true,
      },
    })
    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('Type: object')
    expect(detailsElement.text()).not.toContain('Planet')
  })

  it('shows model name when hideModelNames is false', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          title: 'Planet',
          type: 'object',
        }),
        hideModelNames: false,
      },
    })
    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('Type: Planet')
    expect(detailsElement.text()).not.toContain('object')
  })

  it('renders the model name as plain text when the models section is hidden', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'object',
        }),
        modelName: 'Planet',
        modelLinkOptions: { hideModels: true },
        eventBus: createWorkspaceEventBus(),
      },
    })
    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('Planet')
    expect(detailsElement.find('button').exists()).toBe(false)
  })

  it('renders the model name as plain text when the referenced model is hidden', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'object',
        }),
        modelName: 'Planet',
        modelLinkOptions: {
          document: coerceValue(OpenAPIDocumentSchema, {
            openapi: '3.1.0',
            info: { title: 'Test', version: '1.0.0' },
            components: { schemas: { Planet: { type: 'object', 'x-internal': true } } },
          }),
        },
        eventBus: createWorkspaceEventBus(),
      },
    })
    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('Planet')
    expect(detailsElement.find('button').exists()).toBe(false)
  })

  it('renders multipleOf property', () => {
    const wrapper = mount(SchemaPropertyHeading, {
      props: {
        value: coerceValue(SchemaObjectSchema, {
          type: 'number',
          multipleOf: 0.001,
        }),
      },
    })
    const detailsElement = wrapper.find('.property-heading')
    expect(detailsElement.text()).toContain('multiple of:')
    expect(detailsElement.text()).toContain('0.001')
  })

  describe('exclusiveMinimum and exclusiveMaximum', () => {
    it('renders exclusiveMinimum property', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'number',
            exclusiveMinimum: 5,
          }),
        },
      })
      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('greater than:')
      expect(detailsElement.text()).toContain('5')
    })

    it('renders exclusiveMaximum property', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'number',
            exclusiveMaximum: 10,
          }),
        },
      })
      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('less than:')
      expect(detailsElement.text()).toContain('10')
    })

    it('renders both exclusiveMinimum and exclusiveMaximum properties', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'number',
            exclusiveMinimum: 1,
            exclusiveMaximum: 10,
          }),
        },
      })
      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('greater than:')
      expect(detailsElement.text()).toContain('1')
      expect(detailsElement.text()).toContain('less than:')
      expect(detailsElement.text()).toContain('10')
    })

    it('renders minimum and maximum properties when exclusive values are not present', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'number',
            minimum: 0,
            maximum: 100,
          }),
        },
      })
      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('min:')
      expect(detailsElement.text()).toContain('0')
      expect(detailsElement.text()).toContain('max:')
      expect(detailsElement.text()).toContain('100')
    })

    it('renders exclusiveMinimum and maximum properties together', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'number',
            exclusiveMinimum: 1,
            maximum: 100,
          }),
        },
      })
      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('greater than:')
      expect(detailsElement.text()).toContain('1')
      expect(detailsElement.text()).toContain('max:')
      expect(detailsElement.text()).toContain('100')
    })

    it('renders minimum and exclusiveMaximum properties together', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'number',
            minimum: 0,
            exclusiveMaximum: 10,
          }),
        },
      })
      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('min:')
      expect(detailsElement.text()).toContain('0')
      expect(detailsElement.text()).toContain('less than:')
      expect(detailsElement.text()).toContain('10')
    })
  })

  describe('pattern', () => {
    it('renders SchemaPropertyPattern component for a pattern', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'string',
            pattern: '^[a-zA-Z0-9]+$',
          }),
        },
      })

      const patternComponent = wrapper.findComponent({ name: 'SchemaPropertyPattern' })
      expect(patternComponent.exists()).toBe(true)
      expect(patternComponent.props('pattern')).toBe('^[a-zA-Z0-9]+$')
    })

    it('renders the full pattern value in the hover popup', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'string',
            pattern: '^\\d{4}-\\d{2}-\\d{2}$',
          }),
        },
      })

      expect(wrapper.find('.property-pattern-popup code').text()).toBe('^\\d{4}-\\d{2}-\\d{2}$')
    })

    it('does not render SchemaPropertyPattern when pattern is absent', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string' }),
        },
      })

      const patternComponent = wrapper.findComponent({ name: 'SchemaPropertyPattern' })
      expect(patternComponent.exists()).toBe(false)
    })
  })

  describe('name slot', () => {
    it('renders name slot content', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string' }),
        },
        slots: {
          name: 'propertyName',
        },
      })

      const nameElement = wrapper.find('.property-name')
      expect(nameElement.exists()).toBe(true)
      expect(nameElement.text()).toBe('propertyName')
    })

    it('applies deprecated class when value is deprecated', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string', deprecated: true }),
        },
        slots: {
          name: 'deprecatedProperty',
        },
      })

      const nameElement = wrapper.find('.property-name')
      expect(nameElement.classes()).toContain('deprecated')
    })

    it('does not render name slot when not provided', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string' }),
        },
      })

      const nameElement = wrapper.find('.property-name')
      expect(nameElement.exists()).toBe(false)
    })
  })

  describe('discriminator', () => {
    it('renders discriminator property', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'object' }),
          isDiscriminator: true,
        },
      })

      const discriminatorElement = wrapper.find('.property-discriminator')
      expect(discriminatorElement.exists()).toBe(true)
      expect(discriminatorElement.text()).toBe('Discriminator')
    })

    it('does not render discriminator when isDiscriminator is false', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'object' }),
          isDiscriminator: false,
        },
      })

      const discriminatorElement = wrapper.find('.property-discriminator')
      expect(discriminatorElement.exists()).toBe(false)
    })
  })

  describe('array validation properties', () => {
    it.each([
      { description: 'positive bounds', bounds: { minItems: 1, maxItems: 10 }, expected: ['1…10'] },
      { description: 'a minimum alone', bounds: { minItems: 1 }, expected: ['1…'] },
      { description: 'a maximum alone', bounds: { maxItems: 10 }, expected: ['…10'] },
      { description: 'a zero minimum alone', bounds: { minItems: 0 }, expected: ['0…'] },
      { description: 'a zero maximum alone', bounds: { maxItems: 0 }, expected: ['…0'] },
      { description: 'a zero minimum and a positive maximum', bounds: { minItems: 0, maxItems: 3 }, expected: ['0…3'] },
      { description: 'both bounds set to zero', bounds: { minItems: 0, maxItems: 0 }, expected: ['0…0'] },
      { description: 'omitted bounds', bounds: {}, expected: [] },
    ])('displays the array range for $description', ({ bounds, expected }) => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: { value: coerceValue(SchemaObjectSchema, { type: 'array', items: { type: 'integer' }, ...bounds }) },
      })

      const ranges = wrapper.text().match(/\d*…\d*/g) ?? []
      expect(ranges).toStrictEqual(expected)
    })

    it('renders uniqueItems property', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'array',
            uniqueItems: true,
          }),
        },
      })

      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('unique!')
    })
  })

  describe('string validation properties', () => {
    it.each([
      { description: 'a minimum alone', bounds: { minLength: 5 }, expected: ['min length: 5'] },
      { description: 'a maximum alone', bounds: { maxLength: 100 }, expected: ['max length: 100'] },
      {
        description: 'positive bounds',
        bounds: { minLength: 5, maxLength: 100 },
        expected: ['min length: 5', 'max length: 100'],
      },
      { description: 'a zero minimum alone', bounds: { minLength: 0 }, expected: ['min length: 0'] },
      { description: 'a zero maximum alone', bounds: { maxLength: 0 }, expected: ['max length: 0'] },
      { description: 'omitted bounds', bounds: {}, expected: [] },
    ])('displays string lengths for $description', ({ bounds, expected }) => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: { value: coerceValue(SchemaObjectSchema, { type: 'string', ...bounds }) },
      })

      const text = wrapper.text().replace(/\s+/g, ' ')
      const lengths = text.match(/(?:min|max) length: ?\d*/g)?.map((length) => length.trim()) ?? []
      expect(lengths).toStrictEqual(expected)
    })

    it('displays a zero maximum string length for primitive array items', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'array',
            items: { type: 'string', maxLength: 0 },
          }),
        },
      })

      expect(wrapper.text()).toMatch(/max length:\s*0/)
    })
  })

  describe('additional properties', () => {
    it('renders additional properties with custom name', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            'x-additionalPropertiesName': 'custom properties',
          }),
          additional: true,
        },
      })

      const additionalElement = wrapper.find('.property-additional')
      expect(additionalElement.exists()).toBe(true)
      expect(additionalElement.text()).toBe('custom properties')
    })

    it('renders default additional properties text', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'object' }),
          additional: true,
        },
      })

      const additionalElement = wrapper.find('.property-additional')
      expect(additionalElement.exists()).toBe(true)
      expect(additionalElement.text()).toBe('additional properties')
    })

    it('does not render additional properties when additional is false', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'object' }),
          additional: false,
        },
      })

      const additionalElement = wrapper.find('.property-additional')
      expect(additionalElement.exists()).toBe(false)
    })
  })

  describe('deprecated property', () => {
    it('renders deprecated badge', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string', deprecated: true }),
        },
      })

      const deprecatedElement = wrapper.find('.property-deprecated')
      expect(deprecatedElement.exists()).toBe(true)
      expect(deprecatedElement.text()).toContain('deprecated')
    })

    it('does not render deprecated badge when not deprecated', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string', deprecated: false }),
        },
      })

      const deprecatedElement = wrapper.find('.property-deprecated')
      expect(deprecatedElement.exists()).toBe(false)
    })
  })

  describe('nullable property', () => {
    it('renders nullable when type is undefined and nullable is true', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: { nullable: true } as any,
        },
      })

      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('nullable')
    })

    it('does not render nullable when type is defined', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string', nullable: true }),
        },
      })

      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('nullable')
    })

    it('does not render nullable when nullable is false', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { nullable: false }),
        },
      })

      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).not.toContain('nullable')
    })
  })

  describe('read-only and write-only properties', () => {
    it('renders read-only property', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string', readOnly: true }),
        },
      })

      const readOnlyElement = wrapper.find('.property-read-only')
      expect(readOnlyElement.exists()).toBe(true)
      expect(readOnlyElement.text()).toBe('read-only')
    })

    it('renders write-only property', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string', writeOnly: true }),
        },
      })

      const writeOnlyElement = wrapper.find('.property-write-only')
      expect(writeOnlyElement.exists()).toBe(true)
      expect(writeOnlyElement.text()).toBe('write-only')
    })

    it('prefers write-only over read-only', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string', readOnly: true, writeOnly: true }),
        },
      })

      const writeOnlyElement = wrapper.find('.property-write-only')
      const readOnlyElement = wrapper.find('.property-read-only')

      expect(writeOnlyElement.exists()).toBe(true)
      expect(readOnlyElement.exists()).toBe(false)
    })

    it('does not render read-only or write-only when both are false', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string', readOnly: false, writeOnly: false }),
        },
      })

      const writeOnlyElement = wrapper.find('.property-write-only')
      const readOnlyElement = wrapper.find('.property-read-only')

      expect(writeOnlyElement.exists()).toBe(false)
      expect(readOnlyElement.exists()).toBe(false)
    })
  })

  describe('enum prop', () => {
    it('renders enum when enum prop is true', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string' }),
          enum: true,
        },
      })

      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('enum')
    })

    it('does not render enum when enum prop is false', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string' }),
          enum: false,
        },
      })

      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).not.toContain('enum')
    })
  })

  describe('examples', () => {
    it('renders SchemaPropertyExamples when withExamples is true', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string', example: 'hi' }),
          withExamples: true,
        },
      })

      const examplesElement = wrapper.findComponent({ name: 'SchemaPropertyExamples' })
      expect(examplesElement.exists()).toBe(true)
    })

    it('mounts no SchemaPropertyExamples for a schema with no example', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string' }),
          withExamples: true,
        },
      })

      // The component renders nothing here anyway, but mounting it installs the
      // popup's window-level listeners — one set per property row on the page.
      const examplesElement = wrapper.findComponent({ name: 'SchemaPropertyExamples' })
      expect(examplesElement.exists()).toBe(false)
    })

    it('does not render SchemaPropertyExamples when withExamples is false', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string' }),
          withExamples: false,
        },
      })

      const examplesElement = wrapper.findComponent({ name: 'SchemaPropertyExamples' })
      expect(examplesElement.exists()).toBe(false)
    })

    it('passes examples and example props to SchemaPropertyExamples', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'string',
            examples: [{ value: 'test' }],
            example: 'default example',
          }),
          withExamples: true,
        },
      })

      const examplesElement = wrapper.findComponent({ name: 'SchemaPropertyExamples' })
      expect(examplesElement.props('examples')).toEqual([{ value: 'test' }])
      expect(examplesElement.props('example')).toBe('default example')
    })

    it('passes falsy example props to SchemaPropertyExamples', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'boolean',
            example: false,
          }),
          withExamples: true,
        },
      })

      const examplesElement = wrapper.findComponent({ name: 'SchemaPropertyExamples' })
      expect(examplesElement.props('example')).toBe(false)
    })

    it('uses items.example when value.example is not available', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'array',
            items: { type: 'string', example: 'item example' },
          }),
          withExamples: true,
        },
      })

      const examplesElement = wrapper.findComponent({ name: 'SchemaPropertyExamples' })
      expect(examplesElement.props('example')).toBe('item example')
    })

    it('uses falsy items.example when value.example is not available', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'array',
            items: { type: 'boolean', example: false },
          }),
          withExamples: true,
        },
      })

      const examplesElement = wrapper.findComponent({ name: 'SchemaPropertyExamples' })
      expect(examplesElement.props('example')).toBe(false)
    })

    it('passes null from items.example when value.example is not available', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'array',
            items: { type: 'string', example: null },
          }),
          withExamples: true,
        },
      })

      const examplesElement = wrapper.findComponent({ name: 'SchemaPropertyExamples' })
      expect(examplesElement.props('example')).toBeNull()
    })
  })

  describe('edge cases', () => {
    it('handles undefined value gracefully', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: undefined,
        },
      })

      expect(wrapper.exists()).toBe(true)
      expect(wrapper.find('.property-heading').exists()).toBe(true)
    })

    it('handles empty value object', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {}),
        },
      })

      expect(wrapper.exists()).toBe(true)
      expect(wrapper.find('.property-heading').exists()).toBe(true)
    })

    it('handles undefined schemas', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'object' }),
          schemas: undefined,
        },
      })

      expect(wrapper.exists()).toBe(true)
    })

    it('handles empty schemas object', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'object' }),
          schemas: {},
        },
      })

      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('flattenDefaultValue function', () => {
    it('handles array with single item', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'array',
            default: ['single item'],
          }),
        },
      })

      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('Default')
      expect(detailsElement.text()).toContain('single item')
    })

    it('handles array with multiple items', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'array',
            default: ['item1', 'item2'],
          }),
        },
      })

      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('Default')
      expect(detailsElement.text()).toContain('["item1", "item2"]')
    })

    it('handles non-string default values', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'number',
            default: 42,
          }),
        },
      })

      const detailsElement = wrapper.find('.property-heading')
      expect(detailsElement.text()).toContain('Default')
      expect(detailsElement.text()).toContain('42')
    })
  })

  describe('type signature', () => {
    it('renders the type as a token run behind a screen-reader label', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: ['string', 'null'] }),
        },
      })

      const signature = wrapper.find('.property-type-signature')
      expect(signature.exists()).toBe(true)
      expect(signature.findAll('.property-type-token').map((token) => token.text())).toEqual(['string', '|', 'null'])
      expect(signature.find('.property-type-token--punctuation').classes()).toContain('text-c-2')
      expect(signature.find('.property-type-token--ident').classes()).toContain('font-code')
      // The trailing space separates the label from the type for a screen reader.
      expect(wrapper.find('.screenreader-only').element.textContent).toBe('Type: ')
      expect(wrapper.find('.property-heading button').exists()).toBe(false)
    })

    it('links the type to the model and scrolls to it on click', async () => {
      const eventBus = createWorkspaceEventBus()
      const handler = vi.fn()
      eventBus.on('scroll-to:model-by-name', handler)

      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'object' }),
          modelName: 'Planet',
          eventBus,
        },
      })

      const link = wrapper.find('.property-heading button')
      expect(link.attributes('type')).toBe('button')
      expect(link.find('.property-type-signature').text()).toBe('Planet')

      await link.trigger('click')

      expect(handler).toHaveBeenCalledWith({ name: 'Planet' })
    })

    it('uses the host URL for a tagged model and scrolls on an ordinary click', async () => {
      const eventBus = createWorkspaceEventBus()
      const navigate = vi.fn()
      eventBus.on('scroll-to:model-by-name', navigate)
      const document = coerceValue(OpenAPIDocumentSchema, {
        openapi: '3.2.0',
        info: { title: 'Catalog', version: '1' },
        tags: [{ name: 'Celestial' }],
        components: { schemas: { Planet: { type: 'object', 'x-tags': ['Celestial'] } } },
      })
      document['x-scalar-navigation'] = createNavigation('catalog', document)
      const url = '/guides/catalog/planets'
      const wrapper = mount(SchemaPropertyHeading, {
        global: {
          provide: {
            [NAVIGATION_URLS]: shallowRef(new Map([['catalog/tag/celestial/models/Planet', url]])),
          },
        },
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'object' }),
          modelName: 'Planet',
          modelLinkOptions: { document },
          eventBus,
        },
      })

      try {
        const link = wrapper.get('a[href]')
        expect(link.text()).toBe('Planet')
        expect(link.attributes('href')).toBe(url)
        const prevented: boolean[] = []
        link.element.addEventListener('click', (event) => {
          prevented.push(event.defaultPrevented)
          event.preventDefault()
        })

        await link.trigger('click', { ctrlKey: true })
        expect(navigate).not.toHaveBeenCalled()
        await link.trigger('click')
        expect(navigate).toHaveBeenCalledExactlyOnceWith({ name: 'Planet' })
        expect(prevented).toStrictEqual([false, true])
      } finally {
        wrapper.unmount()
      }
    })

    it('renders the model name as plain tokens when it cannot link', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'object' }),
          modelName: 'Planet',
          modelLinkOptions: { hideModels: true },
          eventBus: createWorkspaceEventBus(),
        },
      })

      expect(wrapper.find('.property-heading button').exists()).toBe(false)
      expect(wrapper.find('.property-type-signature').text()).toBe('Planet')
    })

    it('labels the format for a screen reader', () => {
      const wrapper = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, { type: 'string', format: 'uuid' }),
        },
      })

      const labels = wrapper.findAll('.screenreader-only').map((label) => label.element.textContent)
      expect(labels).toContain('Format: ')
      expect(wrapper.find('.property-heading').text()).toContain('uuid')
    })
  })

  describe('detail spacing', () => {
    // `:last-of-type` matches by element type, which is why the heading cannot use it: the
    // collapsed preview and the trailing copy-link are spans as well, and the last detail
    // would lose the gap before them.
    it('drops the right margin only from a detail followed by another detail', () => {
      const classes = mount(SchemaPropertyHeading, {
        props: {
          value: coerceValue(SchemaObjectSchema, {
            type: 'string',
            format: 'uuid',
          }),
        },
      })
        .find('.property-heading')
        .classes()

      expect(classes).toContain('[&>.property-detail:has(+.property-detail)]:mr-0')
      expect(classes).not.toContain('[&>.property-detail:not(:last-of-type)]:mr-0')
    })
  })
})
