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
