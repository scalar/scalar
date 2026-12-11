import { join } from 'node:path'

import { type Locator, type Page, expect, test } from '@playwright/test'

const bundle = join(import.meta.dirname, '../../dist/webComponent/component.js')
const pageUrl = 'https://component.example.test/'

const mountReference = async (page: Page, hash = ''): Promise<Locator> => {
  await page.route(pageUrl, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<scalar-api-reference></scalar-api-reference>',
    }),
  )
  await page.goto(`${pageUrl}${hash}`)
  await page.evaluate(() => {
    Object.assign(document.querySelector('scalar-api-reference')!, {
      configuration: {
        content: {
          openapi: '3.1.0',
          info: { title: 'Navigation API', version: '1.0.0', description: 'Introduction.\n\n'.repeat(100) },
          paths: { '/ping': { get: { summary: 'Ping operation', responses: { '200': { description: 'OK' } } } } },
        },
        showDeveloperTools: 'never',
      },
    })
  })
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
