import { expect, takeSnapshot, test } from '@test/helpers'

test.describe('ScalarThemeSwatches', () => {
  test.use({ background: true, viewport: { width: 720, height: 480 }, colorModes: ['light', 'dark'] })
  test('Base', takeSnapshot)

  test.describe('Variable references', () => {
    test.use({ component: 'ScalarThemeSwatches', story: 'VariableReferences' })

    test('resolves each accent against the variables for its own mode', async ({ mountedStory, page }) => {
      await page.addStyleTag({ content: 'body { --scalar-brand-accent: #666; }' })
      const accent = mountedStory.locator('[style*="var(--scalar-color-accent)"]:visible')

      await expect(accent).toHaveCSS('background-color', 'rgb(204, 0, 0)')

      await page.locator('body').evaluate((body) => body.classList.add('dark-mode'))

      await expect(accent).toHaveCSS('background-color', 'rgb(69, 239, 188)')
    })
  })
})
