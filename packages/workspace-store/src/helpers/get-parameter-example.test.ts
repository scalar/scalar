import { describe, expect, it } from 'vitest'

import { getParameterExample } from './get-parameter-example'

describe('get-parameter-example', () => {
  it.each([false, 0, null, '', { id: 1 }])('retains structured data %j', (value) => {
    const example = { dataValue: value }
    expect(getParameterExample({ name: 'q', in: 'query', examples: { default: example } })).toStrictEqual({
      example,
      value,
      serialized: false,
      mediaSerialized: false,
    })
  })

  it('distinguishes parameter-level wire text from media text', () => {
    const example = { serializedValue: 'q=%22hello%22' }
    expect(
      getParameterExample({
        name: 'q',
        in: 'query',
        examples: { default: example },
        content: { 'application/json': {} },
      }),
    ).toStrictEqual({ example, value: 'q=%22hello%22', serialized: true, mediaSerialized: false })
    const media = { serializedValue: '"hello"' }
    expect(
      getParameterExample({
        name: 'q',
        in: 'query',
        content: { 'application/json': { examples: { default: media } } },
      }),
    ).toStrictEqual({ example: media, value: '"hello"', serialized: false, mediaSerialized: true })
  })

  it.each(['application/json', 'text/json'])('serializes structured strings once for %s parameters', (contentType) => {
    const example = { dataValue: 'hello' }
    expect(
      getParameterExample({
        name: 'q',
        in: 'query',
        content: { [contentType]: { examples: { default: example } } },
      }),
    ).toStrictEqual({ example, value: '"hello"', serialized: false, mediaSerialized: true })
  })

  it.each([
    { type: 'object', value: { status: 'active' }, text: '{"status":"active"}' },
    { type: 'string', value: 'active', text: '"active"' },
    { type: 'string', value: '', text: '""' },
    { type: 'boolean', value: false, text: 'false' },
    { type: 'integer', value: 0, text: '0' },
    { type: 'null', value: null, text: 'null' },
  ] as const)('serializes a JSON schema default as $text', ({ type, value, text }) => {
    expect(
      getParameterExample({
        name: 'filter',
        in: 'query',
        required: true,
        content: { 'application/json': { schema: { type, default: value } } },
      }),
    ).toStrictEqual({ example: { value }, value: text, serialized: false, mediaSerialized: true })
  })

  it('leaves text/plain parameters without an example when only a schema default is present', () => {
    expect(
      getParameterExample({
        name: 'filter',
        in: 'query',
        content: { 'text/plain': { schema: { type: 'string', default: 'active' } } },
      }),
    ).toStrictEqual({ example: undefined, value: undefined, serialized: false, mediaSerialized: false })
  })

  it('uses the schema of a referenced JSON parameter value', () => {
    const value = { status: 'active' }
    expect(
      getParameterExample({
        name: 'filter',
        in: 'query',
        content: {
          'application/vnd.example+json; charset=utf-8': {
            schema: { $ref: '#/components/schemas/Filter', '$ref-value': { type: 'object', default: value } },
          },
        },
      }),
    ).toStrictEqual({ example: { value }, value: '{"status":"active"}', serialized: false, mediaSerialized: true })
  })

  it('keeps an explicitly disabled media example ahead of the schema default', () => {
    const example = { dataValue: { status: 'pending' }, 'x-disabled': true }
    expect(
      getParameterExample({
        name: 'filter',
        in: 'query',
        content: {
          'application/json': {
            schema: { type: 'object', default: { status: 'active' } },
            examples: { default: example },
          },
        },
      }),
    ).toStrictEqual({ example, value: '{"status":"pending"}', serialized: false, mediaSerialized: true })
  })
})
