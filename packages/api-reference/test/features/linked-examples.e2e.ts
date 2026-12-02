import { type Page, expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const server = 'https://tenants.test'
const path = '/tenants/{tenantId}'
const json = 'application/json'

const parameterExamples = (standard: string | number, expedited: string | number, archived: string | number) => ({
  Standard: { value: standard },
  Expedited: { value: expedited },
  Archived: { value: archived },
})

const parameters = [
  {
    in: 'path',
    name: 'tenantId',
    required: true,
    schema: { type: 'string' },
    examples: parameterExamples('standard-tenant', 'expedited-tenant', 'archived-tenant'),
  },
  {
    in: 'query',
    name: 'limit',
    schema: { type: 'integer' },
    examples: parameterExamples(11, 22, 33),
  },
  {
    in: 'header',
    name: 'X-Scenario',
    content: {
      'text/plain': { examples: parameterExamples('standard-header', 'expedited-header', 'archived-header') },
    },
  },
]

const openReference = async (
  page: Page,
  layout: 'modern' | 'classic',
  method: 'get' | 'post',
  onlyExpedited = false,
) => {
  const operation =
    method === 'get'
      ? {
          responses: {
            200: {
              description: 'OK',
              content: {
                [json]: {
                  examples: {
                    ...(!onlyExpedited && { Standard: { value: { result: 'Standard response' } } }),
                    Expedited: { value: { result: 'Expedited response' } },
                  },
                },
              },
            },
          },
        }
      : {
          parameters,
          requestBody: {
            required: true,
            content: {
              [json]: {
                schema: {
                  type: 'object',
                  required: ['message'],
                  properties: { message: { type: 'string', example: 'Schema fallback' } },
                },
                examples: {
                  Standard: { value: { message: 'Standard body' } },
                  Preview: { value: { message: 'Preview body' } },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'OK',
              content: {
                [json]: {
                  examples: {
                    Standard: { value: { result: 'Standard response' } },
                    Archived: { value: { result: 'Archived JSON response' } },
                  },
                },
                'text/csv': {
                  schema: { type: 'string' },
                  examples: { Archived: { value: 'Archived response' } },
                },
              },
            },
            202: {
              description: 'Accepted',
              content: {
                [json]: {
                  examples: { Expedited: { value: { result: 'Expedited response' } } },
                },
              },
            },
          },
        }

  await page.route(`${server}/tenants/**`, (route) => route.fulfill({ json: { ok: true } }))
  const url = await serveExample({
    layout,
    proxyUrl: '',
    defaultHttpClient: 'shell/curl',
    content: {
      openapi: '3.0.4',
      info: { title: 'Tenant examples', version: '1' },
      servers: [{ url: server }],
      paths: { [path]: method === 'get' ? { parameters, get: operation } : { post: operation } },
    },
  })
  await page.goto(url)

  if (layout === 'classic') {
    await page.getByRole('button', { name: new RegExp(`^${method.toUpperCase()} /tenants/`) }).click()
  }

  return {
    snippet: page.getByRole('group', { name: /Code sample: Shell Curl/i }),
    response: page.getByRole('region', { name: /^Status: / }),
  }
}

const sendExample = async (page: Page, method: 'get' | 'post', endpoint: string) => {
  await page.getByRole('button', { name: `Test Request (${method} ${path})`, exact: true }).click()
  const request = page.waitForRequest(`${server}${endpoint}`)
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Send Request/ })
    .click()
  return request
}

for (const layout of ['modern', 'classic'] as const) {
  test.describe(layout, () => {
    test('selects named path, query, and header examples in the snippet and Test Request', async ({ page }) => {
      const { snippet, response } = await openReference(page, layout, 'get')
      await expect(snippet).toContainText('/tenants/standard-tenant?limit=11')

      const requestPicker = page.getByRole('button', { name: /^Request example: / })
      await expect(requestPicker).toHaveAccessibleName('Request example: Standard')
      await requestPicker.press('Enter')
      await expect(page.getByRole('option', { name: 'Standard', exact: true })).toHaveAttribute('aria-selected', 'true')
      await page.keyboard.press('Escape')
      await expect(requestPicker).toBeFocused()

      await requestPicker.press('Enter')
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')
      await expect(snippet).toContainText('/tenants/archived-tenant?limit=33')
      await expect(response).toContainText('Standard response')

      await response.getByRole('button', { name: 'Example Responses: Standard', exact: true }).click()
      await page.getByRole('option', { name: 'Expedited', exact: true }).click()
      await expect(response).toContainText('Expedited response')
      await expect(requestPicker).toHaveText('Expedited')
      await expect(snippet).toContainText('/tenants/expedited-tenant?limit=22')
      await expect(snippet).toContainText('X-Scenario: expedited-header')

      const request = await sendExample(page, 'get', '/tenants/expedited-tenant?limit=22')
      expect(request.headers()['x-scenario']).toBe('expedited-header')
    })

    test('starts with the request matching the only named response example', async ({ page }) => {
      const { snippet, response } = await openReference(page, layout, 'get', true)
      await expect(response).toContainText('Expedited response')
      await expect(snippet).toContainText('/tenants/expedited-tenant?limit=22')
      const request = await sendExample(page, 'get', '/tenants/expedited-tenant?limit=22')
      expect(request.headers()['x-scenario']).toBe('expedited-header')
    })

    test('keeps an explicit request example across response changes until another example is picked', async ({
      page,
    }) => {
      const { snippet, response } = await openReference(page, layout, 'post')
      const requestPicker = page.getByRole('button', { name: /^Request example: / })
      await requestPicker.press('Enter')
      await page.getByRole('option', { name: 'Preview', exact: true }).click()
      await expect(snippet).toContainText('Preview body')

      await response.getByRole('tab', { name: /202 Accepted/ }).click()
      await expect(response).toContainText('Expedited response')
      await expect(snippet).toContainText('Preview body')

      await response.getByRole('tab', { name: /200 OK/ }).click()
      await expect(response).toContainText('Standard response')
      await expect(snippet).toContainText('Preview body')

      if (layout === 'classic') {
        const disclosure = page.getByRole('button', { name: /^POST \/tenants\// })
        await disclosure.click()
        await expect(response).toHaveCount(0)
        await disclosure.click()
        await expect(snippet).toContainText('Preview body')
      }

      const mediaPicker = page
        .getByRole('list', { name: 'Responses', exact: true })
        .getByRole('button', { name: /Selected Content Type/ })
      await mediaPicker.click()
      await page.getByRole('option', { name: 'text/csv', exact: true }).click()
      await expect(response).toContainText('Archived response')
      await expect(requestPicker).toHaveAccessibleName('Request example: Preview')
      await expect(snippet).toContainText('Preview body')

      await mediaPicker.click()
      await page.getByRole('option', { name: json, exact: true }).click()
      await response.getByRole('button', { name: 'Example Responses: Archived', exact: true }).click()
      await page.getByRole('option', { name: 'Standard', exact: true }).click()
      await expect(snippet).toContainText('Standard body')
      await response.getByRole('tab', { name: /202 Accepted/ }).click()
      await expect(snippet).toContainText('/tenants/expedited-tenant?limit=22')
    })

    test('follows response status and media changes when the request body has only a partial match', async ({
      page,
    }) => {
      const { snippet, response } = await openReference(page, layout, 'post')
      await expect(snippet).toContainText('Standard body')

      await response.getByRole('tab', { name: /202 Accepted/ }).click()
      await expect(response).toContainText('Expedited response')
      await expect(snippet).toContainText('/tenants/expedited-tenant?limit=22')
      await expect(snippet).toContainText('Schema fallback')
      await expect(snippet).not.toContainText('Standard body')

      if (layout === 'classic') {
        const disclosure = page.getByRole('button', { name: /^POST \/tenants\// })
        await disclosure.click()
        await expect(response).toHaveCount(0)
        await disclosure.click()
        await expect(response).toContainText('Standard response')
      } else {
        await response.getByRole('tab', { name: /200 OK/ }).click()
      }
      await expect(snippet).toContainText('/tenants/standard-tenant?limit=11')
      await expect(snippet).toContainText('Standard body')

      await page
        .getByRole('list', { name: 'Responses', exact: true })
        .getByRole('button', { name: /Selected Content Type/ })
        .click()
      await page.getByRole('option', { name: 'text/csv', exact: true }).click()
      await expect(response).toContainText('Archived response')
      await expect(snippet).toContainText('/tenants/archived-tenant?limit=33')
      await expect(snippet).toContainText('Schema fallback')
      await expect(snippet).toContainText('X-Scenario: archived-header')

      const request = await sendExample(page, 'post', '/tenants/archived-tenant?limit=33')
      expect(request.headers()['x-scenario']).toBe('archived-header')
      expect(request.postDataJSON()).toStrictEqual({ message: 'Schema fallback' })
    })
  })
}
