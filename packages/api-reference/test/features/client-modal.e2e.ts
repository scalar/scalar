import { stat } from 'node:fs/promises'
import { join } from 'node:path'

import { type Locator, type Page, expect, test } from '@playwright/test'
import type { ParameterObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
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

const openQueryClient = async (page: Page, parameters: ParameterObject[], inherited = false) => {
  const example = await serveExample({
    proxyUrl: '',
    content: {
      openapi: '3.1.1',
      info: { title: 'Query API', version: '1' },
      servers: [{ url: '/' }],
      paths: {
        '/items': {
          ...(inherited ? { parameters } : {}),
          get: {
            ...(inherited ? {} : { parameters }),
            responses: { '204': { description: 'OK' } },
          },
        },
      },
    },
  })
  await page.route('**/items*', (route) => route.fulfill({ status: 204 }))
  await page.goto(example)
  await page.getByRole('button', { name: 'Test Request (get /items)', exact: true }).click()

  const dialog = page.getByRole('dialog', { name: 'API Client' })
  const row = (name: string) =>
    dialog.getByRole('row').filter({
      has: page.getByRole('checkbox', { name: `Include ${name} in request`, exact: true }),
    })
  const send = async (): Promise<URL> => {
    const [request] = await Promise.all([
      page.waitForRequest((request) => new URL(request.url()).pathname === '/items'),
      dialog.getByRole('button', { name: /^Send get request to/ }).click(),
    ])
    return new URL(request.url())
  }
  return { dialog, row, send }
}

const statusParameter: ParameterObject = {
  name: 'status',
  in: 'query',
  example: 'active',
  schema: { type: 'string', enum: ['active', 'archived'] },
}

const deleteStatus = async (status: Locator, value = 'active'): Promise<void> => {
  await status.getByRole('button', { name: `status Value: ${value}`, exact: true }).focus()
  await status.getByRole('button', { name: 'Delete status', exact: true }).press('Enter')
  await expect(status).toHaveCount(0)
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

  test('restores a removed documented query parameter from the keyboard', async ({ page }) => {
    const { dialog, row, send } = await openQueryClient(page, [statusParameter], true)
    const status = row('status')
    await deleteStatus(status)
    const picker = dialog.getByRole('button', { name: 'Add parameter', exact: true })
    await expect(picker).toBeFocused()
    expect((await send()).search).toBe('')

    await picker.press('Enter')
    const search = dialog.getByRole('combobox', { name: 'Search parameters', exact: true })
    await expect(search).toBeFocused()
    await search.fill('stat')
    await expect(dialog.getByRole('option', { name: 'status', exact: true })).toBeVisible()
    await search.press('ArrowDown')
    await search.press('Enter')

    const value = status.getByRole('button', { name: 'status Value: active', exact: true })
    await expect(value).toBeFocused()
    await expect(picker).toHaveCount(0)
    await value.click()
    await dialog.getByText('archived', { exact: true }).click()
    expect((await send()).search).toBe('?status=archived')
  })

  test('reconciles typed query names with a removed documented parameter', async ({ page }) => {
    const { dialog, row, send } = await openQueryClient(page, [
      statusParameter,
      { name: 'mode', in: 'query', required: true, example: 'all', schema: { type: 'string' } },
    ])
    const status = row('status')
    const queryTable = dialog.getByRole('table').filter({
      has: page.getByRole('checkbox', { name: 'Include mode in request', exact: true }),
    })
    const key = queryTable
      .getByRole('row')
      .filter({
        has: page.getByRole('checkbox', { name: 'Include row in request', exact: true }),
      })
      .getByRole('combobox', { name: 'Key', exact: true })
    await deleteStatus(status)

    await key.pressSequentially('status-extra')
    await expect(key).toHaveText('status-extra')
    await expect(status).toHaveCount(0)
    await key.fill('status')
    await key.press('Tab')
    const value = status.getByRole('button', { name: 'status Value: active', exact: true })
    await expect(value).toBeFocused()
    await expect(key).toBeEmpty()
    await value.click()
    await dialog.getByText('archived', { exact: true }).click()
    expect((await send()).searchParams.getAll('status')).toStrictEqual(['archived'])

    await deleteStatus(status, 'archived')
    await key.fill('extra')
    await key.press('Tab')
    const extra = row('extra')
    const extraValue = extra.getByRole('combobox', { name: 'extra Value', exact: true })
    await extraValue.fill('mine')
    await extraValue.press('Tab')
    const extraKey = extra.getByRole('combobox', { name: 'Key', exact: true })
    await extraKey.fill('status')
    await extraKey.press('Tab')

    await expect(status.getByRole('button', { name: 'status Value: archived', exact: true })).toBeFocused()
    await expect(extraKey).toHaveText('extra')
    const query = (await send()).searchParams
    expect(query.getAll('status')).toStrictEqual(['archived'])
    expect(query.getAll('extra')).toStrictEqual(['mine'])
  })

  test('lists a cleared expanded query parameter as a whole in the picker', async ({ page }) => {
    const { dialog, row, send } = await openQueryClient(page, [
      {
        name: 'filter',
        in: 'query',
        style: 'deepObject',
        explode: true,
        example: { owner: 'julie', category: 'books' },
        schema: { type: 'object', properties: { owner: { type: 'string' }, category: { type: 'string' } } },
      },
      { name: 'mode', in: 'query', required: true, example: 'all', schema: { type: 'string' } },
    ])
    const clear = dialog.getByRole('button', { name: 'Clear All Query Parameters', exact: true })
    await clear.press('Enter')
    await expect(row('filter[owner]')).toHaveCount(0)
    await expect(row('filter[category]')).toHaveCount(0)
    expect((await send()).search).toBe('?mode=all')

    await dialog.getByRole('button', { name: 'Add parameter', exact: true }).press('Enter')
    const option = dialog.getByRole('option')
    await expect(option).toHaveCount(1)
    await expect(option).toHaveText('filter')
    await option.click()

    await expect(row('filter[owner]').getByRole('combobox', { name: 'filter[owner] Value', exact: true })).toBeFocused()
    expect(Object.fromEntries((await send()).searchParams)).toStrictEqual({
      'filter[owner]': 'julie',
      'filter[category]': 'books',
      mode: 'all',
    })

    await clear.press('Enter')
    const queryTable = dialog.getByRole('table').filter({
      has: page.getByRole('checkbox', { name: 'Include mode in request', exact: true }),
    })
    const key = queryTable
      .getByRole('row')
      .filter({ has: page.getByRole('checkbox', { name: 'Include row in request', exact: true }) })
      .getByRole('combobox', { name: 'Key', exact: true })
    await key.fill('filter[category]')
    await key.press('Tab')

    await expect(
      row('filter[category]').getByRole('combobox', { name: 'filter[category] Value', exact: true }),
    ).toBeFocused()
    await expect(key).toBeEmpty()
    const query = (await send()).searchParams
    expect(query.getAll('filter[owner]')).toStrictEqual(['julie'])
    expect(query.getAll('filter[category]')).toStrictEqual(['books'])
  })

  for (const { explode, expected } of [
    { explode: true, expected: '?color=red&color=green%2C+yellow' },
    { explode: false, expected: '?color=red,green%2C%20yellow' },
  ]) {
    test(`sends a comma-containing enum item as one query value with explode=${explode}`, async ({ page }) => {
      const { dialog, row, send } = await openQueryClient(page, [
        {
          name: 'color',
          in: 'query',
          style: 'form',
          explode,
          schema: { type: 'array', items: { type: 'string', enum: ['red', 'green, yellow'] } },
        },
      ])

      const color = row('color')
      await color.getByRole('button', { name: 'color Value: Select a value', exact: true }).click()
      await dialog.getByRole('option', { name: 'red', exact: true }).click()
      await dialog.getByRole('option', { name: 'green, yellow', exact: true }).click()
      await page.keyboard.press('Escape')

      expect((await send()).search).toBe(expected)
      await color.getByRole('button', { name: 'color Value: red, green, yellow', exact: true }).click()
      await expect(dialog.getByRole('option', { name: 'green, yellow', exact: true })).toHaveAttribute(
        'aria-selected',
        'true',
      )
    })
  }

  test('preserves the text wire format of a content-based enum array', async ({ page }) => {
    const { dialog, row, send } = await openQueryClient(page, [
      {
        name: 'color',
        in: 'query',
        content: { 'text/plain': { schema: { type: 'array', items: { type: 'string', enum: ['red', 'blue'] } } } },
      },
    ])
    await row('color').getByRole('button', { name: 'color Value: Select a value', exact: true }).click()
    await dialog.getByRole('option', { name: 'red', exact: true }).click()
    await dialog.getByRole('option', { name: 'blue', exact: true }).click()
    await page.keyboard.press('Escape')

    expect((await send()).search).toBe('?color=red%2Cblue')
  })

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

      test('leaves Escape in the request body to the editor', async ({ page }) => {
        const { dialog } = await openClient(page, url)
        const editor = dialog.locator('.cm-content[contenteditable="true"]').filter({ hasText: 'Sprocket' })
        await editor.click()

        await page.keyboard.press('Escape')
        // Escape then Tab is the way out of an editor that indents with Tab
        await page.keyboard.press('Tab')
        await expect(editor).not.toBeFocused()
        await expect(dialog).toBeVisible()

        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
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
