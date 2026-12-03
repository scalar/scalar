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

const longLinkName =
  'Read the complete documentation for authentication, request limits, response formats, error handling, and versioning'

for (const { label, info } of [
  { label: 'MIT license', info: { license: { name: 'MIT license' } } },
  {
    label: 'Support resources',
    info: { 'x-scalar-links': [{ name: 'Support resources', url: 'data:,support' }] },
  },
]) {
  test(`keeps the full ${label} label visible at the end of a wrapped row`, async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 })
    await page.goto(
      await serveExample({
        showSidebar: false,
        withDefaultFonts: false,
        content: {
          openapi: '3.2.0',
          info: {
            title: 'Test API',
            version: '1.0.0',
            ...info,
            'x-scalar-links': [
              ...(info['x-scalar-links'] ?? []),
              { name: longLinkName, url: 'https://example.com/docs' },
            ],
          },
          paths: {},
        },
      }),
    )

    const text = page.getByText(label, { exact: true })
    const nextLink = page.getByRole('link', { name: longLinkName })
    await expect(text).toBeVisible()
    await expect(nextLink).toBeVisible()
    await expect.poll(async () => (await nextLink.boundingBox())!.y - (await text.boundingBox())!.y).toBeGreaterThan(0)

    // Visibility alone does not detect when a clip path cuts off the end of the label.
    await expect
      .poll(() =>
        text.evaluate((element) => {
          const { right, top, height } = element.getBoundingClientRect()
          return document.elementFromPoint(right - 1, top + height / 2) === element
        }),
      )
      .toBe(true)
  })
}

test.describe('wide touch layout', () => {
  test.use({ hasTouch: true, viewport: { width: 1200, height: 800 } })

  test('hides the divider at the end of a wrapped row', async ({ page }) => {
    await page.goto(
      await serveExample({
        showSidebar: false,
        withDefaultFonts: false,
        content: {
          openapi: '3.2.0',
          info: {
            title: 'Test API',
            version: '1.0.0',
            'x-scalar-links': [
              { name: 'Contact support', url: 'https://example.com/support' },
              { name: longLinkName, url: 'https://example.com/docs' },
            ],
          },
          paths: {},
        },
      }),
    )

    const first = page.getByRole('link', { name: 'Contact support' })
    const next = page.getByRole('link', { name: longLinkName })
    await expect(first).toBeVisible()
    await expect(next).toBeVisible()
    await expect.poll(async () => (await next.boundingBox())!.y - (await first.boundingBox())!.y).toBeGreaterThan(0)

    await expect
      .poll(() =>
        first.evaluate((link) => {
          const item = link.parentElement!
          const { right, top, height } = item.getBoundingClientRect()
          return item.contains(document.elementFromPoint(right - 1, top + height / 2))
        }),
      )
      .toBe(false)
  })
})
