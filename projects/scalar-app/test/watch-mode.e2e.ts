import { type Page, expect, test } from '@playwright/test'

import { waitForScalarAppShellReady } from './helpers/wait-for-scalar-app-shell-ready'

const sourceUrl = 'http://watch-mode.localhost/openapi.json'
const responses = { 200: { description: 'OK' } }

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

const importWatchedDocument = async (page: Page): Promise<void> => {
  await page.keyboard.press('Control+k')
  await page.getByText('Import from OpenAPI/Swagger/cURL', { exact: true }).click()
  await page.getByPlaceholder('OpenAPI/Swagger/Postman URL or cURL').fill(sourceUrl)
  await expect(page.getByRole('switch', { name: 'Watch Mode' })).toBeChecked()
  await page.getByRole('button', { name: 'Import from URL' }).click()
  await expect(page).toHaveURL(/\/document\/watched-api\/overview$/)
}

test.describe('watch-mode.e2e', () => {
  test.setTimeout(60_000)

  for (const selection of ['request', 'operation settings', 'sibling request'] as const) {
    test(`updates the collection when a source operation disappears with the ${selection} open`, async ({ page }) => {
      let source: typeof fixture | typeof removed = fixture
      await page.route(sourceUrl, async (route) => {
        await route.fulfill({
          json: source,
          headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
        })
      })

      await page.goto('/')
      await waitForScalarAppShellReady(page)
      await importWatchedDocument(page)

      const sidebar = page.locator('aside')
      const watched = sidebar.getByRole('button', { name: /List widgets/ })
      const sibling = sidebar.getByRole('button', { name: /Add a widget/ })
      await expect(watched).toBeVisible()

      await watched.click()
      await expect(page).toHaveURL(/\/method\/get\/example\/default$/)
      if (selection === 'sibling request') {
        // The web app shares the desktop app's tab state and event handlers.
        await page.evaluate(() => window.dumpAppState().eventBus.emit('tabs:add:tab', undefined))
        await expect.poll(() => page.evaluate(() => window.dumpAppState().tabs.activeTabIndex.value)).toBe(1)
        await sibling.click()
        await expect(page).toHaveURL(/\/method\/post\/example\/default$/)
      } else if (selection === 'operation settings') {
        await page.getByRole('button', { name: 'Operation settings' }).click()
        await expect(page).toHaveURL(/\/method\/get\/overview$/)
      }

      source = removed
      await expect(watched).toHaveCount(0)
      if (selection === 'sibling request') {
        await expect(page).toHaveURL(/\/method\/post\/example\/default$/)
        await expect(page.getByRole('button', { name: /Send post request to \/widgets/ })).toBeVisible()
        await page.evaluate(() => window.dumpAppState().eventBus.emit('tabs:focus:tab', { index: 0 }))
        await expect(page).toHaveURL(/\/document\/watched-api\/overview$/)
        await page.evaluate(() => window.dumpAppState().eventBus.emit('tabs:focus:tab', { index: 1 }))
        await expect(page).toHaveURL(/\/method\/post\/example\/default$/)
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

  test('keeps the destination request open when a sync finishes during a workspace switch', async ({ page }) => {
    let source: typeof fixture | typeof removed = fixture
    let removalPolls = 0
    await page.route(sourceUrl, async (route) => {
      if (source === removed) {
        removalPolls++
      }
      await route.fulfill({
        json: source,
        headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
      })
    })

    await page.goto('/')
    await waitForScalarAppShellReady(page)
    await page.evaluate(async () => {
      await window.dumpAppState().workspace.create({ name: 'Destination', slug: 'destination' })
    })
    await waitForScalarAppShellReady(page)
    const added = await page.evaluate((document) => {
      return window.dumpAppState().store.value?.addDocument({ name: 'watched-api', document })
    }, fixture)
    expect(added).toBe(true)
    await page.evaluate(async () => {
      await window.dumpAppState().workspace.navigateToWorkspace('local', 'default')
    })
    await waitForScalarAppShellReady(page)
    await importWatchedDocument(page)
    await page
      .locator('aside')
      .getByRole('button', { name: /List widgets/ })
      .click()
    await expect(page).toHaveURL(/\/method\/get\/example\/default$/)

    // The router can commit the destination before the workspace store finishes switching.
    const resumeRoute = await page.evaluateHandle(() => {
      const app = window.dumpAppState()
      const handleRouteChange = app.handleRouteChange
      const { promise, resolve } = Promise.withResolvers<void>()
      app.handleRouteChange = async (route, options) => {
        if (route.params.workspaceSlug === 'destination') {
          await promise
        }
        await handleRouteChange(route, options)
      }
      return resolve
    })
    const destination = new URL(page.url()).pathname.replace('/@local/default/', '/@local/destination/')
    await page.evaluate(async (path) => {
      await window.dumpAppState().router.push(path)
    }, destination)
    await expect(page).toHaveURL(destination)

    source = removed
    // A second poll can start only after the removal and its navigation have been handled.
    await expect.poll(() => removalPolls).toBeGreaterThanOrEqual(2)
    expect(new URL(page.url()).pathname).toBe(destination)

    await resumeRoute.evaluate((resolve) => resolve())
    await page.waitForFunction(() => window.dumpAppState().workspace.activeWorkspace.value?.slug === 'destination')
    await expect(page.getByRole('button', { name: /Send get request to \/widgets/ })).toBeVisible()
    await expect(page).toHaveURL(destination)
  })
})
