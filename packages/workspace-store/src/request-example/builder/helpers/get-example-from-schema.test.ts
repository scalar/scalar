import { isIP } from 'node:net'

import { createMagicProxy } from '@scalar/json-magic/magic-proxy'
import Ajv2020 from 'ajv/dist/2020.js'
import { assert, describe, expect, it, vi } from 'vitest'

import { snapshotSchema } from '@/helpers/snapshot-schema'
import { coerceValue } from '@/schemas/typebox-coerce'
import { type SchemaObject, SchemaObjectSchema } from '@/schemas/v3.2/strict/openapi-document'

import { EXAMPLE_EVALUATION, type ExampleEvaluationState } from './example-evaluation'
import { type GetExampleFromSchemaOptions, getExampleFromSchema } from './get-example-from-schema'

type NullableVariantRow = {
  name: string
  schema: unknown
  options?: GetExampleFromSchemaOptions
  expected: unknown
}

const NULLABLE_CAT = { type: ['object', 'null'], properties: { lives: { type: 'integer', example: 9 } } }
const NULLABLE_DOG = { type: ['object', 'null'], properties: { bark: { type: 'boolean' } } }
const NULLABLE_TAGS = { type: ['array', 'null'], items: { type: 'string', example: 'x' } }
const DOG = { type: 'object', properties: { bark: { type: 'boolean' } } }

describe('getExampleFromSchema', () => {
  describe('negation', () => {
    const required = ['mode']
    const properties = {
      mode: { type: 'string', enum: ['basic'] },
      extra: { type: 'string', enum: ['generated'] },
    }
    const object = { type: 'object', properties, required }
    const negated = { not: { required: ['extra'] } }
    const expected = { mode: 'basic' }
    const withExtra = { ...expected, extra: 'generated' }

    it.each([
      { schema: { ...object, ...negated }, expected },
      { schema: { allOf: [object, negated] }, expected },
      { schema: { ...object, allOf: [negated] }, expected },
      { schema: { type: 'array', items: { ...object, ...negated } }, expected: [expected] },
      { schema: { type: 'array', items: { ...negated, allOf: [object] } }, expected: [expected] },
      { schema: { type: 'array', items: { allOf: [negated, object] } }, expected: [expected] },
      { schema: { ...object, not: { required: ['mode', 'extra'] } }, expected },
      { schema: { ...object, not: { required: ['extra', 'absent'] } }, expected: withExtra },
      { schema: { type: 'string', enum: ['disabled', 'enabled'], not: { const: 'disabled' } }, expected: 'enabled' },
      { schema: { type: 'string', enum: ['disabled', 'enabled'], not: { enum: ['disabled'] } }, expected: 'enabled' },
      {
        schema: { type: 'string', enum: ['disabled', 'enabled'], default: 'disabled', not: { const: 'disabled' } },
        expected: 'enabled',
      },
    ])('generates a valid example for $schema', ({ schema, expected }) => {
      const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))
      expect(result).toStrictEqual(expected)
      const validate = new Ajv2020({ strict: false }).compile(schema)
      expect(validate(result), JSON.stringify(validate.errors)).toBe(true)
    })

    const combined = {
      allOf: [
        object,
        { type: 'object', properties: { mode: { type: 'string', enum: ['extended', 'basic'] } } },
        negated,
      ],
    }

    it.each([
      { schema: combined, expected },
      { schema: { type: 'object', ...combined }, expected },
      { schema: { type: 'array', items: combined }, expected: [expected] },
    ])('intersects repeated enum fields and applies object negation for $schema', ({ schema, expected }) => {
      const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))
      expect(result).toStrictEqual(expected)
      const validate = new Ajv2020({ strict: false }).compile(schema)
      expect(validate(result), JSON.stringify(validate.errors)).toBe(true)
    })

    it.each([
      { openapiVersion: '3.1.2', value: expected },
      { openapiVersion: '3.0.4', value: withExtra },
    ])(
      'applies assertions beside allOf references according to OpenAPI $openapiVersion',
      ({ openapiVersion, value }) => {
        const schema = {
          allOf: [{ $ref: '#/components/schemas/Mode', '$ref-value': object, ...negated }],
        } as unknown as SchemaObject
        expect(getExampleFromSchema(schema, { openapiVersion })).toStrictEqual(value)
      },
    )

    it.each([
      { ...object, ...negated, required: ['mode', 'extra'] },
      { ...object, ...negated, minProperties: 2, additionalProperties: false },
      {
        allOf: [
          { ...object, ...negated },
          { type: 'object', required: ['extra'] },
        ],
      },
      { type: 'string', enum: ['disabled'], not: { const: 'disabled' } },
    ])('omits the generated example when $schema leaves no candidate', (schema) => {
      expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))).toBeUndefined()
    })

    it('finds optional fields to omit without going below minProperties', () => {
      const schema = {
        ...object,
        properties: {
          mode: properties.mode,
          ...Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((name) => [name, { const: name }])),
        },
        minProperties: 4,
        allOf: [
          ['d', 'e'],
          ['c', 'd'],
          ['b', 'c'],
          ['a', 'b'],
        ].map((names) => ({ not: { required: names } })),
      }
      const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))
      expect(result).toStrictEqual({ mode: 'basic', a: 'a', c: 'c', e: 'e' })
      const validate = new Ajv2020({ strict: false }).compile(schema)
      expect(validate(result), JSON.stringify(validate.errors)).toBe(true)
    })

    it('keeps the original example when the omission search runs out of attempts', () => {
      const pairs = Array.from({ length: 10 }, (_, index) => [`a${index}`, `b${index}`])
      const [first, ...rest] = pairs
      const example = Object.fromEntries(pairs.flat().map((name) => [name, name]))
      // Keeping b0 forces the search to drop both a1 and b1, exceeding the omission budget.
      // The search tries that branch first and exhausts its attempts before it can drop b0.
      const forbidden = [...rest, ['b0', 'a1'], ['b0', 'b1']].reverse()
      const schema = {
        type: 'object',
        properties: Object.fromEntries(pairs.flat().map((name) => [name, { const: name }])),
        minProperties: pairs.length,
        not: { required: first },
        allOf: forbidden.map((names) => ({ not: { required: names } })),
      }
      const validExample = Object.fromEntries(pairs.map(([name]) => [name, name]))
      const validate = new Ajv2020({ strict: false }).compile(schema)
      expect(validate(validExample), JSON.stringify(validate.errors)).toBe(true)
      expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))).toStrictEqual(example)
    })

    it.each([
      { child: { ...object, ...negated, required: ['mode', 'extra'] } },
      { child: { type: 'string', enum: ['disabled'], not: { const: 'disabled' } } },
      { child: { allOf: [object, negated, { required: ['extra'] }] } },
    ])('propagates an impossible required property and omits the same optional property: $child', ({ child }) => {
      const parent = { type: 'object', properties: { mode: properties.mode, child } }
      const requiredParent = { ...parent, required: ['child'] }
      const composedParent = { allOf: [parent, { required: ['child'] }] }

      expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, requiredParent))).toBeUndefined()
      expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, composedParent))).toBeUndefined()
      expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, parent))).toStrictEqual(expected)
    })

    it.each([
      { items: { ...object, ...negated, required: ['mode', 'extra'] } },
      { items: { type: 'string', enum: ['disabled'], not: { const: 'disabled' } } },
      { items: { allOf: [object, negated, { required: ['extra'] }] } },
    ])('omits a required array example when the impossible items cannot be skipped: $items', ({ items }) => {
      const parent = {
        type: 'object',
        required: ['children'],
        properties: { children: { type: 'array', items } },
      }
      const requiredItems = { ...parent, properties: { children: { type: 'array', items, minItems: 1 } } }

      expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, parent))).toStrictEqual({ children: [] })
      expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, requiredItems))).toBeUndefined()
    })

    it.each([
      { schema: { type: 'string', enum: [0, 'disabled', 'enabled'] }, expected: 'disabled' },
      { schema: { type: ['string', 'null'], enum: [0, null, 'enabled'] }, expected: null },
      { schema: { type: 'string', enum: [0, 'disabled', 'enabled'], not: { const: 'disabled' } }, expected: 'enabled' },
    ])(
      'selects the first enum member permitted by the type and supported exclusions: $schema',
      ({ schema, expected }) => {
        const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))
        expect(result).toBe(expected)
        const validate = new Ajv2020({ strict: false }).compile(schema)
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true)
      },
    )

    const numericChoice = {
      type: 'integer',
      enum: [2.5, 2, 9, 7, 4],
      oneOf: [{ maximum: 3 }, { minimum: 2, maximum: 7 }],
      not: { const: 7 },
    }

    it.each([
      { schema: numericChoice, expected: 4 },
      { schema: { ...numericChoice, not: undefined }, expected: 7 },
      { schema: { ...numericChoice, default: 2 }, expected: 4 },
      { schema: { ...numericChoice, default: 7 }, expected: 4 },
      { schema: { type: 'array', items: numericChoice }, expected: [4] },
      {
        schema: {
          type: 'number',
          enum: [0.3, 0.1, 0.4],
          oneOf: [{ multipleOf: 0.1 }, { minimum: 0.3, maximum: 0.3 }],
          not: { enum: [0.1] },
        },
        expected: 0.4,
      },
    ])(
      'selects an enum value that satisfies exactly one numeric branch and the type and negation: $schema',
      ({ schema, expected }) => {
        const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))
        expect(result).toStrictEqual(expected)
        const validate = new Ajv2020({ strict: false }).compile(schema)
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true)
      },
    )

    it('omits a required enum field when every value overlaps or is excluded', () => {
      const child = { ...numericChoice, enum: [2, 7] }
      const schema = { type: 'object', required: ['child'], properties: { child } }
      expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))).toBeUndefined()
    })

    it('preserves an authored example for a numeric enum with oneOf', () => {
      const schema = coerceValue(SchemaObjectSchema, { ...numericChoice, example: 2 })
      expect(getExampleFromSchema(schema)).toBe(2)
    })

    it('preserves an authored object example', () => {
      const schema = coerceValue(SchemaObjectSchema, { ...object, ...negated, examples: [withExtra] })
      expect(getExampleFromSchema(schema)).toStrictEqual(withExtra)
    })
  })

  it.each([
    { branch: 0, expected: 1, matches: [true, false] },
    { branch: 1, expected: -1, matches: [false, true] },
  ])('generates a value exclusive to numeric branch $branch', ({ branch, expected, matches }) => {
    const schema = {
      oneOf: [
        { type: 'integer', minimum: 0 },
        { type: 'integer', maximum: 0 },
      ],
    }
    const value = getExampleFromSchema(coerceValue(SchemaObjectSchema, schema), {
      compositionSelection: { oneOf: branch },
    })
    const ajv = new Ajv2020()
    expect(value).toBe(expected)
    expect(schema.oneOf.map((item) => ajv.compile(item)(value))).toStrictEqual(matches)
    expect(ajv.compile(schema)(value)).toBe(true)
  })

  it('repairs overlapping numeric array items using the selected references', () => {
    const items = coerceValue(SchemaObjectSchema, {
      oneOf: [
        { $ref: '#/components/schemas/Nonnegative', '$ref-value': { type: 'integer', minimum: 0 } },
        { $ref: '#/components/schemas/Nonpositive', '$ref-value': { type: 'integer', maximum: 0 } },
      ],
    })

    expect(
      getExampleFromSchema({ type: 'array', items, minItems: 2 }, { compositionSelection: { 'items.oneOf': 1 } }),
    ).toStrictEqual([-1, -1])
  })

  it('repairs a numeric oneOf referenced from a required property', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      required: ['child'],
      properties: {
        child: {
          $ref: '#/components/schemas/Choice',
          '$ref-value': {
            oneOf: [
              { type: 'integer', minimum: 0 },
              { type: 'integer', maximum: 0 },
            ],
          },
        },
      },
    })
    expect(getExampleFromSchema(schema)).toStrictEqual({ child: 1 })
  })

  it('rejects a numeric default that matches both branches and keeps an exclusive default', () => {
    const oneOf = [
      { type: 'integer', minimum: 0 },
      { type: 'integer', maximum: 0 },
    ] satisfies SchemaObject[]
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, { oneOf, default: 0 }))).toBe(1)
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, { oneOf, default: -2 }))).toBe(-2)
  })

  it('keeps an overlapping numeric default when the selected branch has no exclusive sample', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      default: 0,
      oneOf: [{ type: 'integer' }, { type: 'number' }],
    })

    expect(getExampleFromSchema(schema)).toBe(0)
    expect(getExampleFromSchema(schema, { compositionSelection: { oneOf: 1 } })).toBe(1.5)
    expect(getExampleFromSchema({ type: 'array', items: schema })).toStrictEqual([0])
  })

  it('keeps the parent default when a branch default also overlaps', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      default: 0,
      oneOf: [{ type: 'integer', default: 1 }, { type: 'number' }],
    })

    expect(getExampleFromSchema(schema)).toBe(0)
  })

  it('does not restore an overlapping default that violates the parent bounds', () => {
    const items = coerceValue(SchemaObjectSchema, {
      default: -1,
      minimum: 0,
      oneOf: [{ type: 'integer' }, { type: 'number' }],
    })

    expect(getExampleFromSchema({ type: 'array', items })).toStrictEqual([1])
  })

  it('keeps the original numeric sample when the parent bounds prevent a repair', () => {
    const schema: SchemaObject = {
      type: 'integer',
      minimum: 0,
      maximum: 0,
      oneOf: [
        { type: 'integer', minimum: 0 },
        { type: 'integer', maximum: 0 },
      ],
    }
    expect(getExampleFromSchema(schema)).toBe(0)
  })

  it('preserves authored examples and permits the overlapping value with anyOf', () => {
    const branches = [
      { type: 'integer', minimum: 0, example: 0 },
      { type: 'integer', maximum: 0 },
    ] satisfies SchemaObject[]
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, { oneOf: branches }))).toBe(0)
    expect(
      getExampleFromSchema(coerceValue(SchemaObjectSchema, { anyOf: [{ type: 'integer', minimum: 0 }, branches[1]!] })),
    ).toBe(0)
  })

  it('finds an exclusive numeric sample on the selected decimal grid', () => {
    const schema = {
      oneOf: [
        { type: 'number', minimum: 0, maximum: 0.25, multipleOf: 0.1 },
        { type: 'number', maximum: 0.1 },
      ],
    }
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))).toBe(0.2)
  })

  it('keeps the int32 sample when an exclusive value is outside the format', () => {
    const limit = 2 ** 31 - 1
    const schema = {
      oneOf: [
        { type: 'integer', minimum: limit, format: 'int32' },
        { type: 'integer', const: limit },
      ],
    }
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))).toBe(limit)
  })

  it('generates a fractional sample when a number branch overlaps an integer branch', () => {
    const schema = { oneOf: [{ type: 'number' }, { type: 'integer' }] }
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))).toBe(1.5)
  })

  it.each([
    { oneOf: [{ type: 'integer' }, { type: 'number' }], expected: 1 },
    { oneOf: [{ const: -1 }, { type: 'integer', minimum: -1 }], expected: -1 },
  ])('keeps $expected from a numeric branch that cannot match exclusively', ({ oneOf, expected }) => {
    const child = { oneOf }
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      required: ['child'],
      properties: { child },
    })
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, child))).toBe(expected)
    expect(getExampleFromSchema(schema)).toStrictEqual({ child: expected })
    expect(getExampleFromSchema(schema, { compositionSelection: { 'child.oneOf': 0 } })).toStrictEqual({
      child: expected,
    })
  })

  it('chooses the exclusive boundary candidate closest to the fitted sample', () => {
    const schema = {
      oneOf: [{ type: 'integer' }, { type: 'integer', minimum: -100, maximum: 1 }, { type: 'integer', minimum: 10 }],
    }
    const value = getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))
    expect(value).toBe(2)
    expect(new Ajv2020().compile(schema)(value)).toBe(true)
  })

  it.each([{ const: 1 }, { enum: [0, 1, -1] }])('uses an exclusive numeric declaration: %o', (declaration) => {
    const schema = {
      ...declaration,
      oneOf: [
        { type: 'integer', minimum: 0 },
        { type: 'integer', maximum: 0 },
      ],
    }
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))).toBe(1)
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'array', items: schema }))).toStrictEqual([1])
  })

  it('uses the selected array item branch when the caller ignores the const', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: {
        const: 7,
        oneOf: [
          { type: 'integer', minimum: 3 },
          { type: 'integer', maximum: 0 },
        ],
      },
    })
    expect(getExampleFromSchema(schema, { ignoreSchemaConst: true })).toStrictEqual([3])
  })

  it.each([{ const: 0 }, { enum: [0] }])('propagates an incompatible numeric declaration: %o', (declaration) => {
    const child = {
      ...declaration,
      oneOf: [
        { type: 'integer', minimum: 0 },
        { type: 'integer', maximum: 0 },
      ],
    }
    const root = coerceValue(SchemaObjectSchema, child)
    const requiredProperty = coerceValue(SchemaObjectSchema, {
      type: 'object',
      required: ['child'],
      properties: { child },
    })
    const requiredItem = coerceValue(SchemaObjectSchema, { type: 'array', minItems: 1, items: child })
    for (const schema of [root, requiredProperty, requiredItem]) {
      const onUnsatisfiable = vi.fn()
      expect(getExampleFromSchema(schema, undefined, { onUnsatisfiable })).toBeUndefined()
      expect(onUnsatisfiable).toHaveBeenCalledOnce()
    }
  })

  it('repairs typeless numeric branches when their enum offers an exclusive value', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      oneOf: [{ enum: [0, 1] }, { type: 'integer', maximum: 0 }],
    })
    expect(getExampleFromSchema(schema)).toBe(1)
  })

  it('repairs a generated numeric sample when its variable has no supplied value', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      oneOf: [
        { type: 'integer', minimum: 0, 'x-variable': 'amount' },
        { type: 'integer', maximum: 0 },
      ],
    })
    expect(getExampleFromSchema(schema, { variables: {} })).toBe(1)
    expect(getExampleFromSchema(schema, { variables: { amount: 0 } })).toBe(0)
  })

  it('finds an exclusive integer on the intersection of the parent and selected grids', () => {
    const schema = {
      type: 'integer',
      multipleOf: 67,
      oneOf: [
        { type: 'integer', minimum: 0, multipleOf: 71 },
        { type: 'integer', maximum: 0 },
      ],
    }
    const value = getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))
    expect(value).toBe(4757)
    expect(new Ajv2020().compile(schema)(value)).toBe(true)
  })

  it.each([
    {
      competing: [
        { type: 'number', maximum: 0.1 },
        { type: 'number', minimum: 0.2 },
      ],
      expected: 0.15,
    },
    { competing: [{ type: 'number', multipleOf: 0.5 }], expected: 0.25 },
    {
      competing: [
        { type: 'number', exclusiveMaximum: 0.1 },
        { type: 'number', exclusiveMinimum: 0.1 },
      ],
      expected: 0.1,
    },
  ])('finds a fractional sample between competing numeric constraints ($expected)', ({ competing, expected }) => {
    const schema = {
      oneOf: [{ type: 'number', minimum: 0, maximum: 1 }, ...competing],
    }
    const value = getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))
    expect(value).toBe(expected)
    expect(new Ajv2020().compile(schema)(value)).toBe(true)
  })

  it.each([
    {
      minItems: 2,
      maxItems: 2,
      expected: [
        { id: 1, active: true },
        { id: 1, active: true },
      ],
    },
    { minItems: 0, maxItems: 1, expected: [{ id: 1, active: true }] },
  ])('applies bounds after merging untyped allOf items: $minItems/$maxItems', ({ minItems, maxItems, expected }) => {
    // Runtime schemas can omit type even though the strict model requires it.
    const schema = {
      type: 'array',
      minItems,
      maxItems,
      items: { allOf: [{ properties: { id: { type: 'number' } } }, { properties: { active: { type: 'boolean' } } }] },
    } as unknown as SchemaObject
    expect(getExampleFromSchema(schema)).toStrictEqual(expected)
  })

  it.each([
    { name: 'numeric items', schema: { items: { type: 'number' }, minItems: 2, maxItems: 2 }, expected: [1, 1] },
    { name: 'zero maximum', schema: { items: { type: 'number' }, maxItems: 0 }, expected: [] },
    {
      name: 'object items',
      schema: { items: { type: 'object', properties: { id: { type: 'number' } } }, minItems: 2 },
      expected: [{ id: 1 }, { id: 1 }],
    },
    {
      name: 'nested arrays',
      schema: { items: { type: 'array', items: { type: 'number' }, minItems: 2 }, minItems: 2 },
      expected: [
        [1, 1],
        [1, 1],
      ],
    },
    {
      name: 'oneOf items',
      schema: {
        items: coerceValue(SchemaObjectSchema, { oneOf: [{ type: 'number' }, { type: 'string' }] }),
        minItems: 2,
      },
      expected: [1, 1],
    },
    {
      name: 'anyOf items',
      schema: {
        items: coerceValue(SchemaObjectSchema, { anyOf: [{ type: 'number' }, { type: 'string' }] }),
        minItems: 2,
      },
      expected: [1, 1],
    },
    {
      name: 'object allOf items',
      schema: {
        items: coerceValue(SchemaObjectSchema, {
          allOf: [
            { type: 'object', properties: { id: { type: 'number' } } },
            { type: 'object', properties: { active: { type: 'boolean' } } },
          ],
        }),
        minItems: 2,
      },
      expected: [
        { id: 1, active: true },
        { id: 1, active: true },
      ],
    },
    {
      name: 'scalar allOf items',
      schema: {
        items: coerceValue(SchemaObjectSchema, { allOf: [{ type: 'number' }, { type: 'number' }] }),
        maxItems: 1,
      },
      expected: [1],
    },
    {
      name: 'shortened tuple',
      schema: { prefixItems: [{ type: 'number' }, { type: 'string' }], maxItems: 1 },
      expected: [1],
    },
    {
      name: 'tuple with typed tail',
      schema: { prefixItems: [{ type: 'string' }], items: { type: 'number' }, minItems: 3 },
      expected: ['', 1, 1],
    },
    { name: 'empty prefixes', schema: { prefixItems: [], items: { type: 'number' }, minItems: 2 }, expected: [1, 1] },
    {
      name: 'nested tuple inferred from prefixes',
      schema: { items: coerceValue(SchemaObjectSchema, { prefixItems: [{ type: 'number' }] }), minItems: 2 },
      expected: [[1], [1]],
    },
    {
      name: 'reference to an empty item schema',
      schema: { items: { $ref: '#/$defs/Any', '$ref-value': {} }, minItems: 2 },
      expected: [null, null],
    },
    {
      name: 'untyped const items',
      schema: { items: coerceValue(SchemaObjectSchema, { const: 'fixed' }), minItems: 2 },
      expected: ['fixed', 'fixed'],
    },
    {
      name: 'stricter outer maximum',
      schema: { items: { type: 'number' }, maxItems: 0, anyOf: [{ type: 'array', maxItems: 1 }] },
      expected: [],
    },
    {
      name: 'stricter outer minimum',
      schema: { items: { type: 'number' }, minItems: 3, oneOf: [{ type: 'array', minItems: 1 }] },
      expected: [1, 1, 1],
    },
    { name: 'omitted items', schema: { minItems: 2 }, expected: [null, null] },
    {
      name: 'annotation-only items',
      schema: { items: { description: 'Any', title: 'Any value' } as SchemaObject, minItems: 2 },
      expected: [null, null],
    },
    {
      name: 'empty item schema',
      schema: { items: {} as SchemaObject, minItems: 2 },
      expected: [null, null],
    },
    { name: 'unique items', schema: { items: { type: 'number' }, minItems: 2, uniqueItems: true }, expected: [1, 2] },
    { name: 'explicit example', schema: { items: { type: 'number' }, maxItems: 0, example: [4, 5] }, expected: [4, 5] },
  ] satisfies { name: string; schema: Omit<Extract<SchemaObject, { type: 'array' }>, 'type'>; expected: unknown[] }[])(
    'applies array length bounds for $name',
    ({ schema, expected }) => {
      expect(getExampleFromSchema({ type: 'array', ...schema })).toStrictEqual(expected)
    },
  )

  const colors = { type: 'string', enum: ['red', 'blue'] } satisfies SchemaObject
  const uniqueArray = { type: 'array', minItems: 2, uniqueItems: true } satisfies SchemaObject
  const ajv = new Ajv2020({ strict: false })

  it.each([
    { name: 'string enum', items: colors, expected: ['red', 'blue'] },
    { name: 'untyped enum', items: { enum: colors.enum }, expected: ['red', 'blue'] },
    {
      name: 'intersected item enum',
      items: { allOf: [{ enum: ['a', 'blue', 'green'] }, { type: 'string', minLength: 4 }] },
      expected: ['blue', 'green'],
    },
    {
      name: 'referenced enum',
      items: { $ref: '#/$defs/Color', '$ref-value': colors },
      $defs: { Color: colors },
      expected: ['red', 'blue'],
    },
    { name: 'booleans', items: { type: 'boolean' }, expected: [true, false] },
    { name: 'strings without a default', items: { type: 'string' }, expected: ['string', 'a'] },
    { name: 'strings with an empty default', items: { type: 'string', default: '' }, expected: ['', 'string'] },
    {
      name: 'integers with only an upper bound',
      items: { type: 'integer', maximum: 10 },
      minItems: 4,
      expected: [1, 2, 3, 4],
    },
    {
      name: 'numbers in a narrow closed interval',
      items: { type: 'number', minimum: 0, maximum: 1 },
      minItems: 5,
      expected: [0, 0.25, 0.5, 0.75, 1],
    },
    {
      name: 'numbers in a narrow open interval',
      items: { type: 'number', exclusiveMinimum: 0.1, exclusiveMaximum: 0.2 },
      minItems: 3,
      expected: [0.15, 0.175, 0.125],
    },
    { name: 'tuple tail', items: colors, prefixItems: [{ const: 'red' }], expected: ['red', 'blue'] },
    {
      name: 'enum with extra entries',
      items: { ...colors, enum: ['red', 'blue', 'green'] },
      maxItems: 2,
      expected: ['red', 'blue'],
    },
    {
      name: 'enum filtered by another assertion',
      items: { ...colors, minLength: 4, enum: ['red', 'blue', 'green'] },
      expected: ['blue', 'green'],
    },
    {
      name: 'valid enum members after many excluded members',
      items: { ...colors, maxLength: 1, enum: [...Array.from({ length: 128 }, (_, index) => `n${index}`), 'x', 'y'] },
      expected: ['x', 'y'],
    },
  ])('generates valid unique arrays for $name', ({ name: _name, expected, ...constraints }) => {
    const schema = { ...uniqueArray, ...constraints }
    const value = getExampleFromSchema(schema as SchemaObject)
    const validate = ajv.compile(schema)
    expect(value).toStrictEqual(expected)
    expect({ valid: validate(value), errors: validate.errors }).toStrictEqual({ valid: true, errors: null })
  })

  it('fills a unique array with every integer in its allowed interval', () => {
    const schema = {
      ...uniqueArray,
      minItems: 7,
      items: { type: 'integer', minimum: 100, maximum: 106 },
    } satisfies SchemaObject
    const value = getExampleFromSchema(schema)
    const validate = ajv.compile(schema)
    expect(value).toStrictEqual([100, 101, 102, 103, 104, 105, 106])
    expect({ valid: validate(value), errors: validate.errors }).toStrictEqual({ valid: true, errors: null })
  })

  it.each([
    { name: 'omitted', items: undefined, expected: [] },
    { name: 'true', items: true, expected: [] },
    { name: 'empty', items: {}, expected: [] },
    { name: 'annotation-only', items: { description: 'Any item' }, expected: [] },
    { name: 'untyped with a default', items: { default: 'a' }, expected: ['a'] },
  ])('skips fillers when items are $name', ({ items, expected }) => {
    const schema = { ...uniqueArray, minItems: 3, ...(items === undefined ? {} : { items }) } as SchemaObject
    expect(getExampleFromSchema(schema)).toStrictEqual(expected)
  })

  it.each([
    { exclusive: true, expected: [1, 2, 3, 4] },
    { exclusive: false, expected: [0, 1, 2, 3, 4, 5] },
  ])('honors unupgraded OpenAPI 3.0 boolean exclusives set to $exclusive', ({ exclusive, expected }) => {
    const schema = {
      ...uniqueArray,
      minItems: 6,
      items: { type: 'integer', minimum: 0, maximum: 5, exclusiveMinimum: exclusive, exclusiveMaximum: exclusive },
    } as unknown as SchemaObject
    expect(getExampleFromSchema(schema, { openapiVersion: '3.0.4' })).toStrictEqual(expected)
  })

  it('returns the available values when a unique enum cannot reach minItems', () => {
    expect(getExampleFromSchema({ ...uniqueArray, minItems: 3, items: colors })).toStrictEqual(['red', 'blue'])
  })

  it('preserves an authored item example in a unique array', () => {
    expect(getExampleFromSchema({ ...uniqueArray, items: { ...colors, example: 'blue' } })).toStrictEqual(['blue'])
  })

  it('keeps outer bounds when selecting a tuple inferred from prefixes', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      maxItems: 0,
      anyOf: [{ prefixItems: [{ type: 'number' }], maxItems: 1 }],
    })
    expect(getExampleFromSchema(schema)).toStrictEqual([])
  })

  it('uses contains as the padding sample when items are unrestricted', () => {
    const schema = {
      type: 'array',
      contains: { type: 'string', const: 'match' },
      minItems: 2,
    } as unknown as SchemaObject
    expect(getExampleFromSchema(schema)).toStrictEqual(['match', 'match'])
  })

  it.each(['oneOf', 'anyOf'] as const)('stops recursive array items selected through %s', (keyword) => {
    const tree: SchemaObject = { type: 'array' }
    tree.items = {
      [keyword]: [{ $ref: '#/$defs/Tree', '$ref-value': tree }, { type: 'string' }],
    } as unknown as SchemaObject
    expect(getExampleFromSchema(tree)).toStrictEqual([])
    expect(getExampleFromSchema(tree)).toStrictEqual([])
  })

  it('keeps outer bounds when selecting an array inside items', () => {
    const schema: SchemaObject = {
      type: 'array',
      items: {
        type: 'array',
        items: { type: 'number' },
        maxItems: 0,
        anyOf: [{ type: 'array', items: { type: 'number' }, maxItems: 1 }],
      },
    }
    expect(getExampleFromSchema(schema)).toStrictEqual([[]])
  })

  it('ignores object properties when selecting a nested array branch', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: {
        type: 'array',
        properties: { ignored: { type: 'number' } },
        maxItems: 0,
        anyOf: [{ type: 'array', items: { type: 'number' }, maxItems: 1 }],
      },
    })
    expect(getExampleFromSchema(schema)).toStrictEqual([[]])
  })

  it('keeps outer uniqueness when selecting an array branch', () => {
    const schema: SchemaObject = {
      type: 'array',
      items: { type: 'number' },
      minItems: 2,
      uniqueItems: true,
      anyOf: [{ type: 'array', uniqueItems: false }],
    }
    expect(getExampleFromSchema(schema)).toStrictEqual([1, 2])
  })

  it('retains the tuple prefix when tail items are omitted in write mode', () => {
    const schema: SchemaObject = {
      type: 'array',
      prefixItems: [{ type: 'number' }],
      items: { type: 'number', readOnly: true },
      minItems: 2,
    }
    expect(getExampleFromSchema(schema, { mode: 'write' })).toStrictEqual([1])
  })

  it('keeps the prefix when the runtime schema forbids additional items', () => {
    // The runtime accepts boolean items even though the strict OpenAPI type does not model them.
    const schema = {
      type: 'array',
      prefixItems: [{ type: 'number' }],
      items: false,
      minItems: 2,
    } as unknown as SchemaObject
    expect(getExampleFromSchema(schema)).toStrictEqual([1])
  })

  it('pads items referencing a runtime boolean true schema', () => {
    const items = { $ref: '#/$defs/Any', '$ref-value': true } as unknown as Extract<
      SchemaObject,
      { type: 'array' }
    >['items']
    expect(getExampleFromSchema({ type: 'array', items, minItems: 2 })).toStrictEqual([null, null])
  })

  it('limits padding for nested arrays with very large minima', () => {
    const inner: SchemaObject = { type: 'array', items: { type: 'number' }, minItems: 1_000_000 }
    const value = getExampleFromSchema({ type: 'array', items: inner, minItems: 1_000_000 })
    expect(value).toStrictEqual([Array.from({ length: 999 }, () => 1)])
  })

  it('pads generated XML items without changing their wrapper', () => {
    const schema: SchemaObject = {
      type: 'array',
      items: { type: 'number', xml: { name: 'coordinate' } },
      minItems: 2,
      xml: { wrapped: true },
    }
    expect(getExampleFromSchema(schema, { xml: true })).toStrictEqual([{ coordinate: 1 }, { coordinate: 1 }])
  })

  it.each([{ type: ['string', 'null'], format: 'binary' }, {}, { allOf: [{ type: 'string' }, { format: 'binary' }] }])(
    'retains file placeholders for multipart schema %j',
    (definition) => {
      const schema = coerceValue(SchemaObjectSchema, { ...definition, example: '@payload.bin' })
      const result = getExampleFromSchema(schema, { binaryAsFile: true })
      expect(result).toBeInstanceOf(File)
      expect((result as File).name).toBe('payload.bin')
      expect(getExampleFromSchema(schema)).toBe('@payload.bin')
    },
  )

  it('refreshes generated dates and times in reused nested schemas', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: {
        values: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              date: { type: 'string', format: 'date' },
              timestamp: { type: 'string', format: 'date-time' },
              time: { type: 'string', format: 'time' },
            },
          },
        },
      },
    })
    vi.useFakeTimers()
    try {
      for (const iso of ['2026-11-03T23:59:59.000Z', '2026-11-04T00:00:01.000Z']) {
        vi.setSystemTime(new Date(iso))
        expect(getExampleFromSchema(schema)).toStrictEqual({
          values: [{ date: iso.split('T')[0], timestamp: iso, time: iso.split('T')[1] }],
        })
      }
    } finally {
      vi.useRealTimers()
    }
  })

  it('retains file metadata when allOf combines binary contributions', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      allOf: [
        { type: 'string', format: 'binary', example: '@first.bin' },
        { type: 'string', format: 'binary', example: '@second.bin' },
      ],
    })
    const file = getExampleFromSchema(schema, { binaryAsFile: true }) as File
    expect(file).toBeInstanceOf(File)
    expect(file.name).toBe('second.bin')
    expect(getExampleFromSchema(schema)).toBe('@second.bin')
  })

  it('keeps file generation separate from cached JSON examples', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: { upload: { type: 'array', items: { type: 'string', format: 'binary', example: '@payload.bin' } } },
    })
    expect(getExampleFromSchema(schema)).toStrictEqual({ upload: ['@payload.bin'] })
    const example = getExampleFromSchema(schema, { binaryAsFile: true })
    expect(
      (example as { upload: File[] }).upload.map((file) => ({
        name: file.name,
        size: file.size,
        isFile: file instanceof File,
      })),
    ).toStrictEqual([{ name: 'payload.bin', size: 0, isFile: true }])
    const file = (example as { upload: File[] }).upload[0]!
    expect(file.name).toBe('payload.bin')
    expect(file.size).toBe(0)
    expect(getExampleFromSchema(schema)).toStrictEqual({ upload: ['@payload.bin'] })
  })

  it('retains the selected binary or text composition branch for file generation', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: {
        upload: {
          oneOf: [
            { type: 'string', example: '@text' },
            { type: 'string', format: 'binary', example: '@payload.bin' },
          ],
        },
      },
    })
    expect(
      getExampleFromSchema(schema, { binaryAsFile: true, compositionSelection: { 'upload.oneOf': 0 } }),
    ).toStrictEqual({ upload: '@text' })
    const example = getExampleFromSchema(schema, {
      binaryAsFile: true,
      compositionSelection: { 'upload.oneOf': 1 },
    }) as { upload: File }
    expect(example.upload).toBeInstanceOf(File)
    expect(example.upload.name).toBe('payload.bin')
  })

  it.each(['oneOf', 'anyOf'] as const)(
    'ignores type-inapplicable root keywords for selected %s branches without changing the source',
    (composition) => {
      const schema = coerceValue(SchemaObjectSchema, {
        properties: { objectOnly: { const: 'unused' } },
        items: { type: 'string', const: 'arrayOnly' },
        [composition]: [
          { type: 'string', minLength: 3 },
          { type: 'array', items: { type: 'string', const: 'selected' } },
        ],
      })
      const original = structuredClone(schema)
      expect(getExampleFromSchema(schema, { emptyString: 'text', compositionSelection: { [composition]: 0 } })).toBe(
        'text',
      )
      expect(getExampleFromSchema(schema, { compositionSelection: { [composition]: 1 } })).toStrictEqual(['selected'])
      expect(schema).toStrictEqual(original)
    },
  )

  it.each(['oneOf', 'anyOf'] as const)('selects root %s branches before shared type inference', (composition) => {
    const cases = [
      { type: 'string', [composition]: [{ const: 'first' }, { const: 'second' }] },
      {
        type: 'array',
        [composition]: [{ items: { type: 'string', const: 'first' } }, { items: { type: 'string', const: 'second' } }],
      },
      {
        items: { type: 'string' },
        [composition]: [{ items: { type: 'string', const: 'first' } }, { items: { type: 'string', const: 'second' } }],
      },
      { properties: { shared: { const: true } }, [composition]: [{ type: 'object' }, { type: 'null' }] },
    ]
    const expected = ['second', ['second'], ['second'], null]
    cases.forEach((definition, index) => {
      const schema = coerceValue(SchemaObjectSchema, definition)
      const original = structuredClone(schema)
      expect(getExampleFromSchema(schema, { compositionSelection: { [composition]: 1 } })).toStrictEqual(
        expected[index],
      )
      expect(schema).toStrictEqual(original)
    })
  })

  it.each(['oneOf', 'anyOf'] as const)('does not reuse a selected %s index in a nested union', (composition) => {
    for (const type of ['string', undefined]) {
      const schema = coerceValue(SchemaObjectSchema, {
        ...(type ? { type } : {}),
        [composition]: [{ const: 'outer' }, { [composition]: [{ const: 'inner first' }, { const: 'inner second' }] }],
      })
      expect(getExampleFromSchema(schema, { compositionSelection: { [composition]: 1 } })).toBe('inner first')
    }
  })

  it('consumes a root object selection while preserving selections on child properties', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: { shared: { const: true } },
      oneOf: [
        { properties: { outer: { const: true } } },
        {
          oneOf: [
            { properties: { child: { oneOf: [{ const: 'first' }, { const: 'second' }] } } },
            { properties: { wrong: { const: true } } },
          ],
        },
      ],
    })
    expect(getExampleFromSchema(schema, { compositionSelection: { oneOf: 1, 'child.oneOf': 1 } })).toStrictEqual({
      shared: true,
      child: 'second',
    })
  })

  it.each(['oneOf', 'anyOf'] as const)('uses discriminator fallback in %s examples', (composition) => {
    const variants = ['Cat', 'Dog', 'OtherPet'].map((name) => ({
      $ref: '#/components/schemas/' + name,
      '$ref-value': { type: 'object' as const, properties: { result: { const: name } } },
    }))
    const schema = coerceValue(SchemaObjectSchema, {
      [composition]: variants,
      discriminator: { propertyName: 'petType', defaultMapping: 'OtherPet' },
    })

    expect(getExampleFromSchema(schema)).toStrictEqual({ result: 'OtherPet' })
    expect(getExampleFromSchema({ type: 'array', items: schema })).toStrictEqual([{ result: 'OtherPet' }])
    expect(getExampleFromSchema({ type: 'object', properties: { pet: schema } })).toStrictEqual({
      pet: { result: 'OtherPet' },
    })
    expect(getExampleFromSchema(schema, { compositionSelection: { [composition]: 0 } })).toStrictEqual({
      result: 'Cat',
    })
  })

  it.each([
    { tag: undefined, result: 'OtherPet' },
    { tag: 'unknown', result: 'OtherPet' },
    { tag: '', result: 'OtherPet' },
    { tag: 'toString', result: 'OtherPet' },
    { tag: 'Cat', result: 'Cat' },
    { tag: 'dog', result: 'Dog' },
    { tag: 'Dog', result: 'Dog' },
    { tag: 'alias', result: 'Dog' },
  ])('selects $result for discriminator value $tag', ({ tag, result }) => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: tag === undefined ? {} : { petType: { const: tag } },
      oneOf: ['Cat', 'Dog', 'OtherPet'].map((name) => ({
        $ref: '#/components/schemas/' + name,
        '$ref-value': { type: 'object', properties: { result: { const: name } } },
      })),
      discriminator: {
        propertyName: 'petType',
        mapping: { dog: 'Dog', alias: '#/components/schemas/Dog' },
        defaultMapping: '#/components/schemas/OtherPet',
      },
    })

    expect(getExampleFromSchema(schema)).toStrictEqual(tag === undefined ? { result } : { petType: tag, result })
  })

  it.each(['./other.json', 'https://example.com/other.json', '#/components/schemas/Other~1Pet'])(
    'resolves fallback reference %s',
    (reference) => {
      const schema = coerceValue(SchemaObjectSchema, {
        oneOf: [
          { type: 'object', properties: { result: { const: 'first' } } },
          { $ref: reference, '$ref-value': { type: 'object', properties: { result: { const: 'fallback' } } } },
        ],
        discriminator: { propertyName: 'kind', defaultMapping: reference },
      })
      expect(getExampleFromSchema(schema)).toStrictEqual({ result: 'fallback' })
    },
  )

  it('prefers explicit mappings to implicit schema names', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: { kind: { const: 'Cat' } },
      oneOf: ['Cat', 'Dog', 'Other'].map((name) => ({
        $ref: '#/components/schemas/' + name,
        '$ref-value': { properties: { result: { const: name } } },
      })),
      discriminator: { propertyName: 'kind', mapping: { Cat: 'Dog' }, defaultMapping: 'Other' },
    })
    expect(getExampleFromSchema(schema)).toStrictEqual({ kind: 'Cat', result: 'Dog' })
  })

  it('preserves matching discriminator values with XML property names', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: { kind: { const: 'Cat', xml: { name: 'animalKind' } } },
      oneOf: ['Cat', 'Other'].map((name) => ({
        $ref: '#/components/schemas/' + name,
        '$ref-value': { properties: { result: { const: name } } },
      })),
      discriminator: { propertyName: 'kind', defaultMapping: 'Other' },
    })

    expect(getExampleFromSchema(schema, { xml: true })).toStrictEqual({ animalKind: 'Cat', result: 'Cat' })
  })

  it('uses variable-provided discriminator values for array items', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: {
        type: 'object',
        properties: { kind: { type: 'string', 'x-variable': 'petKind' } },
        oneOf: ['Cat', 'Other'].map((name) => ({
          $ref: '#/components/schemas/' + name,
          '$ref-value': { properties: { result: { const: name } } },
        })),
        discriminator: { propertyName: 'kind', defaultMapping: 'Other' },
      },
    })

    expect(getExampleFromSchema(schema, { variables: { petKind: 'Cat' } })).toStrictEqual([{ result: 'Cat' }])
  })

  describe('discriminator values', () => {
    const pet = {
      type: 'object',
      required: ['petType'],
      properties: { petType: { type: 'string' }, name: { type: 'string', example: 'Rex' } },
    }
    const variant = (
      name: string,
      extra: Record<string, unknown>,
      petType: Record<string, unknown> = {},
    ): Record<string, unknown> => ({
      $ref: '#/components/schemas/' + name,
      '$ref-value': {
        allOf: [
          { $ref: '#/components/schemas/Pet', '$ref-value': pet },
          { type: 'object', properties: { ...extra, ...(Object.keys(petType).length ? { petType } : {}) } },
        ],
      },
    })
    const cat = variant('Cat', { meow: { type: 'boolean' } })
    const dog = variant('Dog', { bark: { type: 'boolean' } })

    it.each([
      {
        name: 'explicit mapping',
        discriminator: {
          propertyName: 'petType',
          mapping: { cat: '#/components/schemas/Cat', dog: '#/components/schemas/Dog' },
        },
        cat: 'cat',
        dog: 'dog',
      },
      {
        name: 'mapping to a schema name',
        discriminator: { propertyName: 'petType', mapping: { kitty: 'Cat' } },
        cat: 'kitty',
        dog: 'Dog',
      },
      { name: 'implicit mapping', discriminator: { propertyName: 'petType' }, cat: 'Cat', dog: 'Dog' },
    ])('fills the selected variant tag with $name', ({ discriminator, cat: catTag, dog: dogTag }) => {
      const schema = coerceValue(SchemaObjectSchema, { oneOf: [cat, dog], discriminator })

      expect(getExampleFromSchema(schema)).toStrictEqual({ petType: catTag, name: 'Rex', meow: true })
      expect(getExampleFromSchema(schema, { compositionSelection: { oneOf: 1 } })).toStrictEqual({
        petType: dogTag,
        name: 'Rex',
        bark: true,
      })
      expect(getExampleFromSchema({ type: 'array', items: schema })).toStrictEqual([
        { petType: catTag, name: 'Rex', meow: true },
      ])
      expect(
        getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'object', properties: { pet: schema } })),
      ).toStrictEqual({ pet: { petType: catTag, name: 'Rex', meow: true } })
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: { petType: { type: 'string' } },
            oneOf: [cat, dog],
            discriminator,
          }),
        ),
      ).toStrictEqual({ petType: catTag, name: 'Rex', meow: true })
    })

    it('keeps a declared discriminator value', () => {
      const schema = coerceValue(SchemaObjectSchema, {
        oneOf: [variant('Cat', {}, { type: 'string', example: 'house-cat' })],
        discriminator: { propertyName: 'petType' },
      })

      expect(getExampleFromSchema(schema)).toStrictEqual({ petType: 'house-cat', name: 'Rex' })
    })

    it('leaves inline variants without a tag', () => {
      const schema = coerceValue(SchemaObjectSchema, {
        oneOf: [{ type: 'object', properties: { petType: { type: 'string' } } }],
        discriminator: { propertyName: 'petType' },
      })

      expect(getExampleFromSchema(schema)).toStrictEqual({ petType: '' })
    })
  })

  it.each(['oneOf', 'anyOf'] as const)('fills generated discriminator placeholders for %s', (composition) => {
    const schema = coerceValue(SchemaObjectSchema, {
      [composition]: [
        {
          $ref: '#/components/schemas/Cat',
          '$ref-value': { type: 'object', properties: { petType: { type: 'string' } } },
        },
      ],
      discriminator: { propertyName: 'petType', mapping: { cat: '#/components/schemas/Cat' } },
    })
    const options = { emptyString: 'string', mode: 'read' as const }

    expect(getExampleFromSchema(schema, options)).toStrictEqual({ petType: 'cat' })
    expect(getExampleFromSchema({ ...schema, type: 'object' }, options)).toStrictEqual({ petType: 'cat' })
    expect(getExampleFromSchema({ type: 'array', items: schema }, options)).toStrictEqual([{ petType: 'cat' }])
  })

  it.each([{ const: '' }, { enum: [''] }, { example: '' }, { examples: [''] }, { default: '' }])(
    'preserves an empty declared discriminator value %j through allOf references',
    (declaration) => {
      const schema = coerceValue(SchemaObjectSchema, {
        oneOf: [
          {
            $ref: '#/components/schemas/Cat',
            '$ref-value': {
              allOf: [
                {
                  $ref: '#/components/schemas/Pet',
                  '$ref-value': { type: 'object', properties: { petType: { type: 'string', ...declaration } } },
                },
              ],
            },
          },
        ],
        discriminator: { propertyName: 'petType', mapping: { cat: '#/components/schemas/Cat' } },
      })
      const options = { emptyString: 'string' }

      expect(getExampleFromSchema(schema, options)).toStrictEqual({ petType: '' })
      expect(getExampleFromSchema({ ...schema, type: 'object' }, options)).toStrictEqual({ petType: '' })
      expect(getExampleFromSchema({ type: 'array', items: schema }, options)).toStrictEqual([{ petType: '' }])
    },
  )

  it.each(['oneOf', 'anyOf'] as const)('preserves the selected %s discriminator declaration', (composition) => {
    const schema = coerceValue(SchemaObjectSchema, {
      oneOf: [
        {
          $ref: '#/components/schemas/Cat',
          '$ref-value': {
            type: 'object',
            properties: {
              petType: { type: 'string', [composition]: [{ const: 'house-cat' }, { const: '' }, { type: 'string' }] },
            },
          },
        },
      ],
      discriminator: { propertyName: 'petType', mapping: { cat: '#/components/schemas/Cat' } },
    })

    expect(getExampleFromSchema(schema)).toStrictEqual({ petType: 'house-cat' })
    expect(getExampleFromSchema(schema, { compositionSelection: { [`petType.${composition}`]: 1 } })).toStrictEqual({
      petType: '',
    })
    expect(
      getExampleFromSchema(schema, { emptyString: 'string', compositionSelection: { [`petType.${composition}`]: 2 } }),
    ).toStrictEqual({ petType: 'cat' })
    expect(
      getExampleFromSchema(
        { type: 'array', items: schema },
        { compositionSelection: { [`items.petType.${composition}`]: 1 } },
      ),
    ).toStrictEqual([{ petType: '' }])
    expect(
      getExampleFromSchema(
        { type: 'object', properties: { pet: schema } },
        { compositionSelection: { [`pet.petType.${composition}`]: 1 } },
      ),
    ).toStrictEqual({ pet: { petType: '' } })
  })

  it.each([
    { property: { readOnly: true }, mode: 'write' as const },
    { property: { writeOnly: true }, mode: 'read' as const },
  ])('keeps discriminator omission in $mode mode', ({ property, mode }) => {
    const schema = coerceValue(SchemaObjectSchema, {
      oneOf: [
        {
          $ref: '#/components/schemas/Cat',
          '$ref-value': {
            allOf: [
              { type: 'object', properties: { petType: { type: 'string', ...property }, name: { const: 'Milo' } } },
            ],
          },
        },
      ],
      discriminator: { propertyName: 'petType', mapping: { cat: '#/components/schemas/Cat' } },
    })

    expect(getExampleFromSchema(schema, { mode })).toStrictEqual({ name: 'Milo' })
    expect(getExampleFromSchema({ ...schema, type: 'object' }, { mode })).toStrictEqual({ name: 'Milo' })
    expect(getExampleFromSchema({ type: 'array', items: schema }, { mode })).toStrictEqual([{ name: 'Milo' }])
    expect(getExampleFromSchema(schema, { mode: mode === 'read' ? 'write' : 'read' })).toStrictEqual({
      petType: 'cat',
      name: 'Milo',
    })
  })

  it('fills required discriminator properties when optional empty properties are omitted', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      oneOf: [
        {
          $ref: '#/components/schemas/Cat',
          '$ref-value': { type: 'object', required: ['petType'], properties: { petType: { type: 'string' } } },
        },
      ],
      discriminator: { propertyName: 'petType', mapping: { cat: '#/components/schemas/Cat' } },
    })

    expect(getExampleFromSchema(schema, { omitEmptyAndOptionalProperties: true })).toStrictEqual({ petType: 'cat' })
  })

  it('does not infer discriminator mappings from inline schema titles', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: { kind: { const: 'Cat' } },
      oneOf: [
        { title: 'Cat', properties: { result: { const: 'Cat' } } },
        { $ref: '#/components/schemas/Other', '$ref-value': { properties: { result: { const: 'Other' } } } },
      ],
      discriminator: { propertyName: 'kind', defaultMapping: 'Other' },
    })
    expect(getExampleFromSchema(schema)).toStrictEqual({ kind: 'Cat', result: 'Other' })
  })

  it.each([undefined, 'Missing'])('retains ordinary selection with fallback %s', (defaultMapping) => {
    const schema = coerceValue(SchemaObjectSchema, {
      oneOf: [{ properties: { result: { const: 'first' } } }],
      discriminator: { propertyName: 'kind', defaultMapping },
    })
    expect(getExampleFromSchema(schema)).toStrictEqual({ result: 'first' })
  })

  it('preserves explicit payload examples over discriminator generation', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      example: { petType: 'unknown', custom: true },
      oneOf: [{ type: 'object' }],
      discriminator: { propertyName: 'petType', defaultMapping: 'OtherPet' },
    })
    expect(getExampleFromSchema(schema)).toStrictEqual({ petType: 'unknown', custom: true })
  })

  it('sets example values', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          example: 10,
        }),
      ),
    ).toBe(10)
  })

  it('uses first example, if multiple are configured', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          examples: [10],
        }),
      ),
    ).toBe(10)
  })

  it('takes the first enum as example', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          enum: ['available', 'pending', 'sold'],
        }),
      ),
    ).toBe('available')
  })

  it('uses empty quotes as a fallback for strings', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'string',
        }),
      ),
    ).toBe('')
  })

  it('only includes required attributes and attributes with example values', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'object',
          required: ['first_name', 'last_name'],
          properties: {
            first_name: {
              type: 'string',
            },
            last_name: {
              type: 'string',
              required: true,
            },
            position: {
              type: 'string',
              examples: ['Developer'],
            },
            description: {
              type: 'string',
              example: 'A developer',
            },
            age: {
              type: 'number',
            },
          },
        }),
        {
          omitEmptyAndOptionalProperties: true,
        },
      ),
    ).toStrictEqual({
      first_name: '',
      last_name: '',
      position: 'Developer',
      description: 'A developer',
    })
  })

  it('includes every available attributes', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'object',
          required: ['first_name'],
          properties: {
            first_name: {
              type: 'string',
            },
            last_name: {
              type: 'string',
              required: true,
            },
            position: {
              type: 'string',
              examples: ['Developer'],
            },
            description: {
              type: 'string',
              example: 'A developer',
            },
            age: {
              type: 'number',
            },
          },
        }),
        {
          omitEmptyAndOptionalProperties: false,
        },
      ),
    ).toStrictEqual({
      first_name: '',
      last_name: '',
      position: 'Developer',
      description: 'A developer',
      age: 1,
    })
  })

  it('uses example value for first type in non-null union types', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: ['string', 'number'],
        }),
      ),
    ).toBe('')
  })

  it('uses null for nullable union types', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: ['string', 'null'],
        }),
      ),
    ).toBeNull()
  })

  it('sets example values', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          example: 10,
        }),
      ),
    ).toBe(10)
  })

  it('goes through properties recursively with objects', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            category: {
              type: 'object',
              properties: {
                id: {
                  example: 1,
                },
                name: {
                  example: 'Dogs',
                },
                attributes: {
                  type: 'object',
                  properties: {
                    size: {
                      enum: ['small', 'medium', 'large'],
                    },
                  },
                },
              },
            },
          },
        }),
      ),
    ).toMatchObject({
      category: {
        id: 1,
        name: 'Dogs',
        attributes: {
          size: 'small',
        },
      },
    })
  })

  it('goes through properties recursively with arrays', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            tags: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: {
                    example: 1,
                  },
                },
              },
            },
          },
        }),
      ),
    ).toMatchObject({
      tags: [
        {
          id: 1,
        },
      ],
    })
  })

  it('uses empty [] as a fallback for arrays', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            title: {
              type: 'array',
            },
          },
        }),
      ),
    ).toMatchObject({
      title: [],
    })
  })

  it('uses given fallback for strings', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'string',
        }),
        {
          emptyString: '…',
        },
      ),
    ).toBe('…')
  })

  it('applies string length bounds to nested and union examples', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: {
        plain: { type: 'string', minLength: 1 },
        union: { type: ['string', 'number'], minLength: 2 },
      },
    })
    expect(getExampleFromSchema(schema)).toStrictEqual({ plain: 'a', union: 'aa' })
  })

  it.each([
    { minLength: 1, maxLength: 1, emptyString: '😀z', expected: '😀' },
    { minLength: 2, maxLength: 2, emptyString: '😀', expected: '😀a' },
    { minLength: 0, maxLength: 0, emptyString: 'string', expected: '' },
    { minLength: 1, maxLength: 8, emptyString: 'string', expected: 'string' },
  ])(
    'fits a plain string fallback to $minLength–$maxLength characters',
    ({ minLength, maxLength, emptyString, expected }) => {
      expect(getExampleFromSchema({ type: 'string', minLength, maxLength }, { emptyString })).toBe(expected)
    },
  )

  it('bounds generated padding for excessively large minimum lengths', () => {
    const result = getExampleFromSchema({ type: 'string', minLength: 1_000_000_000 })
    assert(typeof result === 'string')
    expect(result.length).toBe(4_096)
  })

  it.each(['email', 'idn-email'])('generates a usable short %s example', (format) => {
    const result = getExampleFromSchema({ type: 'string', format, maxLength: 10 })
    assert(typeof result === 'string')
    expect(result).toMatch(/^[a-z]+@[a-z]+\.[a-z]+$/)
    expect(result.length).toBeLessThanOrEqual(10)
  })

  it('generates a longer email within the address and DNS label limits', () => {
    const result = getExampleFromSchema({ type: 'string', format: 'email', minLength: 200, maxLength: 200 })
    assert(typeof result === 'string')
    expect(result.length).toBe(200)
    expect(result).toMatch(/^[a-z]{1,64}@[a-z]{1,63}(?:\.[a-z]{1,63})+$/)
  })

  it.each([
    [3, 'a@b'],
    [5, 'a@b.c'],
    [2, 'hello@example.com'],
  ])('keeps email syntax with a maximum length of %i', (maxLength, expected) => {
    expect(getExampleFromSchema({ type: 'string', format: 'email', maxLength })).toBe(expected)
  })

  it.each([
    ['hostname', 6, /^[a-z]{6}$/],
    ['uri', 8, /^[a-z]:[a-z]{6}$/],
    ['json-pointer', 3, /^\/[a-z]{2}$/],
    ['duration', 4, /^P01D$/],
    ['time', 9, /^\d{2}:\d{2}:\d{2}Z$/],
    ['date-time', 20, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/],
  ] as const)('fits %s to %i characters with its format intact', (format, length, pattern) => {
    expect(getExampleFromSchema({ type: 'string', format, minLength: length, maxLength: length })).toEqual(
      expect.stringMatching(pattern),
    )
  })

  it('adds fractional-second precision when a timestamp needs a longer example', () => {
    expect(getExampleFromSchema({ type: 'string', format: 'date-time', minLength: 27, maxLength: 27 })).toEqual(
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}000Z$/),
    )
  })

  it.each([
    ['ipv4', 7, 4],
    ['ipv6', 4, 6],
    ['ipv6', 20, 6],
    ['ipv6', 45, 6],
  ] as const)('generates a valid %s address of %i characters', (format, length, version) => {
    const result = getExampleFromSchema({ type: 'string', format, minLength: length, maxLength: length })
    assert(typeof result === 'string')
    expect(result.length).toBe(length)
    expect(isIP(result)).toBe(version)
  })

  it('keeps preserved placeholders distinct from fitted fallbacks in the example cache', () => {
    const schema: SchemaObject = { type: 'string', maxLength: 2 }
    const options = { emptyString: '{id}' }

    expect(getExampleFromSchema(schema, options)).toBe('{i')
    expect(getExampleFromSchema(schema, { ...options, preserveStringFallback: true })).toBe('{id}')
  })

  it.each(['oneOf', 'anyOf'] as const)('intersects the parent and selected %s length bounds', (keyword) => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'string',
      minLength: 4,
      maxLength: 4,
      [keyword]: [{ type: 'string', minLength: 2, maxLength: 8 }],
    })
    expect(getExampleFromSchema(schema)).toBe('aaaa')
    expect(getExampleFromSchema(schema, { emptyString: 'string' })).toBe('stri')
    expect(getExampleFromSchema({ type: 'array', items: schema })).toStrictEqual(['aaaa'])
    expect(getExampleFromSchema({ type: 'array', items: schema }, { emptyString: 'string' })).toStrictEqual(['stri'])
  })

  it.each([
    ['email format', { format: 'email', oneOf: [{ maxLength: 10 }] }, 'a@b.co'],
    ['Base64 encoding', { contentEncoding: 'base64', oneOf: [{ minLength: 5, maxLength: 8 }] }, 'c2NhbGFy'],
  ] as const)(
    'inherits the enclosing %s for an array item variant that supplies only bounds',
    (_name, item, expected) => {
      const schema = coerceValue(SchemaObjectSchema, { type: 'array', items: { type: 'string', ...item } })
      expect(getExampleFromSchema(schema)).toStrictEqual([expected])
    },
  )

  it('uses a valid object ID when the minimum length requires a nonempty example', () => {
    expect(getExampleFromSchema({ type: 'string', format: 'object-id', minLength: 1, maxLength: 24 })).toEqual(
      expect.stringMatching(/^[a-f0-9]{24}$/),
    )
  })

  it('keeps the authored default of an untyped array item variant', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: { type: 'string', minLength: 3, oneOf: [{ default: 42 }] },
    })
    expect(getExampleFromSchema(schema)).toStrictEqual([42])
  })

  it('returns emails as an example value', () => {
    const result = getExampleFromSchema(
      coerceValue(SchemaObjectSchema, {
        type: 'string',
        format: 'email',
      }),
      {
        emptyString: '…',
      },
    )

    expect(result).toBe('hello@example.com')
  })

  it.each(['date', 'date-time', 'time'] as const)('generates a parseable UTC %s example', (format) => {
    const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'string', format }))
    assert(typeof result === 'string')
    // Round-tripping catches invalid calendar dates that Date would otherwise normalize.
    const timestamp = { date: `${result}T00:00:00.000Z`, 'date-time': result, time: `2000-01-01T${result}` }[format]
    expect(new Date(timestamp).toISOString()).toBe(timestamp)
  })

  it.each([
    ['ipv4', 4],
    ['ipv6', 6],
  ] as const)('generates a parseable %s address', (format, version) => {
    const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'string', format }))
    assert(typeof result === 'string')
    expect(isIP(result)).toBe(version)
  })

  it.each([
    ['uri', 'https://example.com/'],
    ['iri', 'https://example.com/entity/123'],
    ['uri-reference', 'https://example.com/folder'],
    ['iri-reference', 'https://example.com/entity/1'],
    ['uri-template', 'https://example.com/123'],
  ])('generates a usable %s example', (format, expected) => {
    const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'string', format }))
    assert(typeof result === 'string')
    // Exercise the simple template by expanding its parameter before parsing the URL.
    const expanded = format === 'uri-template' ? result.replace('{id}', '123') : result
    const base = format.endsWith('-reference') ? 'https://example.com/base/' : undefined
    expect(new URL(expanded, base).href).toBe(expected)
  })

  it('generates a usable regular expression', () => {
    const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'string', format: 'regex' }))
    assert(typeof result === 'string')
    const expression = new RegExp(result)
    expect(expression.test('a')).toBe(true)
    expect(expression.test('1')).toBe(false)
  })

  // These checks cover the simple examples we emit, not every form allowed by the standards.
  // ASCII examples are also valid for the internationalized email and hostname formats.
  it.each([
    ['email', /^[a-z]+@[a-z]+\.[a-z]+$/],
    ['idn-email', /^[a-z]+(?:\.[a-z]+)*@[a-z]+\.[a-z]+$/],
    ['hostname', /^[a-z]+(?:\.[a-z]+)+$/],
    ['idn-hostname', /^[a-z]+(?:\.[a-z]+)+$/],
    ['duration', /^P[1-9]\d*D$/],
    ['json-pointer', /^(?:\/(?:[^~/]|~[01])*)+$/],
    ['relative-json-pointer', /^(?:0|[1-9]\d*)(?:\/(?:[^~/]|~[01])*)+$/],
    ['uuid', /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/],
  ] as const)('generates a syntactically valid %s example', (format, pattern) => {
    const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'string', format }))
    expect(result).toEqual(expect.stringMatching(pattern))
  })

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('generates a version %i UUID with the RFC variant', (version) => {
    for (const emptyString of [undefined, '', '…']) {
      const result = getExampleFromSchema(
        coerceValue(SchemaObjectSchema, { type: 'string', format: `uuid${version}` }),
        { emptyString },
      )
      expect(result).toEqual(
        expect.stringMatching(
          new RegExp(`^[0-9a-f]{8}-[0-9a-f]{4}-${version}[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`),
        ),
      )
    }
  })

  it.each([
    ['duration', 'P1D'],
    ['email', 'hello@example.com'],
    ['idn-email', 'jane.doe@example.com'],
    ['hostname', 'example.com'],
    ['idn-hostname', 'example.com'],
    ['ipv4', '192.0.2.1'],
    ['ipv6', '2001:db8::1'],
    ['uri', 'https://example.com'],
    ['iri', 'https://example.com/entity/123'],
    ['uri-reference', '../folder'],
    ['iri-reference', '/entity/1'],
    ['uri-template', 'https://example.com/{id}'],
    ['json-pointer', '/nested/objects'],
    ['relative-json-pointer', '1/nested/objects'],
    ['regex', '[a-z]'],
    ['uuid', '123e4567-e89b-12d3-a456-426614174000'],
  ])('generates a formatted %s example regardless of the plain string fallback', (format, expected) => {
    for (const emptyString of [undefined, '', '…']) {
      expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'string', format }), { emptyString })).toBe(
        expected,
      )
    }
  })

  it.each(['base64', 'base64url'])('prioritizes %s encoding over generated format placeholders', (contentEncoding) => {
    for (const format of ['password', 'object-id', 'email', 'date-time']) {
      for (const emptyString of [undefined, '', 'string']) {
        expect(
          getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'string', format, contentEncoding }), {
            emptyString,
          }),
        ).toBe('c2NhbGFy')
      }
    }
  })

  it.each([
    [{ format: 'byte' }, 4, 'AAAA'],
    [{ contentEncoding: 'base64' }, 4, 'AAAA'],
    [{ contentEncoding: 'base64url' }, 7, 'AAAA'],
  ] as const)('fits an encoded string %j to %i characters', (encoding, maxLength, expected) => {
    const schema = coerceValue(SchemaObjectSchema, { type: 'string', ...encoding, maxLength })
    expect(getExampleFromSchema(schema)).toBe(expected)
  })

  it.each([
    [9, 12, 'AAAAAAAAAAAA'],
    [5, 5, 'c2NhbGFy'],
  ])('preserves base64 encoding with bounds %i–%i', (minLength, maxLength, expected) => {
    expect(getExampleFromSchema({ type: 'string', contentEncoding: 'base64', minLength, maxLength })).toBe(expected)
  })

  describe('base64 strings', () => {
    const decodesStrictly = (value: unknown, alphabet: 'base64' | 'base64url'): boolean => {
      if (typeof value !== 'string' || value.length % 4 !== 0) {
        return false
      }
      const pattern = alphabet === 'base64' ? /^[A-Za-z0-9+/]*={0,2}$/ : /^[A-Za-z0-9_-]*={0,2}$/
      return (
        pattern.test(value) &&
        Buffer.from(value, alphabet).toString(alphabet).replace(/=+$/, '') === value.replace(/=+$/, '')
      )
    }

    it.each([
      { type: 'string', format: 'byte' },
      { type: 'string', contentEncoding: 'base64' },
      { type: 'string', contentEncoding: 'base64url' },
      { type: 'string', contentEncoding: 'BASE64' },
      { type: 'string', contentMediaType: 'image/png', contentEncoding: 'base64' },
      { type: 'string', format: 'custom-format', contentEncoding: 'base64' },
    ])('generates base64 that decodes under both alphabets for %j', (definition) => {
      for (const emptyString of [undefined, '', 'string']) {
        const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, definition), { emptyString })
        expect(result).toBe('c2NhbGFy')
        expect(decodesStrictly(result, 'base64')).toBe(true)
        expect(decodesStrictly(result, 'base64url')).toBe(true)
        expect(Buffer.from(result as string, 'base64').toString('utf8')).toBe('scalar')
      }
    })

    it('generates base64 for encoded properties in a response object', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              legacy: { type: 'string', format: 'byte' },
              encoded: { type: 'string', contentEncoding: 'base64' },
              name: { type: 'string' },
            },
          }),
          { emptyString: 'string', mode: 'read' },
        ),
      ).toEqual({ legacy: 'c2NhbGFy', encoded: 'c2NhbGFy', name: 'string' })
    })

    it.each(['examples', 'example', 'default', 'const', 'enum'] as const)(
      'preserves authored base64 values from %s',
      (keyword) => {
        const value = 'aGVsbG8='
        for (const encoding of [{ format: 'byte' }, { contentEncoding: 'base64' }]) {
          expect(
            getExampleFromSchema(
              coerceValue(SchemaObjectSchema, {
                type: 'string',
                ...encoding,
                [keyword]: keyword === 'examples' || keyword === 'enum' ? [value] : value,
              }),
              { emptyString: 'string' },
            ),
          ).toBe(value)
        }
      },
    )

    it.each([
      { type: 'string', format: 'binary' },
      { type: 'string', format: 'binary', contentEncoding: 'base64' },
    ])('keeps the file placeholder for binary schema %j', (definition) => {
      expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, definition), { emptyString: 'string' })).toBe(
        '@filename',
      )
    })

    it.each(['quoted-printable', '7bit', 'base32'])('does not apply base64 to %s content', (contentEncoding) => {
      expect(
        getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'string', contentEncoding }), {
          emptyString: 'string',
        }),
      ).toBe('string')
    })
  })

  it('generates a UTC time including its timezone', () => {
    const result = getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'string', format: 'time' }))
    expect(result).toEqual(expect.stringMatching(/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d\.\d{3}Z$/))
  })

  it.each([
    ['password', '', 'super-secret'],
    ['binary', '@filename', '@filename'],
    ['object-id', '', '6592008029c8c3e4dc76256c'],
    ['custom-format', '', '…'],
    ['uuid9', '', '…'],
    ['toString', '', '…'],
    ['__proto__', '', '…'],
    ['', '', '…'],
  ])('preserves fallback behavior for %s', (format, empty, populated) => {
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'string', format }))).toBe(empty)
    expect(
      getExampleFromSchema(coerceValue(SchemaObjectSchema, { type: 'string', format }), { emptyString: '…' }),
    ).toBe(populated)
  })

  it.each(['examples', 'example', 'default', 'const', 'enum'] as const)(
    'preserves authored formatted values from %s',
    (keyword) => {
      const value = 'author@example.org'
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'string',
            format: 'email',
            maxLength: 10,
            [keyword]: keyword === 'examples' || keyword === 'enum' ? [value] : value,
          }),
        ),
      ).toBe(value)
    },
  )

  it('uses variables as an example value', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          'type': 'string',
          'x-variable': 'id',
        }),
        {
          variables: {
            id: 'foobar',
          },
        },
      ),
    ).toBe('foobar')
  })

  it('uses true as a fallback for booleans', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'boolean',
        }),
      ),
    ).toBe(true)
  })

  it('uses 1 as a fallback for integers', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'integer',
        }),
      ),
    ).toBe(1)
  })

  it('returns an array if the schema type is array', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'array',
        }),
      ),
    ).toMatchObject([])
  })

  it('uses array example values', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'array',
          example: ['foobar'],
          items: {
            type: 'string',
          },
        }),
      ),
    ).toMatchObject(['foobar'])
  })

  it('uses specified object as array default', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              foo: {
                type: 'number',
              },
              bar: {
                type: 'string',
              },
            },
          },
        }),
      ),
    ).toMatchObject([
      {
        foo: 1,
        bar: '',
      },
    ])
  })

  it('uses the first example in object anyOf', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'object',
          anyOf: [
            {
              type: 'object',
              properties: {
                foo: { type: 'number' },
              },
            },
            {
              type: 'object',
              properties: {
                bar: { type: 'string' },
              },
            },
          ],
        }),
      ),
    ).toMatchObject({ foo: 1 })
  })

  it('uses the first example in object oneOf', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'object',
          oneOf: [
            {
              type: 'object',
              properties: {
                foo: { type: 'number' },
              },
            },
            {
              type: 'object',
              properties: {
                bar: { type: 'string' },
              },
            },
          ],
        }),
      ),
    ).toMatchObject({ foo: 1 })
  })

  it('uses the first example in object anyOf when type is not defined', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          anyOf: [
            {
              type: 'object',
              properties: {
                foo: { type: 'number' },
              },
            },
            {
              type: 'object',
              properties: {
                bar: { type: 'string' },
              },
            },
          ],
        }),
      ),
    ).toMatchObject({ foo: 1 })
  })

  it('uses compositionSelection to pick second anyOf variant for example', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      anyOf: [
        { type: 'object', properties: { foo: { type: 'number' } } },
        { type: 'object', properties: { bar: { type: 'string' } } },
      ],
    })
    expect(
      getExampleFromSchema(
        schema,
        {
          compositionSelection: {
            'requestBody.anyOf': 0,
          },
        },
        {
          schemaPath: ['requestBody'],
        },
      ),
    ).toMatchObject({
      foo: 1,
    })
    expect(
      getExampleFromSchema(
        schema,
        {
          compositionSelection: {
            'requestBody.anyOf': 1,
          },
        },
        {
          schemaPath: ['requestBody'],
        },
      ),
    ).toMatchObject({
      bar: '',
    })
  })

  it('uses compositionSelection for root-level oneOf/anyOf in example', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      anyOf: [{ type: 'string' }, { type: 'object', properties: { id: { type: 'integer' } } }],
    })
    expect(
      getExampleFromSchema(
        schema,
        {
          compositionSelection: {
            'requestBody.anyOf': 0,
          },
        },
        {
          schemaPath: ['requestBody'],
        },
      ),
    ).toBe('')
    expect(
      getExampleFromSchema(
        schema,
        {
          compositionSelection: {
            'requestBody.anyOf': 1,
          },
        },
        {
          schemaPath: ['requestBody'],
        },
      ),
    ).toMatchObject({
      id: 1,
    })
  })

  it('uses compositionSelection for nested anyOf schemas in objects', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: {
        payload: {
          anyOf: [
            {
              type: 'object',
              properties: {
                firstNestedField: { type: 'string' },
              },
            },
            {
              type: 'object',
              properties: {
                secondNestedField: { type: 'integer' },
              },
            },
          ],
        },
      },
    })

    expect(
      getExampleFromSchema(
        schema,
        {
          compositionSelection: {
            'requestBody.payload.anyOf': 1,
          },
        },
        {
          schemaPath: ['requestBody'],
        },
      ),
    ).toMatchObject({
      payload: {
        secondNestedField: 1,
      },
    })
  })

  it('uses the first example in object oneOf when type is not defined', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          oneOf: [
            {
              type: 'object',
              properties: {
                foo: { type: 'number' },
              },
            },
            {
              type: 'object',
              properties: {
                bar: { type: 'string' },
              },
            },
          ],
        }),
      ),
    ).toMatchObject({ foo: 1 })
  })

  it.each([false, true])('generates the color shared by both allOf branches (reversed: %s)', (reversed) => {
    const members = [
      ['red', 'blue'],
      ['green', 'blue'],
    ].map((values) => ({
      type: 'object',
      required: ['color'],
      properties: { color: { type: 'string', enum: values } },
    }))
    const schema = coerceValue(SchemaObjectSchema, { allOf: reversed ? members.reverse() : members })

    expect(getExampleFromSchema(schema)).toStrictEqual({ color: 'blue' })
    expect(getExampleFromSchema({ type: 'array', items: schema })).toStrictEqual([{ color: 'blue' }])
  })

  it('intersects enums alongside repeated fields and an independent alternative', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      allOf: [
        {
          type: 'object',
          additionalProperties: true,
          properties: {
            color: { type: 'string', enum: ['red', 'blue'], 'x-enum-varnames': ['Red', 'Blue'] },
            id: { type: 'integer' },
          },
        },
        {
          type: 'object',
          properties: { color: { type: 'string', enum: ['green', 'blue'] }, id: { type: 'integer' } },
        },
        { anyOf: [{ type: 'object', properties: { active: { type: 'boolean', const: true } } }] },
      ],
    })

    expect(getExampleFromSchema(schema)).toStrictEqual({
      color: 'blue',
      id: 1,
      additionalProperty: 'anything',
      active: true,
    })
  })

  it('filters a single allOf enum through a string length constraint', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      allOf: [{ enum: ['a', 'blue'] }, { type: 'string', minLength: 2 }],
    })

    expect(getExampleFromSchema(schema)).toBe('blue')
  })

  it('keeps a repeated property const alongside a type-only allOf member', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      allOf: [
        { type: 'object', properties: { color: { type: 'string', const: 'blue' } } },
        { type: 'object', properties: { color: { type: 'string' } } },
      ],
    })

    expect(getExampleFromSchema(schema)).toStrictEqual({ color: 'blue' })
  })

  it('uses the merged value for repeated unconstrained allOf properties', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      allOf: [
        { type: 'object', properties: { id: { type: 'integer' } } },
        { type: 'object', properties: { id: { type: 'integer' } } },
      ],
    })
    const capture: ExampleEvaluationState = { stack: [] }

    expect(getExampleFromSchema(schema, { [EXAMPLE_EVALUATION]: capture })).toStrictEqual({ id: 1 })
    expect(capture.root?.children.map(({ path }) => path)).toStrictEqual([[], []])
  })

  it('accepts a default when a raw schema has a null type', () => {
    const schema = { type: null, default: 'blue' } as unknown as SchemaObject

    expect(getExampleFromSchema(schema)).toBe('blue')
  })

  it('keeps a valid wrapper default ahead of a default on an allOf member', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'string',
      default: 'blue',
      allOf: [
        { type: 'string', enum: ['red', 'blue', 'cyan'] },
        { type: 'string', enum: ['blue', 'cyan'], default: 'cyan' },
      ],
    })

    expect(getExampleFromSchema(schema)).toBe('blue')
  })

  it('declines an example when a required property has a disjoint allOf enum', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      required: ['data'],
      properties: {
        data: {
          type: 'object',
          required: ['color'],
          properties: { color: { allOf: [{ enum: ['red'] }, { enum: ['green'] }] } },
        },
      },
    })

    expect(getExampleFromSchema(schema)).toBeUndefined()
  })

  it('intersects the enums from a reference target and its OpenAPI 3.1 sibling', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      allOf: [
        {
          type: 'object',
          required: ['color'],
          properties: {
            color: {
              $ref: '#/components/schemas/Color',
              '$ref-value': { type: 'string', enum: ['purple', 'blue'] },
              enum: ['purple', 'blue', 'red'],
            },
          },
        },
        { type: 'object', properties: { color: { enum: ['red'] } } },
      ],
    })

    expect(getExampleFromSchema(schema, { openapiVersion: '3.1.0' })).toBeUndefined()
  })

  it.each([
    { mode: 'write', annotation: 'readOnly' },
    { mode: 'read', annotation: 'writeOnly' },
  ] as const)('omits a disjoint required enum marked $annotation in $mode mode', ({ mode, annotation }) => {
    const schema = coerceValue(SchemaObjectSchema, {
      allOf: [['red'], ['green']].map((values) => ({
        type: 'object',
        required: ['color'],
        properties: { color: { type: 'string', enum: values, [annotation]: true } },
      })),
    })

    expect(getExampleFromSchema(schema, { mode })).toStrictEqual({})
  })

  it('combines required properties under the same nested object in referenced allOf branches', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      allOf: [
        {
          $ref: '#/components/schemas/First',
          '$ref-value': {
            type: 'object',
            properties: {
              data: {
                type: 'object',
                required: ['name', 'id', 'color'],
                properties: {
                  name: { type: 'string', const: 'Ada' },
                  id: { type: 'integer' },
                  color: { type: 'string', enum: ['red', 'blue'] },
                },
              },
            },
          },
        },
        {
          type: 'object',
          properties: {
            data: {
              type: 'object',
              required: ['active', 'id', 'color'],
              properties: {
                active: { type: 'boolean', const: true },
                id: { type: 'integer' },
                color: { type: 'string', enum: ['green', 'blue'] },
              },
            },
          },
        },
      ],
    })

    expect(getExampleFromSchema(schema)).toStrictEqual({ data: { name: 'Ada', id: 1, color: 'blue', active: true } })
  })

  it('intersects schema and allOf member enums on scalar array items using JSON value equality', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: {
        enum: [{ id: 3 }, { id: 2 }],
        allOf: [{ enum: [{ id: 1 }, { id: 2 }], default: { id: 1 } }, { enum: [{ id: 2 }, { id: 3 }] }],
      },
    })

    expect(getExampleFromSchema(schema)).toStrictEqual([{ id: 2 }])
  })

  it.each([
    { required: ['color'], expected: undefined },
    { required: [], expected: {} },
  ])('handles a disjoint property enum with required names $required', ({ required, expected }) => {
    const schema = coerceValue(SchemaObjectSchema, {
      allOf: [
        { type: 'object', required, properties: { color: { type: 'string', enum: ['red'] } } },
        { type: 'object', properties: { color: { type: 'string', enum: ['green'] } } },
      ],
    })

    expect(getExampleFromSchema(schema)).toStrictEqual(expected)
  })

  it('uses all examples in object allOf', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          allOf: [
            {
              type: 'object',
              properties: {
                foo: { type: 'number' },
              },
            },
            {
              type: 'object',
              properties: {
                bar: { type: 'string' },
              },
            },
          ],
        }),
      ),
    ).toMatchObject({ foo: 1, bar: '' })
  })

  it('merges allOf items in arrays', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'array',
          items: {
            allOf: [
              {
                type: 'object',
                properties: {
                  foobar: { type: 'string' },
                  foo: { type: 'number' },
                },
              },
              {
                type: 'object',
                properties: {
                  bar: { type: 'string' },
                },
              },
            ],
          },
        }),
      ),
    ).toMatchObject([{ foobar: '', foo: 1, bar: '' }])
  })

  it('handles array items with allOf containing objects', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'array',
          items: {
            allOf: [
              {
                type: 'object',
                properties: {
                  id: { type: 'number', example: 1 },
                },
              },
              {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'test' },
                },
              },
            ],
          },
        }),
      ),
    ).toMatchObject([
      {
        id: 1,
        name: 'test',
      },
    ])
  })

  it('uses the first example in array anyOf', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'array',
          items: {
            anyOf: [
              {
                type: 'string',
                example: 'foobar',
              },
              {
                type: 'string',
                example: 'barfoo',
              },
            ],
          },
        }),
      ),
    ).toMatchObject(['foobar'])
  })

  it('uses one example in array oneOf', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'array',
          items: {
            oneOf: [
              {
                type: 'string',
                example: 'foobar',
              },
              {
                type: 'string',
                example: 'barfoo',
              },
            ],
          },
        }),
      ),
    ).toMatchObject(['foobar'])
  })

  it('uses all examples in array allOf', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'array',
          items: {
            allOf: [
              {
                type: 'string',
                example: 'foobar',
              },
              {
                type: 'string',
                example: 'barfoo',
              },
            ],
          },
        }),
      ),
    ).toMatchObject(['foobar', 'barfoo'])
  })

  const allOfExtraProperties = {
    required: ['extra'],
    properties: { extra: { type: 'string', example: 'more' } },
  }

  it('merges a $ref to an untyped allOf base into one item', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: {
        allOf: [
          {
            $ref: '#/components/schemas/Base',
            '$ref-value': {
              allOf: [
                { type: 'object', required: ['id'], properties: { id: { type: 'integer', example: 1 } } },
                { type: 'object', required: ['name'], properties: { name: { type: 'string', example: 'test' } } },
              ],
            },
          },
          allOfExtraProperties,
        ],
      },
    })

    expect(getExampleFromSchema(schema)).toStrictEqual([{ id: 1, name: 'test', extra: 'more' }])
  })

  it('merges an inline untyped allOf first member into one item', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: {
        allOf: [
          {
            allOf: [
              { type: 'object', properties: { id: { type: 'integer', example: 1 } } },
              { type: 'object', properties: { name: { type: 'string', example: 'test' } } },
            ],
          },
          allOfExtraProperties,
        ],
      },
    })

    expect(getExampleFromSchema(schema)).toStrictEqual([{ id: 1, name: 'test', extra: 'more' }])
  })

  it('merges a first member that is an object by shape but has no type', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: {
        allOf: [
          {
            $ref: '#/components/schemas/Base',
            '$ref-value': { required: ['id'], properties: { id: { type: 'integer', example: 1 } } },
          },
          allOfExtraProperties,
        ],
      },
    })

    expect(getExampleFromSchema(schema)).toStrictEqual([{ id: 1, extra: 'more' }])
  })

  it('merges when a later member is the first one to describe an object', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: {
        allOf: [
          { description: 'A list entry' },
          { type: 'object', properties: { id: { type: 'integer', example: 1 } } },
          allOfExtraProperties,
        ],
      },
    })

    expect(getExampleFromSchema(schema)).toStrictEqual([{ id: 1, extra: 'more' }])
  })

  it('merges an object example alongside an allOf cycle', () => {
    const cyclic: Record<string, unknown> = {}
    cyclic.allOf = [cyclic]
    const schema = {
      type: 'array',
      items: { allOf: [cyclic, allOfExtraProperties] },
    } as unknown as SchemaObject

    expect(getExampleFromSchema(schema)).toStrictEqual([{ extra: 'more' }])
  })

  it('keeps one example per member when no member describes an object', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'array',
          items: {
            allOf: [
              { type: 'integer', example: 1 },
              { type: 'integer', example: 2 },
            ],
          },
        }),
      ),
    ).toStrictEqual([1, 2])
  })

  it('already merges an untyped allOf at the root and in a property', () => {
    const untyped = coerceValue(SchemaObjectSchema, {
      allOf: [
        {
          allOf: [
            { properties: { id: { type: 'integer', example: 1 } } },
            { properties: { name: { type: 'string', example: 'test' } } },
          ],
        },
        allOfExtraProperties,
      ],
    })

    expect(getExampleFromSchema(untyped)).toStrictEqual({ id: 1, name: 'test', extra: 'more' })
    expect(getExampleFromSchema({ type: 'object', properties: { item: untyped } })).toStrictEqual({
      item: { id: 1, name: 'test', extra: 'more' },
    })
  })

  it('merges array items when allOf contains a recursive reference', () => {
    const base: Record<string, unknown> = {}
    const reference = { $ref: '#/components/schemas/Base', '$ref-value': base }
    base.allOf = [reference]
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: {
        allOf: [reference, { properties: { extra: { type: 'string', example: 'more' } } }],
      },
    })

    expect(getExampleFromSchema(schema)).toStrictEqual([{ extra: 'more' }])
  })

  it.each([false, true])('preserves primitive allOf array items with object keywords (reversed: %s)', (reversed) => {
    const members = [{ type: 'string', example: 'hello' }, { additionalProperties: false }]
    // Coercion adds an object type to keyword-only members; keep the original untyped input here.
    const schema = {
      type: 'array',
      items: { allOf: reversed ? [...members].reverse() : members },
    } as unknown as SchemaObject

    expect(getExampleFromSchema(schema)).toStrictEqual(['hello'])
  })

  it('checks nested referenced type constraints before inferring object array items', () => {
    const schema = {
      type: 'array',
      items: {
        allOf: [
          { additionalProperties: false },
          {
            $ref: '#/components/schemas/Value',
            '$ref-value': { allOf: [{ type: ['string'], example: 'hello' }] },
          },
        ],
      },
    } as unknown as SchemaObject

    expect(getExampleFromSchema(schema)).toStrictEqual(['hello'])
  })

  it.each([
    { constraint: { const: 'hello' }, reversed: false },
    { constraint: { const: 'hello' }, reversed: true },
    { constraint: { enum: ['hello'] }, reversed: false },
    { constraint: { enum: ['hello'] }, reversed: true },
  ])('preserves primitive allOf values for $constraint (reversed: $reversed)', ({ constraint, reversed }) => {
    const members = [constraint, { additionalProperties: false }]
    // Keep keyword-only members untyped rather than letting coercion assign them an object type.
    const schema = {
      type: 'array',
      items: { allOf: reversed ? [...members].reverse() : members },
    } as unknown as SchemaObject

    expect(getExampleFromSchema(schema)).toStrictEqual(['hello'])
  })

  it.each([{ const: 'hello' }, { enum: ['hello'] }])(
    'respects nested referenced allOf value constraints: %j',
    (constraint) => {
      const schema = {
        type: 'array',
        items: {
          allOf: [
            { required: [] },
            {
              $ref: '#/components/schemas/Value',
              '$ref-value': { allOf: [constraint] },
            },
          ],
        },
      } as unknown as SchemaObject

      expect(getExampleFromSchema(schema)).toStrictEqual(['hello'])
    },
  )

  it.each([{ const: [1, 2] }, { enum: [[1, 2]] }])('preserves array-only allOf value constraints: %j', (constraint) => {
    const schema = {
      type: 'array',
      items: { allOf: [constraint, { additionalProperties: false }] },
    } as unknown as SchemaObject

    expect(getExampleFromSchema(schema)).toStrictEqual([[1, 2]])
  })

  it.each([{ const: { id: 1 } }, { enum: [{ id: 1 }] }])(
    'still merges allOf members when value constraints allow objects: %j',
    (constraint) => {
      const schema = {
        type: 'array',
        items: {
          allOf: [constraint, { properties: { id: { type: 'integer', example: 1 } } }],
        },
      } as unknown as SchemaObject

      expect(getExampleFromSchema(schema)).toStrictEqual([{ id: 1 }])
    },
  )

  it.each([{ const: 'hello' }, { enum: ['hello'] }, { type: 'string', example: 'hello' }])(
    'follows annotated reference chains before merging allOf array items: %j',
    (constraint) => {
      const schema = {
        type: 'array',
        items: {
          allOf: [
            {
              $ref: '#/components/schemas/Alias',
              '$ref-value': {
                $ref: '#/components/schemas/Value',
                description: 'Annotated alias',
                '$ref-value': constraint,
              },
            },
            { additionalProperties: false },
          ],
        },
      } as unknown as SchemaObject

      expect(getExampleFromSchema(schema)).toStrictEqual(['hello'])
    },
  )

  it.each([
    { enum: ['hello', { id: 1 }] },
    { example: 'hello' },
    { examples: ['hello', { id: 1 }] },
    { default: 'hello' },
  ])('preserves a declared primitive when allOf also allows objects: %j', (declared) => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: { allOf: [{ type: ['object', 'string'], ...declared }] },
    })

    expect(getExampleFromSchema(schema)).toStrictEqual(['hello'])
  })

  it('merges an object example that overrides a primitive reference annotation', () => {
    const schema = {
      type: 'array',
      items: {
        allOf: [
          {
            $ref: '#/components/schemas/Value',
            example: { id: 1 },
            '$ref-value': { type: ['object', 'string'], example: 'hello' },
          },
          { properties: { name: { type: 'string', example: 'world' } } },
        ],
      },
    } as unknown as SchemaObject

    expect(getExampleFromSchema(schema)).toStrictEqual([{ id: 1, name: 'world' }])
  })

  it.each(['oneOf', 'anyOf'] as const)('preserves primitive allOf examples selected through %s', (keyword) => {
    const schema = {
      type: 'array',
      items: {
        allOf: [{ [keyword]: [{ type: 'string', example: 'hello' }] }, { additionalProperties: false }],
      },
    } as unknown as SchemaObject

    expect(getExampleFromSchema(schema)).toStrictEqual(['hello'])
  })

  it.each(['oneOf', 'anyOf'] as const)('merges only object examples from a selected %s variant', (keyword) => {
    const schema = {
      type: 'array',
      items: {
        allOf: [
          {
            [keyword]: [
              { type: 'string', example: 'hello' },
              { type: 'object', example: { id: 1 } },
            ],
          },
          { properties: { name: { type: 'string', example: 'Rex' } } },
        ],
      },
    } as unknown as SchemaObject

    expect(getExampleFromSchema(schema, { compositionSelection: { [`items.${keyword}`]: 0 } })).toStrictEqual([
      'hello',
      { name: 'Rex' },
    ])
    expect(getExampleFromSchema(schema, { compositionSelection: { [`items.${keyword}`]: 1 } })).toStrictEqual([
      { id: 1, name: 'Rex' },
    ])
  })

  it('preserves a primitive variable value in untyped allOf array items', () => {
    const schema = {
      type: 'array',
      items: {
        allOf: [{ 'x-variable': 'value', properties: { id: { type: 'integer' } } }, { additionalProperties: false }],
      },
    } as unknown as SchemaObject

    expect(getExampleFromSchema(schema, { variables: { value: 'hello' } })).toStrictEqual(['hello'])
  })

  it.each<NullableVariantRow>([
    { name: 'oneOf', schema: { oneOf: [NULLABLE_CAT, DOG] }, expected: { lives: 9 } },
    { name: 'anyOf', schema: { anyOf: [NULLABLE_CAT, DOG] }, expected: { lives: 9 } },
    {
      name: 'null listed first',
      schema: { oneOf: [{ ...NULLABLE_CAT, type: ['null', 'object'] }, DOG] },
      expected: { lives: 9 },
    },
    { name: 'a single variant', schema: { oneOf: [NULLABLE_CAT] }, expected: { lives: 9 } },
    {
      name: 'a type list without null',
      schema: { oneOf: [{ ...NULLABLE_CAT, type: ['object'] }, DOG] },
      expected: { lives: 9 },
    },
    {
      name: 'a referenced variant',
      schema: { oneOf: [{ $ref: '#/$defs/Cat', '$ref-value': NULLABLE_CAT }, DOG] },
      expected: { lives: 9 },
    },
    {
      name: 'the first of several nullable variants',
      schema: { oneOf: [NULLABLE_CAT, NULLABLE_DOG] },
      expected: { lives: 9 },
    },
    {
      name: 'the selected second variant',
      schema: { oneOf: [NULLABLE_CAT, NULLABLE_DOG] },
      options: { compositionSelection: { oneOf: 1 } },
      expected: { bark: true },
    },
    {
      name: 'a selected anyOf variant',
      schema: { anyOf: [NULLABLE_CAT, NULLABLE_DOG] },
      options: { compositionSelection: { anyOf: 1 } },
      expected: { bark: true },
    },
    {
      name: 'a property',
      schema: { type: 'object', properties: { pet: { oneOf: [NULLABLE_CAT, DOG] } } },
      expected: { pet: { lives: 9 } },
    },
    {
      name: 'a selected property variant',
      schema: { type: 'object', properties: { pet: { oneOf: [NULLABLE_CAT, NULLABLE_DOG] } } },
      options: { compositionSelection: { 'pet.oneOf': 1 } },
      expected: { pet: { bark: true } },
    },
    {
      name: 'array items',
      schema: { type: 'array', items: { oneOf: [NULLABLE_CAT, DOG] } },
      expected: [{ lives: 9 }],
    },
    {
      name: 'a nested union',
      schema: { oneOf: [{ type: ['object', 'null'], properties: { pet: { oneOf: [NULLABLE_CAT, DOG] } } }, DOG] },
      expected: { pet: { lives: 9 } },
    },
    {
      name: 'properties shared by the union',
      schema: { type: 'object', properties: { id: { type: 'integer' } }, oneOf: [NULLABLE_CAT] },
      expected: { id: 1, lives: 9 },
    },
    { name: 'a root allOf member', schema: { allOf: [{ oneOf: [NULLABLE_CAT, DOG] }] }, expected: { lives: 9 } },
    {
      name: 'a read-only property omitted in write mode',
      schema: {
        oneOf: [
          {
            type: ['object', 'null'],
            properties: { id: { type: 'integer', readOnly: true }, name: { type: 'string', example: 'Rex' } },
          },
        ],
      },
      options: { mode: 'write' },
      expected: { name: 'Rex' },
    },
    {
      name: 'a read-only property kept in read mode',
      schema: {
        oneOf: [
          {
            type: ['object', 'null'],
            properties: { id: { type: 'integer', readOnly: true }, name: { type: 'string', example: 'Rex' } },
          },
        ],
      },
      options: { mode: 'read' },
      expected: { id: 1, name: 'Rex' },
    },
    { name: 'an array variant', schema: { oneOf: [NULLABLE_TAGS, DOG] }, expected: ['x'] },
    {
      name: 'an array variant with null listed first',
      schema: { oneOf: [{ ...NULLABLE_TAGS, type: ['null', 'array'] }, DOG] },
      expected: ['x'],
    },
    { name: 'an array variant under anyOf', schema: { anyOf: [NULLABLE_TAGS] }, expected: ['x'] },
    {
      name: 'an array variant bounded by the union',
      schema: { minItems: 2, oneOf: [NULLABLE_TAGS] },
      expected: ['x', 'x'],
    },
    {
      name: 'array items that are arrays',
      schema: { type: 'array', items: { oneOf: [NULLABLE_TAGS, DOG] } },
      expected: [['x']],
    },
  ])('generates a nullable variant like its non-nullable type: $name', ({ schema, options, expected }) => {
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, schema), options)).toStrictEqual(expected)
  })

  it.each([
    { name: 'an object example of null', variant: { example: null } },
    { name: 'an object default of null', variant: { default: null } },
    { name: 'an object const of null', variant: { const: null } },
    { name: 'an object enum of only null', variant: { enum: [null] } },
    {
      name: 'an array example of null',
      variant: { type: ['array', 'null'], items: { type: 'string' }, example: null },
    },
    {
      name: 'an array enum of only null',
      variant: { type: ['array', 'null'], items: { type: 'string' }, enum: [null] },
    },
  ])('keeps an authored null for a nullable variant: $name', ({ variant }) => {
    const schema = coerceValue(SchemaObjectSchema, { oneOf: [{ ...NULLABLE_CAT, ...variant }, DOG] })

    expect(getExampleFromSchema(schema)).toBeNull()
  })

  it.each([{ example: null }, { examples: [null] }, { default: null }, { const: null }, { enum: [null] }])(
    'keeps an authored null beside shared union properties: %j',
    (declaration) => {
      for (const keyword of ['oneOf', 'anyOf']) {
        for (const type of ['object', ['object', 'null']]) {
          const schema = coerceValue(SchemaObjectSchema, {
            type,
            properties: { id: { type: 'integer' } },
            [keyword]: [{ ...NULLABLE_CAT, ...declaration }],
          })

          expect(getExampleFromSchema(schema)).toBeNull()
        }
      }
    },
  )

  it.each([
    { name: 'an object example', variant: { example: { lives: 3 } }, expected: { lives: 3 } },
    {
      name: 'an array example',
      variant: { type: ['array', 'null'], items: { type: 'string' }, example: ['y'] },
      expected: ['y'],
    },
  ])('keeps an authored value for a nullable variant: $name', ({ variant, expected }) => {
    const schema = coerceValue(SchemaObjectSchema, { oneOf: [{ ...NULLABLE_CAT, ...variant }, DOG] })

    expect(getExampleFromSchema(schema)).toStrictEqual(expected)
  })

  it.each([
    {
      name: 'a nullable integer',
      schema: { oneOf: [{ type: ['integer', 'null'] }, { type: 'string' }] },
      expected: null,
    },
    {
      name: 'a nullable string',
      schema: { oneOf: [{ type: ['string', 'null'] }, { type: 'integer' }] },
      expected: null,
    },
    { name: 'a null type', schema: { oneOf: [{ type: ['null'] }, DOG] }, expected: null },
    {
      name: 'a type list that also allows arrays',
      schema: { oneOf: [{ ...NULLABLE_CAT, type: ['object', 'array', 'null'] }, DOG] },
      expected: null,
    },
    {
      name: 'a plain object variant',
      schema: { oneOf: [{ ...NULLABLE_CAT, type: 'object' }, DOG] },
      expected: { lives: 9 },
    },
    {
      name: 'a plain string variant',
      schema: { oneOf: [{ type: 'string', example: 'a' }, NULLABLE_CAT] },
      expected: 'a',
    },
  ])('leaves $name alone', ({ schema, expected }) => {
    expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))).toStrictEqual(expected)
  })

  it.each(['oneOf', 'anyOf'])('keeps unconstrained nullable variants under %s unchanged', (keyword) => {
    for (const type of [
      ['object', 'null'],
      ['array', 'null'],
    ]) {
      for (const holder of [
        {},
        { properties: { id: { type: 'integer' } } },
        { items: { type: 'string', example: 'shared' } },
      ]) {
        const schema = coerceValue(SchemaObjectSchema, { ...holder, [keyword]: [{ type }] })

        expect(getExampleFromSchema(schema)).toBeNull()
      }
    }
  })

  it('still merges array items when a type list allows objects', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'array',
      items: {
        allOf: [
          { type: ['object', 'null'], properties: { id: { type: 'integer', example: 1 } } },
          { properties: { name: { type: 'string', example: 'Rex' } } },
        ],
      },
    })

    expect(getExampleFromSchema(schema)).toStrictEqual([{ id: 1, name: 'Rex' }])
  })

  it('uses the default value', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'string',
      default: 'BAD_REQUEST_EXCEPTION',
    })

    expect(getExampleFromSchema(schema)).toBe('BAD_REQUEST_EXCEPTION')
  })

  it('ignores invalid defaults when they do not match primitive schema type', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'number',
      default: 'invalid',
    })

    expect(getExampleFromSchema(schema)).toBe(1)
  })

  it('normalizes empty string defaults to null for nullable integers', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: ['integer', 'null'],
      default: '',
    })

    expect(getExampleFromSchema(schema)).toBeNull()
  })

  it('ignores invalid defaults for composed schemas', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      oneOf: [{ type: 'string' }, { type: 'null' }],
      default: 123,
    })

    expect(getExampleFromSchema(schema)).toBe('')
  })

  it('does not recurse forever when validating defaults on circular composed schemas', () => {
    const schema = {
      type: 'object',
      default: {},
      anyOf: [],
    } as SchemaObject

    schema.anyOf = [schema]

    expect(getExampleFromSchema(schema)).toStrictEqual({})
  })

  it('keeps empty string defaults for nullable strings', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: ['string', 'null'],
      default: '',
    })

    expect(getExampleFromSchema(schema)).toBe('')
  })

  it('uses the const value', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'string',
      const: 'BAD_REQUEST_EXCEPTION',
    })

    expect(getExampleFromSchema(schema)).toBe('BAD_REQUEST_EXCEPTION')
  })

  it('generates numeric properties within their bounds and multiples', () => {
    const schema: SchemaObject = {
      type: 'object',
      required: ['bounded', 'increment', 'strict'],
      properties: {
        bounded: { type: 'integer', maximum: 0 },
        increment: { type: 'number', minimum: 5, maximum: 8, multipleOf: 2 },
        strict: { type: 'integer', exclusiveMinimum: 10 },
      },
    }

    expect(getExampleFromSchema(schema, { openapiVersion: '3.1.0', mode: 'read' })).toStrictEqual({
      bounded: 0,
      increment: 6,
      strict: 11,
    })
  })

  it.each<{ name: string; schema: SchemaObject; expected: number | null }>([
    { name: 'negative exclusive upper bound', schema: { type: 'number', exclusiveMaximum: -2 }, expected: -3 },
    { name: 'negative exclusive lower bound', schema: { type: 'number', exclusiveMinimum: -2 }, expected: -1 },
    {
      name: 'open interval between zero and one',
      schema: { type: 'number', exclusiveMinimum: 0, exclusiveMaximum: 1 },
      expected: 0.5,
    },
    {
      name: 'negative open interval with no whole number',
      schema: { type: 'number', exclusiveMinimum: -1, exclusiveMaximum: 0 },
      expected: -0.5,
    },
    {
      name: 'open interval with decimal bounds',
      schema: { type: 'number', exclusiveMinimum: 0.1, exclusiveMaximum: 0.2 },
      expected: 0.15,
    },
    {
      name: 'open interval containing one representable value',
      schema: { type: 'number', exclusiveMinimum: 0.1, exclusiveMaximum: 0.10000000000000003 },
      expected: 0.10000000000000002,
    },
    {
      name: 'stronger inclusive upper bound below the midpoint',
      schema: { type: 'number', exclusiveMinimum: 0, exclusiveMaximum: 1, maximum: 0.25 },
      expected: 0.25,
    },
    {
      name: 'stronger inclusive lower bound',
      schema: { type: 'number', minimum: 0.2, exclusiveMinimum: 0.1 },
      expected: 0.2,
    },
    {
      name: 'strict bound at the same threshold',
      schema: { type: 'integer', minimum: 5, exclusiveMinimum: 5 },
      expected: 6,
    },
    {
      name: 'fractional integer bounds',
      schema: { type: 'integer', minimum: -2.5, maximum: -1.5 },
      expected: -2,
    },
    {
      name: 'fractional multiple on an integer',
      schema: { type: 'integer', minimum: 2, multipleOf: 1.5 },
      expected: 3,
    },
    {
      name: 'decimal multiple on a strict interval',
      schema: { type: 'number', exclusiveMinimum: 0.2, exclusiveMaximum: 0.4, multipleOf: 0.1 },
      expected: 0.3,
    },
    {
      name: 'negative decimal multiple at an inclusive upper bound',
      schema: { type: 'number', maximum: -0.3, multipleOf: 0.1 },
      expected: -0.3,
    },
    {
      name: 'large strict lower bound',
      schema: { type: 'integer', exclusiveMinimum: 2 ** 53 },
      expected: 2 ** 53 + 2,
    },
    {
      name: 'multiple smaller than the representable spacing',
      schema: { type: 'integer', minimum: 1e20, maximum: 1.000000000000001e20, multipleOf: 3 },
      expected: 1.0000000000000002e20,
    },
    {
      name: 'exact multiple between rounded grid values',
      schema: { type: 'number', minimum: 15.2, maximum: 16.2, multipleOf: 0.1234567890123465 },
      expected: 15.802468993580352,
    },
    {
      name: 'exact multiple between widely spaced integers',
      schema: {
        type: 'integer',
        minimum: 10_000_000_000_000_000_000,
        maximum: 10_000_000_000_000_102_000,
        multipleOf: 19,
      },
      expected: 10_000_000_000_000_053_000,
    },
    {
      name: 'subnormal multiple between rounded grid values',
      schema: { type: 'number', minimum: 8.940166805434e-311, maximum: 8.946573223303e-311, multipleOf: 1.000033e-318 },
      expected: 8.940167015776e-311,
    },
    {
      name: 'numeric type array',
      schema: { type: ['integer', 'string'], exclusiveMinimum: 0, multipleOf: 2 },
      expected: 2,
    },
    {
      name: 'type array that allows fractions',
      schema: { type: ['integer', 'number'], minimum: 0.1, maximum: 0.3, multipleOf: 0.2 },
      expected: 0.2,
    },
    {
      name: 'nullable numeric type array',
      schema: { type: ['number', 'null'], exclusiveMinimum: 5 },
      expected: null,
    },
    {
      name: 'contradictory bounds',
      schema: { type: 'number', minimum: 3, maximum: 2 },
      expected: 3,
    },
    {
      name: 'interval with no multiple',
      schema: { type: 'integer', minimum: 5, maximum: 5, multipleOf: 2 },
      expected: 5,
    },
  ])('generates numeric examples with $name', ({ schema, expected }) => {
    expect(getExampleFromSchema(schema)).toBe(expected)
  })

  it.each<{ name: string; schema: SchemaObject; expected: number }>([
    {
      name: 'an int32 minimum above the format range',
      schema: { type: 'integer', format: 'int32', minimum: 3e9 },
      expected: 2_147_483_647,
    },
    {
      name: 'an int32 exclusive maximum below the format range',
      schema: { type: 'integer', format: 'int32', exclusiveMaximum: -3e9 },
      expected: -2_147_483_648,
    },
    {
      name: 'an int32 format on a number schema',
      schema: { type: 'number', format: 'int32', minimum: 1.5 },
      expected: 2,
    },
    {
      name: 'an int32 range that contains a valid multiple',
      schema: { type: 'integer', format: 'int32', minimum: 2_147_483_641, maximum: 3e9, multipleOf: 5 },
      expected: 2_147_483_645,
    },
    {
      name: 'a float minimum above the format range',
      schema: { type: 'number', format: 'float', minimum: 1e40 },
      expected: 3.4028234663852886e38,
    },
    {
      name: 'a double minimum above the float range',
      schema: { type: 'number', format: 'double', minimum: 1e40 },
      expected: 1e40,
    },
  ])('generates numeric examples with $name', ({ schema, expected }) => {
    expect(getExampleFromSchema(schema)).toBe(expected)
  })

  it.each<{ schema: SchemaObject; expected: string }>([
    { schema: { type: 'integer', format: 'int64', minimum: 1e20 }, expected: '9223372036854775000' },
    { schema: { type: 'integer', format: 'int64', maximum: -1e20 }, expected: '-9223372036854775000' },
  ])('serializes an int64 example within the signed 64-bit range for $schema', ({ schema, expected }) => {
    expect(JSON.stringify(getExampleFromSchema(schema))).toBe(expected)
  })

  it.each(['examples', 'example', 'default', 'const', 'enum'] as const)(
    'keeps numeric values declared in %s',
    (key) => {
      const value = 8
      const schema: SchemaObject = {
        type: 'number',
        maximum: 2,
        [key]: key === 'examples' || key === 'enum' ? [value] : value,
      }

      expect(getExampleFromSchema(schema)).toBe(value)
    },
  )

  it('uses 1 as the default for a number', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'number',
        }),
      ),
    ).toBe(1)
  })

  it('uses min as the default for a number', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'number',
          minimum: 200,
        }),
      ),
    ).toBe(200)
  })

  it('returns plaintext', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'string',
          example: 'foobar',
        }),
      ),
    ).toEqual('foobar')
  })

  it('converts a whole schema to an example response', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      required: ['name', 'photoUrls'],
      type: 'object',
      properties: {
        id: {
          type: 'integer',
          format: 'int64',
          example: 10,
        },
        name: {
          type: 'string',
          example: 'doggie',
        },
        category: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              format: 'int64',
              example: 1,
            },
            name: {
              type: 'string',
              example: 'Dogs',
            },
          },
          xml: {
            name: 'category',
          },
        },
        photoUrls: {
          type: 'array',
          xml: {
            wrapped: true,
          },
          items: {
            type: 'string',
            xml: {
              name: 'photoUrl',
            },
          },
        },
        tags: {
          type: 'array',
          xml: {
            wrapped: true,
          },
          items: {
            type: 'object',
            properties: {
              id: {
                type: 'integer',
                format: 'int64',
              },
              name: {
                type: 'string',
              },
            },
            xml: {
              name: 'tag',
            },
          },
        },
        status: {
          type: 'string',
          description: 'pet status in the store',
          enum: ['available', 'pending', 'sold'],
        },
      },
      xml: {
        name: 'pet',
      },
    })

    expect(getExampleFromSchema(schema)).toMatchObject({
      id: 10,
      name: 'doggie',
      category: {
        id: 1,
        name: 'Dogs',
      },
      photoUrls: [''],
      tags: [
        {
          id: 1,
          name: '',
        },
      ],
      status: 'available',
    })
  })

  it('keeps binary strings inside JSON content while preserving multipart files', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: {
        upload: { type: 'string', format: 'binary', example: '@upload.bin' },
        metadata: {
          type: 'string',
          contentMediaType: 'application/json',
          contentSchema: {
            type: 'object',
            properties: {
              image: { type: 'string', format: 'binary' },
              blob: { type: 'string', format: 'binary', example: '@payload.bin' },
            },
          },
        },
      },
    })

    expect(getExampleFromSchema(schema, { binaryAsFile: true, mode: 'write' })).toStrictEqual({
      upload: new File([], 'upload.bin', { lastModified: 0 }),
      metadata: '{"image":"@filename","blob":"@payload.bin"}',
    })
  })

  it('keeps JSON property names inside legacy XML examples', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      properties: {
        data: {
          type: 'string',
          xml: { name: 'payload' },
          contentMediaType: 'application/json',
          contentSchema: {
            type: 'object',
            required: ['id'],
            properties: {
              id: { type: 'integer', xml: { name: 'identifier' } },
              secret: { type: 'string', readOnly: true },
            },
          },
        },
      },
    })

    expect(getExampleFromSchema(schema, { xml: true, mode: 'write' })).toStrictEqual({ payload: '{"id":1}' })
  })

  it('bounds deeply nested JSON content generation', () => {
    const schema = Array.from({ length: 18 }).reduce<SchemaObject>(
      (contentSchema) =>
        coerceValue(SchemaObjectSchema, { type: 'string', contentMediaType: 'application/json', contentSchema }),
      coerceValue(SchemaObjectSchema, { const: 0 }),
    )
    const expected = Array.from({ length: 11 }).reduce<string>((value) => JSON.stringify(value), '')

    expect(getExampleFromSchema(schema)).toBe(expected)
  })

  it('bounds JSON content with a recursive dynamic reference', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      $dynamicAnchor: 'node',
      type: 'string',
      contentMediaType: 'application/json',
      contentSchema: { $dynamicRef: '#node' },
    })
    const expected = Array.from({ length: 6 }).reduce<string>((value) => JSON.stringify(value), '')

    expect(getExampleFromSchema(schema)).toBe(expected)
  })

  it.each(['oneOf', 'anyOf'] as const)('preserves selected %s examples ahead of JSON content', (keyword) => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'string',
      contentMediaType: 'application/json',
      contentSchema: { type: 'object' },
      [keyword]: [{ example: '{"chosen":true}' }],
    })

    expect(getExampleFromSchema(schema)).toBe('{"chosen":true}')
  })

  it('uses selected JSON content when the string type is omitted', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      contentMediaType: 'application/json',
      contentSchema: { type: 'object' },
      oneOf: [{ contentSchema: { const: { chosen: true } } }],
    })

    expect(getExampleFromSchema(schema)).toBe('{"chosen":true}')
  })

  it.each([
    { contentSchema: { type: 'number' }, expected: '1' },
    { contentSchema: { type: 'string' }, expected: '""' },
    { contentSchema: { type: 'boolean' }, expected: 'true' },
    {
      contentSchema: {
        type: 'object',
        required: ['included'],
        properties: { included: { type: 'number' }, omitted: { type: 'string' } },
      },
      expected: '{"included":1}',
    },
  ])('keeps required JSON content while omitting optional properties: $expected', ({ contentSchema, expected }) => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      required: ['data'],
      properties: {
        data: { type: 'string', contentMediaType: 'application/json', contentSchema },
        optional: { type: 'string' },
      },
    })

    expect(getExampleFromSchema(schema, { omitEmptyAndOptionalProperties: true })).toStrictEqual({ data: expected })
  })

  describe('JSON content', () => {
    it('serializes complete SSE event payloads from contentSchema', () => {
      const schema = coerceValue(SchemaObjectSchema, {
        type: 'object',
        properties: {
          event: { type: 'string' },
          data: { type: 'string' },
        },
        required: ['event'],
        oneOf: [
          {
            properties: {
              data: {
                contentMediaType: 'application/json',
                contentSchema: {
                  type: 'object',
                  required: ['id', 'type', 'data'],
                  properties: {
                    id: { type: 'string' },
                    type: { const: 'user.message' },
                    data: {
                      type: 'object',
                      properties: {
                        content: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              type: { const: 'text' },
                              text: { type: 'string' },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
              event: { const: 'user.message' },
            },
          },
        ],
      })

      expect(getExampleFromSchema(schema)).toStrictEqual({
        event: 'user.message',
        data: '{"id":"","type":"user.message","data":{"content":[{"type":"text","text":""}]}}',
      })
    })

    it.each([
      { contentMediaType: 'application/json; charset=utf-8', type: 'string' },
      { contentMediaType: 'application/problem+json', type: ['string', 'null'] },
      { contentMediaType: 'application/json', type: undefined },
    ])('generates JSON content for $contentMediaType', ({ contentMediaType, type }) => {
      const schema = coerceValue(SchemaObjectSchema, {
        ...(type ? { type } : {}),
        contentMediaType,
        contentSchema: {
          type: 'object',
          properties: { ok: { const: true } },
        },
      })

      expect(getExampleFromSchema(schema)).toBe('{"ok":true}')
    })

    it('serializes arrays and scalar values from JSON contentSchema', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            contentMediaType: 'application/json',
            contentSchema: { type: 'array', items: { type: 'string' } },
          }),
        ),
      ).toBe('[""]')
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            contentMediaType: 'application/json',
            contentSchema: { const: false },
          }),
        ),
      ).toBe('false')
    })

    it('keeps explicit examples and legacy behavior for encoded or non-JSON content', () => {
      const base = {
        type: 'string',
        contentSchema: { type: 'object', properties: { ok: { const: true } } },
      }

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            ...base,
            contentMediaType: 'application/json',
            example: '{"custom":true}',
          }),
        ),
      ).toBe('{"custom":true}')
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            ...base,
            contentMediaType: 'application/json',
            contentEncoding: 'base64',
          }),
        ),
      ).toBe('c2NhbGFy')
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            ...base,
            contentMediaType: 'text/plain',
          }),
        ),
      ).toBe('')
    })
  })

  describe('XML handling', () => {
    it('outputs XML', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              id: {
                example: 1,
                xml: {
                  name: 'foo',
                },
              },
            },
          }),
          { xml: true },
        ),
      ).toMatchObject({
        foo: 1,
      })
    })

    it('uses the xml.name for the root element if present', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            xml: {
              name: 'foobar',
            },
            properties: {
              id: {
                example: 1,
                xml: {
                  name: 'foo',
                },
              },
            },
          }),
          {
            xml: true,
          },
        ),
      ).toMatchObject({
        foobar: {
          foo: 1,
        },
      })
    })

    it('add XML wrappers where needed', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              photoUrls: {
                type: 'array',
                xml: {
                  wrapped: true,
                },
                items: {
                  type: 'string',
                  example: 'https://example.com',
                  xml: {
                    name: 'photoUrl',
                  },
                },
              },
            },
          }),
          { xml: true },
        ),
      ).toMatchObject({
        photoUrls: [{ photoUrl: 'https://example.com' }],
      })
    })

    it(`doesn't wrap items when not needed`, () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              photoUrls: {
                type: 'array',
                items: {
                  type: 'string',
                  example: 'https://example.com',
                  xml: {
                    name: 'photoUrl',
                  },
                },
              },
            },
          }),
          { xml: true },
        ),
      ).toMatchObject({
        photoUrls: ['https://example.com'],
      })
    })
  })

  it('use the first item of oneOf', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          oneOf: [
            {
              maxLength: 255,
              type: 'string',
            },
            {
              type: 'null',
            },
          ],
        }),
      ),
    ).toBe('')
  })

  it('does not use the first item of oneOf if it is null', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          oneOf: [
            {
              type: 'null',
            },
            {
              maxLength: 255,
              type: 'string',
            },
          ],
        }),
      ),
    ).toBe('')
  })

  it('uses the first item of oneOf if there is only one item', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          oneOf: [
            {
              type: 'null',
            },
          ],
        }),
      ),
    ).toBe(null)
  })

  it('works with allOf', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          allOf: [
            {
              type: 'string',
            },
          ],
        }),
      ),
    ).toBe('')
  })

  it('uses all schemas in allOf', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          allOf: [
            {
              type: 'object',
              properties: {
                id: {
                  example: 10,
                },
              },
            },
            {
              type: 'object',
              properties: {
                title: {
                  example: 'Foobar',
                },
              },
            },
          ],
        }),
      ),
    ).toMatchObject({
      id: 10,
      title: 'Foobar',
    })
  })

  it('returns null for unknown types', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'fantasy',
        }),
      ),
    ).toBe(null)
  })

  it('returns readOnly attributes by default', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          example: 'foobar',
          readOnly: true,
        }),
      ),
    ).toBe('foobar')
  })

  it('returns readOnly attributes in read mode', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          example: 'foobar',
          readOnly: true,
        }),
        {
          mode: 'read',
        },
      ),
    ).toBe('foobar')
  })

  it(`doesn't return readOnly attributes in write mode`, () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          example: 'foobar',
          readOnly: true,
        }),
        {
          mode: 'write',
        },
      ),
    ).toBe(undefined)
  })

  it('returns writeOnly attributes by default', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          example: 'foobar',
          writeOnly: true,
        }),
      ),
    ).toBe('foobar')
  })

  it('returns writeOnly attributes in write mode', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          example: 'foobar',
          writeOnly: true,
        }),
        {
          mode: 'write',
        },
      ),
    ).toBe('foobar')
  })

  it(`doesn't return writeOnly attributes in read mode`, () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          example: 'foobar',
          writeOnly: true,
        }),
        {
          mode: 'read',
        },
      ),
    ).toBe(undefined)
  })

  it('generates nested dictionary examples within their property bounds', () => {
    const schema: SchemaObject = {
      type: 'object',
      required: ['minimum', 'maximum'],
      properties: {
        minimum: { type: 'object', minProperties: 2, additionalProperties: { type: 'string' } },
        maximum: { type: 'object', maxProperties: 0, additionalProperties: { type: 'string' } },
      },
    }

    expect(getExampleFromSchema(schema, { mode: 'read', emptyString: 'string' })).toStrictEqual({
      minimum: { additionalProperty: 'string', additionalProperty2: 'string' },
      maximum: {},
    })
  })

  it('fills the minimum with implicitly allowed additional properties', () => {
    expect(getExampleFromSchema({ type: 'object', minProperties: 2 })).toStrictEqual({
      additionalProperty: 'anything',
      additionalProperty2: 'anything',
    })
    expect(getExampleFromSchema({ type: 'object', minProperties: 2, additionalProperties: false })).toStrictEqual({})
    expect(getExampleFromSchema({ type: 'object', minProperties: 0 })).toStrictEqual({})
  })

  it.each(['allOf', 'oneOf', 'anyOf'] as const)(
    'counts properties supplied by %s before padding the dictionary',
    (composition) => {
      const schema: SchemaObject = {
        type: 'object',
        minProperties: 2,
        maxProperties: 2,
        additionalProperties: { type: 'string' },
        [composition]: [
          {
            type: 'object',
            required: ['fixed'],
            properties: { fixed: { type: 'string', const: 'value' } },
          },
        ],
      }

      expect(getExampleFromSchema(schema)).toStrictEqual({ fixed: 'value', additionalProperty: '' })
      expect(getExampleFromSchema({ ...schema, minProperties: 1, maxProperties: 1 })).toStrictEqual({ fixed: 'value' })
    },
  )

  it('counts declared properties before adding dictionary entries', () => {
    const schema: SchemaObject = {
      type: 'object',
      properties: { additionalProperty: { type: 'integer' } },
      minProperties: 2,
      maxProperties: 2,
      additionalProperties: { type: 'string' },
    }

    expect(getExampleFromSchema(schema)).toStrictEqual({ additionalProperty: 1, additionalProperty2: '' })
    expect(getExampleFromSchema({ ...schema, minProperties: 1, maxProperties: 1 })).toStrictEqual({
      additionalProperty: 1,
    })
  })

  it('uses distinct enum keys to meet the dictionary minimum', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 2,
      propertyNames: { type: 'string', enum: ['cpu', 'memory', 'disk'] },
      additionalProperties: { type: 'integer' },
    }

    expect(getExampleFromSchema(schema)).toStrictEqual({ cpu: 1, memory: 1 })
  })

  it('uses the custom key name for multiple additional properties', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 2,
      additionalProperties: { type: 'boolean', 'x-additionalPropertiesName': 'feature' },
    }

    expect(getExampleFromSchema(schema)).toStrictEqual({ feature: true, feature2: true })
  })

  it('uses the dictionary composition selection for every enum key', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 2,
      propertyNames: { type: 'string', enum: ['cpu', 'memory'] },
      additionalProperties: {
        type: 'string',
        oneOf: [
          { type: 'string', const: 'first' },
          { type: 'string', const: 'second' },
        ],
      },
    }

    expect(getExampleFromSchema(schema, { compositionSelection: { 'additionalProperty.oneOf': 1 } })).toStrictEqual({
      cpu: 'second',
      memory: 'second',
    })
    expect(
      getExampleFromSchema(schema, { compositionSelection: { 'additionalProperty.oneOf': 1, 'memory.oneOf': 0 } }),
    ).toStrictEqual({ cpu: 'second', memory: 'first' })
  })

  it('uses the custom composition path for every generated dictionary key', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 2,
      additionalProperties: {
        type: 'boolean',
        'x-additionalPropertiesName': 'feature',
        anyOf: [
          { type: 'boolean', const: false },
          { type: 'boolean', const: true },
        ],
      },
    }

    expect(getExampleFromSchema(schema, { compositionSelection: { 'feature.anyOf': 1 } })).toStrictEqual({
      feature: true,
      feature2: true,
    })
  })

  it.each([
    { title: undefined, selection: 'propertyName.oneOf' },
    { title: 'Metric', selection: 'Metric.oneOf' },
  ])('uses the schema row selection at $selection', ({ title, selection }) => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 2,
      propertyNames: { type: 'string', title },
      additionalProperties: {
        type: 'string',
        oneOf: [
          { type: 'string', const: 'first' },
          { type: 'string', const: 'second' },
        ],
      },
    }

    expect(getExampleFromSchema(schema, { compositionSelection: { [selection]: 1 } })).toStrictEqual({
      additionalProperty: 'second',
      additionalProperty2: 'second',
    })
  })

  it('uses a propertyNames constant only once', () => {
    expect(
      getExampleFromSchema({
        type: 'object',
        minProperties: 2,
        propertyNames: { type: 'string', const: 'cpu' },
        additionalProperties: { type: 'integer', 'x-additionalPropertiesName': 'memory' },
      }),
    ).toStrictEqual({ cpu: 1 })
  })

  it('fits distinct generated keys within propertyNames length bounds', () => {
    expect(
      getExampleFromSchema({
        type: 'object',
        minProperties: 2,
        propertyNames: { type: 'string', minLength: 1, maxLength: 1 },
        additionalProperties: { type: 'integer' },
      }),
    ).toStrictEqual({ a: 1, '2': 1 })
  })

  it('generates dictionary keys that match the propertyNames pattern', () => {
    expect(
      getExampleFromSchema({
        type: 'object',
        minProperties: 2,
        propertyNames: { type: 'string', pattern: '^metric-[0-9]+$', maxLength: 8 },
        additionalProperties: { type: 'integer' },
      }),
    ).toStrictEqual({ 'metric-1': 1, 'metric-2': 1 })
  })

  it('uses the pattern schema for a matching key before padding with implicit additional entries', () => {
    expect(
      getExampleFromSchema({
        type: 'object',
        minProperties: 2,
        patternProperties: { '^metric-[0-9]+$': { type: 'integer' } },
      }),
    ).toStrictEqual({ 'metric-1': 1, additionalProperty: 'anything' })
  })

  it('uses the pattern schema for every padded key matched by a catch-all pattern', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 2,
      patternProperties: { '^.*$': { type: 'integer' } },
    }

    expect(getExampleFromSchema(schema)).toStrictEqual({ property: 1, additionalProperty: 1 })
    expect(getExampleFromSchema({ ...schema, maxProperties: 0 })).toStrictEqual({})
  })

  it('limits the number of synthesized dictionary entries', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: Number.MAX_SAFE_INTEGER,
      additionalProperties: true,
    }

    const example = getExampleFromSchema(schema)
    expect(Object.keys(example as object).length).toBe(1_000)
  })

  it('counts only serialized dictionary entries toward the bounds', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 2,
      maxProperties: 2,
      properties: { visible: { type: 'null' } },
      patternProperties: { '^hidden': { type: 'string', writeOnly: true } },
      additionalProperties: { type: 'string' },
    }

    const example = getExampleFromSchema(schema, { mode: 'read' })
    expect(JSON.parse(JSON.stringify(example))).toStrictEqual({ visible: null, additionalProperty: '' })
  })

  it.each([
    {
      name: 'continues to another dictionary key when a selected value is omitted',
      minProperties: 2,
      preferredName: undefined,
      omittedName: 'memory',
      expected: { cpu: 'visible', disk: 'visible' },
    },
    {
      name: 'omits every entry when the selected dictionary variant is write-only',
      minProperties: 1,
      preferredName: 'cpu',
      omittedName: 'cpu',
      expected: {},
    },
  ])('$name', ({ minProperties, preferredName, omittedName, expected }) => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties,
      propertyNames: { type: 'string', enum: ['cpu', 'memory', 'disk'] },
      additionalProperties: {
        type: 'string',
        'x-additionalPropertiesName': preferredName,
        oneOf: [
          { type: 'string', const: 'visible' },
          { type: 'string', const: 'hidden', writeOnly: true },
        ],
      },
    }

    const example = getExampleFromSchema(schema, {
      mode: 'read',
      compositionSelection: { [`${omittedName}.oneOf`]: 1 },
    })
    expect(example).toStrictEqual(expected)
  })

  it('uses allowed keys when adding entries after a custom name', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 2,
      propertyNames: { type: 'string', enum: ['memory', 'disk', 'cpu'] },
      additionalProperties: { type: 'integer', 'x-additionalPropertiesName': 'cpu' },
    }

    expect(getExampleFromSchema(schema)).toStrictEqual({ cpu: 1, memory: 1 })
  })

  it.each([
    {
      name: 'counts extra untyped dictionary entries against the traversal budget',
      size: 12,
      minProperties: 1_000,
      expected: {},
    },
    {
      name: 'keeps the single untyped entry in wide examples',
      size: 5_000,
      minProperties: undefined,
      expected: { additionalProperty: 'anything' },
    },
  ])('$name', ({ size, minProperties, expected }) => {
    const dictionary: SchemaObject = { type: 'object', minProperties, additionalProperties: true }
    const names = Array.from({ length: size }, (_, index) => `dictionary${index}`)
    const properties = Object.fromEntries(names.map((name) => [name, dictionary]))
    const schema: SchemaObject = { type: 'object', properties }

    expect(getExampleFromSchema(schema)).toStrictEqual(Object.fromEntries(names.map((name) => [name, expected])))
  })

  it('skips extra dictionary keys that match a property pattern', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 3,
      patternProperties: { '2': { type: 'integer' } },
      additionalProperties: { type: 'string' },
    }

    expect(getExampleFromSchema(schema)).toStrictEqual({ '2': 1, additionalProperty: '', additionalProperty3: '' })
  })

  it('uses a literal alternative as the pattern property key', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 3,
      patternProperties: { '^(foo|bar)$': { type: 'string' } },
      additionalProperties: { type: 'string' },
    }

    expect(getExampleFromSchema(schema)).toStrictEqual({ foo: '', additionalProperty: '', additionalProperty2: '' })
  })

  it('omits generated keys when a property pattern cannot be classified', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 2,
      patternProperties: { '^foo(bar|baz)$': { type: 'string' } },
      additionalProperties: { type: 'string' },
    }

    expect(getExampleFromSchema(schema)).toStrictEqual({})
  })

  it('bounds pattern checks during dictionary padding', () => {
    const names = Array.from({ length: 501 }, (_, index) => `named${index}`)
    const schema: SchemaObject = {
      type: 'object',
      minProperties: names.length + 2,
      patternProperties: Object.fromEntries(names.map((name) => [`^${name}$`, { type: 'integer' }])),
      additionalProperties: { type: 'string' },
    }

    expect(getExampleFromSchema(schema)).toStrictEqual({
      ...Object.fromEntries(names.map((name) => [name, 1])),
      additionalProperty: '',
    })
  })

  it('measures a shared oversized dictionary value only once', () => {
    const values = Array.from({ length: 2_000 }, () => 0)
    let measurements = 0
    const value = {
      get values(): number[] {
        measurements++
        return values
      },
    }
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 2,
      additionalProperties: { type: 'object', example: value },
    }

    const example = getExampleFromSchema(schema)
    expect(measurements).toBe(1)
    expect(example).toStrictEqual({ additionalProperty: value })
  })

  it('tries the next dictionary key if its selected value would exceed the padding budget', () => {
    const schema: SchemaObject = {
      type: 'object',
      minProperties: 2,
      propertyNames: { type: 'string', enum: ['cpu', 'memory', 'disk'] },
      additionalProperties: {
        type: 'object',
        oneOf: [
          { type: 'object', example: { values: [0] } },
          { type: 'object', example: { values: Array.from({ length: 2_000 }, () => 0) } },
        ],
      },
    }

    const example = getExampleFromSchema(schema, { compositionSelection: { 'memory.oneOf': 1 } })
    expect(example).toStrictEqual({ cpu: { values: [0] }, disk: { values: [0] } })
  })

  describe('additionalProperties', () => {
    it('allows any additonalProperty', () => {
      expect(
        getExampleFromSchema({
          type: 'object',
          additionalProperties: {},
        } as SchemaObject),
      ).toMatchObject({
        'additionalProperty': 'anything',
      })

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: true,
          }),
        ),
      ).toMatchObject({
        'additionalProperty': 'anything',
      })
    })

    it('adds an additionalProperty with specific types', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'integer',
            },
          }),
        ),
      ).toMatchObject({
        'additionalProperty': 1,
      })

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'boolean',
            },
          }),
        ),
      ).toMatchObject({
        'additionalProperty': true,
      })

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'boolean',
              default: false,
            },
          }),
        ),
      ).toMatchObject({
        'additionalProperty': false,
      })

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'string',
            },
          }),
        ),
      ).toMatchObject({
        'additionalProperty': '',
      })

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'object',
              properties: {
                foo: {
                  type: 'string',
                },
              },
            },
          }),
        ),
      ).toMatchObject({
        'additionalProperty': {
          foo: '',
        },
      })
    })

    it('uses x-additionalPropertiesName when provided', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'string',
              'x-additionalPropertiesName': 'customField',
            },
          }),
        ),
      ).toMatchObject({
        'customField': '',
      })

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'integer',
              'x-additionalPropertiesName': 'sensorId',
            },
          }),
        ),
      ).toMatchObject({
        'sensorId': 1,
      })

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'boolean',
              'x-additionalPropertiesName': 'isActive',
            },
          }),
        ),
      ).toMatchObject({
        'isActive': true,
      })
    })

    it('uses x-additionalPropertiesName with complex object types', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'object',
              'x-additionalPropertiesName': 'metadata',
              properties: {
                key: {
                  type: 'string',
                  example: 'version',
                },
                value: {
                  type: 'string',
                  example: '1.0.0',
                },
              },
            },
          }),
        ),
      ).toMatchObject({
        'metadata': {
          key: 'version',
          value: '1.0.0',
        },
      })
    })

    it('uses x-additionalPropertiesName with any type (additionalProperties: true)', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              'x-additionalPropertiesName': 'dynamicField',
            },
          }),
        ),
      ).toMatchObject({
        'dynamicField': null,
      })
    })

    it('uses x-additionalPropertiesName with empty object (additionalProperties: {})', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              'x-additionalPropertiesName': 'flexibleProperty',
            },
          }),
        ),
      ).toMatchObject({
        'flexibleProperty': null,
      })
    })

    it('trims whitespace from x-additionalPropertiesName', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'string',
              'x-additionalPropertiesName': '  trimmedField  ',
            },
          }),
        ),
      ).toMatchObject({
        'trimmedField': '',
      })
    })

    it('falls back to additionalProperty when x-additionalPropertiesName is empty string', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'string',
              'x-additionalPropertiesName': '',
            },
          }),
        ),
      ).toMatchObject({
        'additionalProperty': '',
      })
    })

    it('falls back to additionalProperty when x-additionalPropertiesName is only whitespace', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'string',
              'x-additionalPropertiesName': '   ',
            },
          }),
        ),
      ).toMatchObject({
        'additionalProperty': '',
      })
    })

    it('does not add additional properties when additionalProperties is false', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
            additionalProperties: false,
          }),
        ),
      ).toEqual({
        name: '',
      })
    })

    it('coerces the type when x-additionalPropertiesName is not a string', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'string',
              'x-additionalPropertiesName': 123,
            },
          }),
        ),
      ).toMatchObject({
        'additionalProperty': '',
      })

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'string',
              'x-additionalPropertiesName': null,
            },
          }),
        ),
      ).toMatchObject({
        'additionalProperty': '',
      })

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'string',
              'x-additionalPropertiesName': {},
            },
          }),
        ),
      ).toMatchObject({
        'additionalProperty': '',
      })
    })

    it('handles x-additionalPropertiesName with special characters', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'string',
              'x-additionalPropertiesName': 'field-name',
            },
          }),
        ),
      ).toMatchObject({
        'field-name': '',
      })

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'string',
              'x-additionalPropertiesName': 'field_name',
            },
          }),
        ),
      ).toMatchObject({
        'field_name': '',
      })

      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            additionalProperties: {
              type: 'string',
              'x-additionalPropertiesName': 'fieldName',
            },
          }),
        ),
      ).toMatchObject({
        'fieldName': '',
      })
    })

    it('works with x-additionalPropertiesName in nested schemas', () => {
      expect(
        getExampleFromSchema(
          coerceValue(SchemaObjectSchema, {
            type: 'object',
            properties: {
              config: {
                type: 'object',
                additionalProperties: {
                  type: 'string',
                  'x-additionalPropertiesName': 'setting',
                },
              },
            },
          }),
        ),
      ).toMatchObject({
        config: {
          'setting': '',
        },
      })
    })

    it('handles multiple additionalProperties with different x-additionalPropertiesName', () => {
      // This test demonstrates that the function correctly handles
      // the x-additionalPropertiesName extension in different contexts
      const schema1 = coerceValue(SchemaObjectSchema, {
        type: 'object',
        additionalProperties: {
          type: 'string',
          'x-additionalPropertiesName': 'tag',
        },
      })

      const schema2 = coerceValue(SchemaObjectSchema, {
        type: 'object',
        additionalProperties: {
          type: 'number',
          'x-additionalPropertiesName': 'score',
        },
      })

      expect(getExampleFromSchema(schema1)).toMatchObject({
        'tag': '',
      })

      expect(getExampleFromSchema(schema2)).toMatchObject({
        'score': 1,
      })
    })

    it('uses first propertyNames enum value as example key', () => {
      expect(
        getExampleFromSchema({
          type: 'object',
          additionalProperties: {
            type: 'string',
          },
          propertyNames: {
            type: 'string',
            enum: ['enabled', 'disabled'],
            title: 'DnssecStatus',
          },
        } as SchemaObject),
      ).toMatchObject({
        'enabled': '',
      })
    })

    it('uses first propertyNames enum value with integer values', () => {
      expect(
        getExampleFromSchema({
          type: 'object',
          additionalProperties: {
            type: 'integer',
          },
          propertyNames: {
            type: 'string',
            enum: ['cpu', 'memory', 'disk'],
          },
        } as SchemaObject),
      ).toMatchObject({
        'cpu': 1,
      })
    })

    it('prefers x-additionalPropertiesName over propertyNames', () => {
      expect(
        getExampleFromSchema({
          type: 'object',
          additionalProperties: {
            type: 'string',
            'x-additionalPropertiesName': 'customName',
          },
          propertyNames: {
            type: 'string',
            enum: ['foo', 'bar'],
          },
        } as SchemaObject),
      ).toMatchObject({
        'customName': '',
      })
    })

    it('falls back to default name when propertyNames has no enum', () => {
      expect(
        getExampleFromSchema({
          type: 'object',
          additionalProperties: {
            type: 'string',
          },
          propertyNames: {
            type: 'string',
            minLength: 1,
          },
        } as SchemaObject),
      ).toMatchObject({
        'additionalProperty': '',
      })
    })
  })

  it('works with anyOf', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          title: 'Foo',
          type: 'object',
          anyOf: [
            {
              type: 'object',
              required: ['a'],
              properties: {
                a: {
                  type: 'integer',
                  format: 'int32',
                },
              },
            },
            {
              type: 'object',
              required: ['b'],
              properties: {
                b: {
                  type: 'string',
                },
              },
            },
          ],
          required: ['c'],
          properties: {
            c: {
              type: 'boolean',
            },
          },
        }),
      ),
    ).toStrictEqual({
      a: 1,
      c: true,
    })
  })

  it('handles patternProperties', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'object',
          patternProperties: {
            '^(.*)$': {
              type: 'object',
              properties: {
                dataId: {
                  type: 'string',
                },
                link: {
                  anyOf: [
                    {
                      format: 'uri',
                      type: 'string',
                      example: 'https://example.com',
                    },
                    {
                      type: 'null',
                    },
                  ],
                },
              },
              required: ['dataId', 'link'],
            },
          },
        }),
      ),
    ).toStrictEqual({
      property: {
        dataId: '',
        link: 'https://example.com',
      },
    })
  })

  describe('circular references', () => {
    it('skips circular references', () => {
      const schema = {
        type: 'object',
        properties: {
          foobar: {
            type: 'object',
          },
        },
      } satisfies SchemaObject

      // Create a circular reference
      schema.properties!.foobar = schema

      // Circular references should be skipped entirely
      expect(getExampleFromSchema(schema)).toStrictEqual({})
    })

    it('skips circular references that expand horizontally', () => {
      const schema = {
        type: 'object',
        properties: {
          a: {},
          b: {},
          c: {},
          d: {},
          e: {},
          f: {},
          g: {},
          h: {},
          i: {},
          j: {},
          k: {},
          l: {},
          m: {},
          n: {},
          o: {},
          p: {},
          q: {},
          r: {},
          s: {},
          t: {},
          u: {},
          v: {},
          w: {},
          x: {},
          y: {},
          z: {},
        },
      } as any

      // Create a circular reference for each property
      schema.properties!.a = schema
      schema.properties!.b = schema
      schema.properties!.c = schema
      schema.properties!.d = schema
      schema.properties!.e = schema
      schema.properties!.f = schema
      schema.properties!.g = schema
      schema.properties!.h = schema
      schema.properties!.i = schema
      schema.properties!.j = schema
      schema.properties!.k = schema
      schema.properties!.l = schema
      schema.properties!.m = schema
      schema.properties!.n = schema
      schema.properties!.o = schema
      schema.properties!.p = schema
      schema.properties!.q = schema
      schema.properties!.r = schema
      schema.properties!.s = schema
      schema.properties!.t = schema
      schema.properties!.u = schema
      schema.properties!.v = schema
      schema.properties!.w = schema
      schema.properties!.x = schema
      schema.properties!.y = schema
      schema.properties!.z = schema

      // Circular references should be skipped entirely
      const example = getExampleFromSchema(schema)
      expect(example).toStrictEqual({})
    })
  })

  it('keeps deprecated properties', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              example: 'test',
            },
            oldField: {
              type: 'string',
              example: 'still on the wire',
              deprecated: true,
            },
          },
        }),
      ),
    ).toStrictEqual({
      name: 'test',
      oldField: 'still on the wire',
    })
  })

  it('generates a value for a deprecated root schema', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          deprecated: true,
          type: 'object',
          required: ['id'],
          properties: { id: { type: 'string' } },
        }),
      ),
    ).toStrictEqual({ id: '' })
  })

  it('keeps a required deprecated property', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          type: 'object',
          required: ['name', 'legacyName'],
          properties: {
            name: { type: 'string' },
            legacyName: { type: 'string', deprecated: true },
          },
        }),
      ),
    ).toStrictEqual({ name: '', legacyName: '' })
  })

  it.each(['read', 'write'] as const)('keeps deprecated properties while respecting %s mode', (mode) => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      deprecated: true,
      properties: {
        legacy: { type: 'string', deprecated: true, example: 'old' },
        id: { type: 'integer', deprecated: true, readOnly: true, example: 1 },
        secret: { type: 'string', deprecated: true, writeOnly: true, example: 's' },
      },
    })

    expect(getExampleFromSchema(schema, { mode })).toStrictEqual(
      mode === 'read' ? { legacy: 'old', id: 1 } : { legacy: 'old', secret: 's' },
    )
  })

  it('keeps required deprecated properties when omitting empty optional properties', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      type: 'object',
      required: ['legacy'],
      properties: {
        legacy: { type: 'string', deprecated: true },
        optional: { type: 'string', deprecated: true },
      },
    })

    expect(getExampleFromSchema(schema, { omitEmptyAndOptionalProperties: true })).toStrictEqual({ legacy: '' })
  })

  it('expands objects and arrays in arrays (without a type)', () => {
    expect(
      getExampleFromSchema(
        coerceValue(SchemaObjectSchema, {
          'type': 'array',
          'description': "The summary of user's quality of service (QoS) information.",
          'items': {
            // no `type: 'object'` here, but it's an object
            'properties': {
              'type': {
                'type': 'string',
                'enum': ['audio_input', 'audio_output', 'video_input'],
                'examples': ['audio_input'],
              },
              'details': {
                'type': 'object',
                'properties': {
                  'min_bitrate': {
                    'type': 'string',
                    'description': 'The minimum amount of bitrate, in Kbps.',
                    'examples': ['27.15 Kbps'],
                  },
                },
              },
              'foobar': {
                'type': 'array',
                'items': {
                  // no `type: 'array'` here, but it's an array
                  'items': {
                    'type': 'string',
                    'example': 'foobar',
                  },
                },
              },
            },
          },
        }),
      ),
    ).toStrictEqual([
      {
        'type': 'audio_input',
        'details': {
          'min_bitrate': '27.15 Kbps',
        },
        'foobar': [['foobar']],
      },
    ])
  })

  describe('example size budget', () => {
    /** A resolved component reference, the shape `snapshotSchema` hands to the generator. */
    const reference = (name: string, target: SchemaObject): SchemaObject =>
      ({ $ref: `#/components/schemas/${name}`, '$ref-value': target }) as unknown as SchemaObject

    /** An object with an `id` and several properties that reference the object itself. */
    const selfReferencing = (count: number, required: string[] = []): SchemaObject => {
      const properties: Record<string, SchemaObject> = { id: { type: 'integer', example: 1 } }
      const schema: SchemaObject = { type: 'object', required, properties }
      for (let index = 1; index <= count; index++) {
        properties[`a${index}`] = reference('A', schema)
      }
      return schema
    }

    /** Distinct schemas that all reference each other, so that no path repeats a schema for a long time. */
    const cluster = (size: number): SchemaObject[] => {
      const properties = Array.from(
        { length: size },
        (_, index): Record<string, SchemaObject> => ({ id: { type: 'integer', example: index } }),
      )
      const schemas = properties.map((own): SchemaObject => ({ type: 'object', properties: own }))
      properties.forEach((own, index) => {
        schemas.forEach((target, targetIndex) => {
          if (targetIndex !== index) {
            own[`m${targetIndex}`] = reference(`M${targetIndex}`, target)
          }
        })
      })
      return schemas
    }

    /** Reads a nested value, since these examples are too deep to type usefully. */
    const at = (value: unknown, ...path: string[]): unknown =>
      path.reduce<unknown>((current, key) => (current as Record<string, unknown> | undefined)?.[key], value)

    it('renders a schema with several references to itself at the deepest depth that fits', () => {
      const example = getExampleFromSchema(reference('A', selfReferencing(5)))

      expect(at(example, 'a5', 'a5', 'a5', 'id')).toBe(1)
      expect(at(example, 'a5', 'a5', 'a5', 'a5')).toStrictEqual({})
      expect(JSON.stringify(example).length).toBeLessThan(20_000)
    })

    it('cuts every branch of a dense cluster at the same depth', () => {
      const example = getExampleFromSchema(reference('M0', cluster(30)[0]!)) as Record<string, object>

      expect(at(example, 'm1', 'id')).toBe(1)
      expect(at(example, 'm29', 'id')).toBe(29)
      expect(at(example, 'm29', 'm1')).toStrictEqual({})
      expect(Object.keys(example.m1!)).toHaveLength(Object.keys(example.m29!).length)
      expect(JSON.stringify(example).length).toBeLessThan(20_000)
    })

    it('renders an example that fits without cutting anything', () => {
      const leaf: SchemaObject = { type: 'object', properties: { value: { type: 'string', example: 'x' } } }
      const level = (child: SchemaObject, name: string): SchemaObject => ({
        type: 'object',
        properties: Object.fromEntries(Array.from({ length: 8 }, (_, index) => [`p${index}`, reference(name, child)])),
      })

      // Too large for a shallower attempt, so this only renders in full under the full budget.
      const example = getExampleFromSchema(level(level(level(level(leaf, 'Leaf'), 'Fourth'), 'Third'), 'Second'))

      expect(at(example, 'p7', 'p7', 'p7', 'p7')).toStrictEqual({ value: 'x' })
    })

    it('keeps every property of a root too wide for a shallower attempt', () => {
      const child: SchemaObject = {
        type: 'object',
        properties: { a: { type: 'string' }, b: { type: 'string' }, c: { type: 'string' }, d: { type: 'string' } },
      }
      const properties = Object.fromEntries(Array.from({ length: 2_100 }, (_, index) => [`p${index}`, child]))

      const example = getExampleFromSchema({ type: 'object', properties }) as Record<string, unknown>

      expect(Object.keys(example)).toHaveLength(2_100)
    })

    it('keeps required properties in an example that does not fit', () => {
      const required = ['id', 'a1', 'a2', 'a3', 'a4', 'a5']

      const example = getExampleFromSchema(reference('A', selfReferencing(5, required)))

      // The attempt that fits has a depth cap of one, and fills required properties one level past it.
      expect(Object.keys(example as object)).toStrictEqual(required)
      expect(Object.keys(at(example, 'a5', 'a5') as object)).toStrictEqual(required)
      expect(at(example, 'a5', 'a5', 'a5')).toStrictEqual({})
      expect(JSON.stringify(example).length).toBeLessThan(20_000)
    })

    it.each([
      ['directly', { $dynamicRef: '#node' }],
      ['through array items', { type: 'array', items: { $dynamicRef: '#node' } }],
    ])('bounds a type that references itself dynamically %s', (_, child) => {
      const properties = Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((name) => [name, child]))
      const schema = {
        $dynamicAnchor: 'node',
        type: 'object',
        properties: { value: { type: 'string', example: 'leaf' }, ...properties },
      } as unknown as SchemaObject

      const example = getExampleFromSchema(schema)

      expect(at(example, 'value')).toBe('leaf')
      expect(JSON.stringify(example).length).toBeLessThan(20_000)
    })

    it('stops compositions that keep exhausting the search for required properties', () => {
      const properties: Record<string, SchemaObject> = {}
      const a = { allOf: [] as SchemaObject[] } as SchemaObject & { allOf: SchemaObject[] }
      const b = { allOf: [reference('A', a), reference('A', a)] } as SchemaObject
      a.allOf.push(reference('B', b), reference('B', b), { type: 'object', required: ['p1'], properties })
      for (let index = 1; index <= 5; index++) {
        properties[`p${index}`] = reference('A', a)
      }

      // Each of these visits used to walk ten thousand composition members.
      expect(getExampleFromSchema(reference('A', a))).toBeDefined()
    })

    it('does not mistake a small composition with a long search for a large example', () => {
      const y = { allOf: [] as SchemaObject[] } as SchemaObject & { allOf: SchemaObject[] }
      y.allOf.push({ oneOf: [reference('Y', y)] } as SchemaObject, { oneOf: [reference('Y', y)] } as SchemaObject)
      const schema = {
        type: 'object',
        allOf: [reference('Y', y)],
        properties: {
          id: { type: 'integer' },
          child: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              inner: { type: 'object', properties: { deep: { type: 'string', example: 'kept' } } },
            },
          },
        },
      } as SchemaObject

      expect(getExampleFromSchema(schema)).toStrictEqual({ id: 1, child: { name: '', inner: { deep: 'kept' } } })
    })

    it('does not show the depth marker at a shallower cut', () => {
      const schema = selfReferencing(5) as { properties: Record<string, SchemaObject> }
      schema.properties.meta = { description: 'Anything goes' } as SchemaObject

      expect(JSON.stringify(getExampleFromSchema(schema as SchemaObject))).not.toContain('Max Depth Exceeded')
    })

    it('gives the same example on repeated calls', () => {
      const child: SchemaObject = {
        type: 'object',
        properties: Object.fromEntries(Array.from({ length: 100 }, (_, index) => [`v${index}`, { type: 'string' }])),
      }
      const properties = Object.fromEntries(Array.from({ length: 120 }, (_, index) => [`p${index}`, { ...child }]))
      const schema: SchemaObject = { type: 'object', properties }

      const first = getExampleFromSchema(schema)

      expect(getExampleFromSchema(schema)).toStrictEqual(first)
      expect(getExampleFromSchema(schema)).toStrictEqual(first)
    })

    it('cuts a subtree the full-depth attempt already cached', () => {
      const deepest: SchemaObject = { type: 'object', properties: { value: { type: 'string', example: 'x' } } }
      const nested = Array.from({ length: 6 }).reduce<SchemaObject>(
        (child) => ({ type: 'object', properties: { next: child } }),
        deepest,
      )
      const { properties } = selfReferencing(5) as { properties: Record<string, SchemaObject> }

      const example = getExampleFromSchema({ type: 'object', properties: { inline: nested, ...properties } })

      expect(at(example, 'inline', 'next', 'next', 'next')).toBeDefined()
      expect(at(example, 'inline', 'next', 'next', 'next', 'next')).toBeUndefined()
    })

    it('records the evaluation of the attempt it kept', () => {
      const capture: ExampleEvaluationState = { stack: [] }

      const example = getExampleFromSchema(reference('A', selfReferencing(5)), { [EXAMPLE_EVALUATION]: capture })

      expect(capture.root?.value).toBe(example)
    })

    it('starts over after a walk throws', () => {
      const broken = { type: 'object', properties: {} } as SchemaObject
      Object.defineProperty(broken, 'properties', {
        enumerable: true,
        get: () => {
          throw new Error('unreadable schema')
        },
      })
      expect(() => getExampleFromSchema(broken)).toThrow('unreadable schema')

      // Joining the abandoned call would leave this example without its later branches.
      expect(at(getExampleFromSchema(reference('A', selfReferencing(5))), 'a5', 'a5', 'a5', 'id')).toBe(1)
    })
  })

  describe('maximum depth', () => {
    // Levels 0 through 10 render, so a leaf nested eleven deep is the first schema the walk truncates.
    // These mirror `MAX_LEVELS_DEEP` in the module, which is private: moving the cap without moving
    // these is meant to fail the boundary case below rather than pass quietly.
    const RENDERED_DEPTH = 10
    const TRUNCATED_DEPTH = 11

    /** Nest `depth` object schemas inside each other, chained through a `next` property. */
    const nestObjects = (depth: number, leaf: SchemaObject): SchemaObject =>
      depth === 0 ? leaf : { type: 'object', properties: { next: nestObjects(depth - 1, leaf) } }

    /** Nest `depth` array schemas inside each other, chained through `items`. */
    const nestArrays = (depth: number, leaf: SchemaObject): SchemaObject =>
      depth === 0 ? leaf : { type: 'array', items: nestArrays(depth - 1, leaf) }

    /** Follow a generated `next` chain down to the value the walk left at the bottom. */
    const deepestNext = (example: unknown): unknown => {
      let current = example
      while (current !== null && typeof current === 'object' && 'next' in current) {
        current = (current as { next: unknown }).next
      }
      return current
    }

    // Only the leaf is coerced, never the chain: coercion deep-clones, and some cases below depend on
    // the chain sharing object identity the way a dereferenced document does.
    /** Generate the example for `leaf` placed at the first depth the walk truncates. */
    const truncate = (leaf: unknown, options?: Parameters<typeof getExampleFromSchema>[1]): unknown =>
      deepestNext(getExampleFromSchema(nestObjects(TRUNCATED_DEPTH, coerceValue(SchemaObjectSchema, leaf)), options))

    /** Generate the example for `leaf` placed at the deepest level the walk still renders in full. */
    const render = (leaf: unknown): unknown =>
      deepestNext(getExampleFromSchema(nestObjects(RENDERED_DEPTH, coerceValue(SchemaObjectSchema, leaf))))

    it('renders the deepest level it reaches and truncates the next one', () => {
      // `const` pins the child so the two sides differ only by the boundary, not by their own depth.
      const leaf = { type: 'object', properties: { id: { type: 'string', const: 'kept' } } }

      expect(render(leaf)).toStrictEqual({ id: 'kept' })
      expect(truncate(leaf)).toStrictEqual({})
    })

    it('truncates an object schema with an empty object', () => {
      expect(truncate({ type: 'object', properties: { id: { type: 'string' } } })).toStrictEqual({})
    })

    it('truncates an array schema with an empty array', () => {
      expect(truncate({ type: 'array', items: { type: 'string' } })).toStrictEqual([])
    })

    it('truncates a schema that implies its container without declaring a type', () => {
      expect(truncate({ properties: { id: { type: 'string' } } })).toStrictEqual({})
      expect(truncate({ items: { type: 'string' } })).toStrictEqual([])
    })

    it('truncates a single-element type array like the bare type', () => {
      // `type: ['object']` is a legal spelling of `type: 'object'` and has to behave the same way.
      expect(truncate({ type: ['object'] })).toStrictEqual({})
      expect(truncate({ type: ['array'] })).toStrictEqual([])
    })

    it('truncates scalar schemas with a value of that type', () => {
      expect(truncate({ type: 'number' })).toBe(1)
      expect(truncate({ type: 'integer', minimum: 7 })).toBe(7)
      expect(truncate({ type: 'boolean' })).toBe(true)
      expect(truncate({ type: 'string' })).toBe('')
      expect(truncate({ type: 'null' })).toBe(null)
    })

    it('truncates a nullable union with null', () => {
      expect(truncate({ type: ['string', 'null'] })).toBe(null)
    })

    it('honors the emptyString option while truncating', () => {
      expect(truncate({ type: 'string' }, { emptyString: 'placeholder' })).toBe('placeholder')
    })

    it('prefers a declared value over a stand-in while truncating', () => {
      // The cap sits below the example precedence block, so a schema that says what it holds is taken
      // at its word rather than answered with an empty value it forbids.
      expect(truncate({ type: 'string', enum: ['active', 'archived'] })).toBe('active')
      expect(truncate({ type: 'string', const: 'v2' })).toBe('v2')
      expect(truncate({ type: 'object', example: { id: 'abc' } })).toStrictEqual({ id: 'abc' })
      expect(truncate({ type: 'object', examples: [{ id: 'first' }] })).toStrictEqual({ id: 'first' })
      expect(truncate({ type: 'string', default: 'fallback' })).toBe('fallback')
    })

    it('omits a truncated property the mode excludes', () => {
      // Omission is decided above the cap too, so a property the caller asked to leave out stays out
      // rather than coming back as a stand-in: its parent loses the key entirely.
      expect(truncate({ type: 'string', readOnly: true }, { mode: 'write' })).toStrictEqual({})
      expect(truncate({ type: 'string' }, { mode: 'write' })).toBe('')
    })

    it('truncates a multi-type union with a value of its first type', () => {
      expect(truncate({ type: ['integer', 'string'] })).toBe(1)
    })

    it('prefers a value declared inside a composition wrapper', () => {
      // `allOf: [$ref]` around an enum is the ordinary way a generated document attaches a description
      // to a shared type, and answering it with an empty string breaks the enum it wraps.
      expect(truncate({ oneOf: [{ type: 'string', enum: ['active', 'archived'] }] })).toBe('active')
      expect(truncate({ allOf: [{ type: 'string', const: 'v2' }] })).toBe('v2')
      expect(truncate({ allOf: [{ type: 'object', example: { id: 'abc' } }] })).toStrictEqual({ id: 'abc' })
    })

    it('truncates a nullable container with the container it names', () => {
      expect(truncate({ type: ['object', 'null'] })).toStrictEqual({})
      expect(truncate({ type: ['array', 'null'] })).toStrictEqual([])
    })

    it('gives up on a composition chain far longer than any document nests', () => {
      // The guard set doubles as the path length, so an absurd chain stops rather than growing the
      // stack. Sixty wrappers is past that bound; twelve, above, is not.
      const absurd = new Array(60).fill(null).reduce<unknown>((inner) => ({ allOf: [inner] }), {
        type: 'object',
        properties: {},
      })

      expect(truncate(absurd)).toBe(null)
    })

    it('truncates a composition wrapper with the container its members declare', () => {
      expect(truncate({ allOf: [{ type: 'object', properties: { id: { type: 'string' } } }] })).toStrictEqual({})
      expect(truncate({ anyOf: [{ type: 'array', items: { type: 'string' } }] })).toStrictEqual([])
      // A wrapper around a wrapper: unwrapping has to keep going rather than stop at the first hop.
      expect(
        truncate({ oneOf: [{ allOf: [{ type: 'object', properties: { id: { type: 'string' } } }] }] }),
      ).toStrictEqual({})
    })

    it('skips composition members that describe nothing', () => {
      // Order matters: a member that describes nothing must not clobber one that does, whichever side
      // of the merge it lands on.
      expect(truncate({ allOf: [{ description: 'no shape' }, { type: 'object', properties: {} }] })).toStrictEqual({})
      expect(truncate({ allOf: [{ type: 'object', properties: {} }, { description: 'no shape' }] })).toStrictEqual({})
    })

    it('truncates a composition nothing can describe with null', () => {
      // The walk answers an unrenderable composition with null, and null is the one value a `oneOf` of
      // nulls actually permits. A negative constraint says nothing a sentinel string could satisfy.
      expect(truncate({ oneOf: [{ type: 'null' }] })).toBe(null)
      expect(truncate({ not: { type: 'string' } })).toBe(null)
    })

    it('unwraps a composition however deeply it is nested', () => {
      // Inheritance chains in generated documents run many wrappers deep, and stopping early would put
      // a value of the wrong kind exactly where this fix exists to prevent one.
      const deeplyWrapped = new Array(12)
        .fill(null)
        .reduce<unknown>((inner) => ({ allOf: [inner] }), { type: 'object', properties: {} })

      expect(truncate(deeplyWrapped)).toStrictEqual({})
    })

    it('terminates on a composition that references itself', () => {
      // Unwrapping runs outside the walk's cycle guard, so its own guard is the only thing standing
      // between a self-referencing wrapper and a hang.
      const cyclic: Record<string, unknown> = {}
      cyclic.allOf = [cyclic]

      expect(truncate(cyclic)).toBe(null)
    })

    it('follows an explicit selection through an allOf-wrapped composition', () => {
      // The pickers key a wrapped choice by its ordinal within the allOf, so truncation has to build
      // the same key or it silently renders the wrong variant.
      const leaf = {
        allOf: [
          {
            oneOf: [
              { type: 'object', properties: { id: { type: 'string' } } },
              { type: 'array', items: { type: 'string' } },
            ],
          },
        ],
      }
      const selectionKey = new Array(TRUNCATED_DEPTH).fill('next').join('.')

      expect(truncate(leaf, { compositionSelection: { [`${selectionKey}.0.oneOf`]: 1 } })).toStrictEqual([])
    })

    it('truncates a composition of scalars with a scalar', () => {
      expect(truncate({ oneOf: [{ type: 'integer' }, { type: 'boolean' }] })).toBe(1)
    })

    it('follows an explicit composition selection while truncating', () => {
      // The picker chose the array variant, so the truncated value has to be an array too — otherwise
      // the rendered example changes kind purely because of how deep it sits.
      const leaf = {
        oneOf: [
          { type: 'object', properties: { id: { type: 'string' } } },
          { type: 'array', items: { type: 'string' } },
        ],
      }
      const selectionKey = new Array(TRUNCATED_DEPTH).fill('next').join('.')

      expect(truncate(leaf, { compositionSelection: { [`${selectionKey}.oneOf`]: 1 } })).toStrictEqual([])
    })

    it('keeps the required properties of a truncated object', () => {
      // A strict decoder rejects an object missing a required key, so an empty stand-in is not enough.
      const leaf = {
        type: 'object',
        required: ['field', 'operator', 'values', 'count'],
        properties: {
          field: { type: 'string', enum: ['price_id', 'item_id'] },
          operator: { type: 'string', const: 'includes' },
          values: { type: 'array', items: { type: 'string' } },
          count: { type: 'integer', default: 3 },
          note: { type: 'string', const: 'optional, so left out' },
        },
      }

      expect(truncate(leaf)).toStrictEqual({ field: 'price_id', operator: 'includes', values: [], count: 3 })
    })

    it.each(['example', 'default', 'const', 'enum', 'examples'] as const)(
      'preserves a required %s value equal to the depth marker',
      (keyword) => {
        const value = '[Max Depth Exceeded]'
        const leaf = {
          type: 'object',
          required: ['value'],
          properties: {
            value: { type: 'string', [keyword]: keyword === 'enum' || keyword === 'examples' ? [value] : value },
          },
        }

        expect(truncate(leaf)).toStrictEqual({ value })
      },
    )

    it('preserves a required variable value equal to the depth marker', () => {
      const leaf = {
        type: 'object',
        required: ['value'],
        properties: { value: { type: 'string', 'x-variable': 'value' } },
      }

      expect(truncate(leaf, { variables: { value: '[Max Depth Exceeded]' } })).toStrictEqual({
        value: '[Max Depth Exceeded]',
      })
    })

    it.each(['oneOf', 'anyOf'] as const)('collects required names only from the selected %s branch', (keyword) => {
      const leaf = {
        type: 'object',
        properties: { first: { type: 'string', const: 'a' }, second: { type: 'string', const: 'b' } },
        [keyword]: [
          { type: 'object', required: ['first'] },
          { type: 'object', required: ['second'] },
        ],
      }
      const nested = nestObjects(TRUNCATED_DEPTH, coerceValue(SchemaObjectSchema, leaf))
      const selectionKey = new Array(TRUNCATED_DEPTH).fill('next').join('.')

      // Reusing the schema catches required-name caches that ignore the selected branch.
      expect(deepestNext(getExampleFromSchema(nested))).toStrictEqual({ first: 'a' })
      expect(
        deepestNext(getExampleFromSchema(nested, { compositionSelection: { [`${selectionKey}.${keyword}`]: 1 } })),
      ).toStrictEqual({ second: 'b' })
      expect(deepestNext(getExampleFromSchema(nested))).toStrictEqual({ first: 'a' })
    })

    it('uses allOf choice paths when collecting required names', () => {
      const leaf = {
        type: 'object',
        allOf: [
          { properties: { first: { const: 'a' }, second: { const: 'b' } } },
          {
            oneOf: [
              { type: 'object', required: ['first'] },
              { type: 'object', required: ['second'] },
            ],
          },
        ],
      }
      const selectionKey = new Array(TRUNCATED_DEPTH).fill('next').join('.')

      expect(truncate(leaf)).toStrictEqual({ first: 'a' })
      expect(truncate(leaf, { compositionSelection: { [`${selectionKey}.0.oneOf`]: 1 } })).toStrictEqual({
        second: 'b',
      })
    })

    it('collects shared choice requirements at each allOf selection path', () => {
      const choice = coerceValue(SchemaObjectSchema, {
        oneOf: [
          { type: 'object', required: ['first'] },
          { type: 'object', required: ['second'] },
        ],
      })
      const leaf: SchemaObject = {
        type: 'object',
        properties: { first: { type: 'string', const: 'a' }, second: { type: 'string', const: 'b' } },
        allOf: [choice, choice],
      }
      const selectionKey = new Array(TRUNCATED_DEPTH).fill('next').join('.')

      expect(
        deepestNext(
          getExampleFromSchema(nestObjects(TRUNCATED_DEPTH, leaf), {
            compositionSelection: { [`${selectionKey}.1.oneOf`]: 1 },
          }),
        ),
      ).toStrictEqual({ first: 'a', second: 'b' })
    })

    it('consumes a selection while collecting nested union requirements', () => {
      const leaf = {
        type: 'object',
        properties: { first: { const: 'a' }, second: { const: 'b' }, outer: { const: 'unused' } },
        oneOf: [
          { type: 'object', required: ['outer'] },
          {
            oneOf: [
              { type: 'object', required: ['first'] },
              { type: 'object', required: ['second'] },
            ],
          },
        ],
      }
      const selectionKey = new Array(TRUNCATED_DEPTH).fill('next').join('.')

      expect(truncate(leaf, { compositionSelection: { [`${selectionKey}.oneOf`]: 1 } })).toStrictEqual({ first: 'a' })
    })

    it.each([
      ['read', 'writeOnly'],
      ['write', 'readOnly'],
    ] as const)('omits excluded members of a required primitive composition in %s mode', (mode, flag) => {
      const leaf = {
        type: 'object',
        required: ['value'],
        properties: { value: { allOf: [{ type: 'string', const: 'hidden', [flag]: true }] } },
      }

      expect(truncate(leaf, { mode })).toStrictEqual({ value: null })
    })

    it('substitutes a variable inside a required primitive composition', () => {
      const leaf = {
        type: 'object',
        required: ['value'],
        properties: { value: { allOf: [{ type: 'integer', 'x-variable': 'value' }] } },
      }

      expect(truncate(leaf, { variables: { value: '42' }, omitEmptyAndOptionalProperties: true })).toStrictEqual({
        value: 42,
      })
    })

    it('consumes a selection inside a required primitive composition', () => {
      const leaf = {
        type: 'object',
        required: ['value'],
        properties: {
          value: { oneOf: [{ const: 'outer' }, { oneOf: [{ const: 'first' }, { const: 'second' }] }] },
        },
      }
      const selectionKey = new Array(TRUNCATED_DEPTH).fill('next').join('.')

      expect(truncate(leaf, { compositionSelection: { [`${selectionKey}.value.oneOf`]: 1 } })).toStrictEqual({
        value: 'first',
      })
    })

    it('preserves an explicit depth marker inside a required primitive composition', () => {
      const leaf = {
        type: 'object',
        required: ['value'],
        properties: { value: { allOf: [{ const: '[Max Depth Exceeded]' }] } },
      }

      expect(truncate(leaf)).toStrictEqual({ value: '[Max Depth Exceeded]' })
    })

    it.each([9, 10, 11])('collects the rendered discriminator branch requirements at depth %i', (depth) => {
      const leaf = coerceValue(SchemaObjectSchema, {
        type: 'object',
        properties: { kind: { const: 'B' } },
        discriminator: { propertyName: 'kind', defaultMapping: 'A' },
        oneOf: [
          {
            $ref: '#/components/schemas/A',
            '$ref-value': { type: 'object', required: ['a'], properties: { a: { const: 'A' } } },
          },
          {
            $ref: '#/components/schemas/B',
            '$ref-value': { type: 'object', required: ['b'], properties: { b: { const: 'B' } } },
          },
        ],
      })

      expect(deepestNext(getExampleFromSchema(nestObjects(depth, leaf)))).toStrictEqual(
        depth > 10 ? { a: 'A' } : { kind: 'B', b: 'B' },
      )
      // The requirement collector must also account for a composition crossing the cap.
      expect(
        deepestNext(getExampleFromSchema(nestObjects(depth, coerceValue(SchemaObjectSchema, { allOf: [leaf] })))),
      ).toStrictEqual(depth >= 10 ? { a: 'A' } : { kind: 'B', b: 'B' })
    })

    it('keeps a discriminator required by a sibling composition member', () => {
      const leaf = {
        allOf: [
          { required: ['kind'] },
          {
            type: 'object',
            properties: { kind: { const: 'B' } },
            discriminator: { propertyName: 'kind', defaultMapping: 'A' },
            oneOf: [
              {
                $ref: '#/components/schemas/A',
                '$ref-value': { type: 'object', required: ['a'], properties: { a: { const: 'A' } } },
              },
              {
                $ref: '#/components/schemas/B',
                '$ref-value': { type: 'object', required: ['b'], properties: { b: { const: 'B' } } },
              },
            ],
          },
        ],
      }

      expect(truncate(leaf)).toStrictEqual({ kind: 'B', b: 'B' })
    })

    it.each([
      { kind: { const: 'B', writeOnly: true }, options: { mode: 'read' as const }, expected: { a: 'A' } },
      { kind: { const: 'B', readOnly: true }, options: { mode: 'write' as const }, expected: { a: 'A' } },
      { kind: { type: 'string' }, options: { emptyString: 'B' }, expected: { kind: 'B', b: 'B' } },
      { kind: { allOf: [{ type: 'string' }] }, options: { emptyString: 'B' }, expected: { kind: 'B', b: 'B' } },
      { kind: { 'x-variable': 'tag' }, options: { variables: { tag: 'B' } }, expected: { kind: 'B', b: 'B' } },
    ])('collects requirements from the evaluated discriminator $kind with $options', ({ kind, options, expected }) => {
      for (const depth of [9, 10, 11]) {
        const leaf = coerceValue(SchemaObjectSchema, {
          type: 'object',
          required: ['kind'],
          properties: { kind },
          discriminator: { propertyName: 'kind', defaultMapping: 'A' },
          oneOf: [
            { $ref: '#/components/schemas/A', '$ref-value': { required: ['a'], properties: { a: { const: 'A' } } } },
            { $ref: '#/components/schemas/B', '$ref-value': { required: ['b'], properties: { b: { const: 'B' } } } },
          ],
        })

        expect(deepestNext(getExampleFromSchema(nestObjects(depth, leaf), options))).toStrictEqual(expected)
        expect(
          deepestNext(
            getExampleFromSchema(nestObjects(depth, coerceValue(SchemaObjectSchema, { allOf: [leaf] })), options),
          ),
        ).toStrictEqual(expected)
      }
    })

    it('refreshes discriminator decisions when generated dates change between calls', () => {
      const leaf = coerceValue(SchemaObjectSchema, {
        type: 'object',
        required: ['kind'],
        properties: { kind: { type: 'string', format: 'date' } },
        discriminator: { propertyName: 'kind', defaultMapping: 'A', mapping: { '2026-01-01': 'A', '2027-01-01': 'B' } },
        oneOf: [
          { $ref: '#/components/schemas/A', '$ref-value': { required: ['a'], properties: { a: { const: 'A' } } } },
          { $ref: '#/components/schemas/B', '$ref-value': { required: ['b'], properties: { b: { const: 'B' } } } },
        ],
      })
      const nested = nestObjects(TRUNCATED_DEPTH, leaf)
      vi.useFakeTimers()
      try {
        vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
        expect(deepestNext(getExampleFromSchema(nested))).toStrictEqual({ kind: '2026-01-01', a: 'A' })
        vi.setSystemTime(new Date('2027-01-01T00:00:00Z'))
        expect(deepestNext(getExampleFromSchema(nested))).toStrictEqual({ kind: '2027-01-01', b: 'B' })
      } finally {
        vi.useRealTimers()
      }
    })

    it.each([
      { prefixItems: [{ type: 'string', const: 'one' }] },
      { allOf: [{ prefixItems: [{ type: 'string', const: 'one' }] }] },
    ])('leaves inferred tuple array items out past the cap: %j', (tuple) => {
      expect(truncate({ type: 'object', required: ['tuple'], properties: { tuple } })).toStrictEqual({ tuple: [] })
    })

    it('keeps only the required keys of a required child object', () => {
      const leaf = {
        type: 'object',
        required: ['child'],
        properties: {
          child: {
            type: 'object',
            required: ['id'],
            properties: { id: { type: 'string', const: 'kept' }, extra: { type: 'string', const: 'dropped' } },
          },
        },
      }

      expect(truncate(leaf)).toStrictEqual({ child: { id: 'kept' } })
    })

    it('terminates on an object that requires itself', () => {
      const node: Record<string, unknown> = { type: 'object', required: ['self'] }
      node.properties = { self: node }

      // The cycle guard drops the self-reference, the same answer the walk gives at any depth.
      expect(truncate(node)).toStrictEqual({})
    })

    it('leaves out required properties the full walk would leave out', () => {
      const leaf = {
        type: 'object',
        required: ['id', 'secret', 'old'],
        properties: {
          id: { type: 'string', const: 'kept' },
          secret: { type: 'string', const: 'hidden', writeOnly: true },
          old: { type: 'string', const: 'retired', deprecated: true },
        },
      }

      // Deprecated properties are kept, the way the full walk keeps them.
      expect(truncate(leaf, { mode: 'read' })).toStrictEqual({ id: 'kept', old: 'retired' })
    })

    it.each([
      ['read', 'writeOnly'],
      ['write', 'readOnly'],
    ] as const)('ignores requirements within a %s-mode excluded composition member', (mode, flag) => {
      const leaf = {
        type: 'object',
        properties: { id: { const: 'kept' }, direct: { const: 'omitted' }, nested: { const: 'omitted' } },
        allOf: [{ [flag]: true, required: ['direct'], allOf: [{ required: ['nested'] }] }, { required: ['id'] }],
      }

      expect(truncate(leaf, { mode })).toStrictEqual({ id: 'kept' })
    })

    it('keeps required properties an object declares through allOf', () => {
      const leaf = {
        type: 'object',
        allOf: [{ type: 'object', required: ['id'], properties: { id: { type: 'string', const: 'ok' } } }],
      }

      expect(truncate(leaf)).toStrictEqual({ id: 'ok' })
    })

    // Keep raw JSON Schema keywords in these fixtures: coercion drops $defs before dynamic scope can read it.
    it.each(['object', undefined] as const)(
      'keeps shared requirements through a dynamic allOf member with type %s',
      (type) => {
        const leaf = {
          type,
          $defs: {
            Base: {
              $dynamicAnchor: 'Base',
              type: 'object',
              properties: { id: { const: 'ok' }, optional: { const: 'omitted' } },
            },
          },
          allOf: [{ required: ['id'] }, { $dynamicRef: '#Base' }],
        }

        expect(
          deepestNext(getExampleFromSchema(nestObjects(TRUNCATED_DEPTH, leaf as unknown as SchemaObject))),
        ).toStrictEqual({ id: 'ok' })
      },
    )

    it.each(['object', undefined] as const)(
      'collects requirements from a dynamic allOf member with type %s',
      (type) => {
        const leaf = {
          type,
          $defs: { Base: { $dynamicAnchor: 'Base', required: ['id'] } },
          allOf: [{ properties: { id: { const: 'ok' }, optional: { const: 'omitted' } } }, { $dynamicRef: '#Base' }],
        }

        expect(
          deepestNext(getExampleFromSchema(nestObjects(TRUNCATED_DEPTH, leaf as unknown as SchemaObject))),
        ).toStrictEqual({ id: 'ok' })
      },
    )

    it('preserves required primitive composition rules through a dynamic reference', () => {
      const leaf = {
        type: 'object',
        $defs: {
          Value: { $dynamicAnchor: 'Value', oneOf: [{ type: 'string', 'x-variable': 'value' }] },
          Empty: { $dynamicAnchor: 'Empty' },
        },
        required: ['value', 'empty'],
        properties: { value: { $dynamicRef: '#Value' }, empty: { $dynamicRef: '#Empty' } },
      }

      expect(
        deepestNext(
          getExampleFromSchema(nestObjects(TRUNCATED_DEPTH, leaf as unknown as SchemaObject), {
            variables: { value: 'resolved' },
          }),
        ),
      ).toStrictEqual({ value: 'resolved', empty: null })
    })

    it.each([false, true])(
      'collects shared template requirements under distinct dynamic bindings (reverse: %s)',
      (reverse) => {
        const template = {
          $id: 'urn:template',
          $defs: { Item: { $dynamicAnchor: 'Item', type: 'object' } },
          allOf: [{ $dynamicRef: '#Item' }],
        }
        const bindings = ['a', 'b'].map((name) => ({
          $id: `urn:binding:${name}`,
          $defs: { Item: { $dynamicAnchor: 'Item', type: 'object', required: [name] } },
          allOf: [{ $ref: 'urn:template', '$ref-value': template }],
        }))
        const leaf = {
          type: 'object',
          properties: { a: { const: 'a' }, b: { const: 'b' }, optional: { const: 'omitted' } },
          allOf: reverse ? [...bindings].reverse() : bindings,
        }

        expect(
          deepestNext(getExampleFromSchema(nestObjects(TRUNCATED_DEPTH, leaf as unknown as SchemaObject))),
        ).toStrictEqual({ a: 'a', b: 'b' })
      },
    )

    it('collects requirements against the resource that declares a dynamic allOf reference', () => {
      const leaf = {
        type: 'object',
        allOf: [
          { properties: { id: { const: 'kept' }, optional: { const: 'omitted' } } },
          {
            $id: 'urn:inner',
            $defs: { Base: { $dynamicAnchor: 'Base', required: ['id'] } },
            $dynamicRef: '#Base',
          },
        ],
      }

      expect(
        deepestNext(getExampleFromSchema(nestObjects(TRUNCATED_DEPTH, leaf as unknown as SchemaObject))),
      ).toStrictEqual({ id: 'kept' })
    })

    it('bounds recursive dynamic composition while collecting required names', () => {
      const leaf = {
        type: 'object',
        $dynamicAnchor: 'Node',
        required: ['id'],
        properties: { id: { const: 'ok' }, optional: { const: 'omitted' } },
        allOf: [{ $dynamicRef: '#Node' }],
      }

      expect(
        deepestNext(getExampleFromSchema(nestObjects(TRUNCATED_DEPTH, leaf as unknown as SchemaObject))),
      ).toStrictEqual({ id: 'ok' })
    })

    it('keeps a required property whose definition lives in another allOf member', () => {
      const base = { type: 'object', properties: { id: { type: 'string', const: 'ok' }, note: { type: 'string' } } }
      const extension = { required: ['id'] }

      expect(truncate({ allOf: [base, extension] })).toStrictEqual({ id: 'ok' })
      expect(truncate({ type: 'object', allOf: [extension, base] })).toStrictEqual({ id: 'ok' })
    })

    it.each([8, 9, 10, 11])('preserves shared requirements across composition wrappers at depth %i', (depth) => {
      const leaf = coerceValue(SchemaObjectSchema, {
        allOf: [
          { required: ['id'] },
          { type: 'object', allOf: [{ properties: { id: { type: 'string' }, optional: { type: 'string' } } }] },
        ],
      })

      expect(deepestNext(getExampleFromSchema(nestObjects(depth, leaf)))).toStrictEqual(
        depth === 8 ? { id: '', optional: '' } : { id: '' },
      )
    })

    it.each([
      ['read', 'writeOnly'],
      ['write', 'readOnly'],
    ] as const)('keeps shared required properties with optional omission in %s mode', (mode, excludedFlag) => {
      const leaf = {
        type: 'object',
        allOf: [
          { required: ['id', 'hidden'] },
          {
            properties: {
              id: { type: 'string' },
              hidden: { type: 'string', [excludedFlag]: true },
              optional: { type: 'string' },
            },
          },
        ],
      }

      expect(truncate(leaf, { omitEmptyAndOptionalProperties: true, mode })).toStrictEqual({ id: '' })
    })

    it('keeps the required properties of the selected oneOf variant only', () => {
      const leaf = {
        type: 'object',
        oneOf: [
          { required: ['first'], properties: { first: { type: 'string', const: 'a' } } },
          { required: ['second'], properties: { second: { type: 'string', const: 'b' } } },
        ],
      }

      expect(truncate(leaf)).toStrictEqual({ first: 'a' })
    })

    it('bounds the stand-in for a branching chain of shared schemas', () => {
      // Every link requires two properties pointing at the same next link, so without a shared budget
      // the stand-in would double with each of the forty links. Built by hand rather than through
      // `truncate`, whose coercion deep-clones and would expand the shared links itself.
      let link: SchemaObject = { type: 'string', const: 'leaf' }
      for (let index = 0; index < 40; index++) {
        link = { type: 'object', required: ['left', 'right'], properties: { left: link, right: link } }
      }

      /** Count every key in the generated value, however deeply nested. */
      const countKeys = (value: unknown): number =>
        value !== null && typeof value === 'object'
          ? Object.values(value).reduce<number>((total, child) => total + 1 + countKeys(child), 0)
          : 0

      const example = deepestNext(getExampleFromSchema(nestObjects(TRUNCATED_DEPTH, link)))

      expect(countKeys(example)).toBeGreaterThan(0)
      expect(countKeys(example)).toBeLessThanOrEqual(10_000)
    })

    it.each([
      ['typed', { type: 'object' }],
      ['untyped', {}],
    ] as const)('bounds an %s allOf chain that lists each member twice', (_, wrapper) => {
      // Each link lists the same next link twice, so walking every route to the leaf would take 2^links
      // steps. Built by hand for the same reason as the branching case above.
      const chain = (links: number): SchemaObject => {
        let link: SchemaObject = {
          type: 'object',
          required: ['id'],
          properties: { id: { type: 'string', const: 'ok' } },
        }
        for (let index = 0; index < links; index++) {
          link = { ...wrapper, allOf: [link, link] } as SchemaObject
        }
        return link
      }

      // A short chain still reaches the leaf and keeps its required key.
      expect(deepestNext(getExampleFromSchema(nestObjects(TRUNCATED_DEPTH, chain(4))))).toStrictEqual({ id: 'ok' })
      // A long one finishes within the step budget and still answers with an object.
      expect(deepestNext(getExampleFromSchema(nestObjects(TRUNCATED_DEPTH, chain(40))))).toBeTypeOf('object')
    })

    it('keeps required properties named like Object.prototype members', () => {
      const leaf = {
        type: 'object',
        required: ['constructor', 'toString', 'id'],
        properties: {
          constructor: { type: 'string', const: 'a' },
          toString: { type: 'string', const: 'b' },
          id: { type: 'string', const: 'ok' },
        },
      }

      expect(Object.entries(truncate(leaf) as object)).toStrictEqual([
        ['constructor', 'a'],
        ['toString', 'b'],
        ['id', 'ok'],
      ])
    })

    it('combines the definitions of a property repeated across allOf members', () => {
      const leaf = {
        type: 'object',
        required: ['child'],
        allOf: [
          { properties: { child: { type: 'object' } } },
          {
            properties: {
              child: { type: 'object', required: ['id'], properties: { id: { type: 'string', const: 'ok' } } },
            },
          },
        ],
      }

      expect(truncate(leaf)).toStrictEqual({ child: { id: 'ok' } })
    })

    it('refines a required property an earlier member of an untyped allOf already filled', () => {
      // The first member describes `child` on its own and fills it with an empty object, so the
      // refinement in the second member has to be merged into that key rather than skipped.
      const leaf = {
        allOf: [
          { type: 'object', required: ['child'], properties: { child: { type: 'object' } } },
          {
            type: 'object',
            properties: {
              child: { type: 'object', required: ['id'], properties: { id: { type: 'string', const: 'ok' } } },
            },
          },
        ],
      }

      expect(truncate(leaf)).toStrictEqual({ child: { id: 'ok' } })
    })

    it('describes a property collected from an allOf choice member at that member’s selection path', () => {
      const leaf = {
        type: 'object',
        allOf: [
          {
            oneOf: [
              {
                type: 'object',
                required: ['child'],
                properties: {
                  child: {
                    oneOf: [
                      { type: 'string', const: 'first' },
                      { type: 'string', const: 'second' },
                    ],
                  },
                },
              },
            ],
          },
        ],
      }
      const selectionKey = new Array(TRUNCATED_DEPTH).fill('next').join('.')

      expect(truncate(leaf)).toStrictEqual({ child: 'first' })
      expect(truncate(leaf, { compositionSelection: { [`${selectionKey}.0.child.oneOf`]: 1 } })).toStrictEqual({
        child: 'second',
      })
    })

    it.each([
      ['read', 'writeOnly'],
      ['write', 'readOnly'],
    ] as const)('leaves out a required property of an allOf member flagged %s-excluded (%s)', (mode, flag) => {
      // The flag sits on the member, not the property, and the walk drops the whole member.
      const leaf = {
        type: 'object',
        allOf: [
          {
            type: 'object',
            [flag]: true,
            required: ['secret'],
            properties: { secret: { type: 'string', const: 'hidden' } },
          },
        ],
      }

      expect(truncate(leaf, { mode })).toStrictEqual({})
    })

    it('consumes a composition selection before descending into the selected variant', () => {
      // The outer selection picks the nested union, which must then fall back to its own first
      // variant rather than be steered by the outer key a second time.
      const leaf = {
        type: 'object',
        oneOf: [
          { type: 'object', required: ['outer'], properties: { outer: { const: 'unused' } } },
          {
            oneOf: [
              { type: 'object', required: ['first'], properties: { first: { const: 'a' } } },
              { type: 'object', required: ['second'], properties: { second: { const: 'b' } } },
            ],
          },
        ],
      }
      const selectionKey = new Array(TRUNCATED_DEPTH).fill('next').join('.')

      expect(truncate(leaf, { compositionSelection: { [`${selectionKey}.oneOf`]: 1 } })).toStrictEqual({ first: 'a' })
    })

    it.each([
      ['an empty schema', {}],
      ['a boolean true schema', true],
      ['an empty selected schema', { oneOf: [{}] }],
    ])('keeps a required property whose schema is %s as null', (_, value) => {
      const leaf = { type: 'object', required: ['value'], properties: { value } }

      expect(truncate(leaf)).toStrictEqual({ value: null })
    })

    it('substitutes a variable for a required property', () => {
      const leaf = {
        type: 'object',
        required: ['value'],
        properties: { value: { type: 'integer', 'x-variable': 'value' } },
      }

      expect(truncate(leaf, { variables: { value: '42' } })).toStrictEqual({ value: 42 })
    })

    it('converts a required binary property to a file when asked to', () => {
      const leaf = {
        type: 'object',
        required: ['upload'],
        properties: { upload: { type: 'string', format: 'binary' } },
      }

      const example = truncate(leaf, { binaryAsFile: true }) as { upload: unknown }

      expect(example.upload).toBeInstanceOf(File)
    })

    it('stops filling required properties at a bounded depth', () => {
      // Every object requires the next, far past the cap. The walk stops at a fixed depth and the
      // innermost object it reaches stands in empty, rather than following the chain to its end.
      let link: SchemaObject = { type: 'string', const: 'leaf' }
      for (let index = 0; index < 60; index++) {
        link = { type: 'object', required: ['next'], properties: { next: link } }
      }

      const innermost = deepestNext(getExampleFromSchema(link))

      expect(innermost).toStrictEqual({})
    })

    it('keeps the sentinel when the schema declares no shape', () => {
      expect(truncate({ description: 'anything goes' })).toBe('[Max Depth Exceeded]')
    })

    it('leaves no sentinel in a chain that alternates objects and arrays', () => {
      // Whichever container the cap lands on has to be replaced by one of the same kind, so a mixed
      // chain comes back clean wherever the cut falls.
      const alternating = (depth: number): SchemaObject => {
        if (depth === 0) {
          return { type: 'string' }
        }
        return depth % 2 === 0
          ? { type: 'object', properties: { next: alternating(depth - 1) } }
          : { type: 'array', items: alternating(depth - 1) }
      }

      expect(JSON.stringify(getExampleFromSchema(alternating(30)))).not.toContain('Max Depth Exceeded')
    })

    it('truncates every level of a chain deeper than the cap', () => {
      // Nesting far past the boundary still ends in exactly one stand-in, at the first truncated level.
      const example = getExampleFromSchema(nestArrays(30, { type: 'string' }))

      let expected: unknown = []
      for (let depth = 0; depth < TRUNCATED_DEPTH; depth++) {
        expected = [expected]
      }
      expect(example).toStrictEqual(expected)
    })

    it('does not let a truncated value stand in for a shallower use of the same schema', () => {
      // Results are cached by schema identity under a key that carries no level, and an `allOf` member
      // climbs a level without growing the schema path. So a schema rendered just above the cap in one
      // chain shares its key with the same schema used at the top of the document, and without care the
      // shallow use is served the truncated result. `$ref` resolution hands back one shared node, which
      // is what the reused object here stands for — `coerceValue` would clone it and hide the problem.
      const shared = {
        type: 'object',
        properties: { inner: { type: 'object', properties: { id: { type: 'string' } } } },
      }
      const wrap = (depth: number, leaf: unknown): unknown => (depth === 0 ? leaf : wrap(depth - 1, { allOf: [leaf] }))

      // The wrapped copy renders one level above the cap, so its own child truncates; the second member
      // is the very same object, reached at the top.
      const root = { allOf: [wrap(RENDERED_DEPTH - 1, shared), shared] } as unknown as SchemaObject

      expect(getExampleFromSchema(root)).toStrictEqual({ inner: { id: '' } })
    })

    it('does not let a truncated scalar stand in for a shallower use of the same schema', () => {
      // The same hazard with a scalar leaf, which reaches the cap through a different branch than the
      // container case above and so needs its own guard against the cache.
      const shared = { type: 'object', properties: { inner: { allOf: [{ type: 'string', const: 'v2' }] } } }
      const wrap = (depth: number, leaf: unknown): unknown => (depth === 0 ? leaf : wrap(depth - 1, { allOf: [leaf] }))
      const root = { allOf: [wrap(RENDERED_DEPTH - 1, shared), shared] } as unknown as SchemaObject

      expect(getExampleFromSchema(root)).toStrictEqual({ inner: 'v2' })
    })
  })

  describe('caching', () => {
    it('returns different results when different options are passed', () => {
      const schema = coerceValue(SchemaObjectSchema, {
        type: 'object',
        required: ['name'],
        properties: {
          name: {
            type: 'string',
          },
          age: {
            type: 'number',
          },
          email: {
            type: 'string',
          },
        },
      })

      const withoutOmit = getExampleFromSchema(schema, {
        omitEmptyAndOptionalProperties: false,
      })
      const withOmit = getExampleFromSchema(schema, {
        omitEmptyAndOptionalProperties: true,
      })
      const withoutOmitAgain = getExampleFromSchema(schema, {
        omitEmptyAndOptionalProperties: false,
      })

      expect(withoutOmit).toStrictEqual({
        name: '',
        age: 1,
        email: '',
      })
      expect(withOmit).toStrictEqual({
        name: '',
      })
      expect(withoutOmitAgain).toStrictEqual({
        name: '',
        age: 1,
        email: '',
      })
    })

    it('returns the same cached object reference for identical calls', () => {
      const schema = coerceValue(SchemaObjectSchema, {
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              id: {
                type: 'number',
                example: 123,
              },
              name: {
                type: 'string',
                example: 'John Doe',
              },
            },
          },
        },
      })

      const firstCall = getExampleFromSchema(schema)
      const secondCall = getExampleFromSchema(schema)
      const thirdCall = getExampleFromSchema(schema)

      // All calls should return the exact same object reference from cache
      expect(firstCall).toBe(secondCall)
      expect(secondCall).toBe(thirdCall)

      // Verify the nested object is also cached
      expect((firstCall as any).user).toBe((secondCall as any).user)
      expect((secondCall as any).user).toBe((thirdCall as any).user)
    })
  })

  describe('required-only oneOf alternatives', () => {
    const idOrRepository = {
      type: 'object',
      properties: { id: { type: 'integer' }, owner: { type: 'string' }, repo: { type: 'string' } },
      oneOf: [{ required: ['id'] }, { required: ['owner', 'repo'] }],
    }
    const idOrRepositoryProperties = idOrRepository.properties

    type Row = {
      name: string
      schema: unknown
      /** The schema the example is validated against, when the generator input carries resolved references. */
      validator?: unknown
      selection: Record<string, number>
      expected: unknown
    }

    const rows: Row[] = [
      { name: 'first alternative', schema: idOrRepository, selection: {}, expected: { id: 1 } },
      {
        name: 'second alternative',
        schema: idOrRepository,
        selection: { oneOf: 1 },
        expected: { owner: '', repo: '' },
      },
      {
        name: 'a parent that requires a property',
        schema: {
          ...idOrRepository,
          required: ['type'],
          properties: { ...idOrRepositoryProperties, type: { type: 'string', enum: ['Issue'] } },
        },
        selection: { oneOf: 1 },
        expected: { type: 'Issue', owner: '', repo: '' },
      },
      {
        name: 'three alternatives',
        schema: {
          type: 'object',
          required: ['language'],
          properties: {
            language: { type: 'string' },
            repositories: { type: 'array', items: { type: 'string' } },
            repository_lists: { type: 'array', items: { type: 'string' } },
            repository_owners: { type: 'array', items: { type: 'string' } },
          },
          oneOf: [
            { required: ['repositories'] },
            { required: ['repository_lists'] },
            { required: ['repository_owners'] },
          ],
        },
        selection: { oneOf: 2 },
        expected: { language: '', repository_owners: [''] },
      },
      {
        name: 'an alternative that shares a required property with the selected one',
        schema: {
          type: 'object',
          properties: { a: { type: 'string' }, b: { type: 'string' } },
          oneOf: [{ required: ['a'] }, { required: ['a', 'b'] }],
        },
        selection: {},
        expected: { a: '' },
      },
      {
        name: 'alternatives that also forbid the other property',
        schema: {
          type: 'object',
          properties: { a: { type: 'string' }, b: { type: 'string' } },
          oneOf: [
            { required: ['a'], not: { required: ['b'] } },
            { required: ['b'], not: { required: ['a'] } },
          ],
        },
        selection: { oneOf: 1 },
        expected: { b: '' },
      },
      {
        name: 'a selected alternative that declares the property another alternative requires',
        schema: {
          type: 'object',
          oneOf: [
            { required: ['a'], properties: { a: { type: 'string' }, b: { type: 'string' } } },
            { required: ['b'] },
          ],
        },
        selection: {},
        expected: { a: '' },
      },
      {
        name: 'property names that match Object.prototype members',
        schema: {
          type: 'object',
          properties: { constructor: { type: 'string' }, toString: { type: 'string' } },
          oneOf: [{ required: ['constructor'] }, { required: ['toString'] }],
        },
        selection: { oneOf: 1 },
        expected: { toString: '' },
      },
      {
        name: 'a property of a nested object',
        schema: { type: 'object', required: ['target'], properties: { target: idOrRepository } },
        selection: { 'target.oneOf': 1 },
        expected: { target: { owner: '', repo: '' } },
      },
      {
        name: 'a oneOf next to the properties in an allOf',
        schema: {
          allOf: [{ type: 'object', properties: idOrRepositoryProperties }, { oneOf: idOrRepository.oneOf }],
        },
        selection: { '0.oneOf': 1 },
        expected: { owner: '', repo: '' },
      },
      {
        name: 'a oneOf next to the properties in a typed allOf',
        schema: {
          type: 'object',
          allOf: [{ type: 'object', properties: idOrRepositoryProperties }, { oneOf: idOrRepository.oneOf }],
        },
        selection: {},
        expected: { id: 1 },
      },
      {
        name: 'a name that the object requires',
        schema: { ...idOrRepository, required: ['owner'] },
        selection: {},
        expected: { id: 1, owner: '' },
      },
      {
        name: 'a name that an allOf member requires',
        schema: { type: 'object', allOf: [{ type: 'object', required: ['owner'] }, idOrRepository] },
        selection: {},
        expected: { id: 1, owner: '' },
      },
      {
        name: 'alternatives that are references',
        schema: {
          type: 'object',
          properties: idOrRepositoryProperties,
          oneOf: [
            { $ref: '#/components/schemas/ById', '$ref-value': { required: ['id'] } },
            { $ref: '#/components/schemas/ByRepository', '$ref-value': { required: ['owner', 'repo'] } },
          ],
        },
        validator: idOrRepository,
        selection: { oneOf: 1 },
        expected: { owner: '', repo: '' },
      },
    ]

    it.each(rows)(
      'generates an example that matches only the selected oneOf alternative for $name',
      ({ schema, validator = schema, selection, expected }) => {
        const example = getExampleFromSchema(coerceValue(SchemaObjectSchema, schema), {
          mode: 'write',
          compositionSelection: selection,
        })

        expect(example).toStrictEqual(expected)
        expect(new Ajv2020({ strict: false, ownProperties: true }).validate(validator as object, example)).toBe(true)
      },
    )

    it.each([
      {
        name: 'anyOf alternatives, which may match together',
        schema: {
          type: 'object',
          properties: { a: { type: 'string' }, b: { type: 'string' } },
          anyOf: [{ required: ['a'] }, { required: ['b'] }],
        },
        expected: { a: '', b: '' },
      },
      {
        name: 'alternatives that tell themselves apart by a constant',
        schema: {
          type: 'object',
          oneOf: [
            { required: ['kind'], properties: { kind: { const: 'a' }, x: { type: 'string' } } },
            { required: ['kind', 'x'], properties: { kind: { const: 'b' }, x: { type: 'string' } } },
          ],
        },
        expected: { kind: 'a', x: '' },
      },
      {
        name: 'properties that no alternative requires',
        schema: { ...idOrRepository, properties: { ...idOrRepositoryProperties, note: { type: 'string' } } },
        expected: { id: 1, note: '' },
      },
    ])('leaves the optional properties of $name alone', ({ schema, expected }) => {
      const example = getExampleFromSchema(coerceValue(SchemaObjectSchema, schema), { mode: 'write' })

      expect(example).toStrictEqual(expected)
      expect(new Ajv2020({ strict: false, ownProperties: true }).validate(schema, example)).toBe(true)
    })

    it('keeps the selection per call and leaves the schema untouched', () => {
      const schema = coerceValue(SchemaObjectSchema, idOrRepository)
      const input = structuredClone(schema)

      // The same schema object is reused so a cache that ignores the selection would repeat the first answer.
      expect(getExampleFromSchema(schema, { compositionSelection: { oneOf: 1 } })).toStrictEqual({
        owner: '',
        repo: '',
      })
      expect(getExampleFromSchema(schema)).toStrictEqual({ id: 1 })
      expect(getExampleFromSchema(schema, { compositionSelection: { oneOf: 1 } })).toStrictEqual({
        owner: '',
        repo: '',
      })
      expect(schema).toStrictEqual(input)
    })

    it('handles a union with thousands of alternatives', () => {
      const names = Array.from({ length: 2_000 }, (_, index) => `p${index}`)
      const schema = {
        type: 'object',
        properties: Object.fromEntries(names.map((name) => [name, { type: 'string' }])),
        oneOf: names.map((name) => ({ required: [name] })),
      }

      expect(getExampleFromSchema(coerceValue(SchemaObjectSchema, schema))).toStrictEqual({ p0: '' })
    })
  })

  describe('x-order', () => {
    it('orders properties by their x-order value', () => {
      const schema = coerceValue(SchemaObjectSchema, {
        type: 'object',
        properties: {
          name: { type: 'string', 'x-order': 1 },
          description: { type: 'string', 'x-order': 3 },
          diameter: { type: 'number', 'x-order': 2 },
        },
      })

      expect(Object.keys(getExampleFromSchema(schema) as object)).toEqual(['name', 'diameter', 'description'])
    })

    it('places properties with x-order before those without, keeping insertion order for the rest', () => {
      const schema = coerceValue(SchemaObjectSchema, {
        type: 'object',
        properties: {
          alpha: { type: 'string' },
          beta: { type: 'string', 'x-order': 2 },
          gamma: { type: 'string' },
          delta: { type: 'string', 'x-order': 1 },
        },
      })

      expect(Object.keys(getExampleFromSchema(schema) as object)).toEqual(['delta', 'beta', 'alpha', 'gamma'])
    })

    it('sorts x-order numerically, not lexically', () => {
      const schema = coerceValue(SchemaObjectSchema, {
        type: 'object',
        properties: {
          a: { type: 'string', 'x-order': 10 },
          b: { type: 'string', 'x-order': 2 },
          c: { type: 'string', 'x-order': 1 },
        },
      })

      expect(Object.keys(getExampleFromSchema(schema) as object)).toEqual(['c', 'b', 'a'])
    })
  })

  describe('$dynamicRef resolution', () => {
    // Cast helper so tests can use the untyped 2020-12 keywords ($defs) and a magic-proxy-style $ref-value.
    const dyn = (value: Record<string, unknown>) => value as unknown as SchemaObject

    // A shared generic pagination template. Its item type is a $dynamicRef whose fallback matches nothing.
    const paginatedTemplate = {
      $id: 'urn:template',
      $defs: { itemType: { $dynamicAnchor: 'itemType', not: {} } },
      type: 'object',
      required: ['items', 'total'],
      properties: {
        items: { type: 'array', items: { $dynamicRef: '#itemType' } },
        total: { type: 'integer', minimum: 0 },
      },
    }

    // A response specializing the template by binding itemType through a sibling $ref (as the magic proxy stores it).
    const responseBinding = (itemSchema: Record<string, unknown>) =>
      dyn({
        $id: 'urn:response',
        $defs: { itemType: { $dynamicAnchor: 'itemType', ...itemSchema } },
        '$ref': 'urn:template',
        '$ref-value': paginatedTemplate,
      })

    it('binds the dynamic item type to the specializing schema', () => {
      const example = getExampleFromSchema(
        responseBinding({ type: 'object', required: ['id', 'email'], properties: { id: {}, email: {} } }),
      ) as { items: Record<string, unknown>[] }

      expect(Array.isArray(example.items)).toBe(true)
      expect(example.items).toHaveLength(1)
      expect(example.items[0]).toHaveProperty('id')
      expect(example.items[0]).toHaveProperty('email')
    })

    it('generates array items when the dynamic anchor references a schema', () => {
      const document = createMagicProxy({
        $defs: {
          template: paginatedTemplate,
          item: { $id: 'urn:item', type: 'object', properties: { name: { const: 'Mars' } } },
          response: {
            $id: 'urn:response',
            $ref: 'urn:template',
            $defs: { itemType: { $dynamicAnchor: 'itemType', $ref: 'urn:item' } },
          },
        },
      })

      expect(getExampleFromSchema(snapshotSchema(dyn(document.$defs.response)))).toStrictEqual({
        items: [{ name: 'Mars' }],
        total: 0,
      })
    })

    it('resolves the same template to different item types per binding', () => {
      const groups = getExampleFromSchema(responseBinding({ type: 'object', properties: { name: {} } })) as {
        items: Record<string, unknown>[]
      }

      expect(groups.items[0]).toHaveProperty('name')
      expect(groups.items[0]).not.toHaveProperty('email')
    })

    it('falls back to the template anchor when no binding is in scope', () => {
      // Rendering the template directly leaves the dynamic items unresolvable, so the array stays empty.
      const example = getExampleFromSchema(dyn(paginatedTemplate)) as { items: unknown[] }
      expect(example.items).toEqual([])
    })

    it('bookends a $dynamicRef declared on a resource against that resource, like the magic proxy', () => {
      // `urn:inner` holds the reference but declares no `itemType`, so the reference stays unresolved
      // instead of borrowing the outer binding. The rendered schema behaves the same way.
      const example = getExampleFromSchema(
        dyn({
          $id: 'urn:outer',
          $defs: { itemType: { $dynamicAnchor: 'itemType', type: 'object', properties: { id: { type: 'string' } } } },
          type: 'object',
          properties: { value: { $id: 'urn:inner', $dynamicRef: '#itemType' } },
        }),
      )

      expect(example).toEqual({ value: null })
    })

    it('does not borrow an outer anchor for an array item declared in its own resource', () => {
      const example = getExampleFromSchema(
        dyn({
          $id: 'urn:outer',
          type: 'array',
          $defs: { itemType: { $dynamicAnchor: 'itemType', type: 'string', const: 'outer' } },
          items: { $id: 'urn:inner', $dynamicRef: '#itemType' },
        }),
      )

      expect(example).toStrictEqual([])
    })

    it('binds a recursive anchor on a schema reached through a $ref from an explicit resource', () => {
      // `User` has no `$id`, so its `#node` anchor is not hidden by the `urn:user-page` resource that led here.
      const user = {
        $dynamicAnchor: 'node',
        type: 'object',
        required: ['name', 'friends'],
        properties: {
          name: { type: 'string' },
          friends: { type: 'array', items: { $dynamicRef: '#node' } },
        },
      }
      const example = getExampleFromSchema(
        dyn({
          $id: 'urn:user-page',
          type: 'object',
          required: ['owner'],
          properties: { owner: { $ref: '#/components/schemas/User', '$ref-value': user } },
        }),
      ) as { owner: { friends: Record<string, unknown>[] } }

      expect(example.owner.friends[0]).toHaveProperty('name')
    })

    it('resolves recursive $dynamicRef to the active extended type', () => {
      const baseCategory = {
        $id: 'urn:base',
        $dynamicAnchor: 'category',
        type: 'object',
        required: ['id', 'children'],
        properties: {
          id: { type: 'string' },
          children: { type: 'array', items: { $dynamicRef: '#category' } },
        },
      }
      const localizedCategory = dyn({
        $id: 'urn:localized',
        $dynamicAnchor: 'category',
        allOf: [
          baseCategory,
          {
            type: 'object',
            required: ['displayName', 'locale'],
            properties: { displayName: { type: 'string' }, locale: { type: 'string' } },
          },
        ],
      })

      const example = getExampleFromSchema(localizedCategory) as {
        id: unknown
        displayName: unknown
        children: Record<string, unknown>[]
      }

      // The top level carries both the base and the localized fields.
      expect(example).toHaveProperty('id')
      expect(example).toHaveProperty('displayName')
      // children bind to the localized type (it has displayName/locale), not the bare base type.
      expect(Array.isArray(example.children)).toBe(true)
      expect(example.children[0]).toHaveProperty('displayName')
      expect(example.children[0]).toHaveProperty('locale')
      // The recursive child is the full bound type, so it keeps the base fields (id, children) too —
      // re-entering the same anchor must not be blocked by the cycle guard from the outer walk.
      expect(example.children[0]).toHaveProperty('id')
      expect(example.children[0]).toHaveProperty('children')
      // The recursion descends at least one level deeper, still carrying the localized fields.
      const grandchildren = example.children[0]!.children as Record<string, unknown>[]
      expect(Array.isArray(grandchildren)).toBe(true)
      expect(grandchildren[0]).toHaveProperty('displayName')
    })

    it('resolves a recursive $dynamicRef behind an object property', () => {
      // Same recursion as above, but the self-reference is a plain object property (a linked-list `next`)
      // rather than array items, so it exercises the main resolver branch instead of the array path.
      const baseNode = {
        $id: 'urn:node-base',
        $dynamicAnchor: 'node',
        type: 'object',
        required: ['value', 'next'],
        properties: {
          value: { type: 'string' },
          next: { $dynamicRef: '#node' },
        },
      }
      const timestampedNode = dyn({
        $id: 'urn:node-timestamped',
        $dynamicAnchor: 'node',
        allOf: [baseNode, { type: 'object', required: ['createdAt'], properties: { createdAt: { type: 'string' } } }],
      })

      const example = getExampleFromSchema(timestampedNode) as {
        value: unknown
        createdAt: unknown
        next: Record<string, unknown>
      }

      expect(example).toHaveProperty('value')
      expect(example).toHaveProperty('createdAt')
      // `next` binds to the timestamped type, so it keeps both the base and the extended fields.
      expect(example.next).toHaveProperty('value')
      expect(example.next).toHaveProperty('createdAt')
      expect(example.next).toHaveProperty('next')
    })
  })
})

describe('options cache key', () => {
  it('does not serve one options object result to a call with different options', () => {
    const schema = {
      type: 'object',
      properties: {
        name: { type: 'string' },
        legacy: { type: 'string', readOnly: true },
      },
    } as const

    expect(getExampleFromSchema(schema, { mode: 'write' })).toEqual({ name: '' })
    expect(getExampleFromSchema(schema, { mode: 'read' })).toEqual({ name: '', legacy: '' })
    expect(getExampleFromSchema(schema, { mode: 'write' })).toEqual({ name: '' })
  })

  it('keys nested results by the options of the call they were produced in', () => {
    const schema = {
      type: 'object',
      properties: {
        child: {
          type: 'object',
          properties: { name: { type: 'string' }, legacy: { type: 'string', readOnly: true } },
        },
      },
    } as const

    expect(getExampleFromSchema(schema, { mode: 'read' })).toEqual({
      child: { name: '', legacy: '' },
    })
    expect(getExampleFromSchema(schema, { mode: 'write' })).toEqual({ child: { name: '' } })
  })

  it('picks up an options object mutated between two calls', () => {
    const schema = {
      type: 'object',
      properties: { name: { type: 'string' }, legacy: { type: 'string', readOnly: true } },
    } as const
    const options: { mode: 'read' | 'write' } = { mode: 'read' }

    expect(getExampleFromSchema(schema, options)).toEqual({ name: '', legacy: '' })

    options.mode = 'write'

    expect(getExampleFromSchema(schema, options)).toEqual({ name: '' })
  })

  it('reflects a schema edited between two calls with different options', () => {
    const schema: SchemaObject = {
      type: 'object',
      properties: { name: { type: 'string', example: 'before' } },
    }

    expect(getExampleFromSchema(schema, { mode: 'read' })).toEqual({ name: 'before' })

    schema.properties!.name = { type: 'string', example: 'after' }

    expect(getExampleFromSchema(schema, { mode: 'write' })).toEqual({ name: 'after' })
  })
})
