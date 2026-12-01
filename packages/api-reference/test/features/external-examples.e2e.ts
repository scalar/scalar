import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const holdDownload = (): { promise: Promise<void>; release: () => void } => {
  let release!: () => void
  const promise = new Promise<void>((resolve) => {
    release = resolve
  })
  return { promise, release }
}

test.describe('external examples', () => {
  test('loads only visible selections and shares their payload with Test Request', async ({ page }, testInfo) => {
    const downloads: string[] = []
    await page.route('https://examples.test/**', async (route) => {
      downloads.push(route.request().url())
      await route.fulfill({ json: { shippingType: route.request().url().endsWith('/0') ? 'standard' : 'express' } })
    })
    let sentBody: unknown
    await page.route('https://shipping.test/shipments', async (route) => {
      sentBody = route.request().postDataJSON()
      await route.fulfill({ json: { accepted: true } })
    })
    const example = await serveExample({
      proxyUrl: '',
      content: {
        openapi: '3.1.0',
        info: { title: 'Lazy shipping examples', version: '1', description: 'Introduction.\n\n'.repeat(100) },
        servers: [{ url: 'https://shipping.test' }],
        paths: {
          '/shipments': {
            post: {
              requestBody: {
                content: {
                  'application/json': {
                    examples: Object.fromEntries(
                      Array.from({ length: 1200 }, (_, index) => [
                        `example-${index}`,
                        { summary: `Shipping example ${index}`, externalValue: `https://examples.test/${index}` },
                      ]),
                    ),
                  },
                },
              },
              responses: { '200': { description: 'Accepted' } },
            },
          },
        },
      },
    })
    const started = Date.now()
    await page.goto(example)
    await expect(page.getByRole('heading', { name: 'Lazy shipping examples', exact: true })).toBeVisible()
    const initialRenderMs = Date.now() - started
    expect(downloads).toEqual([])
    const testRequest = page.getByRole('button', { name: 'Test Request (post /shipments)', exact: true })
    const selectedAt = Date.now()
    await page.getByRole('link', { name: /\/shipments/ }).click()
    const card = page.locator('.request-card')
    await expect(card).toContainText('standard')
    await testInfo.attach('lazy-loading-metrics', {
      body: JSON.stringify({
        exampleCount: 1200,
        initialRenderMs,
        selectedExampleMs: Date.now() - selectedAt,
        initialPayloadRequests: 0,
        selectedPayloadRequests: downloads.length,
      }),
      contentType: 'application/json',
    })
    expect(downloads).toEqual(['https://examples.test/0'])
    await card.getByTestId('example-picker').click()
    await page.getByRole('option', { name: 'Shipping example 1', exact: true }).click()
    await expect(card).toContainText('express')
    expect(downloads).toEqual(['https://examples.test/0', 'https://examples.test/1'])
    await card.screenshot({ path: testInfo.outputPath('external-example-preview.png'), animations: 'disabled' })
    await testRequest.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('.cm-content').filter({ hasText: 'shippingType' })).toContainText('express')
    await expect(page.locator('.scalar-container.scalar-client--open')).toHaveCSS('opacity', '1')
    await page.screenshot({ path: testInfo.outputPath('external-example-editor.png'), animations: 'disabled' })
    await dialog.getByRole('button', { name: /Send Request/ }).click()
    await expect.poll(() => sentBody).toEqual({ shippingType: 'express' })
    expect(downloads).toEqual(['https://examples.test/0', 'https://examples.test/1'])
  })
  test('blocks sending a failed external example until retry succeeds', async ({ page }, testInfo) => {
    let downloads = 0
    await page.route('https://examples.test/retry', async (route) => {
      downloads += 1
      await route.fulfill(
        downloads === 1 ? { status: 503, body: 'Unavailable' } : { json: { shippingType: 'retried' } },
      )
    })
    const example = await serveExample({
      proxyUrl: '',
      content: {
        openapi: '3.1.0',
        info: { title: 'Retry an external example', version: '1' },
        paths: {
          '/shipments': {
            post: {
              requestBody: {
                content: {
                  'application/json': {
                    examples: {
                      standard: { externalValue: 'https://examples.test/retry' },
                    },
                  },
                },
              },
              responses: { '200': { description: 'Accepted' } },
            },
          },
        },
      },
    })
    await page.goto(example)
    const testRequest = page.getByRole('button', { name: 'Test Request (post /shipments)', exact: true })
    await testRequest.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Could not load this example.')
    await expect(dialog.getByRole('button', { name: /Send Request/ })).toBeDisabled()
    await expect(page.locator('.scalar-container.scalar-client--open')).toHaveCSS('opacity', '1')
    await page.screenshot({ path: testInfo.outputPath('external-example-retry.png'), animations: 'disabled' })
    await dialog.getByRole('button', { name: 'Retry', exact: true }).click()
    await expect(dialog.locator('.cm-content').filter({ hasText: 'shippingType' })).toContainText('retried')
    await expect(dialog.getByRole('button', { name: /Send Request/ })).toBeEnabled()
    expect(downloads).toBe(2)
  })

  for (const layout of ['classic', 'modern'] as const) {
    test(`localizes external-example fetch states in the ${layout} layout`, async ({ page }, testInfo) => {
      const exampleUrl = 'https://examples.test/shipment.json'
      const firstDownload = holdDownload()
      const retriedDownload = holdDownload()
      let downloads = 0

      await page.route(exampleUrl, async (route) => {
        downloads += 1
        if (downloads === 1) {
          await firstDownload.promise
          await route.fulfill({ status: 503, body: 'Unavailable' })
        } else {
          await retriedDownload.promise
          await route.fulfill({ json: { shippingType: 'retrieved' } })
        }
      })

      const useOverride = layout === 'modern'
      const retryLabel = useOverride ? 'Beispiel erneut laden' : 'Erneut versuchen'
      const mediaType = {
        schema: { type: 'object', properties: { shippingType: { type: 'string' } } },
        examples: { remote: { externalValue: exampleUrl } },
      }
      const example = await serveExample({
        layout,
        proxyUrl: '',
        localization: {
          locale: 'de',
          ...(useOverride && { translations: { externalExample: { retry: retryLabel } } }),
        },
        content: {
          openapi: '3.1.2',
          info: { title: 'Localized shipment examples', version: '1' },
          servers: [{ url: 'https://shipping.test' }],
          paths: {
            '/shipments': {
              post: {
                summary: 'Create shipment',
                requestBody: { content: { 'application/json': mediaType } },
                responses: {
                  200: { description: 'Accepted', content: { 'application/json': mediaType } },
                },
              },
            },
          },
        },
      })
      await page.goto(example)
      if (layout === 'classic') {
        await page
          .locator('.section-accordion')
          .filter({ hasText: 'Create shipment' })
          .first()
          .locator('.section-accordion-button')
          .click()
      } else {
        await page.getByRole('link', { name: /Create shipment/ }).click()
      }

      await expect(page.getByRole('heading', { name: 'Antworten' })).toBeVisible()
      const response = page.getByRole('region', { name: 'Status: 200 Accepted', exact: true })
      const request = page.locator('.request-card').filter({ has: page.getByRole('status') })
      const loading = 'Beispiel wird geladen…'
      const failure = 'Das Beispiel konnte nicht geladen werden.'
      await expect(response.getByRole('status')).toHaveText(loading)
      await expect(request.getByRole('status')).toHaveText(loading)
      await expect.poll(() => downloads).toBe(1)

      firstDownload.release()
      await expect(response.getByRole('status')).toContainText(failure)
      await expect(response.getByRole('button', { name: retryLabel, exact: true })).toBeVisible()
      await expect(request.getByRole('status')).toContainText(failure)
      await expect(request.getByRole('button', { name: retryLabel, exact: true })).toBeVisible()

      const schema = response.getByRole('checkbox', { name: 'Schema anzeigen' })
      await schema.press('Space')
      await expect(schema).toBeChecked()
      await expect(response.getByRole('status')).toHaveCount(0)
      await schema.press('Space')
      await expect(schema).not.toBeChecked()

      if (layout === 'modern') {
        for (const [card, name] of [
          [response, 'localized-response-example'],
          [request, 'localized-request-example'],
        ] as const) {
          const screenshot = await card.screenshot({ animations: 'disabled' })
          await testInfo.attach(name, { body: screenshot, contentType: 'image/png' })
        }

        const openClient = page.getByRole('button', { name: 'Request testen (post /shipments)', exact: true })
        await openClient.press('Enter')
        const dialog = page.getByRole('dialog')
        const requestRegion = dialog.getByRole('region', { name: 'Anfrage', exact: true })
        await expect(requestRegion.getByRole('status')).toContainText(failure)
        const send = dialog.getByRole('button', {
          name: 'post-Anfrage an https://shipping.test/shipments senden',
          exact: true,
        })
        await expect(send).toBeDisabled()
        await expect(page.locator('.scalar-container.scalar-client--open')).toHaveCSS('opacity', '1')
        const screenshot = await dialog.screenshot({ animations: 'disabled' })
        await testInfo.attach('localized-test-request', { body: screenshot, contentType: 'image/png' })
        await requestRegion.getByRole('button', { name: retryLabel, exact: true }).press('Enter')
        await expect(requestRegion.getByRole('status')).toHaveText(loading)
        await expect(send).toBeDisabled()
        retriedDownload.release()
        await expect(dialog.locator('.cm-content').filter({ hasText: 'shippingType' })).toContainText('retrieved')
        await expect(send).toBeEnabled()
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      } else {
        await response.getByRole('button', { name: retryLabel, exact: true }).press('Enter')
        await expect(response.getByRole('status')).toHaveText(loading)
        retriedDownload.release()
      }

      await expect(response.getByText('retrieved', { exact: false })).toBeVisible()
      await expect(page.locator('.request-card').getByText('retrieved', { exact: false })).toBeVisible()
      await expect(response.getByRole('status')).toHaveCount(0)
      expect(downloads).toBe(2)
    })
  }
})
