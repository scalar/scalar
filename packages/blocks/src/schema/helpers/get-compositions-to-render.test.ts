import { resolve } from '@scalar/workspace-store/resolve'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { getCompositionsToRender } from './get-compositions-to-render'
import { getModelNameFromSchema } from './schema-name'

describe('get-compositions-to-render', () => {
  it('preserves a literal percent sequence in a discriminator mapping name', () => {
    const name = 'Rectangle%20Model'
    const properties = { width: { type: 'number' } } as const
    const result = getCompositionsToRender(
      {
        type: 'object',
        discriminator: { propertyName: 'shapeType', mapping: { rectangle: name } },
      },
      { components: { schemas: { [name]: { type: 'object', properties } } } },
    )

    const rectangle = result[0]?.value.oneOf?.[0]
    expect.assert(rectangle && typeof rectangle === 'object')
    expect(getModelNameFromSchema(rectangle)).toStrictEqual({ label: name, schemaKey: name })
    const resolved = resolve.schema(rectangle)
    expect.assert('properties' in resolved)
    expect(resolved.properties).toStrictEqual(properties)
  })

  describe('getCompositionsToRender', () => {
    it('returns empty array for undefined value', () => {
      expect(getCompositionsToRender(undefined)).toEqual([])
    })

    it('returns property-level composition when schema has oneOf', () => {
      const schema = {
        oneOf: [{ type: 'string' }, { type: 'number' }],
      } as SchemaObject

      const result = getCompositionsToRender(schema)
      expect(result).toHaveLength(1)
      expect(result?.[0]?.composition).toBe('oneOf')
      expect(result?.[0]?.value).toBe(schema)
    })

    it('returns empty array when array items have composition (compositions are considered complex)', () => {
      const schema = {
        type: 'array',
        items: {
          oneOf: [{ type: 'string' }, { type: 'boolean' }],
        },
      } as SchemaObject

      // Compositions in array items are considered complex, so they won't be rendered
      // via shouldRenderArrayItemComposition
      const result = getCompositionsToRender(schema)
      expect(result).toHaveLength(0)
    })

    it('returns multiple compositions when schema has multiple composition keywords', () => {
      const schema = {
        oneOf: [{ type: 'string' }],
        anyOf: [{ type: 'number' }],
      } as SchemaObject

      const result = getCompositionsToRender(schema)
      expect(result).toHaveLength(2)
      expect(result.map((r) => r.composition)).toEqual(['oneOf', 'anyOf'])
    })

    it('infers oneOf composition from discriminator mapping using document component schemas', () => {
      const schema = {
        type: 'object',
        discriminator: {
          propertyName: 'shapeType',
          mapping: {
            circle: '#/components/schemas/Circle',
            rectangle: 'Rectangle',
          },
        },
      } as SchemaObject

      const document: NonNullable<Parameters<typeof getCompositionsToRender>[1]> = {
        components: {
          schemas: {
            Circle: {
              title: 'Circle',
              type: 'object',
              properties: {
                radius: { type: 'number' },
              },
            },
            Rectangle: {
              title: 'Rectangle',
              type: 'object',
              properties: {
                width: { type: 'number' },
              },
            },
          },
        },
      }

      const result = getCompositionsToRender(schema, document)

      expect(result).toHaveLength(1)
      expect(result[0]?.composition).toBe('oneOf')
      expect((result[0]?.value.oneOf?.[0] as any)?.$ref).toBe('#/components/schemas/Circle')
      expect((result[0]?.value.oneOf?.[1] as any)?.$ref).toBe('#/components/schemas/Rectangle')
      expect(resolve.schema(result[0]?.value.oneOf?.[0] as any)).toMatchObject({
        title: 'Circle',
        type: 'object',
      })
    })

    it('returns empty array when schema has no compositions', () => {
      const schema = {
        type: 'string',
      } as SchemaObject

      expect(getCompositionsToRender(schema)).toEqual([])
    })
  })
})
