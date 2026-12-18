import { join } from 'node:path'

import { expect, test } from '@playwright/test'

const packageRoot = join(import.meta.dirname, '../..')

test.beforeEach(async ({ page }) => {
  await page.route('https://host.example.test/', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' }),
  )
  await page.goto('https://host.example.test/')
})

/** Exercise the stylesheet imports used by Nuxt even on routes without a reference. */
test('component styles preserve a layered host body across route changes', async ({ page }, testInfo) => {
  await page.setContent(`
    <style>@layer base { body { background-color: rgb(12, 24, 36); color: white; margin: 13px; line-height: 2; } }</style>
    <main>Host route with its own layered background</main>
    <scalar-api-reference></scalar-api-reference>
  `)
  for (const path of ['../api-client/dist/style.css', 'dist/style.css']) {
    await page.addStyleTag({ path: join(packageRoot, path) })
  }
  const body = page.locator('body')
  await expect(body).toHaveCSS('background-color', 'rgb(12, 24, 36)')
  await expect(body).toHaveCSS('margin', '13px')
  await expect(body).toHaveCSS('line-height', '32px')

  await page.evaluate(() => {
    Object.assign(document.querySelector('scalar-api-reference')!, {
      configuration: {
        content: { openapi: '3.1.0', info: { title: 'Embedded API', version: '1.0.0' }, paths: {} },
        darkMode: true,
        showDeveloperTools: 'never',
      },
    })
  })
  await page.addScriptTag({ path: join(packageRoot, 'dist/webComponent/component.js') })
  await expect(page.getByRole('heading', { name: 'Embedded API', exact: true })).toBeVisible()
  await expect(body).toHaveCSS('background-color', 'rgb(12, 24, 36)')
  await expect(body).toHaveCSS('margin', '13px')
  await page.screenshot({ path: testInfo.outputPath('layered-host-background.png'), animations: 'disabled' })
  await page.locator('scalar-api-reference').evaluate((el) => el.remove())

  // Nuxt retains the imported component CSS when changing routes without a full reload.
  await page.locator('main').evaluate((el) => {
    el.textContent = 'Another host route with Scalar styles still loaded'
  })
  await expect(body).toHaveCSS('background-color', 'rgb(12, 24, 36)')
  await expect(body).toHaveCSS('margin', '13px')
})

test('the reference starts from browser text defaults instead of the host page', async ({ page }) => {
  await page.setContent(`
    <style>
      html { font-size: 10px; }
      body { text-align: center; letter-spacing: 4px; word-spacing: 8px; text-transform: uppercase; font-style: italic; font-weight: 300; }
    </style>
    <div id="wrapper">
      <scalar-api-reference style="border: 4px solid rgb(255, 0, 0); padding: 24px" title="API docs"></scalar-api-reference>
    </div>
  `)
  await page.evaluate(() => {
    Object.assign(document.querySelector('scalar-api-reference')!, {
      configuration: {
        content: {
          openapi: '3.1.0',
          info: { title: 'Host Styles API', version: '1.0.0', description: 'A paragraph from the description.' },
          paths: {},
        },
        showDeveloperTools: 'never',
      },
    })
  })
  await page.addScriptTag({ path: join(packageRoot, 'dist/webComponent/component.js') })
  const paragraph = page.getByText('A paragraph from the description.', { exact: true })
  await expect(paragraph).toBeVisible()
  await expect(paragraph).toHaveCSS('font-size', '16px')
  await expect(paragraph).toHaveCSS('text-align', 'start')
  await expect(paragraph).toHaveCSS('letter-spacing', 'normal')
  await expect(paragraph).toHaveCSS('word-spacing', '0px')
  await expect(paragraph).toHaveCSS('text-transform', 'none')
  await expect(paragraph).toHaveCSS('font-style', 'normal')
  await expect(paragraph).toHaveCSS('font-weight', '400')

  // Attributes on the element style the element, not a second copy inside the shadow root.
  const element = page.locator('scalar-api-reference')
  await expect(element).toHaveCSS('border-top-width', '4px')
  expect(
    await element.evaluate(
      (el) =>
        [...el.shadowRoot!.querySelectorAll('*')].filter(
          (child) => child.getAttribute('title') === 'API docs' || getComputedStyle(child).borderTopWidth === '4px',
        ).length,
    ),
  ).toBe(0)

  // The page can opt back in, and can set variables other than colors, on the element itself.
  await page.addStyleTag({ content: 'scalar-api-reference { font-size: inherit; --scalar-radius: 0px; }' })
  await expect(paragraph).toHaveCSS('font-size', '10px')
  expect(
    await element.evaluate((el) =>
      getComputedStyle(el.shadowRoot!.querySelector('.scalar-app')!).getPropertyValue('--scalar-radius').trim(),
    ),
  ).toBe('0px')

  // A host that hides the area around the element still hides the reference.
  await page.locator('#wrapper').evaluate((el) => {
    el.style.visibility = 'hidden'
  })
  await expect(paragraph).toBeHidden()
})
