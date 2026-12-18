import { type Locator, type Page, expect, test } from '@playwright/test'
import type { HtmlRenderingConfiguration } from '@scalar/types/api-reference'
import { type ContrastColors, measureContrast } from '@test/utils/contrast'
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

/** Opens the API client and returns the visible Send label. */
const openSendLabel = async (page: Page, configuration: Partial<HtmlRenderingConfiguration>): Promise<Locator> => {
  const example = await serveExample({
    content: {
      openapi: '3.1.0',
      info: { title: 'Selection', version: '1.0.0' },
      paths: { '/path': { get: { responses: { 200: { description: 'OK' } } } } },
    },
    ...configuration,
  })

  await page.goto(example)
  await page.getByRole('button', { name: 'Test Request (get /path)', exact: true }).click()

  return page
    .getByRole('dialog', { name: 'API Client', exact: true })
    .getByRole('button', { name: 'Send get request to /path' })
    .filter({ visible: true })
    .getByText('Send', { exact: true })
}

/** Selected text on the Send button, which inverts the page colours. */
const selectionOnButton = (label: Element): ContrastColors => {
  const selection = getComputedStyle(label, '::selection')
  return {
    foreground: selection.color,
    background: selection.backgroundColor,
    backdrop: getComputedStyle(label.closest('button')!).backgroundColor,
  }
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
   * A selection that only sets a background left the Send label at about 1.2:1 in some presets.
   * Reads the rendered highlight, not the stylesheet, so the check also covers how the tokens
   * resolve on the selected element.
   */
  for (const theme of selectionPresets) {
    for (const colorMode of ['light', 'dark'] as const) {
      test(`${theme} (${colorMode}) keeps selected Send text readable`, async ({ page }) => {
        const label = await openSendLabel(page, { theme, forceDarkModeState: colorMode })

        expect(await measureContrast(label, selectionOnButton)).toBeGreaterThanOrEqual(4.5)

        // Search matches in response bodies paint the accent background, so a selection inside one
        // only shows when the two differ.
        const { selection, accent } = await label.evaluate((element) => {
          const probe = document.createElement('span')
          probe.style.backgroundColor = 'var(--scalar-background-accent)'
          element.append(probe)
          const colors = {
            selection: getComputedStyle(element, '::selection').backgroundColor,
            accent: getComputedStyle(probe).backgroundColor,
          }
          probe.remove()
          return colors
        })
        expect(selection).not.toBe(accent)
      })
    }
  }

  test('keeps selected Send text readable with a translucent accent override', async ({ page }) => {
    // The override from the theming guide
    const label = await openSendLabel(page, {
      theme: 'kepler',
      forceDarkModeState: 'light',
      customCss: '.light-mode { --scalar-background-accent: #5369d20f; }',
    })

    expect(await measureContrast(label, selectionOnButton)).toBeGreaterThanOrEqual(4.5)
  })
})
