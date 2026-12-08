import { consoleErrorSpy } from '@test/vitest.setup'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type App, createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { mockEventBus } from '../test-utils'
import CodeExample, { type CodeExampleProps } from './CodeExample.vue'

/** An app that renders an operation whose request body has named examples. */
const createCodeExampleApp = (props: Partial<CodeExampleProps> = {}): App =>
  createSSRApp({
    render: () =>
      h(CodeExample, {
        eventBus: mockEventBus,
        method: 'post',
        path: '/planets',
        clientOptions: [
          {
            label: 'Shell',
            key: 'shell',
            options: [
              {
                id: 'shell/curl',
                label: 'Curl',
                lang: 'curl',
                title: 'Shell Curl',
                targetKey: 'shell',
                targetTitle: 'Shell',
                clientKey: 'curl',
              },
            ],
          },
        ],
        selectedClient: 'shell/curl',
        selectedServer: { url: 'https://example.com' },
        securitySchemes: [],
        operation: {
          summary: 'Create a planet',
          requestBody: {
            content: {
              'application/json': {
                examples: {
                  mars: { summary: 'Mars', value: { name: 'Mars' } },
                  venus: { summary: 'Venus', value: { name: 'Venus' } },
                },
              },
            },
          },
        },
        ...props,
      }),
  })

/** Server-renders an operation whose request body has named examples. */
const renderCodeExample = (props?: Partial<CodeExampleProps>): Promise<string> =>
  renderToString(createCodeExampleApp(props))

/**
 * A titled card, the way the reference renders every operation. The document-wide selection is
 * the second example, so a render that falls back to the first one does not pass by accident.
 */
const titledProps: Partial<CodeExampleProps> = { title: 'Request', selectedExample: 'venus' }

/**
 * Lifecycle hooks such as `onBeforeMount` do not run on the server. An initial example chosen
 * there is missing from the server markup, so the browser's first render disagrees with it.
 */
describe('CodeExample.ssr', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('renders the first request example on the server', async () => {
    const container = document.createElement('div')
    container.innerHTML = await renderCodeExample()

    expect(container.querySelector('[data-testid="example-picker"]')?.textContent?.trim()).toBe('Mars')
  })

  /**
   * A titled card keeps the example picker in its header, beside the title, and has no footer of
   * its own. The header has to come out of the server complete, with the selected example in it.
   */
  it('renders the title and the selected request example of a titled card on the server', async () => {
    const container = document.createElement('div')
    container.innerHTML = await renderCodeExample(titledProps)

    // The header comes first in the card: the title, the dot, and the name of the selected example
    expect(container.textContent?.trim()).toMatch(/^Request\s*·\s*Venus/)

    // One picker in the whole card. It shows the selected example, which is also part of its name.
    const pickers = Array.from(container.querySelectorAll('[data-testid="example-picker"]'))
    expect(pickers.map((picker) => picker.textContent?.trim())).toStrictEqual(['Venus'])
    expect(pickers.map((picker) => picker.getAttribute('aria-label'))).toStrictEqual(['Request example: Venus'])

    // The sample belongs to the selected example, and the card is named before any script runs
    expect(container.querySelector('code')?.textContent).toContain('"name": "Venus"')
    expect(container.firstElementChild?.getAttribute('aria-label')).toBe('Request Example for post /planets')
  })

  it('hydrates a titled card without a mismatch', async () => {
    const container = document.createElement('div')
    container.innerHTML = await renderCodeExample(titledProps)
    document.body.append(container)
    const picker = container.querySelector('[data-testid="example-picker"]')
    expect(picker?.textContent?.trim()).toBe('Venus')

    const consoleWarnSpy = vi.spyOn(console, 'warn')
    consoleErrorSpy.mockClear()

    const app = createCodeExampleApp(titledProps)
    try {
      app.mount(container)
      await nextTick()

      // Markup that matches is adopted as it is, so the picker the server sent is still the one on the page
      expect(container.querySelector('[data-testid="example-picker"]')).toBe(picker)
      expect(container.textContent?.trim()).toMatch(/^Request\s*·\s*Venus/)

      // Vue warns about every difference between the two renders, and reports an error at the end
      const hydrationMessages = [...consoleWarnSpy.mock.calls, ...consoleErrorSpy.mock.calls]
        .flat()
        .map(String)
        .filter((message) => /hydration/i.test(message))
      expect(hydrationMessages).toStrictEqual([])
    } finally {
      app.unmount()
      consoleWarnSpy.mockRestore()
    }
  })
})
