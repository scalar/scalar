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

  test('uses the reference locale and custom labels in Ask AI upload confirmation', async ({ page }) => {
    const example = await serveExample({
      content: { openapi: '3.1.0', info: { title: 'Inventory API', version: '1' }, paths: {} },
      localization: {
        locale: 'zh-TW',
        translations: { agentUploadConsent: { confirm: '確認上傳並繼續' } },
      },
    })
    await page.goto(example)
    await page.getByRole('button', { name: '詢問 AI', exact: true }).click()

    const consent = page.getByRole('dialog', { name: '要上傳 API 描述文件嗎？' })
    await expect(consent).toHaveAccessibleDescription(
      '詢問 AI 會將此 API 描述文件上傳至 Scalar。任何擁有連結的人都可以存取，文件會在 7 天後自動刪除。',
    )
    await expect(consent.getByRole('link', { name: '服務條款' })).toHaveAttribute(
      'href',
      'https://scalar.com/legal/terms-and-conditions',
    )
    await expect(consent.getByRole('link', { name: '隱私權政策' })).toHaveAttribute(
      'href',
      'https://scalar.com/legal/privacy-policy',
    )
    await expect(consent.getByRole('button', { name: '取消' })).toBeFocused()
    await expect(consent.getByRole('button', { name: '確認上傳並繼續' })).toBeEnabled()
    await page.keyboard.press('Escape')
    await expect(consent).toBeHidden()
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
