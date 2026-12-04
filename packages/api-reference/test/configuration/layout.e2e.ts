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

  test('gives extra height to the example code in the classic layout', async ({ page }) => {
    const responses = {
      '200': {
        description: 'Document found.',
        content: { 'application/json': { example: { id: 1 } } },
      },
    }
    const example = await serveExample({
      layout: 'classic',
      content: {
        openapi: '3.1.1',
        info: { title: 'Document API', version: '1.0.0' },
        paths: {
          '/document': { get: { responses } },
          '/documents': {
            get: {
              parameters: Array.from({ length: 20 }, (_, index) => ({
                name: `filter${index}`,
                in: 'query',
                schema: { type: 'string' },
              })),
              responses,
            },
          },
        },
      },
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(example)

    const statusLabel = 'Status: 200 Document found.'
    const getCardLayout = async (
      path: string,
    ): Promise<{ headerHeight: number; codeHeight: number; footerHeight: number }> => {
      const operation = page.getByRole('region', { name: path, exact: true })
      await operation.getByRole('button', { name: /^GET /, expanded: false }).click()
      const card = operation.getByRole('region', { name: statusLabel, exact: true })
      await expect(card.getByRole('tab', { name: statusLabel, exact: true, selected: true })).toBeVisible()
      const cardBox = await card.boundingBox()
      const codeBox = await card
        .locator('.scalar-card-content')
        .filter({ has: page.getByRole('group', { name: 'Code sample', exact: true }) })
        .boundingBox()
      if (!cardBox || !codeBox) {
        throw new Error('Expected the response card and code sample to be visible')
      }
      return {
        headerHeight: Math.round(codeBox.y - cardBox.y),
        codeHeight: Math.round(codeBox.height),
        footerHeight: Math.round(cardBox.y + cardBox.height - codeBox.y - codeBox.height),
      }
    }

    const short = await getCardLayout('/document')
    const tall = await getCardLayout('/documents')

    expect(tall.headerHeight).toBe(short.headerHeight)
    expect(tall.codeHeight).toBeGreaterThan(short.codeHeight)
    expect(tall.footerHeight).toBe(short.footerHeight)
  })

  test('lets response descriptions grow with the available space', async ({ page }) => {
    const description = [
      ...Array.from(
        { length: 7 },
        () =>
          'The document is still being updated by another request. Wait for the update to finish before retrying. Fetch the document again to confirm you have the latest revision.',
      ),
      'The lock is temporary.',
    ].join('\n\n')
    const example = await serveExample({
      content: {
        openapi: '3.1.1',
        info: { title: 'Document API', version: '1.0.0' },
        paths: {
          '/documents': {
            get: {
              summary: 'Get documents',
              responses: {
                '423': {
                  description,
                  content: { 'application/json': { example: { error: 'locked' } } },
                },
              },
            },
          },
        },
      },
    })

    await page.setViewportSize({ width: 1440, height: 580 })
    await page.goto(example)

    const card = page.getByRole('region').and(page.locator('[aria-label="Example Responses"]'))
    const scrollArea = card.getByRole('group', { name: 'Description', exact: true })
    await card.evaluate((element) => element.style.setProperty('--scalar-focus-color', '#005fcc'))
    await expect(scrollArea).toHaveAttribute('tabindex', '0')
    await scrollArea.focus()
    await page.keyboard.press('Shift+Tab')
    await expect(scrollArea).not.toBeFocused()
    await page.keyboard.press('Tab')
    await expect(scrollArea).toBeFocused()
    await expect(scrollArea).toHaveCSS('outline-style', 'solid')
    await expect(scrollArea).toHaveCSS('outline-color', 'rgb(0, 95, 204)')
    await scrollArea.press('End')
    await expect.poll(() => scrollArea.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)

    await page.setViewportSize({ width: 1440, height: 1100 })
    await expect(scrollArea).toHaveCount(0)
    await expect(card.getByText('The lock is temporary.', { exact: true })).toBeVisible()

    await page.setViewportSize({ width: 1440, height: 480 })
    await page.emulateMedia({ media: 'print' })
    await expect(scrollArea).toHaveCount(0)
    await expect(card.getByText('The lock is temporary.', { exact: true })).toBeVisible()

    await page.addStyleTag({ content: ':root { --scalar-custom-header-height: 250px; }' })
    await page.emulateMedia({ media: 'screen' })
    await expect(scrollArea).toHaveAttribute('tabindex', '0')
    await expect
      .poll(() =>
        scrollArea.evaluate((element) => {
          const { paddingTop, paddingBottom, lineHeight } = getComputedStyle(element)
          return (
            element.clientHeight - Number.parseFloat(paddingTop) - Number.parseFloat(paddingBottom) >=
            Number.parseFloat(lineHeight)
          )
        }),
      )
      .toBe(true)

    await page.setViewportSize({ width: 320, height: 850 })
    await expect(scrollArea).toHaveCount(0)
    await expect(card.getByText('The lock is temporary.', { exact: true })).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })
})
