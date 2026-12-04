import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { getModelNameFromRef, getModelNameFromSchema, getModelNameWithArray } from './schema-name'

describe('schema-name', () => {
  it.each(['https://example.test/external.json#/components/schemas/Planet', '#/components/schemas/%50lanet'])(
    'keeps a reference to a different schema at %s as a plain label',
    ($ref) => {
      const model = { type: 'object' } as const
      const document = { components: { schemas: { Planet: model } } }
      const reference = {
        $ref,
        '$ref-value': { ...model },
      }

      expect(getModelNameFromRef(reference, document)).toStrictEqual({ schemaKey: null, label: 'Planet' })
    },
  )

  it('shows the name from an encoded component pointer without inferring a document model link', () => {
    expect(getModelNameFromSchema({ $ref: '#/%63omponents/schemas/%50lanet' })).toStrictEqual({
      schemaKey: null,
      label: 'Planet',
    })
  })

  it('keeps a local model link while its reference target is unresolved', () => {
    const document = { components: { schemas: { Planet: { type: 'object' } as const } } }
    const reference = { $ref: '#/components/schemas/Planet' }
    expect(getModelNameFromRef(reference, document)).toStrictEqual({ schemaKey: 'Planet', label: 'Planet' })
  })

  it.each([true, false])('returns no model name for boolean array items: %s', (items) => {
    expect(getModelNameWithArray({ type: 'array', items })).toBe(null)
  })

  it('returns the model name of an inline array item schema', () => {
    expect(getModelNameWithArray({ type: 'array', items: { type: 'object', title: 'Planet' } })).toStrictEqual({
      schemaKey: null,
      label: 'Planet[]',
    })
  })

  it('returns the model name and link of a referenced array item schema', () => {
    expect(getModelNameWithArray({ type: 'array', items: { $ref: '#/components/schemas/Planet' } })).toStrictEqual({
      schemaKey: 'Planet',
      label: 'Planet[]',
    })
  })

  describe('getModelNameFromSchema', () => {
    it('returns title when present', () => {
      const schema: SchemaObject = { title: 'Galaxy Planet', type: 'object' }
      expect(getModelNameFromSchema(schema)).toEqual({ schemaKey: null, label: 'Galaxy Planet' })
    })

    it('returns name when present', () => {
      const schema = { name: 'Galaxy Planet', type: 'object' } as any
      expect(getModelNameFromSchema(schema)).toEqual({ schemaKey: null, label: 'Galaxy Planet' })
    })

    it('prefers title over name', () => {
      const schema = { title: 'Galaxy Planet', name: 'Other Name', type: 'object' } as any
      expect(getModelNameFromSchema(schema)).toEqual({ schemaKey: null, label: 'Galaxy Planet' })
    })

    it('prefers title over ref name when both exist', () => {
      const schema = {
        $ref: '#/components/schemas/account-information-request',
        title: 'Consumer',
        type: 'object',
      } as any
      expect(getModelNameFromSchema(schema)).toEqual({
        schemaKey: 'account-information-request',
        label: 'Consumer',
      })
    })

    it('returns null for empty object', () => {
      const schema: SchemaObject = { __scalar_: '' }
      expect(getModelNameFromSchema(schema)).toBe(null)
    })

    it('links a $ref that targets components.schemas', () => {
      const schema = { $ref: '#/components/schemas/Planet' } as any
      expect(getModelNameFromSchema(schema)).toEqual({ schemaKey: 'Planet', label: 'Planet' })
    })

    it('does not link a $ref into a non-schema component bucket', () => {
      const schema = { $ref: '#/components/parameters/Planet' } as any
      expect(getModelNameFromSchema(schema)).toEqual({ schemaKey: null, label: 'Planet' })
    })

    it('does not link a $ref into components.responses', () => {
      const schema = { $ref: '#/components/responses/Planet' } as any
      expect(getModelNameFromSchema(schema)).toEqual({ schemaKey: null, label: 'Planet' })
    })

    it('does not link a $ref into an external file', () => {
      const schema = { $ref: './planets.yaml#/Planet' } as any
      expect(getModelNameFromSchema(schema)).toEqual({ schemaKey: null, label: 'Planet' })
    })

    it('keeps the title but drops the link for a non-schema $ref', () => {
      const schema = { $ref: '#/components/parameters/Planet', title: 'Consumer', type: 'object' } as any
      expect(getModelNameFromSchema(schema)).toEqual({ schemaKey: null, label: 'Consumer' })
    })
  })
})
