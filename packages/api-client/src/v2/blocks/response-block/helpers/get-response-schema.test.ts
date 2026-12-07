import type { ResponsesObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { getResponseSchema } from './get-response-schema'

const responses: ResponsesObject = {
  '200': {
    $ref: '#/components/responses/OK',
    '$ref-value': {
      content: {
        '*/*': { schema: { type: 'string', description: 'Any type' } },
        'application/*': { schema: { type: 'string', description: 'Any application type' } },
        'application/json': { schema: { type: 'string', description: 'Regular JSON' } },
        'application/json; profile=full': { schema: { type: 'string', description: 'Full profile' } },
      },
    },
  },
  '2xX': { content: { 'application/json': { schema: { type: 'string', description: 'Success range' } } } },
  '204': {},
  default: { content: { 'application/json': { schema: { type: 'string', description: 'Default response' } } } },
}

describe('get-response-schema', () => {
  it.each([
    [200, 'Application/JSON; charset=UTF-8', 'Regular JSON'],
    [200, 'application/json; charset=utf-8; profile=full', 'Full profile'],
    [200, 'application/problem+json', 'Any application type'],
    [200, 'text/json', 'Any type'],
    [201, 'application/json', 'Success range'],
    [404, 'application/json', 'Default response'],
  ] as const)('uses the most specific schema for %s %s', (status, type, description) => {
    expect(getResponseSchema(responses, status, type)).toStrictEqual({ type: 'string', description })
  })

  it('uses only the selected response and media type', () => {
    expect(getResponseSchema(responses, 204, 'application/json')).toBeUndefined()
    expect(getResponseSchema(responses, 404, 'application/problem+json')).toBeUndefined()
    expect(getResponseSchema(responses, 200, undefined)).toBeUndefined()
  })

  it('ignores charset case while matching profile case exactly', () => {
    const responses: ResponsesObject = {
      '200': {
        content: {
          'application/json; charset=utf-8; profile=full': { schema: { type: 'object' } },
          'application/*': { schema: { type: 'string' } },
        },
      },
    }
    expect(getResponseSchema(responses, 200, 'application/json; charset=UTF-8; profile=full')).toStrictEqual({
      type: 'object',
    })
    expect(getResponseSchema(responses, 200, 'application/json; charset=UTF-8; profile=FULL')).toStrictEqual({
      type: 'string',
    })
  })

  it('uses a parameterized schema when the response omits the declared parameter', () => {
    const responses: ResponsesObject = {
      '200': {
        content: {
          'application/json; charset=utf-8': { schema: { type: 'object' } },
          'application/*': { schema: { type: 'string' } },
        },
      },
    }
    expect(getResponseSchema(responses, 200, 'application/json')).toStrictEqual({ type: 'object' })
    expect(getResponseSchema(responses, 200, 'application/json; charset=iso-8859-1')).toStrictEqual({ type: 'string' })
  })

  it('uses the default for undeclared OpenAPI 2.0 statuses', () => {
    expect(getResponseSchema(responses, 201, 'application/json', '2.0')).toStrictEqual({
      type: 'string',
      description: 'Default response',
    })
  })
})
