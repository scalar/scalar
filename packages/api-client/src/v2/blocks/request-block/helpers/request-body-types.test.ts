import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { assert, describe, expect, it } from 'vitest'

import { getRequestBodyTypeExample, getRequestBodyTypeFields, replaceRequestBodyType } from './request-body-types'

const contact: SchemaObject = {
  type: 'object',
  discriminator: {
    propertyName: 'kind',
    mapping: { text: '#/components/schemas/Sms', sms: 'Sms', invalid: '#/components/schemas/Missing' },
  },
  oneOf: [
    {
      $ref: '#/components/schemas/Email',
      '$ref-value': {
        title: 'Email',
        type: 'object',
        properties: { address: { type: 'string', default: 'a@example.com' } },
      },
    },
    {
      $ref: '#/components/schemas/Sms',
      '$ref-value': { title: 'SMS', type: 'object', properties: { number: { type: 'string', default: '5550100' } } },
    },
  ],
}

describe('request-body-types', () => {
  it('uses explicit mapping aliases and implicit names for referenced alternatives', () => {
    const [field] = getRequestBodyTypeFields(contact, { kind: 'sms', number: '5550101' })
    assert(field)

    expect(field.options).toStrictEqual([
      { id: 'Email', label: 'Email', index: 0 },
      { id: 'text', label: 'SMS', index: 1 },
      { id: 'sms', label: 'SMS', index: 1 },
    ])
    expect(field.selected).toStrictEqual({ id: 'sms', label: 'SMS', index: 1 })

    const alias = field.options.find(({ id }) => id === 'sms')
    assert(alias)
    expect(getRequestBodyTypeExample(field, alias, '3.1.0')).toStrictEqual({ kind: 'sms', number: '5550100' })
  })

  it('keeps read-only discriminator fields out of generated request bodies', () => {
    const [field] = getRequestBodyTypeFields(
      {
        ...contact,
        type: 'object',
        properties: { kind: { type: 'string', readOnly: true } },
      },
      {},
    )
    assert(field)
    const sms = field.options.find(({ id }) => id === 'sms')
    assert(sms)
    expect(getRequestBodyTypeExample(field, sms, '3.1.0')).toStrictEqual({ number: '5550100' })
  })

  it('writes a discriminator when a writable branch overrides the default mapping', () => {
    const schema: SchemaObject = {
      ...contact,
      type: 'object',
      discriminator: { ...contact.discriminator!, defaultMapping: 'Email' },
      properties: { kind: { type: 'string' } },
    }
    const [field] = getRequestBodyTypeFields(schema, { address: 'a@example.com' })
    assert(field)
    const sms = field.options.find(({ id }) => id === 'sms')
    assert(sms)
    expect(getRequestBodyTypeExample(field, sms, '3.2.0')).toStrictEqual({ kind: 'sms', number: '5550100' })
  })

  it('finds fields behind a transparent allOf wrapper and in a dictionary', () => {
    const wrapped: SchemaObject = { __scalar_: '', allOf: [contact] }
    const fields = getRequestBodyTypeFields(
      {
        type: 'object',
        properties: { direct: wrapped, directory: { type: 'object', additionalProperties: contact } },
      },
      {
        direct: { kind: 'Email' },
        directory: { home: { kind: 'sms' } },
      },
    )
    expect(fields.map(({ name, selected }) => [name, selected?.id])).toStrictEqual([
      ['direct', 'Email'],
      ['directory.home', 'sms'],
    ])
  })

  it('finds nested pickers when the discriminator uses a default mapping', () => {
    const schema: SchemaObject = {
      type: 'object',
      discriminator: { propertyName: 'kind', defaultMapping: 'Primary' },
      oneOf: [
        {
          $ref: '#/components/schemas/Primary',
          '$ref-value': { type: 'object', properties: { delivery: contact } },
        },
        {
          $ref: '#/components/schemas/Secondary',
          '$ref-value': { type: 'object', properties: { status: { type: 'string' } } },
        },
      ],
    }
    const fields = getRequestBodyTypeFields(schema, { delivery: { kind: 'Email' } })
    expect(fields.map(({ name, selected }) => [name, selected?.id])).toStrictEqual([
      ['', 'Primary'],
      ['delivery', 'Email'],
    ])
  })

  it('replaces one array item while preserving other items and edited sibling fields', () => {
    const body = {
      account: 'edited',
      contacts: [
        { kind: 'Email', address: 'edited@example.com' },
        { kind: 'text', number: '777' },
      ],
    }
    const fields = getRequestBodyTypeFields(
      { type: 'object', properties: { contacts: { type: 'array', items: contact } } },
      body,
    )

    expect(fields.map(({ name, selected }) => [name, selected?.id])).toStrictEqual([
      ['contacts[0]', 'Email'],
      ['contacts[1]', 'text'],
    ])

    const first = fields[0]
    assert(first)
    const replacement = { kind: 'sms', number: '5550100' }
    expect(JSON.parse(replaceRequestBodyType(JSON.stringify(body), first.path, replacement))).toStrictEqual({
      account: 'edited',
      contacts: [replacement, { kind: 'text', number: '777' }],
    })
    expect(body.contacts[0]).toStrictEqual({ kind: 'Email', address: 'edited@example.com' })
  })
})
