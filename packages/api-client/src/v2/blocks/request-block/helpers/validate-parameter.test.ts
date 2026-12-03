import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { validateParameter } from './validate-parameter'

describe('validateParameter', () => {
  it('returns true when there is no schema', () => {
    expect(validateParameter(undefined, 'some value')).toEqual({ ok: true })
  })

  it('returns true when schema has no type', () => {
    expect(validateParameter({ __scalar_: '' }, 'some value')).toEqual({ ok: true })
  })

  it.each([
    ['date', '{{myDate}}'],
    ['date-time', '{{$isoTimestamp}}'],
    ['date-time', '2024-03-20t13:45:30z'],
    ['time', '{{myTime}}'],
    ['time', '13:45:30z'],
  ])('accepts %s value %s', (format, value) => {
    expect(validateParameter({ type: 'string', format }, value)).toStrictEqual({ ok: true })
  })

  it('correctly validate a number type #1', () => {
    expect(validateParameter({ type: 'number' }, 'some value')).toEqual({
      ok: false,
      message: 'Value must be a number (e.g., 42.5)',
    })
  })

  it('correctly validate a number type #2', () => {
    expect(validateParameter({ type: 'number', minimum: 10, maximum: 100 }, '200')).toEqual({
      ok: false,
      message: 'Value must be 100 or less',
    })
  })

  it('correctly validate a number type #3', () => {
    expect(validateParameter({ type: 'number', minimum: 10, maximum: 100 }, '0')).toEqual({
      ok: false,
      message: 'Value must be 10 or greater',
    })
  })

  it.each([
    [{ schema: { type: 'string', format: 'date' }, value: 'some random value' }],
    [{ schema: { type: 'string', format: 'date-time' }, value: '2025-05-15' }],
    [{ schema: { type: 'string', format: 'time' }, value: 'some random value' }],
    [{ schema: { type: 'string', format: 'email' }, value: 'some random value' }],
    [{ schema: { type: 'string', format: 'uri' }, value: 'some random value' }],
  ])('validates different string formats', ({ schema, value }) => {
    expect(validateParameter(schema as SchemaObject, value)).toEqual(
      expect.objectContaining({
        ok: false,
      }),
    )
  })

  it.each([
    [{ schema: { type: 'string', format: 'date' }, value: '2025-05-15' }],
    [{ schema: { type: 'string', format: 'date-time' }, value: '2024-03-20T13:45:30Z' }],
    [{ schema: { type: 'string', format: 'time' }, value: '13:45:30' }],
    [{ schema: { type: 'string', format: 'email' }, value: 'someone@gmail.com' }],
    [{ schema: { type: 'string', format: 'uri' }, value: 'http://example.co' }],
  ])('validates different string formats to true', ({ schema, value }) => {
    expect(validateParameter(schema as SchemaObject, value)).toEqual(expect.objectContaining({ ok: true }))
  })

  it.each(['date', 'date-time', 'time', 'email', 'uri'])(
    'accepts an empty value for an optional %s parameter',
    (format) => {
      expect(validateParameter({ type: 'string', format }, '')).toStrictEqual({ ok: true })
    },
  )

  it('still rejects an empty value for a required parameter with a format', () => {
    expect(validateParameter({ type: 'string', format: 'date' }, '', true)).toStrictEqual({
      ok: false,
      message: 'Please enter a valid date in YYYY-MM-DD format (e.g., 2024-03-20)',
    })
  })

  it('rejects a malformed value for an optional date parameter', () => {
    expect(validateParameter({ type: 'string', format: 'date' }, 'abc')).toStrictEqual({
      ok: false,
      message: 'Please enter a valid date in YYYY-MM-DD format (e.g., 2024-03-20)',
    })
  })

  it('preserves bounds validation for an empty optional integer parameter', () => {
    expect(validateParameter({ type: 'integer', minimum: 1 }, '')).toStrictEqual({
      ok: false,
      message: 'Value must be 1 or greater',
    })
  })
})
