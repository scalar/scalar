import { join } from 'node:path'

import { type Locator, type Page, expect, test } from '@playwright/test'

const bundle = join(import.meta.dirname, '../../dist/webComponent/component.js')
const pageUrl = 'https://component.example.test/'
const navigationConfiguration = {
  content: {
    openapi: '3.1.0',
    info: { title: 'Navigation API', version: '1.0.0', description: 'Introduction.\n\n'.repeat(100) },
    paths: { '/ping': { get: { summary: 'Ping operation', responses: { '200': { description: 'OK' } } } } },
  },
  showDeveloperTools: 'never',
}

const mountReference = async (page: Page, hash = ''): Promise<Locator> => {
  await page.route(pageUrl, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<scalar-api-reference></scalar-api-reference>',
    }),
  )
  await page.goto(`${pageUrl}${hash}`)
  await page.evaluate((configuration) => {
    Object.assign(document.querySelector('scalar-api-reference')!, { configuration })
  }, navigationConfiguration)
  await page.addScriptTag({ path: bundle })
  return page.locator('scalar-api-reference')
}

test('sidebar navigation reaches an operation inside the shadow root', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  const element = await mountReference(page)
  await element.getByRole('link', { name: 'Ping operation', exact: false }).click()
  await expect(element.getByRole('heading', { name: 'Ping operation', exact: true })).toBeInViewport()
  expect(errors).toEqual([])
})

test('an initial hash scrolls to the operation inside the shadow root', async ({ page }) => {
  const hash = '#tag/default/GET/ping'
  const element = await mountReference(page, hash)

  await expect(element.getByRole('heading', { name: 'Ping operation', exact: true })).toBeInViewport()
  await expect(page).toHaveURL(`${pageUrl}${hash}`)
})

test('a late configuration property works after a string attribute and keeps the initial hash and dark mode', async ({
  page,
}) => {
  const hash = '#tag/default/GET/ping'
  await page.emulateMedia({ colorScheme: 'light' })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route(pageUrl, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<scalar-api-reference configuration="[object Object]"></scalar-api-reference>',
    }),
  )
  await page.goto(`${pageUrl}${hash}`)
  // A framework may stringify the configuration before the element upgrades.
  await page.addScriptTag({ path: bundle })
  await page.evaluate((configuration) => {
    Object.assign(document.querySelector('scalar-api-reference')!, {
      configuration: { ...configuration, darkMode: true },
    })
  }, navigationConfiguration)
  const element = page.locator('scalar-api-reference')

  await expect(element.getByRole('heading', { name: 'Ping operation', exact: true })).toBeInViewport()
  await expect(page).toHaveURL(`${pageUrl}${hash}`)
  expect(
    await element.evaluate((el) =>
      el.shadowRoot!.querySelector('.dark-mode, .light-mode')?.classList.contains('dark-mode'),
    ),
  ).toBe(true)
  expect(errors).toEqual([])
})
