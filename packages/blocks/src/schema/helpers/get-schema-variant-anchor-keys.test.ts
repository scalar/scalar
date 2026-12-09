import { resolve } from '@scalar/workspace-store/resolve'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import { SchemaObjectSchema } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { getSchemaVariantAnchorKeys } from './get-schema-variant-anchor-keys'

const referenced = (ref: string) => resolve.schema({ $ref: ref, '$ref-value': { type: 'object' } })
const named = (name: string) => referenced(`#/components/schemas/${name}`)

describe('getSchemaVariantAnchorKeys', () => {
  it('uses the same mapped discriminator after alternatives or mapping entries move', () => {
    const guest = named('Guest')
    const staff = named('Staff')
    const discriminator = {
      propertyName: 'kind',
      mapping: { worker: 'Staff', 'staff/admin.v2': 'Staff', guest: 'Guest' },
    }
    const keys = getSchemaVariantAnchorKeys([guest, staff], discriminator)

    expect(keys.map(([primary]) => primary)).toEqual(['d-guest', 'd-staff~2fadmin~2ev2'])
    expect(
      getSchemaVariantAnchorKeys([staff, guest], {
        propertyName: 'kind',
        mapping: { guest: 'Guest', 'staff/admin.v2': 'Staff', worker: 'Staff' },
      }),
    ).toEqual([...keys].reverse().map((entry, index) => [...entry.slice(0, -1), String(index)]))
  })

  it('uses a fixed discriminator declared by an allOf member', () => {
    const staff = coerceValue(SchemaObjectSchema, {
      allOf: [
        { type: 'object', properties: { kind: { enum: ['staff', 'guest'] } } },
        { type: 'object', properties: { kind: { enum: ['staff'] } } },
      ],
    })

    expect(getSchemaVariantAnchorKeys([staff], { propertyName: 'kind' })).toEqual([['d-staff', '0']])
  })

  it('uses the tags allowed by each variant when a reference is repeated with different siblings', () => {
    const variants = ['bird', 'fish'].map((kind) =>
      resolve.schema({
        $ref: '#/components/schemas/Animal',
        '$ref-value': { type: 'object' },
        properties: { kind: { const: kind } },
      }),
    )

    expect(
      getSchemaVariantAnchorKeys(variants, {
        propertyName: 'kind',
        mapping: { bird: 'Animal', fish: 'Animal' },
      }),
    ).toEqual([
      ['d-bird', '0'],
      ['d-fish', '1'],
    ])
  })

  it('keeps distinct allOf sibling constraints even when the reference is shared', () => {
    const shared = { $ref: '#/components/schemas/Animal', '$ref-value': { type: 'object' as const } }
    const variant = resolve.schema({
      type: 'object',
      allOf: [
        { ...shared, properties: { kind: { type: 'string', enum: ['bird', 'fish'] } } },
        { ...shared, properties: { kind: { type: 'string', const: 'fish' } } },
      ],
    })

    expect(getSchemaVariantAnchorKeys([variant], { propertyName: 'kind' })).toEqual([['d-fish', '0']])
  })

  it('reads local discriminator constraints even when an allOf member repeats the outer reference', () => {
    const shared = { $ref: '#/components/schemas/Animal', '$ref-value': { type: 'object' as const } }
    const variants = ['bird', 'fish'].map((kind) =>
      resolve.schema({
        ...shared,
        allOf: [{ ...shared, properties: { kind: { type: 'string', const: kind } } }],
      }),
    )

    expect(getSchemaVariantAnchorKeys(variants, { propertyName: 'kind' })).toEqual([
      ['d-bird', '0'],
      ['d-fish', '1'],
    ])
  })

  it('counts shared enum values before assigning stable keys', () => {
    const variants = [
      { type: 'string', enum: ['staff', 'guest'] },
      { type: 'string', const: 'staff' },
    ].map((kind) => coerceValue(SchemaObjectSchema, { type: 'object', properties: { kind } }))

    expect(getSchemaVariantAnchorKeys(variants, { propertyName: 'kind' })).toEqual([['d-guest', '0'], ['1']])
  })

  it('falls back to unique references when the discriminator is duplicated', () => {
    const variants = ['Manager', 'Agent'].map((key) =>
      resolve.schema({
        $ref: `#/components/schemas/${key}`,
        '$ref-value': { type: 'object', properties: { kind: { const: 'staff' } } },
      }),
    )
    const keys = getSchemaVariantAnchorKeys(variants, {
      propertyName: 'kind',
      mapping: { inactive: 'Manager' },
    })

    expect(keys.map(([primary]) => primary)).toEqual([
      'r-#~2fcomponents~2fschemas~2fManager',
      'r-#~2fcomponents~2fschemas~2fAgent',
    ])
    expect(keys.every((candidates) => !candidates.includes('d-staff'))).toBe(true)
  })

  it('preserves a mapped numeric tag for a variant with a numeric discriminator', () => {
    const variant = resolve.schema({
      $ref: '#/components/schemas/Animal',
      '$ref-value': { type: 'object', properties: { kind: { const: 42 } } },
    })

    expect(getSchemaVariantAnchorKeys([variant], { propertyName: 'kind', mapping: { '42': 'Animal' } })).toEqual([
      ['d-42', 'r-#~2fcomponents~2fschemas~2fAnimal', '0'],
    ])
  })

  it('distinguishes references with the same name in different documents', () => {
    const variants = ['a.yaml', 'b.yaml'].map((file) => referenced(`${file}#/components/schemas/Staff`))
    const keys = getSchemaVariantAnchorKeys(variants)

    expect(new Set(keys.map(([primary]) => primary)).size).toBe(2)
    expect(getSchemaVariantAnchorKeys([...variants].reverse())).toEqual(
      [...keys].reverse().map((entry, index) => [...entry.slice(0, -1), String(index)]),
    )
  })

  it('uses position for anonymous alternatives, repeated references and positional pointers', () => {
    const schema = named('Staff')
    expect(
      getSchemaVariantAnchorKeys([
        coerceValue(SchemaObjectSchema, { title: 'Anonymous' }),
        schema,
        schema,
        referenced('#/oneOf/0/properties/team'),
      ]),
    ).toEqual([['0'], ['1'], ['2'], ['3']])
  })

  it('falls back to position when alternatives fix the same discriminator value', () => {
    const variants = [
      { type: 'string', const: 'staff' },
      { type: 'string', enum: ['staff'] },
    ].map((kind) => coerceValue(SchemaObjectSchema, { type: 'object', properties: { kind } }))

    expect(getSchemaVariantAnchorKeys(variants, { propertyName: 'kind' })).toEqual([['0'], ['1']])
  })
})
