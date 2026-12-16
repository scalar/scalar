import { stat } from 'node:fs/promises'
import { join } from 'node:path'

import { type Locator, type Page, expect, test } from '@playwright/test'
import { serveExample, serveHTMLExample } from '@test/utils/serve-example'

const fixture = join(import.meta.dirname, '../fixtures/client-modal.html')

/** Open the client on the fixture page, which renders the reference in a shadow root on request. */
const openClient = async (page: Page, url: string): Promise<{ opener: Locator; dialog: Locator }> => {
  await page.goto(url)
  const opener = page.getByRole('button', { name: 'Test Request (post /widgets)', exact: true })
  await opener.click()
  const dialog = page.getByRole('dialog', { name: 'API Client', exact: true })
  await expect(dialog.getByRole('button', { name: 'Close Client' })).toBeFocused()
  return { opener, dialog }
}

test.describe('client modal', () => {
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

  test('keeps literal variable syntax in an editable webhook destination and sends it', async ({ page }) => {
    const example = await serveExample({
      interpolateRequestVariables: false,
      proxyUrl: '',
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

    const destination = dialog.getByRole('textbox', { name: 'Path', exact: true })
    const webhook = `${example}/deliveries?template={{$guid}}`
    await expect(destination).toBeEditable()
    await destination.fill(webhook)
    await expect(destination).toHaveText(webhook)

    // Blurring must preserve the destination URL and its literal template.
    await destination.blur()
    await expect(destination).toHaveText(webhook)

    await page.route(
      (url) => url.pathname === '/deliveries',
      (route) => route.fulfill({ status: 204 }),
    )
    const [request] = await Promise.all([
      page.waitForRequest((request) => new URL(request.url()).pathname === '/deliveries'),
      dialog.getByRole('button', { name: /^Send Request/ }).press('Enter'),
    ])
    expect(new URL(request.url()).searchParams.get('template')).toBe('{{$guid}}')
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

  for (const { root, query } of [
    { root: 'the page', query: '' },
    { root: 'a shadow root', query: '?shadow' },
  ]) {
    test.describe(`in ${root}`, () => {
      let url: string
      let shutdown: () => void

      test.beforeEach(async () => {
        const example = await serveHTMLExample(fixture)
        url = `${example.url}/${query}`
        shutdown = example.shutdown
      })

      test.afterEach(() => shutdown())

      test('closes on Escape and returns focus to the opener', async ({ page }) => {
        const dismissals: (string | null)[] = []
        await page.exposeFunction('recordClientDismissal', (key: string | null) => {
          dismissals.push(key)
        })
        const { opener, dialog } = await openClient(page, url)
        await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')

        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
        await expect(opener).toBeFocused()
        await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden')
        await expect.poll(() => dismissals).toStrictEqual(['Escape'])
      })

      test('updates the backdrop when the color scheme changes', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'dark' })
        const { dialog } = await openClient(page, url)
        await dialog.evaluate((element) => {
          element.closest<HTMLElement>('.scalar-api-reference')?.style.setProperty('--scalar-background-1', '#20364c')
        })
        const backdropColor = (): Promise<string> =>
          dialog.evaluate((element) => getComputedStyle(element, '::backdrop').backgroundColor)

        await expect.poll(backdropColor).toBe('rgba(0, 0, 0, 0.45)')
        await expect(dialog).toHaveCSS('background-color', 'rgb(32, 54, 76)')
        await page.emulateMedia({ colorScheme: 'light' })
        await expect.poll(backdropColor).toBe('rgba(0, 0, 0, 0.22)')
      })

      test('lets Tab leave the request body editor and Escape close the client', async ({ page }) => {
        const { opener, dialog } = await openClient(page, url)
        const editor = dialog.getByRole('textbox', { name: 'Request Body', exact: true })
        await editor.click()
        await expect(editor).toBeFocused()

        await page.keyboard.press('Tab')
        await expect(editor).toBeVisible()
        await expect(editor).not.toBeFocused()

        await editor.click()
        await expect(editor).toBeFocused()
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
        await expect(opener).toBeFocused()
      })

      test('announces one dismissal on a backdrop click', async ({ page }) => {
        const dismissals: (string | null)[] = []
        await page.exposeFunction('recordClientDismissal', (key: string | null) => {
          dismissals.push(key)
        })
        const { opener, dialog } = await openClient(page, url)

        await dialog.click({ position: { x: 5, y: 5 } })
        await expect(dialog).toBeVisible()

        expect(dismissals).toStrictEqual([])
        await page.mouse.click(20, 20)
        await expect(dialog).toBeHidden()
        await expect(opener).toBeFocused()
        await expect.poll(() => dismissals).toStrictEqual([null])
      })

      test('closes only the nested modal on the first Escape', async ({ page }) => {
        const { dialog } = await openClient(page, url)
        await dialog.getByRole('button', { name: 'Add Scope' }).click()
        const nested = page.getByRole('dialog', { name: 'Add Scope' })
        await expect(nested.getByPlaceholder('read:user')).toBeFocused()

        await page.keyboard.press('Escape')
        await expect(nested).toBeHidden()
        await expect(dialog).toBeVisible()

        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      })

      test('opens a dropdown above the client and closes only the dropdown on Escape', async ({ page }) => {
        const clockStart = Date.now()
        await page.clock.install({ time: clockStart })
        const { opener, dialog } = await openClient(page, url)
        const picker = dialog.getByRole('button', { name: 'JSON', exact: true })
        const option = page.getByRole('option', { name: 'XML', exact: true })

        // Escape must work before the listbox can move focus in an animation frame.
        await page.clock.pauseAt(clockStart + 60_000)
        await picker.click()
        await expect(option).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(option).toBeHidden()
        await expect(dialog).toBeVisible()
        await expect(picker).toBeFocused()
        await page.clock.resume()

        await picker.click()
        // A click fails when something covers the option or it is inert
        await option.click()
        await expect(dialog.getByRole('button', { name: 'XML', exact: true })).toBeVisible()

        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
        await expect(opener).toBeFocused()
      })
    })
  }
})
