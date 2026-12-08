import { type Locator, type Page, expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const LONG_PATH = '/organizations/{organizationId}/warehouses/{warehouseId}/inventory/{itemId}/movements'
const SHORT_PATH = '/planets'

/** Minimal document with a single GET operation on the given path */
const createContent = (path: string) => ({
  openapi: '3.1.1',
  info: { title: 'Request example header', version: '1.0.0' },
  paths: {
    [path]: {
      get: {
        summary: 'List items',
        responses: { '200': { description: 'Items' } },
      },
    },
  },
})

/** Header of the request example card. The card is named after its operation, the path itself is not shown in it. */
const getHeader = (page: Page, path: string): Locator =>
  page.getByRole('group', { name: `Request (get ${path})`, exact: true }).locator('.scalar-card-header')

/** Vertical offset between the title and the client picker in the request example header */
const getPickerOffset = async (header: Locator): Promise<number> => {
  const title = await header.getByText('Request', { exact: true }).boundingBox()
  const picker = await header.getByRole('button', { name: /^Change code sample language/ }).boundingBox()
  expect(title).not.toBeNull()
  expect(picker).not.toBeNull()

  return picker!.y - title!.y
}

test.describe('request example header', () => {
  test('shows a title instead of the path, with the client picker beside it at 390px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const example = await serveExample({ content: createContent(LONG_PATH) })
    await page.goto(example)

    const header = getHeader(page, LONG_PATH)
    await expect(header.getByText('Request', { exact: true })).toBeVisible()
    // The path lives in the request bar now, so even a long one cannot push the client picker around
    await expect(header.getByText(LONG_PATH)).toHaveCount(0)
    const clipped = await header
      .locator('.scalar-card-header-title')
      .evaluate((title) => title.scrollWidth > title.clientWidth)
    expect(clipped).toBe(false)

    // Same row, give or take the difference in line height
    expect(Math.abs(await getPickerOffset(header))).toBeLessThan(10)
  })

  test('wraps a long translated request title clear of the client picker at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const title = 'Anfragebeispiel für diese Operation in der API-Dokumentation'
    const example = await serveExample({
      content: createContent(SHORT_PATH),
      localization: { locale: 'de', translations: { operation: { request: title } } },
    })
    await page.goto(example)

    const card = page.getByRole('group', { name: `${title} (get ${SHORT_PATH})`, exact: true })
    const heading = card.getByText(title, { exact: true })
    const picker = card.getByTestId('client-picker')
    await expect(heading).toBeVisible()
    await expect(picker).toBeVisible()
    const headingBox = (await heading.boundingBox())!
    const pickerBox = (await picker.boundingBox())!
    expect(headingBox.x + headingBox.width).toBeLessThanOrEqual(pickerBox.x)
    expect(pickerBox.x + pickerBox.width).toBeLessThanOrEqual(320)
    expect(
      await card.locator('.scalar-card-header').evaluate((header) => header.scrollWidth - header.clientWidth),
    ).toBe(0)
  })

  test('wraps a long path in the request bar instead of cutting it off at 390px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const example = await serveExample({ content: createContent(LONG_PATH) })
    await page.goto(example)

    const path = page.getByRole('region', { name: 'List items', exact: true }).locator('.operation-request-bar-path')
    await expect(path).toHaveText(LONG_PATH)
    const { clipped, lines } = await path.evaluate((element) => ({
      clipped: element.scrollWidth > element.clientWidth,
      lines: element.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(element).lineHeight),
    }))
    expect(clipped).toBe(false)
    expect(lines).toBeGreaterThanOrEqual(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })

  test('keeps the client picker beside the title at 1280px', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    const example = await serveExample({ content: createContent(SHORT_PATH) })
    await page.goto(example)

    const header = getHeader(page, SHORT_PATH)
    await expect(header.getByText('Request', { exact: true })).toBeVisible()

    // Same row, give or take the difference in line height
    expect(Math.abs(await getPickerOffset(header))).toBeLessThan(10)
  })
})
