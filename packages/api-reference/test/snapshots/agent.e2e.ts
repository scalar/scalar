import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

import { sources } from '../utils/sources'

const galaxy = sources[0]

test(galaxy.title, async ({ page }) => {
  const example = await serveExample(galaxy)
  await page.goto(example)

  await page.getByRole('complementary', { name: 'Sidebar' }).getByRole('button', { name: 'Ask AI' }).click()
  const consent = page.getByRole('dialog', { name: 'Upload API description?' })
  await expect(consent).toBeVisible()
  await expect(consent).toHaveAccessibleDescription(
    'Ask AI uploads this API description to Scalar. Anyone with the link can access it. It is automatically deleted after 7 days.',
  )
  await expect(consent.getByRole('link', { name: 'Terms' })).toHaveAttribute(
    'href',
    'https://scalar.com/legal/terms-and-conditions',
  )
  await expect(consent.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await expect(consent.getByRole('button', { name: 'Upload and continue' })).toBeEnabled()
  await expect(page).toHaveScreenshot('drawer.png')

  await page.keyboard.press('Escape')
  await expect(consent).toBeHidden()
  const composer = page.getByRole('textbox', { name: 'Type a Request To get Started' })
  await expect(composer).toBeFocused()
  await composer.fill('List the endpoints')
  await composer.press('Enter')
  await expect(consent).toBeVisible()
})
