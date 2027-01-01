import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

test.describe('showDeveloperTools', () => {
  test('shows developer tools when enabled', async ({ page }) => {
    const example = await serveExample({
      showDeveloperTools: 'always',
    })

    await page.goto(example)

    await expect(page.getByLabel('Developer Tools')).toBeVisible()
  })

  test('hides developer tools if set to never', async ({ page }) => {
    const example = await serveExample({
      showDeveloperTools: 'never',
    })

    await page.goto(example)

    await expect(page.getByLabel('Developer Tools')).toBeHidden()
  })

  test('confirms a temporary share upload with an accessible dialog', async ({ page }) => {
    const example = await serveExample({
      content: { openapi: '3.1.0', info: { title: 'Inventory API', version: '1' }, paths: {} },
      showDeveloperTools: 'always',
    })
    await page.goto(example)

    const share = page.getByRole('button', { name: 'Share', exact: true })
    await share.press('Enter')
    const upload = page.getByRole('button', { name: 'Upload Document' })
    await upload.press('Enter')
    const consent = page.getByRole('dialog', { name: 'Create a share link?' })
    await expect(consent).toContainText('Inventory API')
    await expect(consent).toHaveAccessibleDescription(
      'Upload this API description to Scalar. Anyone with the link can access it. It is automatically deleted after 7 days.',
    )
    await expect(consent.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(consent.getByRole('button', { name: 'Upload and create link' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(consent).toBeHidden()
    await expect(upload).toBeFocused()
  })
})
