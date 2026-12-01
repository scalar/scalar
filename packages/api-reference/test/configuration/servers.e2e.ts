import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

test.describe('servers', () => {
  test('overwrites the servers', async ({ page }) => {
    const example = await serveExample({
      servers: [
        {
          url: 'https://example.com',
        },
      ],
      content: {
        openapi: '3.1.1',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        servers: [
          {
            url: 'https://does-not-show.com',
          },
        ],
        paths: {},
      },
    })

    await page.goto(example)

    await expect(page.getByText('https://example.com', { exact: true })).toBeVisible()
    await expect(page.getByText('https://does-not-show.com', { exact: true })).not.toBeVisible()
  })

  const url = 'https://{region}.example.test'
  const regionServers = [
    { name: 'US', url, variables: { region: { default: 'us' } } },
    { name: 'EU', url, variables: { region: { default: 'eu' } } },
  ]
  const order = { responses: { 200: { description: 'OK' } } }

  const recordServerChange = (server: string): void => {
    Reflect.set(window, '__selectedServerUrl', server)
  }

  for (const source of ['document', 'configuration'] as const) {
    test(`selects and edits the named server with a shared template from the ${source}`, async ({ page }) => {
      const example = await serveExample({
        content: {
          openapi: '3.2.0',
          info: { title: 'Orders', version: '1' },
          ...(source === 'document' ? { servers: regionServers } : {}),
          paths: { '/orders': { get: order } },
        },
        ...(source === 'configuration' ? { servers: regionServers } : {}),
        onServerChange: recordServerChange,
        defaultHttpClient: { targetKey: 'shell', clientKey: 'curl' },
      })
      await page.goto(example)

      const sample = page.locator('.request-card').filter({ hasText: 'curl' }).first()
      const usPicker = page.getByRole('button', { name: `Server: US — ${url}`, exact: true })
      const euPicker = page.getByRole('button', { name: `Server: EU — ${url}`, exact: true })
      await expect(sample).toContainText('curl https://us.example.test/orders')
      await usPicker.press('Enter')
      await expect(page.getByRole('option', { name: 'US', exact: true })).toHaveAttribute('aria-selected', 'true')
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')

      await expect(sample).toContainText('curl https://eu.example.test/orders')
      await expect(euPicker).toBeFocused()
      await expect
        .poll(() => page.evaluate(() => Reflect.get(window, '__selectedServerUrl')))
        .toBe('https://eu.example.test')
      const region = page.getByRole('textbox', { name: /region/ })
      await expect(region).toHaveValue('eu')
      await region.fill('eu-west')
      await expect(sample).toContainText('curl https://eu-west.example.test/orders')

      await euPicker.press('Enter')
      await expect(page.getByRole('option', { name: 'EU', exact: true })).toHaveAttribute('aria-selected', 'true')
      await page.keyboard.press('Escape')
      await expect(euPicker).toBeFocused()

      await euPicker.click()
      await page.getByRole('option', { name: 'US', exact: true }).click()
      await expect(sample).toContainText('curl https://us.example.test/orders')
    })
  }

  test('labels unnamed servers sharing a template with their expanded URLs', async ({ page }) => {
    const example = await serveExample({
      content: {
        openapi: '3.1.1',
        info: { title: 'Orders', version: '1' },
        servers: regionServers.map(({ url, variables }) => ({ url, variables })),
        paths: { '/orders': { get: order } },
      },
    })
    await page.goto(example)

    await page.getByRole('button', { name: 'Server: https://us.example.test', exact: true }).press('Enter')
    await expect(page.getByRole('option', { name: 'https://us.example.test', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.getByRole('option', { name: 'https://eu.example.test', exact: true })).toHaveAttribute(
      'aria-selected',
      'false',
    )
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Server: https://eu.example.test', exact: true })).toBeFocused()
  })

  for (const scope of ['path', 'operation'] as const) {
    test(`sends to the selected ${scope} server with a shared template`, async ({ page }) => {
      const example = await serveExample({
        proxyUrl: '',
        content: {
          openapi: '3.2.0',
          info: { title: 'Orders', version: '1' },
          paths: {
            '/orders':
              scope === 'path' ? { servers: regionServers, get: order } : { get: { ...order, servers: regionServers } },
          },
        },
        onServerChange: recordServerChange,
        defaultHttpClient: { targetKey: 'shell', clientKey: 'curl' },
      })
      await page.route('https://*.example.test/orders', (route) =>
        route.fulfill({ json: { ok: true }, headers: { 'Access-Control-Allow-Origin': '*' } }),
      )
      await page.goto(example)

      const sample = page.locator('.request-card').filter({ hasText: 'curl' }).first()
      await expect(sample).toContainText('curl https://us.example.test/orders')
      await page.getByRole('button', { name: 'Test Request (get /orders)', exact: true }).click()
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: `Server: US — ${url}`, exact: true }).click()
      await expect(dialog.getByRole('button', { name: 'EU', exact: true })).toHaveAttribute('aria-expanded', 'false')
      await dialog.getByRole('button', { name: 'EU', exact: true }).click()
      await expect(sample).toContainText('curl https://eu.example.test/orders')

      await expect
        .poll(() => page.evaluate(() => Reflect.get(window, '__selectedServerUrl')))
        .toBe('https://eu.example.test')
      await dialog.getByRole('button', { name: `Server: EU — ${url}`, exact: true }).click()
      const us = dialog.getByRole('button', { name: 'US', exact: true })
      const eu = dialog.getByRole('button', { name: 'EU', exact: true })
      await expect(us).toHaveAttribute('aria-expanded', 'false')
      await expect(us).toHaveAttribute('aria-pressed', 'false')
      await expect(eu).toHaveAttribute('aria-expanded', 'true')
      await expect(eu).toHaveAttribute('aria-pressed', 'true')
      await page.keyboard.press('Escape')
      const sent = page.waitForRequest('https://eu.example.test/orders')
      await dialog.getByRole('button', { name: 'Send Request' }).click()
      expect((await sent).url()).toBe('https://eu.example.test/orders')
    })
  }
})
