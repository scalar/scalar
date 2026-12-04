import { expect, test } from '@playwright/test'

test('styles a toast inside a shadow root under a nonce-based CSP', async ({ page }) => {
  await page.goto('/test/fixtures/shadow-root-toast.html')

  const host = page.locator('#toast-host')
  await host.getByRole('button', { name: 'Show toast' }).click()

  const toast = host.getByRole('listitem').filter({ hasText: 'Changes saved' })
  await expect(toast).toBeVisible()
  await expect(toast).toHaveCSS('position', 'absolute')
  await expect(toast).toHaveCSS('padding-top', '18px')
})
