import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const linkNames = ['Documentation', 'Support', 'Terms of service and privacy policy']

test('wraps API information links and truncates long contact names on a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 })
  const contactName = 'Documentation and Developer Support for Integrations, Billing, and Account Management'
  const example = await serveExample({
    content: {
      openapi: '3.2.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
        contact: { name: contactName },
        'x-scalar-links': linkNames.map((name, index) => ({ name, url: `https://example.com/${index}` })),
      },
      paths: {},
    },
  })

  await page.goto(example)
  await expect(page.getByRole('heading', { name: 'Test API', level: 1 })).toBeVisible()

  const contact = page.getByText(contactName, { exact: true })
  await expect(contact).toBeVisible()
  // The text needs its own block for the browser to paint an ellipsis.
  await expect(contact).toHaveCSS('display', 'block')
  await expect(contact).toHaveCSS('text-overflow', 'ellipsis')
  expect(await contact.evaluate((label) => label.scrollWidth > label.clientWidth)).toBe(true)

  for (const name of linkNames) {
    await expect(page.getByRole('link', { name })).toBeVisible()
    await expect(page.getByText(name, { exact: true })).toBeVisible()
  }
  const first = page.getByRole('link', { name: linkNames[0] })
  const second = page.getByRole('link', { name: linkNames[1] })
  const last = page.getByRole('link', { name: linkNames[2] })
  const [firstBox, secondBox, lastBox] = await Promise.all([
    first.boundingBox(),
    second.boundingBox(),
    last.boundingBox(),
  ])
  const horizontalGap = secondBox!.x - (firstBox!.x + firstBox!.width)
  const verticalGap = lastBox!.y - (firstBox!.y + firstBox!.height)

  expect(secondBox!.y).toBe(firstBox!.y)
  expect(verticalGap).toBeGreaterThan(0)
  expect(horizontalGap).toBeCloseTo(verticalGap)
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

  test('hides trailing dividers and preserves keyboard focus rings on wrapped rows', async ({ page }) => {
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

    await next.focus()
    await page.keyboard.press('Shift+Tab')
    await expect(first).toBeFocused()
    const ring = await first.evaluate((link) => {
      const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(link)
      const { right, top, height } = link.getBoundingClientRect()
      return {
        visible: link.matches(':focus-visible') && outlineStyle !== 'none',
        width: Number.parseFloat(outlineWidth),
        offset: Number.parseFloat(outlineOffset),
        rightEdgeVisible: link.contains(document.elementFromPoint(right - 1, top + height / 2)),
      }
    })
    expect(ring.visible).toBe(true)
    expect(ring.width).toBeGreaterThan(0)
    expect(ring.rightEdgeVisible).toBe(true)
    // Keep the entire stroke inside the link where the row clips its divider.
    expect(ring.offset + ring.width).toBeLessThanOrEqual(0)

    await page.keyboard.press('Tab')
    await expect(next).toBeFocused()
  })
})
