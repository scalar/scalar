import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const properties = Object.fromEntries(Array.from({ length: 40 }, (_, index) => [`field${index}`, { type: 'string' }]))

const content = {
  openapi: '3.1.1',
  info: { title: 'Test API', version: '1.0.0' },
  paths: {},
  components: {
    schemas: {
      Planet: {
        type: 'object',
        properties: {
          ...properties,
          orbit: { type: 'object', properties: { period: { type: 'number' } } },
        },
      },
    },
  },
}

test.describe('model property link', () => {
  test('opens the model at the property', async ({ page }) => {
    const example = await serveExample({ content })

    await page.goto(`${example}#models/Planet.orbit`)

    await expect(page.locator('[id$="/models/Planet.orbit"]')).toBeInViewport()
    await expect(page).toHaveURL(/#models\/Planet\.orbit$/)
  })

  // Nested properties have no anchor of their own, so the page stays on the model that holds them
  test('opens the model and the parent of a nested property', async ({ page }) => {
    const example = await serveExample({ content })

    await page.goto(`${example}#models/Planet.orbit.period`)

    await expect(page.locator('[id$="/models/Planet"]').first()).toBeInViewport()
    await expect(page.getByText('period', { exact: true })).toBeVisible()
    await expect(page).toHaveURL(/#models\/Planet/)
  })
})
