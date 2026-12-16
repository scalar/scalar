import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

// The search modal's input is the unambiguous signal that search opened
const searchInput = 'Enter search query'

test.describe('searchHotKey', () => {
  test('opens search with CMD/CTRL + k by default', async ({ page }) => {
    const example = await serveExample()

    await page.goto(example)

    await page.keyboard.press('ControlOrMeta+k')

    await expect(page.getByRole('combobox', { name: searchInput })).toBeVisible()
  })

  test('accepts a query before the search index finishes', async ({ page }, testInfo) => {
    const example = await serveExample({
      content: {
        openapi: '3.1.0',
        info: { title: 'Searchable Pets', version: '1.0.0' },
        paths: {
          '/pets': {
            get: {
              summary: 'List pets',
              tags: ['Pets'],
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      },
    })
    await page.goto(example)
    await expect(page.getByRole('heading', { name: 'Searchable Pets' })).toBeVisible()

    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
    await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
    await page.keyboard.press('ControlOrMeta+k')

    const input = page.getByRole('combobox', { name: searchInput })
    const results = page.getByRole('dialog', { name: 'Search' }).getByRole('listbox')
    await expect(input).toBeFocused()
    await input.fill('List pets')
    await expect(results).toHaveAttribute('aria-busy', 'true')
    await testInfo.attach('Search while the index is building', {
      body: await page.screenshot({ animations: 'disabled' }),
      contentType: 'image/png',
    })

    await page.clock.resume()
    const result = results.getByRole('option', { name: /List pets/ })
    await expect(result).toBeVisible()
    await expect(results).not.toHaveAttribute('aria-busy', 'true')
    await expect(input).toBeFocused()
    await testInfo.attach('Search after indexing completes', {
      body: await page.screenshot({ animations: 'disabled' }),
      contentType: 'image/png',
    })
    await input.press('ArrowDown')
    await expect(result).toHaveAttribute('aria-selected', 'true')
    await input.press('Enter')
    await expect(input).not.toBeVisible()
    await expect(page).toHaveURL(/#tag\/pets\/GET\/pets$/)
  })

  test('opens search with the configured hot key', async ({ page }) => {
    const example = await serveExample({ searchHotKey: 'l' })

    await page.goto(example)

    // The default key should no longer open search
    await page.keyboard.press('ControlOrMeta+k')
    await expect(page.getByRole('combobox', { name: searchInput })).not.toBeVisible()

    await page.keyboard.press('ControlOrMeta+l')
    await expect(page.getByRole('combobox', { name: searchInput })).toBeVisible()
  })
})
