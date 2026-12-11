import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

test.describe('agent', () => {
  test('shows the Ask AI button by default on localhost', async ({ page }) => {
    const example = await serveExample()

    await page.goto(example)

    await expect(page.getByRole('button', { name: 'Ask AI' })).toBeVisible()
  })

  test('hides the Ask AI button when disabled', async ({ page }) => {
    const example = await serveExample({ agent: { disabled: true } })

    await page.goto(example)

    await expect(page.getByRole('button', { name: 'Ask AI' })).toHaveCount(0)
  })

  test('asks for consent after reopening Ask AI on a different API description', async ({ page }) => {
    const example = await serveExample({
      sources: [
        {
          title: 'Inventory API',
          slug: 'inventory',
          content: { openapi: '3.1.0', info: { title: 'Inventory API', version: '1' }, paths: {} },
        },
        {
          title: 'Orders API',
          slug: 'orders',
          content: { openapi: '3.1.0', info: { title: 'Orders API', version: '2' }, paths: {} },
        },
      ],
    })

    await page.goto(example)
    const sidebar = page.getByRole('complementary', { name: 'Sidebar' })
    const ask = sidebar.getByRole('button', { name: 'Ask AI' })
    const consent = page.getByRole('dialog', { name: 'Upload API description?' })
    await ask.click()
    await expect(consent).toContainText('Inventory API')
    await page.keyboard.press('Escape')
    await expect(consent).toBeHidden()
    await page.getByRole('button', { name: 'Close Client', exact: true }).click()

    await sidebar.getByRole('button', { name: 'Inventory API' }).click()
    await page.getByRole('option', { name: 'Orders API' }).click()
    await expect(page.getByRole('heading', { name: 'Orders API', level: 1 })).toBeVisible()
    await expect(page.locator('dialog[open]')).toHaveCount(0)

    await ask.click()
    await expect(consent).toContainText('Orders API')
    await expect(consent.getByRole('button', { name: 'Cancel' })).toBeFocused()
  })
})
