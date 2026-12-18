import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

test.describe('layout', () => {
  test('renders modern layout by default', async ({ page }) => {
    const example = await serveExample({
      content: {
        openapi: '3.1.1',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/users': {
            get: {
              summary: 'Get all users',
              tags: ['user-tag'],
            },
          },
        },
      },
    })

    await page.goto(example)

    await expect(page.getByRole('region', { name: 'user-tag', exact: true })).toBeVisible()
    await expect(page.getByRole('region', { name: 'user-tag', exact: true })).toHaveAttribute('layout', 'modern')
  })

  test('renders classic layout when set to classic', async ({ page }) => {
    const example = await serveExample({
      layout: 'classic',
      content: {
        openapi: '3.1.1',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/users': {
            get: {
              summary: 'Get all users',
              tags: ['user-tag'],
            },
          },
        },
      },
    })

    await page.goto(example)

    await expect(page.getByRole('region', { name: 'user-tag', exact: true })).toBeVisible()
    await expect(page.getByRole('region', { name: 'user-tag', exact: true })).toHaveAttribute('layout', 'classic')
  })

  for (const layout of ['modern', 'classic'] as const) {
    test(`keeps response descriptions visible below wrapped pickers in ${layout} layout`, async ({ page }) => {
      const firstExample = 'One item in the main basket and its associated sub-basket'
      const firstVariant = 'A basket containing items that are ready to be checked out'
      const description = 'Successful operation. Inspect calculation state and business-level results.'
      const example = await serveExample({
        layout,
        content: {
          openapi: '3.2.0',
          info: { title: 'Basket API', version: '1.0.0' },
          paths: {
            '/baskets': {
              get: {
                tags: ['Baskets'],
                summary: 'List baskets',
                responses: {
                  '200': {
                    description,
                    content: {
                      'application/json': {
                        examples: {
                          oneItem: { summary: firstExample, value: ['item'] },
                          empty: { summary: 'Empty basket', value: [] },
                        },
                      },
                    },
                  },
                  '201': {
                    description,
                    content: {
                      'application/json': {
                        schema: {
                          oneOf: [
                            { title: firstVariant, type: 'string' },
                            { title: 'A basket awaiting validation', type: 'number' },
                          ],
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      })

      await page.setViewportSize({ width: 561, height: 900 })
      await page.goto(`${example}#tag/baskets/GET/baskets`)

      for (const [status, label] of [
        ['200', firstExample],
        ['201', firstVariant],
      ] as const) {
        const tab = page.getByRole('tab', { name: `Status: ${status} ${description}`, exact: true })
        await tab.press('Enter')
        await expect(tab).toHaveAttribute('aria-selected', 'true')

        const footer = page.locator('.response-card-footer').filter({ has: page.getByText(label, { exact: true }) })
        // The description's own More button sits in the footer too, so pick the picker by its label
        await expect(footer.getByRole('button').filter({ hasText: label })).toHaveText(label)
        await expect(footer.getByText(description, { exact: true })).toBeVisible()
        await expect.poll(() => footer.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0)
      }
    })
  }

  test('keeps long Markdown response descriptions compact', async ({ page }) => {
    const example = await serveExample({
      showSidebar: false,
      content: {
        openapi: '3.1.1',
        info: { title: 'Document API', version: '1.0.0' },
        paths: {
          '/documents': {
            get: {
              responses: {
                '423': {
                  description: '**Locked**<br>Try again\n\n' + 'The lock is temporary.\n\n'.repeat(12),
                  content: { 'application/json': { example: { error: 'locked' } } },
                },
              },
            },
          },
        },
      },
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(example)

    const card = page.getByRole('region', { name: /^Status: 423 Locked Try again/ })
    await expect(card.getByRole('tab', { name: /^Status: 423 Locked Try again/, selected: true })).toBeVisible()
    await expect(card.getByText('Locked', { exact: true })).toHaveJSProperty('tagName', 'STRONG')

    const request = page.getByRole('group', { name: 'Request (get /documents)', exact: true })
    await expect(request).toBeVisible()
    const requestMaxHeight = await request.evaluate((element) => getComputedStyle(element).maxHeight)
    expect(Number.parseFloat(requestMaxHeight)).toBeGreaterThan(0)
    await expect(card).toHaveCSS('max-height', requestMaxHeight)

    const lines = (): Promise<number> =>
      card.locator('.response-description-markdown .markdown').evaluate((element) => {
        const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight)
        return element.getBoundingClientRect().height / lineHeight
      })
    // Collapsed to one line until the reader asks for more
    await expect.poll(lines).toBeCloseTo(1)
    await card.getByRole('button', { name: 'More', exact: true }).click()
    await expect(card.getByRole('button', { name: 'Show Less', exact: true })).toBeVisible()

    const footer = card.getByRole('group', { name: 'Description', exact: true })
    await expect(footer).toHaveAttribute('tabindex', '0')
    await footer.focus()
    await page.keyboard.press('Shift+Tab')
    await expect(footer).not.toBeFocused()
    await page.keyboard.press('Tab')
    await expect(footer).toBeFocused()
    await footer.press('End')
    await expect.poll(() => footer.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
  })
})
