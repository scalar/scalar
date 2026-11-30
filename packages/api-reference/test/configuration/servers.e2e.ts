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
        defaultHttpClient: { targetKey: 'shell', clientKey: 'curl' },
      })
      await page.goto(example)

      const sample = page.locator('.request-card').filter({ hasText: 'curl' }).first()
      const picker = page.getByRole('button', { name: `Server: ${url}`, exact: true })
      await expect(sample).toContainText('curl https://us.example.test/orders')
      await picker.press('Enter')
      await expect(page.getByRole('option', { name: 'US', exact: true })).toHaveAttribute('aria-selected', 'true')
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')

      await expect(sample).toContainText('curl https://eu.example.test/orders')
      const region = page.getByRole('textbox', { name: /region/ })
      await expect(region).toHaveValue('eu')
      await region.fill('eu-west')
      await expect(sample).toContainText('curl https://eu-west.example.test/orders')

      await picker.press('Enter')
      await expect(page.getByRole('option', { name: 'EU', exact: true })).toHaveAttribute('aria-selected', 'true')
      await page.keyboard.press('Escape')
      await expect(picker).toBeFocused()

      await picker.click()
      await page.getByRole('option', { name: 'US', exact: true }).click()
      await expect(sample).toContainText('curl https://us.example.test/orders')
    })
  }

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
      const picker = dialog.getByRole('button', { name: `Server: ${url}`, exact: true })
      await picker.click()
      await expect(dialog.getByRole('button', { name: 'EU', exact: true })).toHaveAttribute('aria-expanded', 'false')
      await dialog.getByRole('button', { name: 'EU', exact: true }).click()
      await expect(sample).toContainText('curl https://eu.example.test/orders')

      await picker.click()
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
