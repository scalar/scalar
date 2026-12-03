import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

test.describe('showSidebar', () => {
  test('shows sidebar by default', async ({ page }) => {
    const example = await serveExample()

    await page.goto(example)

    await expect(page.getByRole('complementary')).toBeVisible()
  })

  test('hides sidebar when set to false', async ({ page }) => {
    const example = await serveExample({ showSidebar: false })

    await page.goto(example)

    await expect(page.getByRole('complementary')).not.toBeVisible()
  })

  test('opens and closes an endpoint group from the main content', async ({ page }) => {
    const example = await serveExample({
      layout: 'modern',
      showSidebar: false,
      defaultOpenFirstTag: false,
      content: {
        openapi: '3.1.0',
        info: { title: 'Library API', version: '1.0.0' },
        tags: [{ name: 'Books' }, { name: 'Authors' }],
        paths: {
          '/books': {
            get: { tags: ['Books'], summary: 'List books', responses: { '200': { description: 'OK' } } },
          },
          '/authors': {
            get: { tags: ['Authors'], summary: 'List authors', responses: { '200': { description: 'OK' } } },
          },
        },
      },
    })

    await page.goto(example)

    const books = page.getByRole('region', { name: /^Books/ })
    const operation = books.getByRole('heading', { name: 'List books', exact: true })
    const expand = books.getByRole('button', { name: 'Show More', exact: true })
    const collapse = books.getByRole('button', { name: 'Show Less', exact: true })

    await expect(expand).toBeVisible()
    await expect(page.getByRole('complementary')).toHaveCount(0)
    await expect(operation).toHaveCount(0)

    await expand.press('Enter')
    await expect(operation).toBeVisible()
    await expect(collapse).toBeFocused()
    await expect(collapse).toHaveAttribute('aria-expanded', 'true')

    await collapse.press('Space')
    await expect(operation).toHaveCount(0)
    await expect(expand).toBeFocused()
    await expect(expand).toHaveAttribute('aria-expanded', 'false')

    await expand.click()
    await expect(operation).toBeVisible()
  })
})
