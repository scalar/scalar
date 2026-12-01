import type { ParameterObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { validatePathParameters } from './validate-path-parameters'

/** Helper to create a parameter with an example value */
const createPathParam = (name: string, value: unknown) =>
  ({
    name,
    in: 'path',
    required: true,
    example: value,
  }) as ParameterObject

describe('validatePathParameters', () => {
  it('skips unresolved references while validating the remaining parameters', () => {
    expect(
      validatePathParameters([{ $ref: '#/components/parameters/missing' }, createPathParam('userId', '')]),
    ).toEqual({ ok: false, invalidParams: ['userId'] })
  })

  it('returns ok: true when all path params have values', () => {
    const params = [createPathParam('userId', '123')]
    expect(validatePathParameters(params)).toEqual({ ok: true })
  })

  it('returns invalidParams for empty string values', () => {
    const params = [createPathParam('userId', '')]
    expect(validatePathParameters(params)).toEqual({ ok: false, invalidParams: ['userId'] })
  })

  it('returns invalidParams for whitespace-only values', () => {
    const params = [createPathParam('userId', '   ')]
    expect(validatePathParameters(params)).toEqual({ ok: false, invalidParams: ['userId'] })
  })

  it('returns invalidParams when no example exists', () => {
    const params = [
      {
        name: 'userId',
        in: 'path',
        required: true,
      } as ParameterObject,
    ]
    expect(validatePathParameters(params)).toEqual({ ok: false, invalidParams: ['userId'] })
  })

  it('accepts a schema constant for a required path parameter in OpenAPI 3.1', () => {
    const params: ParameterObject[] = [
      { name: 'version', in: 'path', required: true, schema: { type: 'string', const: 'v2' } },
    ]

    expect(validatePathParameters(params, 'default', '3.1.1')).toStrictEqual({ ok: true })
    expect(validatePathParameters(params, 'default', '3.0.4')).toStrictEqual({
      ok: false,
      invalidParams: ['version'],
    })
  })

  it.each([{ dataValue: 0 }, { dataValue: false }, { serializedValue: 'a%20b' }])(
    'accepts a required path parameter with the OpenAPI 3.2 example %j',
    (example) => {
      const params: ParameterObject[] = [{ name: 'userId', in: 'path', required: true, examples: { default: example } }]

      expect(validatePathParameters(params, 'default', '3.2.1')).toStrictEqual({ ok: true })
    },
  )

  it.each([{ dataValue: '' }, { dataValue: null }, { serializedValue: '   ' }])(
    'rejects a required path parameter with the empty OpenAPI 3.2 example %j',
    (example) => {
      const params: ParameterObject[] = [{ name: 'userId', in: 'path', required: true, examples: { default: example } }]

      expect(validatePathParameters(params, 'default', '3.2.1')).toStrictEqual({
        ok: false,
        invalidParams: ['userId'],
      })
    },
  )

  it('returns invalidParams for undefined values', () => {
    const params = [createPathParam('userId', undefined)]
    expect(validatePathParameters(params)).toEqual({ ok: false, invalidParams: ['userId'] })
  })

  it('returns invalidParams for null values', () => {
    const params = [createPathParam('userId', null)]
    expect(validatePathParameters(params)).toEqual({ ok: false, invalidParams: ['userId'] })
  })

  it('ignores non-path parameters', () => {
    const params = [
      {
        name: 'query',
        in: 'query',
        required: true,
        example: '',
      } as ParameterObject,
    ]
    expect(validatePathParameters(params)).toEqual({ ok: true })
  })

  it('returns multiple invalid param names', () => {
    const params = [createPathParam('orgId', ''), createPathParam('userId', '')]
    expect(validatePathParameters(params)).toEqual({
      ok: false,
      invalidParams: ['orgId', 'userId'],
    })
  })

  it('only returns empty params, not filled ones', () => {
    const params = [createPathParam('orgId', 'acme'), createPathParam('userId', '')]
    expect(validatePathParameters(params)).toEqual({ ok: false, invalidParams: ['userId'] })
  })

  it('returns ok: true for empty parameters list', () => {
    expect(validatePathParameters([])).toEqual({ ok: true })
  })

  it('returns ok: true for undefined parameters', () => {
    expect(validatePathParameters(undefined)).toEqual({ ok: true })
  })

  it('skips disabled path parameters', () => {
    const params = [
      {
        name: 'userId',
        in: 'path',
        required: true,
        example: '',
        examples: {
          default: { value: '', 'x-disabled': true },
        },
      } as unknown as ParameterObject,
    ]
    expect(validatePathParameters(params)).toEqual({ ok: true })
  })

  it('accepts numeric values', () => {
    const params = [createPathParam('userId', 42)]
    expect(validatePathParameters(params)).toEqual({ ok: true })
  })

  it('uses the provided exampleKey', () => {
    const params = [
      {
        name: 'userId',
        in: 'path',
        required: true,
        examples: {
          default: { value: '' },
          custom: { value: 'abc' },
        },
      } as unknown as ParameterObject,
    ]
    expect(validatePathParameters(params, 'default')).toEqual({
      ok: false,
      invalidParams: ['userId'],
    })
    expect(validatePathParameters(params, 'custom')).toEqual({ ok: true })
  })
})
