import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const linkNames = ['Documentation and examples', 'Support and contact details', 'Terms of service and privacy policy']

test('wraps API information links with their labels on a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const example = await serveExample({
    content: {
      openapi: '3.2.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
        'x-scalar-links': linkNames.map((name, index) => ({ name, url: `https://example.com/${index}` })),
      },
      paths: {},
    },
  })

  await page.goto(example)
  await expect(page.getByRole('heading', { name: 'Test API', level: 1 })).toBeVisible()

  for (const name of linkNames) {
    await expect(page.getByRole('link', { name })).toBeVisible()
    await expect(page.getByText(name, { exact: true })).toBeVisible()
  }
  const first = page.getByRole('link', { name: linkNames[0] })
  const last = page.getByRole('link', { name: linkNames[2] })
  await expect.poll(async () => (await last.boundingBox())!.y - (await first.boundingBox())!.y).toBeGreaterThan(0)
})
