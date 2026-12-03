import { expect, test } from '@playwright/test'

import { waitForScalarAppShellReady } from './helpers/wait-for-scalar-app-shell-ready'

const sourceUrl = 'http://watch-mode.localhost/openapi.json'
const responses = { 200: { description: 'OK' } }

test.describe('watch-mode.e2e', () => {
  test.setTimeout(60_000)

  for (const selection of ['request', 'operation settings', 'sibling request'] as const) {
    test(`updates the collection when a source operation disappears with the ${selection} open`, async ({ page }) => {
      const fixture = {
        openapi: '3.1.0',
        info: { title: 'Watched API', version: '1.0.0' },
        paths: {
          '/widgets': {
            get: { operationId: 'listWidgets', summary: 'List widgets', responses },
            post: { operationId: 'addWidget', summary: 'Add a widget', responses },
          },
        },
      }
      const removed = {
        ...fixture,
        paths: { '/widgets': { post: fixture.paths['/widgets'].post } },
      }
      let source: typeof fixture | typeof removed = fixture
      await page.route(sourceUrl, async (route) => {
        await route.fulfill({
          json: source,
          headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
        })
      })

      await page.goto('/')
      await waitForScalarAppShellReady(page)
      await page.keyboard.press('Control+k')
      await page.getByText('Import from OpenAPI/Swagger/cURL', { exact: true }).click()
      await page.getByPlaceholder('OpenAPI/Swagger/Postman URL or cURL').fill(sourceUrl)
      await expect(page.getByRole('switch', { name: 'Watch Mode' })).toBeChecked()
      await page.getByRole('button', { name: 'Import from URL' }).click()
      await expect(page).toHaveURL(/\/document\/watched-api\/overview$/)

      const sidebar = page.locator('aside')
      const watched = sidebar.getByRole('button', { name: /List widgets/ })
      const sibling = sidebar.getByRole('button', { name: /Add a widget/ })
      await expect(watched).toBeVisible()

      if (selection === 'sibling request') {
        await sibling.click()
        await expect(page).toHaveURL(/\/method\/post\/example\/default$/)
      } else {
        await watched.click()
        await expect(page).toHaveURL(/\/method\/get\/example\/default$/)
        if (selection === 'operation settings') {
          await page.getByRole('button', { name: 'Operation settings' }).click()
          await expect(page).toHaveURL(/\/method\/get\/overview$/)
        }
      }

      source = removed
      await expect(watched).toHaveCount(0)
      if (selection === 'sibling request') {
        await expect(page).toHaveURL(/\/method\/post\/example\/default$/)
        await expect(page.getByRole('button', { name: /Send post request to \/widgets/ })).toBeVisible()
      } else {
        await expect(page).toHaveURL(/\/document\/watched-api\/overview$/)
      }

      source = fixture
      await expect(watched).toBeVisible()
      if (selection === 'sibling request') {
        await expect(page).toHaveURL(/\/method\/post\/example\/default$/)
      }
      await watched.click()
      await expect(page.getByRole('button', { name: /Send get request to \/widgets/ })).toBeVisible()
    })
  }
})
