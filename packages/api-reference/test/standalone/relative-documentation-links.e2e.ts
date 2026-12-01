import { expect, test } from '@playwright/test'

import { getJsAsset } from '../../../server-side-rendering/src/ssr'

const referenceUrl = 'https://docs.example.test/'
const documentUrl = 'https://api.example.test/v1/openapi.json'
const guideUrl = 'https://api.example.test/v1/guide.html'
const propertyUrl = 'https://api.example.test/v1/property.html'
const document = {
  openapi: '3.1.2',
  info: { title: 'Documentation links', version: '1.0.0' },
  externalDocs: { url: './guide.html', description: 'API guide' },
  paths: {
    '/result': {
      get: {
        summary: 'Get a result',
        responses: {
          200: {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    result: { type: 'string', externalDocs: { url: './property.html', description: 'Result guide' } },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
}

for (const layout of ['modern', 'classic'] as const) {
  test(`opens relative documentation links on the API description host in the ${layout} layout`, async ({
    context,
    page,
  }) => {
    await context.route(referenceUrl, (route) =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><div id="app"></div>' }),
    )
    await context.route(documentUrl, (route) =>
      route.fulfill({ json: document, headers: { 'access-control-allow-origin': '*' } }),
    )
    await context.route('https://api.example.test/v1/*.html', (route) => route.fulfill({ body: 'Documentation' }))
    await page.goto(referenceUrl)
    await page.addScriptTag({ content: getJsAsset() })
    await page.evaluate(
      (config) => {
        window.Scalar.createApiReference('#app', config)
      },
      { url: documentUrl, layout, expandAllResponses: true, withDefaultFonts: false, telemetry: false },
    )

    if (layout === 'classic') {
      await page.getByRole('button', { name: /GET \/result Get a result/ }).click()
    }

    for (const [label, url] of [
      ['API guide', guideUrl],
      ['Result guide', propertyUrl],
    ] as const) {
      const link = page.getByRole('link', { name: label, exact: true })
      await expect(link).toHaveAttribute('href', url)
      const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()])
      await expect(popup).toHaveURL(url)
      await popup.close()
    }
  })
}

test('resolves documentation links for a relative description URL in a browser embed', async ({ context, page }) => {
  const embedUrl = 'https://docs.example.test/reference/'
  const descriptionUrl = 'https://docs.example.test/openapi.json'
  const licenseUrl = 'https://docs.example.test/license.html'

  await context.route(embedUrl, (route) =>
    route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><div id="app"></div>' }),
  )
  await context.route(descriptionUrl, (route) =>
    route.fulfill({
      json: {
        ...document,
        info: { ...document.info, license: { name: '', url: './license.html' } },
        externalDocs: { url: '#/info', description: 'Description info' },
      },
    }),
  )
  await context.route(licenseUrl, (route) => route.fulfill({ body: 'License' }))

  await page.goto(embedUrl)
  await page.addScriptTag({ content: getJsAsset() })
  await page.evaluate(() => {
    window.Scalar.createApiReference('#app', { url: '/openapi.json', withDefaultFonts: false, telemetry: false })
  })

  const fragment = page.getByRole('link', { name: 'Description info' })
  const fragmentUrl = `${descriptionUrl}#/info`
  await expect(fragment).toHaveAttribute('href', fragmentUrl)
  const [descriptionPopup] = await Promise.all([page.waitForEvent('popup'), fragment.click()])
  await expect(descriptionPopup).toHaveURL(fragmentUrl)
  await descriptionPopup.close()

  const license = page.getByRole('link', { name: licenseUrl, exact: true })
  await expect(license).toHaveAttribute('href', licenseUrl)

  await page.setViewportSize({ width: 320, height: 720 })
  await fragment.focus()
  await page.keyboard.press('Tab')
  await expect(license).toBeFocused()
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.keyboard.press('Enter')])
  await expect(popup).toHaveURL(licenseUrl)
  await popup.close()
})
