import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import { type SchemaObject, SchemaObjectSchema } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { partitionAllOfCompositions } from './partition-all-of-compositions'

describe('partitionAllOfCompositions', () => {
  it('keeps boolean explanations separate from object descriptions', () => {
    const schema = { allOf: [false, { description: 'Authored description', allOf: [true] }] }

    expect(partitionAllOfCompositions(schema as unknown as SchemaObject)).toStrictEqual({
      segments: [
        { kind: 'object', schema: { not: {}, description: 'Accepts no value.' } },
        { kind: 'object', schema: { description: 'Authored description' } },
        { kind: 'object', schema: { description: 'Accepts any value.' } },
      ],
    })
    expect(schema).toStrictEqual({ allOf: [false, { description: 'Authored description', allOf: [true] }] })
  })

  it('keeps the schema own description over a member description', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      description: 'Request desc',
      allOf: [
        { type: 'object', description: 'Core desc', properties: { salesBranchId: { type: 'string' } } },
        { type: 'object', properties: { entityType: { type: 'string' } } },
      ],
    })

    const { segments } = partitionAllOfCompositions(schema)

    expect(segments).toHaveLength(1)
    expect(segments[0]?.kind === 'object' && segments[0].schema.description).toBe('Request desc')
  })

  it('keeps a member description when the schema has none of its own', () => {
    const schema = coerceValue(SchemaObjectSchema, {
      allOf: [
        { type: 'object', properties: { entityType: { type: 'string' } } },
        { type: 'object', description: 'Core desc', properties: { salesBranchId: { type: 'string' } } },
      ],
    })

    const { segments } = partitionAllOfCompositions(schema)

    expect(segments[0]?.kind === 'object' && segments[0].schema.description).toBe('Core desc')
  })

  it.each(['oneOf', 'anyOf'] as const)('keeps member descriptions after a leading %s picker', (keyword) => {
    const schema = coerceValue(SchemaObjectSchema, {
      description: 'Request desc',
      allOf: [
        { [keyword]: [{ type: 'object' }, { type: 'string' }] },
        { type: 'object', description: 'Core desc', properties: { salesBranchId: { type: 'string' } } },
      ],
    })

    const { segments } = partitionAllOfCompositions(schema)

    expect(segments.map((segment) => segment.kind)).toStrictEqual(['object', 'choice', 'object'])
    expect(segments[2]?.kind === 'object' && segments[2].schema.description).toBe('Core desc')
  })

  it('returns a single object segment when there is no allOf', () => {
    const schema = { type: 'object', properties: { id: { type: 'string' } } } as SchemaObject
    const { segments } = partitionAllOfCompositions(schema)
    expect(segments).toHaveLength(1)
    expect(segments[0]).toEqual({ kind: 'object', schema })
  })

  it('keeps every oneOf group (not just the first) and interleaves them in source order', () => {
    const schema = {
      allOf: [
        { type: 'object', properties: { id: { type: 'string' } } },
        { oneOf: [{ required: ['effective_date_time'] }, { required: ['effective_period'] }] },
        { type: 'object', properties: { issued: { type: 'string' } } },
        { oneOf: [{ required: ['value_quantity'] }, { required: ['value_string'] }] },
      ],
    } as SchemaObject

    const { segments } = partitionAllOfCompositions(schema)

    expect(segments.map((s) => s.kind)).toEqual(['object', 'choice', 'object', 'choice'])
    // both choice groups survive (the merge would have dropped the second)
    expect(segments[1]).toMatchObject({ kind: 'choice', composition: 'oneOf', choiceIndex: 0 })
    expect(segments[3]).toMatchObject({ kind: 'choice', composition: 'oneOf', choiceIndex: 1 })
    // fields stay in place around the choices
    expect((segments[0] as any).schema.properties).toHaveProperty('id')
    expect((segments[2] as any).schema.properties).toHaveProperty('issued')
  })

  it('keeps every choice group of a property when its parent members are merged (#11622)', () => {
    const data = {
      allOf: [
        { type: 'object', properties: { id: { type: 'string' } } },
        { allOf: [{ oneOf: [{ title: 'Created' }, { title: 'Not created' }] }] },
        {
          allOf: [
            { oneOf: [{ title: 'Use tags' }] },
            { anyOf: [{ title: 'Add tags' }] },
            { oneOf: [{ title: 'Tags' }] },
          ],
        },
      ],
    }
    const { segments } = partitionAllOfCompositions({
      allOf: [
        { type: 'object', properties: { timestamp: { type: 'string' } } },
        { type: 'object', properties: { data } },
      ],
    } as any)

    expect(segments).toHaveLength(1)
    const [segment] = segments as any[]
    expect(segment.schema.properties.timestamp).toEqual({ type: 'string' })
    expect(
      partitionAllOfCompositions(segment.schema.properties.data).segments.map((part) =>
        part.kind === 'choice' ? part.value : part.schema,
      ),
    ).toEqual([
      { type: 'object', properties: { id: { type: 'string' } } },
      { oneOf: [{ title: 'Created' }, { title: 'Not created' }] },
      { oneOf: [{ title: 'Use tags' }] },
      { anyOf: [{ title: 'Add tags' }] },
      { oneOf: [{ title: 'Tags' }] },
    ])
  })

  it('coalesces consecutive object members into one segment', () => {
    const schema = {
      allOf: [
        { type: 'object', properties: { a: { type: 'string' } } },
        { type: 'object', properties: { b: { type: 'string' } } },
      ],
    } as unknown as SchemaObject

    const { segments } = partitionAllOfCompositions(schema)
    expect(segments).toHaveLength(1)
    expect(segments[0]!.kind).toBe('object')
    expect((segments[0] as any).schema.properties).toEqual({ a: { type: 'string' }, b: { type: 'string' } })
  })

  it('flattens nested allOf while preserving order', () => {
    const schema = {
      allOf: [
        {
          allOf: [
            { type: 'object', properties: { id: { type: 'string' } } },
            { oneOf: [{ required: ['a'] }, { required: ['b'] }] },
          ],
        },
        { type: 'object', properties: { context: { type: 'string' } } },
      ],
    } as SchemaObject

    const { segments } = partitionAllOfCompositions(schema)
    expect(segments.map((s) => s.kind)).toEqual(['object', 'choice', 'object'])
    expect(segments[1]).toMatchObject({ choiceIndex: 0 })
  })

  it('does not recurse forever on a self-referential allOf ($ref cycle)', () => {
    // A schema whose `allOf` references itself through a resolved `$ref`. Without
    // a cycle guard the member walk would recurse until the stack overflows.
    const cyclic: Record<string, unknown> = {
      allOf: [{ type: 'object', properties: { id: { type: 'string' } } }],
    }
    ;(cyclic.allOf as unknown[]).push({ $ref: '#/cyclic', '$ref-value': cyclic })

    const { segments } = partitionAllOfCompositions(cyclic as unknown as SchemaObject)

    // Terminates and still surfaces the concrete object member.
    expect(segments.some((segment) => segment.kind === 'object')).toBe(true)
  })

  it.each(['oneOf', 'anyOf'] as const)(
    'keeps base fields and independent choices when an inherited %s points back to the variant',
    (composition) => {
      const independentChoice = [{ type: 'string' }, { type: 'number' }]
      const schema = {
        $ref: '#/components/schemas/Variant',
        type: 'object',
        allOf: [
          {
            $ref: '#/components/schemas/Base',
            '$ref-value': {
              type: 'object',
              properties: { id: { type: 'string' } },
              required: ['id'],
              [composition]: [{ $ref: '#/components/schemas/Variant' }, { $ref: '#/components/schemas/OtherVariant' }],
            },
          },
          { oneOf: independentChoice },
          { type: 'object', properties: { value: { type: 'number' } } },
        ],
      } as SchemaObject
      const original = structuredClone(schema)

      const { segments } = partitionAllOfCompositions(schema)
      expect(segments.map((segment) => segment.kind)).toEqual(['object', 'choice', 'object'])
      const base = segments[0]
      expect(base?.kind).toBe('object')
      if (base?.kind === 'object') {
        expect(base.schema).toHaveProperty('properties', { id: { type: 'string' } })
        expect(base.schema).toHaveProperty('required', ['id'])
      }
      expect(segments[1]).toEqual({
        kind: 'choice',
        composition: 'oneOf',
        value: { oneOf: independentChoice },
        choiceIndex: 1,
      })
      expect(segments[2]).toEqual({
        kind: 'object',
        schema: { type: 'object', properties: { value: { type: 'number' } } },
      })
      expect(schema).toEqual(original)
    },
  )

  it('drops pure-constraint members (not / if-then-else) from object segments', () => {
    const schema = {
      allOf: [
        { type: 'object', properties: { id: { type: 'string' } } },
        { not: { required: ['a', 'b'] } },
        // biome-ignore lint/suspicious/noThenProperty: JSON Schema uses then as a conditional keyword, not a Promise method.
        { if: { required: ['x'] }, then: { required: ['y'] } },
      ],
    } as SchemaObject

    const { segments } = partitionAllOfCompositions(schema)
    expect(segments).toHaveLength(1)
    const merged = (segments[0] as any).schema
    expect(merged.properties).toHaveProperty('id')
    expect(merged.not).toBeUndefined()
    expect(merged.if).toBeUndefined()
  })
})
