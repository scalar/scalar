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

/** The same document with a bearer token, so the header of the request example holds the authentication badge */
const createSecuredContent = (path: string): Record<string, unknown> => ({
  ...createContent(path),
  security: [{ bearerAuth: [] }],
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } } },
})

/** Keys for six kinds of client, any one of which will do */
const KEYS = ['Dashboard', 'Server', 'Mobile', 'Partner', 'Staging', 'Legacy']

/**
 * GET /planets takes any one of six keys, each with a description, so its authentication panel is far
 * taller than the request example and reaches down into the operation after it. The first description
 * links to a guide, the one kind of control a panel can hold.
 */
const manyKeysContent = {
  openapi: '3.1.1',
  info: { title: 'Request example header', version: '1.0.0' },
  paths: {
    '/planets': {
      get: {
        summary: 'List planets',
        security: KEYS.map((key) => ({ [`${key.toLowerCase()}Key`]: [] })),
        responses: { '200': { description: 'Planets' } },
      },
    },
    // Long enough for the page to scroll the operation before it up to the top of the window
    '/moons': {
      post: {
        summary: 'Create a moon',
        description: Array.from({ length: 20 }, () => 'Adds a moon to the orbit of a planet.').join('\n\n'),
        responses: { '201': { description: 'Created' } },
      },
    },
  },
  components: {
    securitySchemes: Object.fromEntries(
      KEYS.map((key, index) => [
        `${key.toLowerCase()}Key`,
        {
          type: 'apiKey',
          in: 'header',
          name: `X-${key}-Key`,
          description: [
            `A key for ${key.toLowerCase()} clients. Keep it secret, and rotate it when someone leaves the team.`,
            index === 0 && '[Read the guide](https://example.com/guide)',
          ]
            .filter(Boolean)
            .join(' '),
        },
      ]),
    ),
  },
}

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

/** The vertical middle of a box */
const centerY = (box: { y: number; height: number }): number => box.y + box.height / 2

/**
 * Points across the element, 16px in from its edges, where a pointer would reach something else: whatever
 * is drawn over the element there. None means nothing covers it.
 */
const getCoveredPoints = (locator: Locator): Promise<string[]> =>
  locator.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    const columns = [left + 16, left + width / 2, left + width - 16]
    const rows = [0, 1, 2, 3, 4].map((step) => top + 16 + ((height - 32) * step) / 4)

    return columns.flatMap((x) =>
      rows.flatMap((y) => {
        const hit = document.elementFromPoint(x, y)

        return hit && element.contains(hit)
          ? []
          : [`${Math.round(x)}, ${Math.round(y)}: ${hit?.outerHTML.slice(0, 80) ?? 'nothing'}`]
      }),
    )
  })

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
    // The whole title shows, on two lines or more. The checks above would also pass for a title cut to one
    // line with an ellipsis: its box takes the same room, and text it clips does not widen the header.
    const { clipped, lines } = await heading.evaluate((element) => ({
      clipped: element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight,
      lines: element.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(element).lineHeight),
    }))
    expect(clipped).toBe(false)
    expect(lines).toBeGreaterThanOrEqual(2)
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

  // At 320px whether they fit beside the title depends on the font, see the next test
  for (const width of [390, 1280]) {
    test(`keeps the authentication beside the client picker, with a line between them, at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      const example = await serveExample({ content: createSecuredContent(SHORT_PATH) })
      await page.goto(example)

      // What the request needs to authenticate sits beside the client that sends it
      const card = page.getByRole('group', { name: `Request (get ${SHORT_PATH})`, exact: true })
      const badge = card.getByRole('button', { name: 'Auth Required', exact: true })
      const picker = card.getByRole('button', { name: /^Change code sample language/ })
      await expect(badge).toBeVisible()
      await expect(picker).toBeVisible()

      const [titleBox, badgeBox, lineBox, pickerBox] = await Promise.all([
        card.getByText('Request', { exact: true }).boundingBox(),
        badge.boundingBox(),
        card.locator('.request-card-header-divider').boundingBox(),
        picker.boundingBox(),
      ])
      // The title comes first, then the badge, the line and the picker, all on one line
      expect(titleBox!.x + titleBox!.width).toBeLessThanOrEqual(badgeBox!.x)
      expect(centerY(lineBox!)).toBeCloseTo(centerY(badgeBox!), 0)
      expect(centerY(pickerBox!)).toBeCloseTo(centerY(badgeBox!), 0)
      // The line is as far from the badge as from the picker
      expect(lineBox!.x - (badgeBox!.x + badgeBox!.width)).toBeCloseTo(6, 0)
      expect(pickerBox!.x - (lineBox!.x + lineBox!.width)).toBeCloseTo(6, 0)

      // Neither the header nor the page scrolls sideways to make room for the badge
      expect(
        await card.locator('.scalar-card-header').evaluate((header) => header.scrollWidth - header.clientWidth),
      ).toBe(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })
  }

  test('keeps the title whole and the authentication, the line and the client picker together at 320px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const example = await serveExample({ content: createSecuredContent(SHORT_PATH) })
    await page.goto(example)

    const card = page.getByRole('group', { name: `Request (get ${SHORT_PATH})`, exact: true })
    const title = card.getByText('Request', { exact: true })
    const badge = card.getByRole('button', { name: 'Auth Required', exact: true })
    const line = card.locator('.request-card-header-divider')
    const picker = card.getByRole('button', { name: /^Change code sample language/ })
    await expect(badge).toBeVisible()
    await expect(picker).toBeVisible()

    // The title keeps its word whole, on one line, instead of being squeezed by the controls
    expect(
      await title.evaluate(
        (element) => element.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(element).lineHeight),
      ),
    ).toBe(1)
    expect(await title.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)

    const [titleBox, badgeBox, lineBox, pickerBox] = await Promise.all([
      title.boundingBox(),
      badge.boundingBox(),
      line.boundingBox(),
      picker.boundingBox(),
    ])
    // Whether they fit beside the title depends on the font, which differs from one system to the
    // next. Either way the badge, the line and the picker line up: all beside the title, or all
    // under it.
    const besideTitle = titleBox!.x + titleBox!.width <= badgeBox!.x
    for (const box of [badgeBox!, lineBox!, pickerBox!]) {
      expect(centerY(box)).toBeCloseTo(centerY(badgeBox!), 0)
      if (!besideTitle) {
        expect(box.y).toBeGreaterThanOrEqual(titleBox!.y + titleBox!.height)
      }
    }
    // Each keeps its label on one line, the height of the header's line
    expect(badgeBox!.height).toBeCloseTo(22, 0)
    expect(pickerBox!.height).toBeCloseTo(22, 0)
    // The line is still as far from the badge as from the picker
    expect(lineBox!.x - (badgeBox!.x + badgeBox!.width)).toBeCloseTo(6, 0)
    expect(pickerBox!.x - (lineBox!.x + lineBox!.width)).toBeCloseTo(6, 0)

    expect(
      await card.locator('.scalar-card-header').evaluate((header) => header.scrollWidth - header.clientWidth),
    ).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })

  test('keeps the longer German authentication and the client picker on one line each at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const example = await serveExample({ content: createSecuredContent(SHORT_PATH), localization: { locale: 'de' } })
    await page.goto(example)

    const card = page.getByRole('group', { name: `Anfrage (get ${SHORT_PATH})`, exact: true })
    const header = card.locator('.scalar-card-header')
    const badge = card.getByRole('button', { name: 'Authentifizierung erforderlich', exact: true })
    const picker = card.getByTestId('client-picker')
    await expect(badge).toBeVisible()
    await expect(picker).toBeVisible()

    // Neither label breaks onto a second line, which would make the header a line taller
    const [badgeBox, pickerBox, headerBox] = await Promise.all([
      badge.boundingBox(),
      picker.boundingBox(),
      header.boundingBox(),
    ])
    expect(badgeBox!.height).toBeCloseTo(22, 0)
    expect(pickerBox!.height).toBeCloseTo(22, 0)
    expect(centerY(pickerBox!)).toBeCloseTo(centerY(badgeBox!), 0)
    expect(pickerBox!.x + pickerBox!.width).toBeLessThanOrEqual(headerBox!.x + headerBox!.width)

    // The authentication is what gives way when there is no room: the picker shows its whole label,
    // and the lock stays inside the badge
    expect(
      await picker.evaluate((element) => {
        const label = element.querySelector('span') ?? element

        return label.scrollWidth <= label.clientWidth
      }),
    ).toBe(true)
    expect(
      await badge.evaluate((element) => {
        const lock = element.querySelector('svg')!.getBoundingClientRect()
        const { left, right } = element.getBoundingClientRect()

        return lock.left >= left && lock.right <= right
      }),
    ).toBe(true)

    expect(await header.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })

  test('shows the whole authentication panel, above the card and the operation after it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const example = await serveExample({ content: manyKeysContent })
    await page.goto(`${example}#tag/default/GET/planets`)

    const card = page.getByRole('group', { name: 'Request (get /planets)', exact: true })
    const badge = card.getByRole('button', { name: 'Auth Required', exact: true })
    const panel = page.getByRole('dialog', { name: 'Authentication required', exact: true })
    const nextOperation = page.getByRole('region', { name: 'Create a moon', exact: true })
    await expect(nextOperation).toBeVisible()

    // Pinned open from the keyboard, so it stays open while it is measured
    await badge.focus()
    await page.keyboard.press('Enter')
    await expect(badge).toHaveAttribute('aria-expanded', 'true')
    // Lined up with the end of the badge, once it has been placed
    await expect
      .poll(async () => {
        const [placed, anchor] = await Promise.all([panel.boundingBox(), badge.boundingBox()])

        return Math.abs(placed!.x + placed!.width - (anchor!.x + anchor!.width))
      })
      .toBeLessThan(1)
    await expect(panel).toBeInViewport({ ratio: 1 })

    const [panelBox, badgeBox, cardBox, nextOperationBox] = await Promise.all([
      panel.boundingBox(),
      badge.boundingBox(),
      card.boundingBox(),
      nextOperation.boundingBox(),
    ])
    // It opens under the badge, and reaches past the bottom of the card into the operation after it, so either
    // of them could cover it
    expect(panelBox!.y).toBeGreaterThanOrEqual(badgeBox!.y + badgeBox!.height)
    expect(panelBox!.y + panelBox!.height).toBeGreaterThan(cardBox!.y + cardBox!.height)
    expect(panelBox!.y + panelBox!.height).toBeGreaterThan(nextOperationBox!.y)
    // The panel opens at the end of the page, so neither of them covers any of it, and no container cuts it off
    expect(await getCoveredPoints(panel)).toStrictEqual([])

    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(badge).toHaveAttribute('aria-expanded', 'false')
    await expect(badge).toBeFocused()
  })

  test('passes the keyboard from the badge through its panel and on to the client picker', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const example = await serveExample({ content: manyKeysContent })
    await page.goto(`${example}#tag/default/GET/planets`)

    const card = page.getByRole('group', { name: 'Request (get /planets)', exact: true })
    const badge = card.getByRole('button', { name: 'Auth Required', exact: true })
    const panel = page.getByRole('dialog', { name: 'Authentication required', exact: true })
    await badge.focus()
    await page.keyboard.press('Enter')
    await expect(panel).toBeVisible()

    // The panel is at the end of the page, out of the order the keyboard walks, so the badge hands Tab to it
    await page.keyboard.press('Tab')
    await expect(panel.getByRole('link', { name: 'Read the guide' })).toBeFocused()

    // Past its only link, focus goes on from the badge to the client picker, and the panel closes
    await page.keyboard.press('Tab')
    await expect(card.getByRole('button', { name: /^Change code sample language/ })).toBeFocused()
    await expect(badge).toHaveAttribute('aria-expanded', 'false')
    await expect(panel).toBeHidden()
  })
})
