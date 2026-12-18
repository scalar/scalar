import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

/**
 * Playwright starts headless Chromium with --hide-scrollbars, which would hide the very scrollbar
 * this file checks for. It has its own file so no other test's screenshots change.
 */
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })

test.describe('address bar', () => {
  for (const forceDarkModeState of ['light', 'dark'] as const) {
    test(`keeps a long server URL readable in ${forceDarkModeState} mode`, async ({ page }) => {
      const example = await serveExample({
        forceDarkModeState,
        content: {
          openapi: '3.1.1',
          info: { title: 'Test API', version: '1.0.0' },
          servers: [{ url: 'https://api.example.com/a/long/base/path/that/does/not/fit/in/the/address/bar/v1' }],
          paths: { '/endpoint': { get: { summary: 'Get endpoint' } } },
        },
      })

      await page.goto(example)
      await page.getByRole('button', { name: 'Test Request' }).first().click()
      const url = page.getByRole('dialog').locator('[data-addressbar-part="url"]')
      await expect(url).toBeVisible()

      // The URL scrolls sideways, so its container must not draw a scrollbar: one drawn inside
      // the bar takes most of its height and clips the URL to a strip.
      const size = await url.evaluate((element) => {
        const style = getComputedStyle(element)
        const borders = Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderBottomWidth)
        return {
          overflows: element.scrollWidth > element.clientWidth,
          scrollbarHeight: element.offsetHeight - element.clientHeight - borders,
        }
      })
      expect(size.overflows).toBe(true)
      expect(size.scrollbarHeight).toBe(0)
    })
  }
})
