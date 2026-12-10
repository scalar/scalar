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

    await expect
      .poll(() =>
        card.locator('.response-description-markdown').evaluate((element) => {
          const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight)
          return element.getBoundingClientRect().height / lineHeight
        }),
      )
      .toBeCloseTo(3)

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
