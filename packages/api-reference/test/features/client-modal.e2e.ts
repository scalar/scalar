import { stat } from 'node:fs/promises'
import { join } from 'node:path'

import { expect, test } from '@playwright/test'
import { serveExample, serveHTMLExample } from '@test/utils/serve-example'

test.describe('client modal', () => {
  /**
   * Unit test:
   * - packages/api-client/src/v2/components/modals/ModalClientContainer.spec.ts
   * - 'activates focus trap and emits open'
   *
   * @see https://github.com/scalar/scalar/pull/8072#pullrequestreview-3783424790
   */
  test('opens the client modal when clicked and set focus properly', async ({ page }) => {
    const example = await serveExample({
      content: {
        openapi: '3.1.1',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/endpoint': {
            get: {
              summary: 'Get endpoint',
            },
          },
        },
      },
    })

    await page.goto(example)

    await page.getByRole('button', { name: 'Test Request' }).first().click()

    await expect(page.getByRole('dialog')).toBeVisible()

    // Initial focus lands on the close button so the way out of the dialog is announced first.
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Close Client' })).toBeFocused()

    // Activating it from the initial focus closes the dialog and returns focus to the opener.
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.getByRole('button', { name: 'Test Request' }).first()).toBeFocused()
  })

  test('keeps Test Request modal and the page locked when Search closes in a shadow embed', async ({
    page,
  }, testInfo) => {
    const { url, shutdown } = await serveHTMLExample(join(import.meta.dirname, '../fixtures/registered-header.html'))
    try {
      await page.goto(`${url}?shadow`)
      const html = page.locator('html')
      await html.evaluate((element) => element.style.setProperty('overflow', 'scroll', 'important'))
      const host = page.locator('header[aria-label="Host navigation"]')
      await host.evaluate((element) => element.setAttribute('tabindex', '0'))

      const opener = page.getByRole('button', { name: 'Test Request (get /projects/1)', exact: true })
      await opener.click()
      const client = page.getByRole('dialog', { name: 'API Client', exact: true })
      const closeClient = client.getByRole('button', { name: 'Close Client', exact: true })
      await expect(closeClient).toBeFocused()
      await expect(html).toHaveCSS('overflow', 'hidden')
      expect((await client.boundingBox())?.width).toBeGreaterThan(800)
      await host.evaluate((element) => element.focus())
      await expect(host).not.toBeFocused()
      const screenshot = testInfo.outputPath('embedded-test-request.png')
      await page.screenshot({ path: screenshot, animations: 'disabled' })
      await testInfo.attach('Embedded Test Request dialog', { path: screenshot, contentType: 'image/png' })

      await closeClient.press('ControlOrMeta+k')
      const search = page.getByRole('dialog', { name: 'Search', exact: true })
      await expect(search.getByRole('combobox')).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(search).toBeHidden()
      await expect(client).toBeVisible()
      await expect(closeClient).toBeFocused()
      await expect(html).toHaveCSS('overflow', 'hidden')

      await page.keyboard.press('Escape')
      await expect(client).toBeHidden()
      await expect(opener).toBeFocused()
      await expect(html).toHaveCSS('overflow', 'scroll')

      await page.setViewportSize({ width: 320, height: 360 })
      await opener.press('Enter')
      await expect(closeClient).toBeFocused()
      await expect(closeClient).toBeInViewport()
      expect((await client.boundingBox())?.width).toBeLessThan(320)
      await page.evaluate(() => document.dispatchEvent(new Event('destroy-reference')))
      await expect(client).toHaveCount(0)
      await expect(html).toHaveCSS('overflow', 'scroll')
      expect(await html.evaluate((element) => element.style.getPropertyPriority('overflow'))).toBe('important')
      await host.focus()
      await expect(host).toBeFocused()
    } finally {
      shutdown()
    }
  })

  for (const { source, openapi, parameter, value } of [
    {
      source: 'schema constant',
      openapi: '3.1.1',
      parameter: { schema: { type: 'string', const: 'v2' } },
      value: 'v2',
    },
    {
      source: 'dataValue',
      openapi: '3.2.1',
      parameter: { schema: { type: 'integer' }, examples: { default: { dataValue: 42 } } },
      value: '42',
    },
    {
      source: 'serializedValue',
      openapi: '3.2.1',
      parameter: { schema: { type: 'string' }, examples: { default: { serializedValue: 'v%202' } } },
      value: 'v%202',
    },
  ]) {
    test(`sends a required path parameter prefilled from ${source}`, async ({ page }) => {
      const example = await serveExample({
        proxyUrl: '',
        content: {
          openapi,
          info: { title: 'Versioned API', version: '1.0.0' },
          servers: [{ url: '/' }],
          paths: {
            '/api/{version}/status': {
              get: {
                parameters: [{ name: 'version', in: 'path', required: true, ...parameter }],
                responses: { '204': { description: 'OK' } },
              },
            },
          },
        },
      })
      const requestUrl = `${example}/api/${value}/status`
      await page.route(requestUrl, (route) => route.fulfill({ status: 204 }))

      await page.goto(example)
      await page.getByRole('button', { name: 'Test Request (get /api/{version}/status)', exact: true }).click()

      const dialog = page.getByRole('dialog')
      const versionRow = dialog.getByRole('row').filter({
        has: page.getByRole('checkbox', { name: 'Include version in request', exact: true }),
      })
      await expect(versionRow.getByRole('combobox', { name: 'Value', exact: true })).toHaveText(value)

      const [request] = await Promise.all([
        page.waitForRequest(requestUrl),
        dialog.getByRole('button', { name: /^Send Request/ }).click(),
      ])
      expect(request.method()).toBe('GET')
    })
  }

  test('opens a webhook with an editable request destination', async ({ page }) => {
    const example = await serveExample({
      content: {
        openapi: '3.1.1',
        info: {
          title: 'Webhook API',
          version: '1.0.0',
        },
        paths: {},
        webhooks: {
          'delivery.created': {
            post: {
              summary: 'Receive a delivery',
              requestBody: {
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        deliveryId: { type: 'string' },
                      },
                    },
                  },
                },
              },
              responses: {
                '204': { description: 'Accepted' },
              },
            },
          },
        },
      },
    })

    await page.goto(example)
    await page.getByRole('button', { name: 'Test Request' }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    const destination = dialog.locator('[aria-label="Path"]').getByRole('textbox')
    await expect(destination).toBeEditable()
    await destination.fill('https://hooks.example.com/deliveries')
    await expect(destination).toHaveText('https://hooks.example.com/deliveries')

    // Blurring must keep the full URL. A webhook destination is not split into a
    // server plus a path, so the value must not collapse to a stray "/".
    await destination.blur()
    await expect(destination).toHaveText('https://hooks.example.com/deliveries')
  })

  test('highlights and downloads an empty attachment from the keyboard', async ({ page }, testInfo) => {
    const example = await serveExample({
      proxyUrl: '',
      content: {
        openapi: '3.1.1',
        info: { title: 'Attachment API', version: '1.0.0' },
        servers: [{ url: '/' }],
        paths: { '/export': { get: { responses: { '200': { description: 'CSV export' } } } } },
      },
    })
    await page.route(`${example}/export`, (route) =>
      route.fulfill({
        headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="export.csv"' },
        body: '',
      }),
    )

    await page.goto(example)
    const opener = page.getByRole('button', { name: 'Test Request (get /export)', exact: true })
    await opener.click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Send Request' }).click()

    const response = dialog.getByRole('region', { name: 'Response', exact: true })
    const download = response.getByRole('link', { name: 'Download Response Body', exact: true })
    await expect(download).toBeVisible()
    const restingBackground = await download.evaluate((link) => getComputedStyle(link).backgroundColor)
    await download.hover()
    const hoveredBackground = await download.evaluate((link) => getComputedStyle(link).backgroundColor)
    expect(hoveredBackground).not.toBe(restingBackground)

    const bodyTab = response.getByRole('button', { name: 'Body', exact: true })
    await bodyTab.hover()
    await bodyTab.focus()
    await page.keyboard.press('Tab')
    await expect(download).toBeFocused()
    await expect(download).toHaveCSS('background-color', hoveredBackground)

    const [file] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')])
    expect(file.suggestedFilename()).toBe('export.csv')
    const savedPath = testInfo.outputPath('export.csv')
    await file.saveAs(savedPath)
    expect((await stat(savedPath)).size).toBe(0)

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
  })
})
