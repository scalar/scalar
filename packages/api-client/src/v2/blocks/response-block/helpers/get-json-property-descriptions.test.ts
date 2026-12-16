import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { assert, describe, expect, it } from 'vitest'

import { getJsonPropertyDescriptions } from './get-json-property-descriptions'
import { getResponseSchema } from './get-response-schema'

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

  it('uses the bound schema for dynamic array items and object properties in a response', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'customers',
      document: {
        openapi: '3.1.1',
        info: { title: 'Customers', version: '1' },
        paths: {
          '/customers': {
            get: {
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: {
                        $id: 'https://example.test/customer-page',
                        $defs: { item: { $dynamicAnchor: 'item', $ref: 'https://example.test/customer' } },
                        $ref: 'https://example.test/page',
                      },
                    },
                  },
                },
              },
            },
          },
        },
        components: {
          schemas: {
            Page: {
              $id: 'https://example.test/page',
              $defs: { item: { $dynamicAnchor: 'item', not: {} }, allowed: true, denied: false },
              type: 'object',
              properties: {
                items: { type: 'array', items: { $dynamicRef: '#item' } },
                first: { $dynamicRef: '#item', allOf: [{ description: 'First via composition' }] },
                choice: { oneOf: [{ $dynamicRef: '#item' }, state('Guest name')] },
                last: { $dynamicRef: '#item', description: 'Last customer' },
                allowed: { $dynamicRef: '#/$defs/allowed' },
                denied: { oneOf: [{ $dynamicRef: '#/$defs/denied' }, state('Fallback name')] },
              },
            },
            Customer: {
              $id: 'https://example.test/customer',
              type: 'object',
              description: 'A customer',
              properties: { state: state('Customer state') },
            },
          },
        },
      },
    })
    const document = store.workspace.documents.customers
    assert(isOpenApiDocument(document))
    const path = document.paths?.['/customers']
    assert(path && !('$ref' in path) && path.get && !('$ref' in path.get) && path.get.responses)
    const schema = getResponseSchema(path.get.responses, 200, 'application/json')
    assert(schema)

    const code =
      '{"items":[{"state":"active"}],"first":{"state":"active"},"choice":"guest","last":{"state":"active"},"allowed":true,"denied":"name"}'
    const [item, first, last] = [...code.matchAll(/"state"/g)]
    expect(getJsonPropertyDescriptions(code, schema)).toStrictEqual([
      { offset: item!.index, text: 'Customer state' },
      { offset: code.indexOf('"first"'), text: 'A customer' },
      { offset: first!.index, text: 'Customer state' },
      { offset: code.indexOf('"choice"'), text: 'Guest name' },
      { offset: code.indexOf('"last"'), text: 'Last customer' },
      { offset: last!.index, text: 'Customer state' },
      { offset: code.indexOf('"denied"'), text: 'Fallback name' },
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

  it('uses the property description before descriptions from references or allOf', () => {
    const code = '{"buyer":{"state":"active"},"seller":{"state":"pending"},"agent":{"state":"ready"}}'
    const customer = {
      $ref: '#/components/schemas/Customer',
      '$ref-value': {
        type: 'object',
        description: 'A customer',
        properties: { state: state('Customer state') },
      },
    }
    const schema: SchemaObject = {
      type: 'object',
      properties: {
        buyer: { ...customer, description: 'The buyer' },
        seller: { __scalar_: '', allOf: [customer], description: 'The seller' },
        agent: { __scalar_: '', allOf: [customer, { __scalar_: '', description: 'A customer' }] },
      },
    }
    const [buyer, seller, agent] = [...code.matchAll(/"state"/g)]
    expect(getJsonPropertyDescriptions(code, schema)).toStrictEqual([
      { offset: code.indexOf('"buyer"'), text: 'The buyer' },
      { offset: buyer!.index, text: 'Customer state' },
      { offset: code.indexOf('"seller"'), text: 'The seller' },
      { offset: seller!.index, text: 'Customer state' },
      { offset: code.indexOf('"agent"'), text: 'A customer' },
      { offset: agent!.index, text: 'Customer state' },
    ])
  })

  it('skips conflicting descriptions among allOf members of a property', () => {
    const schema: SchemaObject = {
      type: 'object',
      properties: { state: { __scalar_: '', allOf: [state('First meaning'), state('Second meaning')] } },
    }
    expect(getJsonPropertyDescriptions('{"state":"ok"}', schema)).toStrictEqual([])
  })

  it('descends into a single compatible union branch and into map values', () => {
    const code = '{"addresses":{"home":{"city":"Berlin"},"unknown":null,"label":"Postal addresses"}}'
    const schema: SchemaObject = {
      type: 'object',
      properties: {
        addresses: {
          type: 'object',
          properties: { label: state('Map label') },
          additionalProperties: {
            __scalar_: '',
            anyOf: [
              {
                $ref: '#/components/schemas/Address',
                '$ref-value': { type: 'object', properties: { city: state('Address city') } },
              },
              { type: 'null' },
            ],
          },
        },
      },
    }
    expect(getJsonPropertyDescriptions(code, schema)).toStrictEqual([
      { offset: code.indexOf('"city"'), text: 'Address city' },
      { offset: code.indexOf('"label"'), text: 'Map label' },
    ])
  })

  it('skips a type-based union when another branch could also match', () => {
    const schema: SchemaObject = {
      __scalar_: '',
      oneOf: [
        { type: 'object', properties: { state: state('Response state') } },
        { $ref: '#/components/schemas/Unknown' },
      ],
    }
    expect(getJsonPropertyDescriptions('{"state":"ok"}', schema)).toStrictEqual([])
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
