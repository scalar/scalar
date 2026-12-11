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
  halloween: { radii: '4px 16px 20px', modalAnimation: 'none' },
  'hot-dog-day': { radii: '4px 16px 20px', modalAnimation: 'scalar-hot-dog-day-settle' },
  'pi-day': { radii: '4px 16px 20px', modalAnimation: 'scalar-piday-serve' },
  'programmers-day': { radii: '2px 8px 10.6667px', modalAnimation: 'scalar-programmers-power-on' },
  'valentines-day': { radii: '4px 16px 20px', modalAnimation: 'scalar-valentine-arrive' },
  'winter-holidays': { radii: '4px 16px 20px', modalAnimation: 'scalar-holidays-delivery' },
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
  for (const [theme, { radii: expectedRadii, modalAnimation }] of Object.entries(specialThemes)) {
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

      const opener = page.getByRole('button', { name: 'Test Request (get /path)', exact: true })
      const dialog = page.getByRole('dialog', { name: 'API Client', exact: true })
      await opener.press('Enter')
      await expect(dialog).toBeVisible()
      await expect(dialog).toHaveCSS('animation-name', modalAnimation)

      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect.poll(animatedFlares).toEqual([])
      await expect(dialog).toHaveCSS('animation-name', 'none')
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(opener).toBeFocused()

      await page.emulateMedia({ media: 'print' })
      await expect(flares.first()).toBeHidden()
    })
  }

  const animatedBackgrounds = [
    { theme: 'pi-day', layers: ['::after'] },
    { theme: 'programmers-day', layers: ['::before'] },
    { theme: 'valentines-day', layers: ['::before', '::after'] },
    { theme: 'winter-holidays', layers: ['::before', '::after'] },
  ]

  for (const { theme, layers } of animatedBackgrounds) {
    test(`${theme} keeps its animated background inside a shadow-root embed`, async ({ page }) => {
      const pluginUrl = await serveThemePlugin(page, theme)
      const example = await serveExample()
      await page.route(example, (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html>
            <header style="height: 80px">Host header</header>
            <div id="embed" style="width: 700px; margin: auto"></div>
            <footer style="height: 80px">Host footer</footer>
            <script src="/scalar.js"></script>
            <script>
              const shadow = document.getElementById('embed').attachShadow({ mode: 'open' })
              const mount = document.createElement('div')
              shadow.append(document.getElementById('scalar-style').cloneNode(true), mount)
              Scalar.createApiReference(mount, ${JSON.stringify({ content: content(), theme, pluginUrls: [pluginUrl] })})
            </script>`,
        }),
      )

      await page.goto(example)
      await expect(page.getByRole('heading', { name: 'Hello World', exact: true })).toBeVisible()

      const reference = page.getByRole('main')
      for (const layer of layers) {
        const bounds = await reference.evaluate((main, pseudo) => {
          const style = getComputedStyle(main, pseudo)
          return {
            inset: style.inset,
            position: style.position,
            transform: style.transform,
            animated: style.animationName !== 'none',
          }
        }, layer)
        expect(bounds).toEqual({ inset: '0px', position: 'absolute', transform: 'none', animated: true })
      }

      await page.emulateMedia({ reducedMotion: 'reduce' })
      for (const layer of layers) {
        expect(await reference.evaluate((main, pseudo) => getComputedStyle(main, pseudo).animationName, layer)).toBe(
          'none',
        )
      }
    })
  }
})
