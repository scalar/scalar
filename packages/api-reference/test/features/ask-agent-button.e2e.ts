import { type Locator, type Page, expect, test } from '@playwright/test'
import type { HtmlRenderingConfiguration } from '@scalar/types/api-reference'
import { serveExample } from '@test/utils/serve-example'

import { sources } from '../utils/sources'

const galaxy = sources[0]

/** An MCP server, which brings Open in before the agent field and Copy MCP URL after it */
const MCP = { name: 'Scalar Galaxy', url: 'https://mcp.example.com/galaxy' }

/**
 * GET /me, whose row of actions holds the agent field and Copy as Markdown, in that order. Its
 * authentication badge sits in the header of the request example. With an MCP server Open in comes
 * before the field, so the field has a control on either side of it. At rest it is an icon, named in
 * a tooltip.
 */
const getOperation = async (page: Page, configuration?: Partial<HtmlRenderingConfiguration>): Promise<Locator> => {
  const example = await serveExample({ ...galaxy, ...configuration })
  await page.goto(`${example}#tag/authentication/GET/me`)

  return page.getByRole('region', { name: 'Get authenticated user', exact: true })
}

/**
 * Whether a pointer at the centre of the element would reach the element itself. The expanded agent
 * field is drawn over the row of actions it sits in, so a control underneath it shows no focus ring
 * and takes no clicks.
 */
const isUncovered = (locator: Locator): Promise<boolean> =>
  locator.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    const hit = document.elementFromPoint(x + width / 2, y + height / 2)

    return hit !== null && element.contains(hit)
  })

test.describe('ask agent button', () => {
  test('sits in the row of actions, between Open in and the copy buttons', async ({ page }) => {
    const operation = await getOperation(page, { mcp: MCP })
    const requestExample = operation.getByRole('group', { name: 'Request (get /me)', exact: true })

    await expect(operation.locator('.agent-button-container')).toBeVisible()
    // At rest the words take no room in the row. They are the name of the field and its tooltip.
    await expect(operation.getByText('Ask AI Agent', { exact: true })).toHaveCount(0)
    // One field for the operation. It used to live in the footer of the request example.
    await expect(operation.getByRole('textbox', { name: 'Ask AI Agent' })).toHaveCount(1)
    await expect(requestExample).toBeVisible()
    await expect(requestExample.getByRole('textbox')).toHaveCount(0)

    const openIn = (await operation.getByRole('button', { name: 'Open in', exact: true }).boundingBox())!
    const field = (await operation.locator('.agent-button-container').boundingBox())!
    const copyMcpUrl = (await operation.getByRole('button', { name: 'Copy MCP URL', exact: true }).boundingBox())!
    const copyMarkdown = (await operation.getByRole('button', { name: 'Copy as Markdown', exact: true }).boundingBox())!

    // One line, in reading order
    expect(field.x).toBeGreaterThanOrEqual(openIn.x + openIn.width)
    expect(copyMcpUrl.x).toBeGreaterThanOrEqual(field.x + field.width)
    expect(copyMarkdown.x).toBeGreaterThanOrEqual(copyMcpUrl.x + copyMcpUrl.width)
    expect(field.y + field.height / 2).toBeCloseTo(openIn.y + openIn.height / 2, 0)
    expect(copyMarkdown.y + copyMarkdown.height / 2).toBeCloseTo(field.y + field.height / 2, 0)
    // At rest it is one more icon of the row, the size of the buttons after it
    expect(field.height).toBeCloseTo(copyMarkdown.height, 0)
    expect(field.width).toBeCloseTo(copyMarkdown.width, 0)
  })

  test('names the icon in a tooltip, which goes when the field opens', async ({ page }) => {
    const operation = await getOperation(page)
    const tooltip = page.getByRole('tooltip')

    await operation.locator('.agent-button-container').hover()
    await expect(tooltip).toHaveText('Ask AI Agent')

    // The field opens under the pointer, which never leaves the icon
    await operation.locator('.agent-button-container').click()
    await expect(operation.getByRole('textbox', { name: 'Ask AI Agent' })).toBeFocused()
    await expect(tooltip).toBeHidden()
  })

  test('opens across the row, as wide as the request example and as tall as the request bar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const operation = await getOperation(page)
    const requestExample = operation.getByRole('group', { name: 'Request (get /me)', exact: true })

    await operation.getByRole('textbox', { name: 'Ask AI Agent' }).focus()

    const field = (await operation.locator('.ask-agent-field').boundingBox())!
    const card = (await requestExample.boundingBox())!
    const bar = (await operation.locator('[data-scalar-request-bar]').boundingBox())!
    expect(field.x).toBeCloseTo(card.x, 0)
    expect(field.width).toBeCloseTo(card.width, 0)
    // Level with the request bar across the gap between the columns
    expect(field.y).toBeCloseTo(bar.y, 0)
    expect(field.height).toBeCloseTo(bar.height, 0)
  })

  test('uncovers Copy as Markdown when focus moves on past the send button', async ({ page }) => {
    const operation = await getOperation(page)
    const copyMarkdown = operation.getByRole('button', { name: 'Copy as Markdown', exact: true })

    await operation.getByRole('textbox', { name: 'Ask AI Agent' }).focus()
    await page.keyboard.type('hello')
    // The send button, then on to Copy as Markdown
    await page.keyboard.press('Tab')
    await expect(operation.getByRole('button', { name: 'Send', exact: true })).toBeFocused()
    await page.keyboard.press('Tab')

    await expect(copyMarkdown).toBeFocused()
    expect(await isUncovered(copyMarkdown)).toBe(true)
  })

  test('uncovers Open in when focus moves back to it from a typed question', async ({ page }) => {
    // Open in is the control before the field in the row, under the open field
    const operation = await getOperation(page, { mcp: MCP })
    const openIn = operation.getByRole('button', { name: 'Open in', exact: true })

    await operation.getByRole('textbox', { name: 'Ask AI Agent' }).focus()
    await page.keyboard.type('hello')
    await page.keyboard.press('Shift+Tab')

    await expect(openIn).toBeFocused()
    expect(await isUncovered(openIn)).toBe(true)
  })

  test('uncovers Copy as Markdown in an operation without a code sample', async ({ page }) => {
    // Without any client there is no request example
    const operation = await getOperation(page, { hiddenClients: true })
    const copyMarkdown = operation.getByRole('button', { name: 'Copy as Markdown', exact: true })
    // A count of none would also pass for an operation that has not rendered yet. A request example
    // renders with the row of actions, so once the row is there the count means something.
    await expect(copyMarkdown).toBeVisible()
    await expect(operation.getByRole('group', { name: /^Request \(/ })).toHaveCount(0)
    // With no request example to name it, what the request needs to authenticate sits in the row
    await expect(
      operation.locator('.operation-auth').getByRole('button', { name: 'Auth Required', exact: true }),
    ).toBeVisible()

    await operation.getByRole('textbox', { name: 'Ask AI Agent' }).focus()
    await page.keyboard.type('hello')
    // The send button, then on to Copy as Markdown
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')

    await expect(copyMarkdown).toBeFocused()
    expect(await isUncovered(copyMarkdown)).toBe(true)
  })

  test('keeps the typed question for when the field is focused again', async ({ page }) => {
    const operation = await getOperation(page)
    const field = operation.getByRole('textbox', { name: 'Ask AI Agent' })

    await field.focus()
    await page.keyboard.type('hello')
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')

    await expect(field).toBeFocused()
    await expect(field).toHaveValue('hello')
  })

  test('uncovers Copy as Markdown for the pointer when a typed question is left behind', async ({ page }) => {
    const operation = await getOperation(page)
    const copyMarkdown = operation.getByRole('button', { name: 'Copy as Markdown', exact: true })

    await operation.locator('.agent-button-container').click()
    await page.keyboard.type('hello')
    // Open, the field is drawn over the button
    expect(await isUncovered(copyMarkdown)).toBe(false)
    await operation.getByRole('heading', { name: 'Get authenticated user' }).click()

    expect(await isUncovered(copyMarkdown)).toBe(true)
  })

  test('leaves Test Request in the request bar clear while a question is typed', async ({ page }) => {
    const operation = await getOperation(page)
    const testRequest = operation.getByRole('button', { name: 'Test Request (get /me)', exact: true })

    await operation.getByRole('textbox', { name: 'Ask AI Agent' }).focus()
    await page.keyboard.type('hello')

    // The button moved out of the field's way, into the request bar beside the row
    expect(await isUncovered(testRequest)).toBe(true)
  })

  test('takes a press on Test Request while a question is open at 390px', async ({ page }) => {
    // On a phone the row of actions sits above the title, and the request bar follows right below it
    await page.setViewportSize({ width: 390, height: 800 })
    const operation = await getOperation(page)

    await operation.locator('.agent-button-container').click()
    await page.keyboard.type('hello')
    // The press takes focus from the field, which closes it. The button has to stay under the pointer.
    await operation.getByRole('button', { name: 'Test Request (get /me)', exact: true }).click()

    await expect(page.getByRole('dialog', { name: 'API Client', exact: true })).toBeVisible()
  })
})
