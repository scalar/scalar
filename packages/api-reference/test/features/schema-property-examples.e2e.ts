import { type Locator, type Page, expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const content = {
  openapi: '3.1.1',
  info: { title: 'Test API', version: '1.0.0' },
  paths: {
    '/planets': {
      post: {
        summary: 'Create a planet',
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  mass: { type: 'number', format: 'float', example: 0.107 },
                  moons: {
                    type: 'integer',
                    examples: [2, 79],
                  },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Created' } },
      },
    },
  },
}

/** The request body of the one operation, which holds an example and a list of examples */
const openRequestBody = async (page: Page): Promise<Locator> => {
  const example = await serveExample({ content })
  await page.goto(`${example}#tag/default/POST/planets`)

  const body = page.getByRole('region', { name: 'Create a planet', exact: true }).locator('.request-body-schema')
  await expect(body.getByRole('button', { name: 'Example', exact: true })).toBeVisible()

  return body
}

/**
 * Rests the pointer on the label, which opens the popup, then moves it from the middle of the label
 * straight down to the middle of the target, one pixel at a time, the way a hand does on its way down.
 */
const travel = async (page: Page, label: Locator, target: Locator): Promise<void> => {
  const from = (await label.boundingBox())!
  const x = from.x + from.width / 2
  const start = from.y + from.height / 2

  // The popup, and the target in it, are only there while the pointer is on the label
  await page.mouse.move(x, start)
  const to = (await target.boundingBox())!
  const end = to.y + to.height / 2

  for (let y = start; y <= end; y += 1) {
    await page.mouse.move(x, y)
  }
  await page.mouse.move(to.x + to.width / 2, end)
}

test.describe('schema property examples', () => {
  test('keep an example open on the way down to its copy button', async ({ page }) => {
    const body = await openRequestBody(page)
    const label = body.getByRole('button', { name: 'Example', exact: true })
    const copy = body.getByRole('button', { name: 'Copy example value: 0.107', exact: true })

    await travel(page, label, copy)

    await expect(copy).toBeVisible()
    // The pointer arrived on the button itself, not on something drawn over it
    const box = (await copy.boundingBox())!
    const isOnTop = await copy.evaluate(
      (button, [x, y]) => button.contains(document.elementFromPoint(x!, y!)),
      [box.x + box.width / 2, box.y + box.height / 2],
    )
    expect(isOnTop).toBe(true)
  })

  test('keep a list of examples open on the way down to its copy buttons', async ({ page }) => {
    const body = await openRequestBody(page)
    const label = body.getByRole('button', { name: 'Examples', exact: true })
    const copy = body.getByRole('button', { name: 'Copy example value: 2', exact: true })

    await travel(page, label, copy)

    await expect(copy).toBeVisible()
  })

  test('still pin an example open with a press on its label', async ({ page }) => {
    const body = await openRequestBody(page)
    const label = body.getByRole('button', { name: 'Example', exact: true })
    const copy = body.getByRole('button', { name: 'Copy example value: 0.107', exact: true })

    await label.click()
    await page.mouse.move(0, 0)

    await expect(label).toHaveAttribute('aria-expanded', 'true')
    await expect(copy).toBeVisible()
  })
})
