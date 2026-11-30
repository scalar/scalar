import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

/**
 * Badge colors are picked by API authors, so cover light, mid-tone, dark and
 * translucent backgrounds in a few color formats. Each badge should get black
 * or white text, whichever is readable.
 */
const badges = [
  { name: 'White', color: '#ffffff' },
  { name: 'Yellow', color: '#ffcc00' },
  { name: 'Pink', color: 'pink' },
  { name: 'Green', color: 'hsl(140 60% 40%)' },
  { name: 'Red', color: 'rgb(220 38 38)' },
  { name: 'Blue', color: 'oklch(45% 0.2 260)' },
  { name: 'Black', color: 'black' },
  { name: 'Translucent', color: 'rgb(0 0 255 / 30%)' },
  { name: 'Plain' },
].map((badge) => ({ ...badge, position: 'before' }))

const content = {
  openapi: '3.1.0',
  info: { title: 'Badges', version: '1.0.0' },
  paths: {
    '/badges': {
      get: {
        summary: 'Badges',
        'x-badges': badges,
        responses: { 200: { description: 'OK' } },
      },
    },
  },
}

const securedOperation = (scopes: Record<string, string>): Record<string, unknown> => ({
  openapi: '3.1.0',
  info: { title: 'Planets', version: '1.0.0' },
  components: {
    securitySchemes: {
      oauth: {
        type: 'oauth2',
        flows: { clientCredentials: { tokenUrl: 'https://example.com/token', scopes } },
      },
    },
  },
  paths: {
    '/planets': {
      post: {
        summary: 'Create a planet',
        security: [{ oauth: Object.keys(scopes) }],
        'x-badges': Object.keys(scopes).map((name) => ({ name })),
        responses: { '201': { description: 'Created' } },
      },
    },
  },
})

/** Explicit colors should read the same on any theme, so a light and a dark-leaning one is enough */
const themes = ['default', 'deepSpace'] as const
const colorModes = ['light', 'dark'] as const

test.describe('x-badges', () => {
  themes.forEach((theme) => {
    colorModes.forEach((colorMode) => {
      test(`${theme} (${colorMode})`, async ({ page }) => {
        const example = await serveExample({ content, theme, forceDarkModeState: colorMode })
        await page.goto(example)

        // All the badges sit in one row above the operation title
        const row = page.getByText('Translucent', { exact: true }).locator('..')
        await expect(row).toHaveScreenshot(`x-badges-${theme}-${colorMode}.png`)
      })
    })
  })

  test('keeps the scope badge and auth label on one line on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const example = await serveExample({ content: securedOperation({ 'write:planets': 'Create planets' }) })
    await page.goto(example)

    const operation = page.getByRole('region', { name: 'Create a planet', exact: true })
    const row = operation.locator('.operation-auth')
    await expect(row.getByText('write:planets', { exact: true })).toBeVisible()
    await expect(row.getByRole('button', { name: 'Auth Required', exact: true })).toBeVisible()
    await expect(row.locator('.operation-badges-divider')).toBeVisible()
    await expect(row).toHaveScreenshot('operation-auth-desktop.png')
  })

  test('wraps the long scope badge and moves auth below the badges on mobile', async ({ page }) => {
    const width = 375
    await page.setViewportSize({ width, height: 900 })
    const longScope = 'write:planets:uninhabited:across:all:supported:regions:and:environments'
    const example = await serveExample({
      content: securedOperation({ 'write:planets': 'Create planets', [longScope]: 'Create uninhabited planets' }),
    })
    await page.goto(example)

    const operation = page.getByRole('region', { name: 'Create a planet', exact: true })
    const row = operation.locator('.operation-auth')
    await expect(row.getByText(longScope, { exact: true })).toBeVisible()
    await expect(row.getByRole('button', { name: 'Auth Required', exact: true })).toBeVisible()
    await expect(row.locator('.operation-badges-divider')).toBeHidden()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await expect(row).toHaveScreenshot('operation-auth-mobile.png')
  })
})
