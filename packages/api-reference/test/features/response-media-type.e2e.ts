import { type Locator, expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const responseDescription = 'Returns the requested items with their current names, categories, and availability.'

const mediaTypes = {
  'application/json': {
    schema: {
      type: 'object',
      properties: { name: { type: 'string', description: 'Item name' } },
    },
  },
  'text/csv': {
    schema: { type: 'string', description: 'CSV rows' },
    example: 'name,category',
  },
}

const getContent = (description = responseDescription, responseContent: Partial<typeof mediaTypes> = mediaTypes) => ({
  openapi: '3.1.0',
  info: { title: 'Items API', version: '1.0.0' },
  paths: {
    '/items': {
      get: { responses: { '200': { description, content: responseContent } } },
    },
  },
})

/** Effective opacity also accounts for a transparent wrapper around the button. */
const getOpacity = (picker: Locator): Promise<number> =>
  picker.evaluate((button) => {
    let opacity = 1
    for (let element: Element | null = button; element; element = element.parentElement) {
      opacity *= Number(getComputedStyle(element).opacity)
    }
    return opacity
  })

for (const layout of ['modern', 'classic'] as const) {
  test.describe(layout, () => {
    test('reveals the picker on a narrow collapsed response and supports keyboard selection', async ({ page }) => {
      const viewportWidth = 320
      await page.setViewportSize({ width: viewportWidth, height: 844 })
      const example = await serveExample({ content: getContent(), layout })
      await page.goto(example)

      if (layout === 'classic') {
        // The Classic header actions can cover the disclosure's center at this width.
        await page.getByRole('button', { name: /^GET \/items/ }).click({ position: { x: 8, y: 8 } })
        await page.mouse.move(0, 0)
      }

      const responses = page.getByRole('list', { name: 'Responses', exact: true })
      const disclosure = responses.getByRole('button', { name: /200/ })
      const picker = responses.getByRole('button', { name: /Selected Content Type/ })
      await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
      await expect(picker).toHaveText(/application\/json/)
      // Collapsed rows keep the picker out of the way until the reader engages with the row.
      await expect.poll(() => getOpacity(picker)).toBe(0)
      await disclosure.hover({ position: { x: 8, y: 8 } })
      await expect.poll(() => getOpacity(picker)).toBe(1)
      await page.mouse.move(0, 0)
      await expect.poll(() => getOpacity(picker)).toBe(0)

      const disclosureBox = await disclosure.boundingBox()
      const pickerBox = await picker.boundingBox()
      if (!disclosureBox || !pickerBox) {
        throw new Error('The response disclosure and media-type picker must both be rendered')
      }
      const overlap =
        Math.min(disclosureBox.x + disclosureBox.width, pickerBox.x + pickerBox.width) >
          Math.max(disclosureBox.x, pickerBox.x) &&
        Math.min(disclosureBox.y + disclosureBox.height, pickerBox.y + pickerBox.height) >
          Math.max(disclosureBox.y, pickerBox.y)
      expect(overlap).toBe(false)
      expect(pickerBox.x).toBeGreaterThanOrEqual(0)
      expect(pickerBox.x + pickerBox.width).toBeLessThanOrEqual(viewportWidth)

      await disclosure.focus()
      await page.keyboard.press('Tab')
      await expect(picker).toBeFocused()
      await expect.poll(() => getOpacity(picker)).toBe(1)
      await page.keyboard.press('Enter')
      await expect(page.getByRole('option', { name: 'text/csv', exact: true })).toBeVisible()
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')

      await expect(picker).toHaveText(/text\/csv/)
      await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
      await expect(page.locator('code').getByText('name,category', { exact: true })).toBeVisible()

      await disclosure.click()
      await expect(responses.getByText('CSV rows', { exact: true })).toBeVisible()
      // The one-line preview stays in the trigger while the clipped text is also readable in the panel.
      await expect(disclosure).toContainText(responseDescription)
      await expect(responses.getByText(responseDescription, { exact: true })).toHaveCount(2)
    })

    test('keeps the description and picker in place when opening and closing a response', async ({ page }) => {
      const shortDescription = 'Items returned'
      const example = await serveExample({ content: getContent(shortDescription), layout })
      await page.goto(example)

      if (layout === 'classic') {
        await page.getByRole('button', { name: /^GET \/items/ }).click()
      }

      const responses = page.getByRole('list', { name: 'Responses', exact: true })
      const disclosure = responses.getByRole('button', { name: `200 ${shortDescription}`, exact: true })
      const description = disclosure.getByText(shortDescription, { exact: true })
      const picker = responses.getByRole('button', { name: /Selected Content Type/ })
      await disclosure.scrollIntoViewIfNeeded()
      await disclosure.focus()
      await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
      const descriptionBox = await description.boundingBox()
      const pickerBox = await picker.boundingBox()
      expect(descriptionBox).not.toBeNull()
      expect(pickerBox).not.toBeNull()

      await disclosure.press('Enter')
      await expect(disclosure).toHaveAttribute('aria-expanded', 'true')
      await expect(responses.getByText('Item name', { exact: true })).toBeVisible()
      await expect(responses.getByText(shortDescription, { exact: true })).toHaveCount(1)
      expect(await description.boundingBox()).toEqual(descriptionBox)
      expect(await picker.boundingBox()).toEqual(pickerBox)

      await disclosure.press('Space')
      await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
      await expect(disclosure).toBeFocused()
      expect(await description.boundingBox()).toEqual(descriptionBox)
      expect(await picker.boundingBox()).toEqual(pickerBox)
    })

    test('keeps a text preview and opens the full Markdown with links in the panel', async ({ page }) => {
      const description = 'Items returned\n\n- [Item guide](https://example.com/items)'
      const example = await serveExample({ content: getContent(description), layout })
      await page.goto(example)

      if (layout === 'classic') {
        await page.getByRole('button', { name: /^GET \/items/ }).click()
      }

      const responses = page.getByRole('list', { name: 'Responses', exact: true })
      const disclosure = responses.getByRole('button', { name: /^200 Items returned/ })
      const guide = responses.getByRole('link', { name: 'Item guide', exact: true })
      await expect(guide).toHaveCount(0)

      await disclosure.press('Enter')
      await expect(disclosure).toHaveAttribute('aria-expanded', 'true')
      await expect(guide).toHaveAttribute('href', 'https://example.com/items')
      await expect(disclosure.getByRole('link')).toHaveCount(0)
    })

    test('leaves room for the description beside a single media type at a narrow width', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 844 })
      const description = 'Returns the items for a user'
      const example = await serveExample({
        content: getContent(description, { 'application/json': mediaTypes['application/json'] }),
        layout,
      })
      await page.goto(example)

      if (layout === 'classic') {
        await page.getByRole('button', { name: /^GET \/items/ }).click({ position: { x: 8, y: 8 } })
      }

      const responses = page.getByRole('list', { name: 'Responses', exact: true })
      const disclosure = responses.getByRole('button', { name: `200 ${description}`, exact: true })
      const readout = responses.getByRole('group', { name: 'Selected Content Type' })
      await disclosure.press('Enter')
      await expect(disclosure).toHaveAttribute('aria-expanded', 'true')
      await expect(responses.getByText(description, { exact: true })).toHaveCount(2)
      const disclosureBox = await disclosure.boundingBox()
      const readoutBox = await readout.boundingBox()
      if (!disclosureBox || !readoutBox) {
        throw new Error('The response disclosure and media type label must both be rendered')
      }
      expect(disclosureBox.x + disclosureBox.width).toBeLessThanOrEqual(readoutBox.x)
    })

    test('shows the picker at rest with expandAllResponses', async ({ page }) => {
      const example = await serveExample({ content: getContent(), expandAllResponses: true, layout })
      await page.goto(example)

      if (layout === 'classic') {
        await page.getByRole('button', { name: /^GET \/items/ }).click()
        await page.mouse.move(0, 0)
      }

      const responses = page.getByRole('list', { name: 'Responses', exact: true })
      const picker = responses.getByRole('button', { name: /Selected Content Type/ })
      await expect(responses.getByText('Item name', { exact: true })).toBeVisible()
      await expect.poll(() => getOpacity(picker)).toBe(1)

      const heading = page.getByRole('heading', { name: 'Responses', exact: true })
      const hairline = await heading.evaluate((element) => element.getBoundingClientRect().bottom)
      const pickerTop = await picker.evaluate((element) => element.getBoundingClientRect().top)
      expect(pickerTop - hairline).toBeCloseTo(10, 0)

      await picker.click()
      await page.getByRole('option', { name: 'text/csv', exact: true }).click()
      await expect(responses.getByText('CSV rows', { exact: true })).toBeVisible()
      await expect(responses.getByText('Item name', { exact: true })).toHaveCount(0)
    })
  })
}
