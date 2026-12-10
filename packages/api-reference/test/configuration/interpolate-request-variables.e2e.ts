import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const body = '{{customer}} {{$guid}}'

for (const interpolateRequestVariables of [undefined, false]) {
  const enabled = interpolateRequestVariables !== false

  test(`edits and sends request variables with interpolation ${enabled ? 'enabled' : 'disabled'}`, async ({ page }) => {
    const example = await serveExample({
      interpolateRequestVariables,
      defaultHttpClient: 'shell/curl',
      proxyUrl: '',
      content: {
        openapi: '3.2.0',
        info: { title: 'Echo API', version: '1.0.0' },
        servers: [{ url: '/' }],
        'x-scalar-active-environment': 'test',
        'x-scalar-environments': {
          test: { color: '#ffffff', variables: [{ name: 'customer', value: 'Ada' }] },
        },
        paths: {
          '/echo/{id}': {
            post: {
              parameters: [
                { name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'sample' },
                { name: 'template', in: 'query', schema: { type: 'string' }, example: '{{customer}}' },
              ],
              requestBody: {
                content: { 'text/plain': { schema: { type: 'string' }, example: body } },
              },
              responses: { '204': { description: 'Echoed' } },
            },
          },
        },
      },
    })

    await page.route(/\/echo\/sample\?/, (route) => route.fulfill({ status: 204 }))
    await page.goto(example)
    const codeSample = page.getByRole('group', { name: /^Code sample.*Curl/i })
    await expect(codeSample).toContainText(body)

    await page.getByRole('button', { name: 'Test Request (post /echo/{id})', exact: true }).press('Enter')

    const dialog = page.getByRole('dialog')
    const bodyEditor = dialog.getByRole('textbox', { name: 'Request Body', exact: true })
    const queryRow = dialog.getByRole('row').filter({
      has: page.getByRole('checkbox', { name: 'Include template in request', exact: true }),
    })
    const queryEditor = queryRow.getByRole(enabled ? 'combobox' : 'textbox', { name: 'Value', exact: true })

    await expect(bodyEditor).toHaveText(enabled ? 'customer $guid' : body)
    await expect(queryEditor).toHaveText(enabled ? 'customer' : '{{customer}}')

    if (!enabled) {
      await bodyEditor.press('End')
      await bodyEditor.press('Backspace')
      await expect(bodyEditor).toHaveText('{{customer}} {{$guid}')
      await bodyEditor.press('}')
      await expect(bodyEditor).toHaveText(body)

      await queryEditor.press('End')
      await queryEditor.press('Backspace')
      await expect(queryEditor).toHaveText('{{customer}')
      await queryEditor.fill('{{customer}}')
    }

    const [request] = await Promise.all([
      page.waitForRequest((request) => request.method() === 'POST' && request.url().includes('/echo/sample?')),
      dialog.getByRole('button', { name: /^Send Request/ }).press('Enter'),
    ])

    const url = new URL(request.url())
    expect(url.pathname).toBe('/echo/sample')
    expect(url.searchParams.get('template')).toBe(enabled ? 'Ada' : '{{customer}}')
    if (enabled) {
      expect(request.postData()).toMatch(/^Ada [0-9a-f-]{36}$/)
    } else {
      expect(request.postData()).toBe(body)
    }
  })
}
