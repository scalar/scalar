import { type Locator, type Page, expect, test } from '@playwright/test'
import type { HtmlRenderingConfiguration } from '@scalar/types/api-reference'
import { serveExample } from '@test/utils/serve-example'

/** Where the default example loads its document from. The apps of "Open in" are pointed at it. */
const DOCUMENT_URL = 'https://registry.scalar.com/@scalar/apis/galaxy?format=json'

const MCP = { name: 'Scalar Galaxy', url: 'https://mcp.example.com/galaxy' }

type Row = {
  operation: Locator
  /** The row of actions: the badges an author placed after the title, then what the visitor can do */
  row: Locator
  bar: Locator
  requestExample: Locator
}

/**
 * Waits for the page to come to rest after a deep link.
 *
 * The operations above the target render as they come near the window, and the page holds the target
 * where it is while they do, so the scroll position changes for a while without anything moving on
 * screen. A test that scrolls or reads the scroll position before then can have its scroll undone or
 * read two positions for the same view.
 */
const waitForRest = (target: Locator): Promise<void> =>
  target.evaluate(
    (element) =>
      new Promise<void>((resolve) => {
        let last = ''
        let stillFrames = 0

        const check = (): void => {
          const position = `${window.scrollY}:${element.getBoundingClientRect().top}`
          stillFrames = position === last ? stillFrames + 1 : 0
          last = position

          // A quarter of a second without a change, longer than the page holds the target for
          if (stillFrames >= 15) {
            resolve()
            return
          }

          requestAnimationFrame(check)
        }

        requestAnimationFrame(check)
      }),
  )

/**
 * PUT /planets/{planetId} of the Galaxy, loaded from a public address and with an MCP server, so
 * the row holds every button it can: Open in, Ask AI, Copy MCP URL and Copy as Markdown. Its
 * authentication badge sits in the header of the request example. The operation is long enough to
 * scroll through.
 */
const openUpdatePlanet = async (page: Page, configuration?: Partial<HtmlRenderingConfiguration>): Promise<Row> => {
  const example = await serveExample({ mcp: MCP, ...configuration })
  await page.goto(`${example}#tag/planets/PUT/planets/{planetId}`)

  const operation = page.getByRole('region', { name: 'Update a planet', exact: true })
  const row = operation.locator('.operation-auth')
  await expect(row.getByRole('button', { name: 'Copy as Markdown', exact: true })).toBeVisible()
  await waitForRest(operation.getByRole('heading', { name: 'Update a planet' }))

  return {
    operation,
    row,
    bar: operation.locator('.operation-request-bar'),
    requestExample: operation.getByRole('group', { name: /^Request \(/ }),
  }
}

/** An operation that needs authentication and carries more badges than one line of the row holds */
const createBadgedContent = (): Record<string, unknown> => ({
  openapi: '3.1.0',
  info: { title: 'Planets', version: '1.0.0' },
  components: {
    securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } },
  },
  paths: {
    '/planets': {
      post: {
        summary: 'Create a planet',
        security: [{ bearer: [] }],
        'x-badges': [
          { name: 'write:planets' },
          { name: 'Requires a paid plan' },
          { name: 'Rate limited to 10 requests a minute' },
          { name: 'Available in every region except the outer rim' },
        ],
        requestBody: {
          content: { 'application/json': { schema: { type: 'object', properties: { name: { type: 'string' } } } } },
        },
        responses: { '201': { description: 'Created' } },
      },
    },
  },
})

/** Where an element is in the window */
type Box = { x: number; y: number; width: number; height: number }

/**
 * Reads the boxes of several elements at the same instant.
 *
 * The operations further up the page are rendered after the one a link points at, and they move
 * everything below them when they arrive. Two readings taken one after the other can fall on both
 * sides of that, and then they disagree about where the page is.
 */
const readBoxes = async <Name extends string>(
  page: Page,
  locators: Record<Name, Locator>,
): Promise<Record<Name, Box>> => {
  const names = Object.keys(locators) as Name[]
  const handles = await Promise.all(names.map((name) => locators[name].elementHandle()))
  const boxes = await page.evaluate(
    (elements) =>
      elements.map((element) => {
        const { x, y, width, height } = element!.getBoundingClientRect()

        return { x, y, width, height }
      }),
    handles,
  )

  return Object.fromEntries(names.map((name, index) => [name, boxes[index]])) as Record<Name, Box>
}

/** The vertical centre of a box */
const centerY = (box: Box): number => box.y + box.height / 2

/** Whether the middle of an element is in the window and nothing else is drawn over it there */
const isUncovered = (locator: Locator): Promise<boolean> =>
  locator.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    const hit = document.elementFromPoint(x + width / 2, y + height / 2)

    return hit !== null && element.contains(hit)
  })

test.describe('operation actions', () => {
  test('sit beside the request bar, above the request example', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const { row, bar, requestExample } = await openUpdatePlanet(page)

    // What the visitor can do with the operation. The apps and the installs are behind Open in, and
    // Ask AI is a field that opens from its icon.
    await expect(row.getByRole('button', { name: 'Open in', exact: true })).toBeVisible()
    const names = await row
      .getByRole('button')
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getAttribute('aria-label') ?? button.textContent?.trim()),
      )
    expect(names).toEqual(['Open in', 'Copy MCP URL', 'Copy as Markdown'])
    await expect(row.getByRole('textbox', { name: 'Ask AI Agent', exact: true })).toHaveCount(1)
    // What the request needs to authenticate is with the request example, beside the client that sends it
    await expect(requestExample.getByRole('button', { name: 'Auth Required', exact: true })).toBeVisible()

    const boxes = await readBoxes(page, {
      row,
      bar,
      card: requestExample,
      copy: row.getByRole('button', { name: 'Copy as Markdown', exact: true }),
    })

    // Level with the request bar and as tall, across the gap between the columns
    expect(boxes.row.y).toBeCloseTo(boxes.bar.y, 0)
    expect(boxes.row.height).toBeCloseTo(boxes.bar.height, 0)
    // The last action ends where the request example under the row ends
    expect(boxes.copy.x + boxes.copy.width).toBeCloseTo(boxes.card.x + boxes.card.width, 0)
    expect(boxes.card.y).toBeGreaterThanOrEqual(boxes.row.y + boxes.row.height)
  })

  test('set Open in apart from the icons after it, with a line in the middle of the gap', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const { row } = await openUpdatePlanet(page)
    const openIn = row.getByRole('button', { name: 'Open in', exact: true })
    const copy = row.getByRole('button', { name: 'Copy as Markdown', exact: true })

    const boxes = await readBoxes(page, { openIn, askAgent: row.locator('.agent-button-container'), copy })
    // As tall as an icon, and on its line
    expect(boxes.openIn.height).toBeCloseTo(boxes.copy.height, 0)
    expect(centerY(boxes.openIn)).toBeCloseTo(centerY(boxes.copy), 0)

    // Open in is a word among icons, so the gap after it is the 17px of the gap after the badges rather
    // than the 2px between icons. The line is drawn in the middle of it, 8px from each of the two boxes
    // that light up under the pointer.
    expect(boxes.askAgent.x - (boxes.openIn.x + boxes.openIn.width)).toBeCloseTo(17, 0)
    const line = await row.locator('.operation-open-in').evaluate((element) => {
      const style = getComputedStyle(element, '::after')
      const right = element.getBoundingClientRect().right - Number.parseFloat(style.right)

      return { drawn: style.content !== 'none', left: right - Number.parseFloat(style.width), right }
    })
    expect(line.drawn).toBe(true)
    expect(line.left - (boxes.openIn.x + boxes.openIn.width)).toBeCloseTo(8, 0)
    expect(boxes.askAgent.x - line.right).toBeCloseTo(8, 0)

    // It lights up under the pointer the way the icons do
    const backgroundOf = (locator: Locator): Promise<string> =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor)
    await copy.hover()
    const lit = await backgroundOf(copy)
    expect(lit).not.toBe('rgba(0, 0, 0, 0)')
    await openIn.hover()
    await expect.poll(() => backgroundOf(openIn)).toBe(lit)
  })

  test('name their icons once, in a tooltip that is not read out as a description as well', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const { row } = await openUpdatePlanet(page)
    const tooltip = page.getByRole('tooltip')

    for (const name of ['Copy MCP URL', 'Copy as Markdown']) {
      const button = row.getByRole('button', { name, exact: true })

      // The keyboard gets the tooltip too, and a screen reader hears the words once
      await button.focus()
      await expect(tooltip).toHaveText(name)
      await expect(button).toHaveAccessibleDescription('')
      await button.blur()
    }
  })

  test('follow the request bar down the operation, with the request example under them', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const { operation, row, bar, requestExample } = await openUpdatePlanet(page)
    const title = operation.getByRole('heading', { name: 'Update a planet' })

    // Far enough for the row to have left the window, had it stayed in the page
    const distance = (await readBoxes(page, { row })).row.y + 200
    await page.evaluate((top) => window.scrollBy({ top, behavior: 'instant' }), distance)

    // The page did scroll: the title, which stays in the page, has gone
    const boxes = await readBoxes(page, { row, bar, title, card: requestExample })
    expect(boxes.title.y + boxes.title.height).toBeLessThanOrEqual(0)

    // The row has come to rest under the top of the window instead, beside the bar
    expect(boxes.row.y).toBeGreaterThanOrEqual(0)
    expect(boxes.row.y).toBeCloseTo(boxes.bar.y, 0)
    expect(boxes.card.y).toBeGreaterThanOrEqual(boxes.row.y + boxes.row.height)
  })

  test('cover the request example that leaves under them at the end of the operation', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const { operation, row, bar } = await openUpdatePlanet(page)

    // The details end 300px down the window. The examples are taller than that, so the end of
    // the operation has taken them up past the row, which is still at rest beside the bar.
    await operation
      .locator('.operation-main')
      .evaluate((main) => window.scrollBy({ top: main.getBoundingClientRect().bottom - 300, behavior: 'instant' }))

    const boxes = await readBoxes(page, { row, bar, examples: operation.locator('.examples') })
    expect(boxes.row.y).toBeCloseTo(boxes.bar.y, 0)
    expect(boxes.examples.y).toBeLessThan(boxes.row.y)

    // Nothing of the examples shows through the row or takes a press in it: not on its line, where
    // nothing of its own is drawn at the start, and not in the gap above it.
    const hits = await row.evaluate((element) => {
      const { x, y, height } = element.getBoundingClientRect()

      return [y + height / 2, y - 12].map((pointY) => {
        const hit = document.elementFromPoint(x + 24, pointY)

        return hit !== null && element.contains(hit)
      })
    })
    expect(hits).toEqual([true, true])
  })

  test('let a control of the examples out from under them when it takes focus', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const { operation, row } = await openUpdatePlanet(page)

    // The same place as above: the examples have gone up past the row at the end of the operation
    await operation
      .locator('.operation-main')
      .evaluate((main) => window.scrollBy({ top: main.getBoundingClientRect().bottom - 300, behavior: 'instant' }))

    // The first control of the examples that is not below the row: under it, or gone past the top
    const rowBottom = await row.evaluate((element) => element.getBoundingClientRect().bottom)
    const controls = operation.locator('.examples').locator('button, a[href], [tabindex="0"]')
    const tops = await controls.evaluateAll((elements) =>
      elements.map((element) => {
        const { top, width } = element.getBoundingClientRect()

        return width > 0 ? top : Number.POSITIVE_INFINITY
      }),
    )
    const index = tops.findIndex((top) => top < rowBottom)
    expect(index).toBeGreaterThanOrEqual(0)
    const control = controls.nth(index)
    expect(await isUncovered(control)).toBe(false)

    // Focus scrolls it into the clear, below the row and the bar
    await control.focus()
    await expect(control).toBeFocused()
    await expect.poll(() => isUncovered(control)).toBe(true)
  })

  test('stay level with the request bar when badges wrap the row', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const example = await serveExample({ content: createBadgedContent() })
    await page.goto(`${example}#tag/default/POST/planets`)

    const operation = page.getByRole('region', { name: 'Create a planet', exact: true })
    const row = operation.locator('.operation-auth')
    const bar = operation.locator('.operation-request-bar')
    const copyMarkdown = row.getByRole('button', { name: 'Copy as Markdown', exact: true })
    const lastBadge = row.getByText('Available in every region except the outer rim', { exact: true })
    await expect(lastBadge).toBeVisible()

    const requestExample = operation.getByRole('group', { name: /^Request \(/ })
    const boxes = await readBoxes(page, { row, bar, copy: copyMarkdown, badge: lastBadge, card: requestExample })

    // More than one line
    expect(boxes.row.height).toBeGreaterThan(boxes.bar.height + 16)

    // The actions keep the line beside the bar, and the badges go under them
    expect(centerY(boxes.copy)).toBeCloseTo(centerY(boxes.bar), 0)
    expect(boxes.badge.y).toBeGreaterThanOrEqual(boxes.bar.y + boxes.bar.height)

    // The request example starts under all of it
    expect(boxes.card.y).toBeGreaterThanOrEqual(boxes.row.y + boxes.row.height)

    // The Ask AI field opens on the line of the actions, level with the bar
    await row.getByRole('textbox', { name: 'Ask AI Agent', exact: true }).focus()
    const open = await readBoxes(page, { bar, field: row.locator('.ask-agent-field') })
    expect(open.field.y).toBeCloseTo(open.bar.y, 0)
    expect(open.field.height).toBeCloseTo(open.bar.height, 0)
  })

  test('fit on one line above the title on a phone', async ({ page }) => {
    const width = 390
    await page.setViewportSize({ width, height: 800 })
    const { operation, row } = await openUpdatePlanet(page)
    const copyMcpUrl = row.getByRole('button', { name: 'Copy MCP URL', exact: true })

    // Open in leaves the row here, and the icons that are left keep to one line
    await expect(row.getByRole('button', { name: 'Open in', exact: true })).toBeHidden()
    await expect(copyMcpUrl).toBeVisible()

    const boxes = await readBoxes(page, {
      row,
      title: operation.getByRole('heading', { name: 'Update a planet' }),
      askAgent: row.locator('.agent-button-container'),
      copyMcpUrl,
      copy: row.getByRole('button', { name: 'Copy as Markdown', exact: true }),
    })
    expect(boxes.row.height).toBeLessThanOrEqual(40)
    expect(boxes.row.y + boxes.row.height).toBeLessThanOrEqual(boxes.title.y)
    expect(centerY(boxes.askAgent)).toBeCloseTo(centerY(boxes.copyMcpUrl), 0)
    expect(centerY(boxes.copy)).toBeCloseTo(centerY(boxes.copyMcpUrl), 0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })

  test('open the operation in an app, pointed at the document', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const { row } = await openUpdatePlanet(page)
    const openIn = row.getByRole('button', { name: 'Open in', exact: true })

    await openIn.focus()
    await page.keyboard.press('Enter')
    await expect(openIn).toHaveAttribute('aria-expanded', 'true')

    const menu = page.getByRole('menu')
    await expect(menu.getByRole('menuitem')).toHaveText([
      /Open in ChatGPT/,
      /Open in Claude/,
      /Open in Perplexity/,
      /Open in Grok/,
      /Open in Cursor/,
      /Install in Cursor/,
      /Install in VS Code/,
    ])

    // The app gets a prompt that names the document and the operation
    const href = await menu.getByRole('menuitem', { name: 'Open in Claude' }).getAttribute('href')
    const prompt = new URL(href!).searchParams.get('q')
    expect(prompt).toContain(DOCUMENT_URL)
    expect(prompt).toContain('PUT /planets/{planetId}')

    // The menu stays in the window
    const menuBox = (await menu.boundingBox())!
    expect(menuBox.x).toBeGreaterThanOrEqual(0)
    expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(1440)

    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(openIn).toBeFocused()
    await expect(openIn).toHaveAttribute('aria-expanded', 'false')
  })

  test('open and close the menu of apps with the pointer, without moving the page', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const { operation, row } = await openUpdatePlanet(page)
    const openIn = row.getByRole('button', { name: 'Open in', exact: true })
    const menu = page.getByRole('menu')

    await expect(openIn).toHaveAttribute('aria-haspopup', 'menu')
    await expect(openIn).toHaveAttribute('aria-expanded', 'false')
    const before = await readBoxes(page, { openIn })

    // The first click builds the menu, and has to open it like every click after it
    await openIn.click()
    await expect(menu).toBeVisible()
    await expect(menu).toBeFocused()
    await expect(openIn).toHaveAttribute('aria-expanded', 'true')
    await expect(menu.getByRole('menuitem')).toHaveCount(7)

    await openIn.click()
    await expect(menu).toBeHidden()
    await expect(openIn).toHaveAttribute('aria-expanded', 'false')

    await openIn.click()
    await expect(menu).toBeVisible()

    // A press anywhere else closes it
    await operation.getByRole('heading', { name: 'Update a planet' }).click()
    await expect(menu).toBeHidden()
    await expect(openIn).toHaveAttribute('aria-expanded', 'false')
    const after = await readBoxes(page, { openIn })
    expect(after.openIn.y).toBeCloseTo(before.openIn.y, 0)
  })

  test('offer no app for a document the page was given inline', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const example = await serveExample({ content: createBadgedContent() })
    await page.goto(`${example}#tag/default/POST/planets`)

    const row = page.getByRole('region', { name: 'Create a planet', exact: true }).locator('.operation-auth')
    await expect(row.getByRole('button', { name: 'Copy as Markdown', exact: true })).toBeVisible()

    // An app could not read the document from anywhere, and no MCP server is configured
    await expect(row.getByRole('button', { name: 'Open in', exact: true })).toHaveCount(0)
    await expect(row.getByRole('button', { name: 'Copy MCP URL', exact: true })).toHaveCount(0)
  })
})
