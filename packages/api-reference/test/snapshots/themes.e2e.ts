import { fileURLToPath } from 'node:url'

import { type Page, expect, test } from '@playwright/test'
import { themeIds } from '@scalar/themes'
import { serveExample } from '@test/utils/serve-example'

/** Capitalize the first letter of value in a template string */
const caps = (strings: TemplateStringsArray, ...values: string[]): string =>
  String.raw({ raw: strings }, ...values.map((v) => v.charAt(0).toUpperCase() + v.slice(1)))

/** Simple document to test the themes */
const content = (title: string = 'Hello World') => ({
  openapi: '3.0.0',
  info: { title, version: '1.0.0' },
  paths: {
    '/path': {
      get: { summary: 'Endpoint', responses: { 200: { description: 'OK' } } },
    },
  },
})
const layouts = ['classic', 'modern'] as const
const colorModes = ['light', 'dark'] as const
const snapshotThemes = [...themeIds, 'halloween'] as const
const specialThemes = {
  halloween: '4px 16px 20px',
  'hot-dog-day': '4px 16px 20px',
  'pi-day': '4px 16px 20px',
  'programmers-day': '2px 8px 10.6667px',
  'valentines-day': '4px 16px 20px',
  'winter-holidays': '4px 16px 20px',
} as const

/** Serve the built plugin just as a CDN would. */
const serveThemePlugin = async (page: Page, theme: string): Promise<string> => {
  const url = `/plugins/${theme}.js`
  const path = fileURLToPath(import.meta.resolve(`@scalar/themes/plugins/${theme}`))

  await page.route(`**${url}`, (route) => route.fulfill({ contentType: 'text/javascript', path }))

  return url
}

/**
 * Takes snapshots of the different themes
 */

layouts.forEach((layout) => {
  snapshotThemes.forEach((theme) => {
    test.describe(caps`${theme}`, () => {
      colorModes.forEach((colorMode) => {
        test(caps`${layout} (${colorMode})`, async ({ page }) => {
          const pluginUrls = theme === 'halloween' ? [await serveThemePlugin(page, theme)] : undefined

          const example = await serveExample({
            content: content(caps`${theme} ${layout} (${colorMode})`),
            layout,
            theme,
            pluginUrls,
            forceDarkModeState: colorMode,
          })
          await page.goto(example)

          await expect(page).toHaveScreenshot(`${theme}-${layout}-${colorMode}.png`)
        })
      })
    })
  })
})

test.describe('Special theme plugins', () => {
  for (const [theme, expectedRadii] of Object.entries(specialThemes)) {
    test(`${theme} applies its radius scale and respects reduced motion`, async ({ page }) => {
      const pluginUrl = await serveThemePlugin(page, theme)
      const example = await serveExample({ content: content(), theme, pluginUrls: [pluginUrl] })

      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.goto(example)

      // Flares are decorative and include animated pseudo-elements in some themes.
      const flares = page.locator('.section-flare-item')
      const animatedFlares = () =>
        flares.evaluateAll((items) =>
          items
            .flatMap((item) => [getComputedStyle(item).animationName, getComputedStyle(item, '::after').animationName])
            .filter((name) => name !== 'none'),
        )
      await expect.poll(animatedFlares).not.toEqual([])

      const radii = await flares.first().evaluate((flare) => {
        const sample = document.createElement('span')
        sample.style.borderRadius = 'var(--scalar-radius-md) var(--scalar-radius-2xl) var(--scalar-radius-3xl)'
        flare.append(sample)
        return getComputedStyle(sample).borderRadius
      })
      expect(radii).toBe(expectedRadii)

      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect.poll(animatedFlares).toEqual([])

      const opener = page.getByRole('button', { name: 'Test Request (get /path)', exact: true })
      await opener.press('Enter')
      const dialog = page.getByRole('dialog', { name: 'API Client', exact: true })
      await expect(dialog).toBeVisible()
      await expect(dialog).toHaveCSS('animation-name', 'none')
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(opener).toBeFocused()
    })
  }
})
