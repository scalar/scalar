import type { Page } from '@playwright/test'
import { expect, test } from '@test/helpers'

/** The text the page currently has selected */
const selectedText = (page: Page): Promise<string> => page.evaluate(() => window.getSelection()?.toString() ?? '')

test.describe('ScalarDialog', () => {
  test.use({ story: 'With Tooltip' })

  test('hides an open tooltip on Escape before it closes the dialog', async ({ page }) => {
    const dialog = page.getByRole('dialog', { name: 'Dialog with a tooltip' })
    const tooltip = page.getByRole('tooltip')
    await expect(dialog).toBeVisible()

    await page.getByRole('button', { name: 'Hover Me' }).hover()
    await expect(tooltip).toBeVisible()

    // The first press belongs to the tooltip, which must not let the dialog see a cancel request
    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()
    await expect(dialog).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('does not select a button label on double click', async ({ page }) => {
    const dialog = page.getByRole('dialog', { name: 'Dialog with a tooltip' })
    await expect(dialog).toBeVisible()

    await dialog.getByRole('button', { name: 'Hover Me' }).dblclick()
    expect(await selectedText(page)).toBe('')
  })

  test('keeps other text in the dialog selectable', async ({ page }) => {
    const dialog = page.getByRole('dialog', { name: 'Dialog with a tooltip' })
    await expect(dialog).toBeVisible()

    await dialog.getByText('Hover the button').dblclick()
    expect(await selectedText(page)).not.toBe('')
  })
})
