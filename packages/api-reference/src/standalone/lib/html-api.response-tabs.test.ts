import type { AnyApiReferenceConfiguration } from '@scalar/types/api-reference'
import { describe, expect, it, vi } from 'vitest'

import { createApiReference } from './html-api'

const responses = {
  '200': {
    description: 'Existing item',
    content: { 'application/json': { example: { existing: true } } },
  },
  '201': {
    description: 'New item created',
    content: {
      'application/json': {
        schema: { type: 'object', properties: { created: { type: 'boolean' } } },
        example: { created: true },
      },
    },
  },
  '422': {
    description: 'Validation failed',
    content: {
      'application/json': {
        schema: { type: 'object', properties: { invalid: { type: 'boolean' } } },
        example: { invalid: true },
      },
    },
  },
  '500': {
    description: 'Unexpected error',
    content: { 'application/json': { example: { unexpected: true } } },
  },
}
type StatusCode = keyof typeof responses
const layouts = ['modern', 'classic'] as const
type Layout = (typeof layouts)[number]

type ResponseCardState = {
  selected: (string | undefined)[]
  description: string | undefined
  content: unknown
}

type MountedReference = {
  card: () => HTMLElement | null
  getTab: (code: StatusCode) => HTMLButtonElement
  state: () => ResponseCardState
  select422: () => Promise<void>
  update: (codes: readonly StatusCode[]) => Promise<void>
  destroy: () => void
}

const configuration = (layout: Layout, statusCodes: readonly StatusCode[]): AnyApiReferenceConfiguration => ({
  content: {
    openapi: '3.2.0',
    info: { title: 'Items API', version: '1.0.0' },
    tags: [{ name: 'Items' }],
    paths: {
      '/items': {
        post: {
          summary: 'Create item',
          tags: ['Items'],
          responses: Object.fromEntries(statusCodes.map((code) => [code, responses[code]])),
        },
      },
    },
  },
  defaultOpenAllTags: true,
  layout,
  urlRouting: false,
})

const mountReference = (layout: Layout, statusCodes: readonly StatusCode[]): MountedReference => {
  const element = document.createElement('div')
  document.body.append(element)
  const reference = createApiReference(element, configuration(layout, statusCodes))
  const card = (): HTMLElement | null => element.querySelector('[aria-label="Example Responses"][role="region"]')
  const tabs = (): HTMLButtonElement[] => [...(card()?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])]
  const status = (tab: HTMLButtonElement): string | undefined => tab.textContent?.match(/\b\d{3}\b/)?.[0]
  const statusCodesInCard = (): (string | undefined)[] => tabs().map(status)
  const getTab = (code: StatusCode): HTMLButtonElement => {
    const tab = tabs().find((element) => status(element) === code)
    if (!tab) {
      throw new Error(`Missing response tab ${code}`)
    }
    return tab
  }

  const select422 = async (): Promise<void> => {
    if (layout === 'classic') {
      const selector = '[data-scalar-operation] button[aria-expanded]'
      await vi.waitFor(() => expect(element.querySelector(selector)).toBeInstanceOf(HTMLButtonElement), {
        timeout: 5000,
      })
      element.querySelector<HTMLButtonElement>(selector)?.click()
    }

    await vi.waitFor(() => expect(statusCodesInCard()).toStrictEqual(statusCodes))
    getTab('422').click()
    await vi.waitFor(() =>
      expect(state()).toStrictEqual({
        selected: ['422'],
        description: responses['422'].description,
        content: { invalid: true },
      }),
    )
  }
  const state = (): ResponseCardState => {
    const text = card()?.querySelector('pre')?.textContent?.trim()
    return {
      selected: tabs()
        .filter((tab) => tab.getAttribute('aria-selected') === 'true')
        .map(status),
      description: card()?.querySelector('.response-description-markdown')?.textContent?.trim(),
      content: text ? JSON.parse(text) : undefined,
    }
  }

  return {
    card,
    getTab,
    state,
    select422,
    update: async (codes: readonly StatusCode[]): Promise<void> => {
      reference.updateConfiguration(configuration(layout, codes))
      await vi.waitFor(() => expect(statusCodesInCard()).toStrictEqual(codes))
    },
    destroy: (): void => {
      reference.destroy()
      element.remove()
    },
  }
}

describe('html-api.response-tabs', () => {
  it.each(layouts)('retains the selected response after inserting 201 in the %s layout', async (layout) => {
    const reference = mountReference(layout, ['422'])
    try {
      await reference.select422()
      await reference.update(['201', '422'])

      expect(reference.state()).toStrictEqual({
        selected: ['422'],
        description: responses['422'].description,
        content: { invalid: true },
      })
      const selectedTab = reference.getTab('422')
      expect(document.activeElement).toBe(selectedTab)
      selectedTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))

      await vi.waitFor(() =>
        expect(reference.state()).toStrictEqual({
          selected: ['201'],
          description: responses['201'].description,
          content: { created: true },
        }),
      )
      expect(document.activeElement).toBe(reference.getTab('201'))
    } finally {
      reference.destroy()
    }
  })

  it('retains a non-initial 422 selection when inserting 201 and showing the response schema', async () => {
    const reference = mountReference('modern', ['200', '422'])
    try {
      await reference.select422()
      reference.card()?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click()
      await vi.waitFor(() =>
        expect(reference.state().content).toStrictEqual(responses['422'].content['application/json'].schema),
      )
      await reference.update(['200', '201', '422'])

      expect(reference.state()).toStrictEqual({
        selected: ['422'],
        description: responses['422'].description,
        content: responses['422'].content['application/json'].schema,
      })
    } finally {
      reference.destroy()
    }
  })

  it.each([
    ['retains 422 when a later response is added', ['200', '422'], ['200', '422', '500'], '422'],
    ['retains 422 when the preceding response is removed', ['201', '422'], ['422'], '422'],
    ['selects the remaining response when 422 is removed', ['201', '422'], ['201'], '201'],
    ['selects the response at the previous position when 422 is removed', ['200', '422', '500'], ['200', '500'], '500'],
  ] as const)('%s', async (_title, initial, updated, selected) => {
    const reference = mountReference('modern', initial)
    try {
      await reference.select422()
      await reference.update(updated)

      expect(reference.state()).toStrictEqual({
        selected: [selected],
        description: responses[selected].description,
        content: responses[selected].content['application/json'].example,
      })
    } finally {
      reference.destroy()
    }
  })
})
