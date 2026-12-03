import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

test.describe('date picker', () => {
  /**
   * The standalone build externalizes some dependencies, so this has to run against the built bundle.
   *
   * @see https://github.com/scalar/scalar/issues/11353
   */
  test('picks a date for a date-time parameter', async ({ page }) => {
    const example = await serveExample({
      content: {
        openapi: '3.1.1',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {
          '/items': {
            get: {
              parameters: [
                {
                  name: 'from',
                  in: 'query',
                  schema: { type: 'string', format: 'date-time', default: '2026-01-15T10:30:00Z' },
                },
              ],
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      },
    })

    await page.goto(example)
    await page.getByRole('button', { name: 'Test Request' }).first().click()

    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Pick a date for from' }).click()

    const picker = page.getByRole('group', { name: 'Pick a date for from' })
    await expect(picker.getByRole('grid')).toBeVisible()
    await expect(picker.getByRole('spinbutton', { name: 'Hour' })).toBeVisible()

    await picker.getByRole('button', { name: /January 20, 2026/ }).click()
    await picker.getByRole('button', { name: 'Done' }).click()

    await expect(dialog.getByText('2026-01-20T10:30:00Z')).toBeVisible()
  })
})
