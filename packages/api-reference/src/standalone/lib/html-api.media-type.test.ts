import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import { createApiReference } from './html-api'

const json = {
  schema: { type: 'object', properties: { jsonOnlyField: { type: 'string' } } },
  example: { jsonOnlyField: 'json-example-marker' },
}
const xml = {
  schema: { type: 'object', properties: { xmlOnlyField: { type: 'string' } } },
  example: '<root><xmlOnlyField>xml-example-marker</xmlOnlyField></root>',
}

const description = (content: Record<string, unknown>): Record<string, unknown> => ({
  openapi: '3.2.0',
  info: { title: 'Widgets', version: '1' },
  paths: {
    '/widgets': {
      get: { summary: 'Get widgets', responses: { '200': { description: 'OK', content } } },
    },
  },
})

describe('html-api.media-type', () => {
  it('keeps response media types in sync after updateConfiguration', { timeout: 15_000 }, async () => {
    const element = document.createElement('div')
    document.body.append(element)
    const options = { expandAllResponses: true, expandOperations: true }
    const reference = createApiReference(element, {
      ...options,
      content: description({ 'application/json': json, 'application/xml': xml }),
    })
    try {
      const row = (): HTMLElement | null => element.querySelector<HTMLElement>('[aria-label="Responses"]')
      const button = (): HTMLButtonElement | null =>
        row()?.querySelector<HTMLButtonElement>('button[aria-haspopup="listbox"]') ?? null
      await vi.waitFor(() => expect(button()?.textContent).toContain('application/json'), { timeout: 5_000 })
      button()?.click()
      await flushPromises()
      const option = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
        (item) => item.textContent?.trim() === 'application/xml',
      )
      expect(option?.textContent?.trim()).toBe('application/xml')
      option?.click()
      await vi.waitFor(() => {
        expect(row()?.textContent).toContain('xmlOnlyField')
        expect(element.textContent).toContain('xml-example-marker')
      })

      reference.updateConfiguration({
        ...options,
        content: description({
          'application/json': json,
          'text/csv': { schema: { type: 'string' }, example: 'id,name' },
        }),
      })
      await vi.waitFor(() => expect(element.textContent).toContain('json-example-marker'), { timeout: 5_000 })
      expect(button()?.textContent).toContain('application/json')
      expect(row()?.textContent).not.toContain('xmlOnlyField')
      expect(row()?.textContent).toContain('jsonOnlyField')
    } finally {
      reference.destroy()
      element.remove()
    }
  })
})
