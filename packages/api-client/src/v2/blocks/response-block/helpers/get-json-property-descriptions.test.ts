import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { getJsonPropertyDescriptions } from './get-json-property-descriptions'

const state = (description: string): SchemaObject => ({ type: 'string', description })

describe('get-json-property-descriptions', () => {
  it('maps repeated property names by their positions in the actual JSON tree', () => {
    const code = '{"state":"ok","items":[{"state":"new","extra":1},{"st\\u0061te":"old"}]}'
    const schema: SchemaObject = {
      type: 'object',
      properties: {
        state: state('Response state'),
        items: {
          type: 'array',
          items: {
            $ref: '#/components/schemas/Item',
            '$ref-value': { type: 'object', properties: { state: state('Item state') } },
          },
        },
      },
    }
    expect(getJsonPropertyDescriptions(code, schema)).toStrictEqual([
      { offset: code.indexOf('"state"'), text: 'Response state' },
      { offset: code.lastIndexOf('"state"'), text: 'Item state' },
      { offset: code.indexOf('"st\\u0061te"'), text: 'Item state' },
    ])
  })

  it('selects a discriminator branch using the returned value and follows allOf', () => {
    const code = '{"kind":"card","state":"authorized","issuer":"A"}'
    const schema: SchemaObject = {
      type: 'object',
      discriminator: { propertyName: 'kind', mapping: { card: '#/components/schemas/Card' } },
      oneOf: [
        {
          $ref: '#/components/schemas/Card',
          '$ref-value': {
            allOf: [{ type: 'object', properties: { issuer: state('Card issuer'), state: state('Card state') } }],
          },
        },
        {
          $ref: '#/components/schemas/Cash',
          '$ref-value': { type: 'object', properties: { state: state('Cash state') } },
        },
      ],
    }
    expect(getJsonPropertyDescriptions(code, schema)).toStrictEqual([
      { offset: code.indexOf('"state"'), text: 'Card state' },
      { offset: code.indexOf('"issuer"'), text: 'Card issuer' },
    ])
    expect(getJsonPropertyDescriptions(code.replace('card', 'unknown'), schema)).toStrictEqual([])
    expect(getJsonPropertyDescriptions(code.replace('card', '#/components/schemas/Card'), schema)).toStrictEqual([])
  })

  it('keeps properties from reference siblings and an annotated reference chain', () => {
    const code = '{"label":"test","state":"ready"}'
    const schema = {
      $ref: '#/components/schemas/Alias',
      properties: { label: state('Local label') },
      '$ref-value': {
        $ref: '#/components/schemas/Record',
        description: 'Alias for the record schema',
        '$ref-value': { type: 'object', properties: { state: state('Referenced state') } },
      },
    }
    expect(getJsonPropertyDescriptions(code, schema)).toStrictEqual([
      { offset: code.indexOf('"label"'), text: 'Local label' },
      { offset: code.indexOf('"state"'), text: 'Referenced state' },
    ])
  })

  it('skips ambiguous descriptions in composed schemas and malformed JSON', () => {
    const schema: SchemaObject = {
      type: 'object',
      allOf: [
        { type: 'object', properties: { state: state('First meaning') } },
        { type: 'object', properties: { state: state('Second meaning') } },
      ],
    }
    expect(getJsonPropertyDescriptions('{"state":"ok"}', schema)).toStrictEqual([])
    expect(
      getJsonPropertyDescriptions('{"state":"ok"', { type: 'object', properties: { state: state('State') } }),
    ).toStrictEqual([])
  })
})
