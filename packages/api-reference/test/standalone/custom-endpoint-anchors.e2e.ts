import { fileURLToPath } from 'node:url'

import { type Page, expect, test } from '@playwright/test'
import type { OperationObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import packageJson from '../../package.json' with { type: 'json' }

const referenceUrl = 'https://docs.example.test/reference'
const standalonePath = fileURLToPath(new URL(packageJson.browser, new URL('../../', import.meta.url)))

type Scenario = { sharedTag: boolean; pathRouting: boolean }

const mountReference = async (page: Page, url: string, scenario: Scenario): Promise<void> => {
  await page.goto(url)
  await page.addScriptTag({ path: standalonePath })
  await page.evaluate(({ sharedTag, pathRouting }) => {
    const makeOperation = (summary: string, tag: string): OperationObject => ({
      summary,
      tags: [tag],
      description: Array.from({ length: 20 }, (_, index) => `Details for ${summary}, paragraph ${index + 1}.`).join(
        '\n\n',
      ),
      responses: { 200: { description: 'OK' } },
    })

    window.Scalar.createApiReference('#app', {
      content: {
        openapi: '3.2.0',
        info: { title: 'Lists', version: '1.0.0' },
        tags: sharedTag ? [{ name: 'Accounts' }] : [{ name: 'Accounts' }, { name: 'Catalog' }],
        paths: {
          '/accounts/list': { get: makeOperation('List Accounts', 'Accounts') },
          '/catalog/list': { get: makeOperation('List Catalog', sharedTag ? 'Accounts' : 'Catalog') },
        },
      },
      defaultOpenAllTags: true,
      generateTagSlug: () => '',
      generateOperationSlug: ({ path }) => (sharedTag && path === '/accounts/list' ? '/list' : 'list'),
      generateHeadingSlug: () => '',
      ...(pathRouting ? { pathRouting: { basePath: '/reference' } } : {}),
      showDeveloperTools: 'never',
      withDefaultFonts: false,
      telemetry: false,
    })
  }, scenario)
}

for (const { name, ...scenario } of [
  { name: 'empty tag slugs in hash routing', sharedTag: false, pathRouting: false },
  { name: 'empty tag slugs in path routing', sharedTag: false, pathRouting: true },
  { name: 'equivalent slash spellings within one tag', sharedTag: true, pathRouting: false },
]) {
  test(`targets the selected endpoint with ${name}`, async ({ context, page }) => {
    await context.route('https://docs.example.test/**', (route) =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><div id="app"></div>' }),
    )
    await mountReference(page, referenceUrl, scenario)

    const sidebar = page.getByRole('complementary', { name: 'Sidebar for' })
    const accounts = sidebar.getByRole('link', { name: /^List Accounts/ })
    const catalog = sidebar.getByRole('link', { name: /^List Catalog/ })
    if (scenario.sharedTag) {
      await expect(accounts).toHaveAttribute('href', /^#tag\/accounts\/list-/)
      await expect(catalog).toHaveAttribute('href', /^#tag\/accounts\/list-/)
    } else {
      const root = scenario.pathRouting ? '/reference/' : '#'
      await expect(accounts).toHaveAttribute('href', `${root}tag/accounts/list`)
      await expect(catalog).toHaveAttribute('href', `${root}tag/catalog/list`)
    }

    const accountsUrl = new URL((await accounts.getAttribute('href')) ?? '', referenceUrl).href
    const catalogUrl = new URL((await catalog.getAttribute('href')) ?? '', referenceUrl).href
    expect(catalogUrl).not.toBe(accountsUrl)
    const catalogHeading = page.getByRole('heading', { name: 'List Catalog', exact: true })

    await catalog.focus()
    await catalog.press('Enter')
    await expect(page.getByRole('region', { name: 'List Catalog', exact: true })).toBeFocused()
    await expect(catalogHeading).toBeInViewport()
    await expect(page).toHaveURL(catalogUrl)

    await accounts.click()
    await expect(page.getByRole('heading', { name: 'List Accounts', exact: true })).toBeInViewport()
    await page.getByRole('button', { name: /open search/i }).click()
    const search = page.getByRole('dialog', { name: 'Search' })
    await search.getByRole('combobox', { name: 'Enter search query' }).fill('List Catalog')
    await search.getByRole('option', { name: /List Catalog/ }).click()
    await expect(catalogHeading).toBeInViewport()
    await expect(page).toHaveURL(catalogUrl)

    const linkedPage = await context.newPage()
    await mountReference(linkedPage, catalogUrl, scenario)
    await expect(linkedPage.getByRole('heading', { name: 'List Catalog', exact: true })).toBeInViewport()
    await linkedPage.close()
  })
}
