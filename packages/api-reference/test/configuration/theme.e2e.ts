import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

/** Presets that paint their own selection highlight. */
const selectionPresets = [
  'alternate',
  'bluePlanet',
  'deepSpace',
  'kepler',
  'mars',
  'moon',
  'purple',
  'saturn',
  'solarized',
] as const

type Rgb = [number, number, number]

/** Reads a computed `rgb()` value. Every token involved is opaque, so alpha is not handled. */
const parseRgb = (value: string): Rgb => {
  const channels = value
    .match(/\d+(\.\d+)?/g)
    ?.slice(0, 3)
    .map(Number)
  if (channels?.length !== 3) {
    throw new Error(`Expected an rgb() colour, received ${value}`)
  }
  return channels as Rgb
}

const luminance = (rgb: Rgb): number => {
  const [red, green, blue] = rgb.map((channel) => {
    const value = channel / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }) as Rgb
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** WCAG 2 contrast ratio between two colours. */
const contrast = (foreground: string, background: string): number => {
  const [high, low] = [luminance(parseRgb(foreground)), luminance(parseRgb(background))].sort((a, b) => b - a)
  return (high! + 0.05) / (low! + 0.05)
}

test.describe('theme', () => {
  test('renders the moon theme', async ({ page }) => {
    const example = await serveExample({
      theme: 'moon',
    })

    await page.goto(example)

    await expect(page.locator('.scalar-api-reference')).toHaveCSS('background-color', 'rgb(253, 246, 227)')
  })

  /**
   * The Send button inverts the page colours, so a selection that only sets a background left its
   * label at about 1.2:1 in some presets. Reads the rendered highlight, not the stylesheet, so the
   * check also covers how the tokens resolve on the selected element.
   */
  for (const theme of selectionPresets) {
    for (const colorMode of ['light', 'dark'] as const) {
      test(`${theme} (${colorMode}) keeps selected Send text readable`, async ({ page }) => {
        const example = await serveExample({
          content: {
            openapi: '3.1.0',
            info: { title: 'Selection', version: '1.0.0' },
            paths: { '/path': { get: { responses: { 200: { description: 'OK' } } } } },
          },
          theme,
          forceDarkModeState: colorMode,
        })

        await page.goto(example)
        await page.getByRole('button', { name: 'Test Request (get /path)', exact: true }).click()

        const label = page
          .getByRole('dialog', { name: 'API Client', exact: true })
          .getByRole('button', { name: 'Send get request to /path' })
          .filter({ visible: true })
          .getByText('Send', { exact: true })

        const selection = await label.evaluate((element) => {
          const style = getComputedStyle(element, '::selection')
          return { color: style.color, background: style.backgroundColor }
        })

        expect(contrast(selection.color, selection.background)).toBeGreaterThanOrEqual(4.5)
      })
    }
  }
})
