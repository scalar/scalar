import { Hono } from 'hono'
import { describe, expect, it } from 'vitest'

import { negotiateContentType } from './negotiate-content-type'

const negotiate = async (accept: string | undefined, content: Record<string, unknown>): Promise<string> => {
  const app = new Hono()
  app.get('/', (c) => c.text(negotiateContentType(c, content)))
  const response = await app.request('/', { headers: accept === undefined ? {} : { Accept: accept } })
  return response.text()
}

describe('negotiateContentType', () => {
  it('picks an exact match', async () => {
    expect(await negotiate('text/plain', { 'application/json': {}, 'text/plain': {} })).toBe('text/plain')
  })

  it('falls back to JSON without an Accept header', async () => {
    expect(await negotiate(undefined, { 'text/plain': {}, 'application/json': {} })).toBe('application/json')
  })

  it('answers a concrete type with a described media range', async () => {
    const content = { 'application/json': {}, 'image/*': {} }
    expect(await negotiate('image/png', content)).toBe('image/*')
    expect(await negotiate('application/xml', { 'text/plain': {}, '*/*': {} })).toBe('*/*')
  })

  it('prefers an exact match over a media range, in Accept order', async () => {
    const content = { 'application/json': {}, 'image/*': {} }
    expect(await negotiate('image/png;q=0.5, application/json', content)).toBe('application/json')
    expect(await negotiate('image/png, application/json;q=0.5', content)).toBe('image/*')
  })

  it('ignores refused types', async () => {
    expect(await negotiate('image/png;q=0', { 'application/json': {}, 'image/*': {} })).toBe('application/json')
  })
})
