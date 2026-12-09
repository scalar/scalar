import { type Locator, expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const content = {
  openapi: '3.1.1',
  info: { title: 'Reference control accessibility', version: '1.0.0' },
  paths: {
    '/planets': {
      get: {
        summary: 'Get authenticated user',
        responses: {
          '200': {
            description: 'A planet',
            content: {
              'application/json': {
                schema: { type: 'string' },
                example: 'Earth',
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      Planet: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          satellite: {
            type: 'object',
            properties: { radius: { type: 'number' } },
          },
        },
      },
    },
  },
}

/** A collapsed row whose preview is too long for the line, so it truncates against the copy-link button. */
const collapsedPreviewContent = {
  openapi: '3.1.1',
  info: { title: 'Collapsed preview', version: '1.0.0' },
  paths: {},
  components: {
    schemas: {
      Planet: {
        type: 'object',
        properties: {
          atmosphere: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                primaryAtmosphericCompoundName: { type: 'string' },
                percentageOfTotalAtmosphericVolume: { type: 'number' },
                measurementInstrumentIdentifier: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
}

/** An operation that needs a bearer token, so the header of its request example holds the authentication badge */
const securedOperationContent = {
  openapi: '3.1.1',
  info: { title: 'Secured operation', version: '1.0.0' },
  security: [{ bearerAuth: [] }],
  paths: {
    '/planets': {
      get: {
        summary: 'Get all planets',
        responses: { '200': { description: 'Planets' } },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer' },
    },
  },
}

const unbrokenTitleContent = {
  openapi: '3.1.1',
  info: { title: 'Webhooks', version: '1.0.0' },
  webhooks: {
    'order.purchase.created': {
      post: { responses: { '200': { description: 'Delivered' } } },
    },
  },
}

/** An operation with two request body examples, so its request example header shows the example picker. */
const requestExamplesContent = (earthSummary = 'Earth') => ({
  openapi: '3.1.1',
  info: { title: 'Request examples', version: '1.0.0' },
  paths: {
    '/planets': {
      post: {
        summary: 'Create a planet',
        requestBody: {
          content: {
            'application/json': {
              schema: { type: 'object', properties: { name: { type: 'string' } } },
              examples: {
                earth: { summary: earthSummary, value: { name: 'Earth' } },
                mars: { summary: 'Mars', value: { name: 'Mars' } },
              },
            },
          },
        },
        responses: { '201': { description: 'Created' } },
      },
    },
  },
})

const taggedContent = {
  openapi: '3.1.1',
  info: { title: 'Tagged operations', version: '1.0.0' },
  tags: [{ name: 'planets', description: 'Everything about planets' }],
  paths: {
    '/planets': {
      get: { tags: ['planets'], summary: 'List planets', responses: { '200': { description: 'OK' } } },
      post: { tags: ['planets'], summary: 'Create a planet', responses: { '201': { description: 'Created' } } },
    },
  },
}

/**
 * Checks the header of a request example with no room for its title beside the controls at its end: the title
 * keeps one line and its whole word, and the controls share a line of their own under it, inside the header,
 * which does not scroll sideways.
 */
const expectControlsUnderTitle = async (header: Locator, titleText: string, controls: Locator[]): Promise<void> => {
  const title = header.getByText(titleText, { exact: true })
  await title.scrollIntoViewIfNeeded()
  await expect(title).toBeVisible()
  expect(
    await title.evaluate(
      (element) => element.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(element).lineHeight),
    ),
  ).toBe(1)
  // A title squeezed narrower than its word lets its letters run out of its box
  expect(await title.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)

  const titleBox = (await title.boundingBox())!
  const headerBox = (await header.boundingBox())!
  const boxes: { x: number; y: number; width: number; height: number }[] = []
  for (const control of controls) {
    await expect(control).toBeVisible()
    boxes.push((await control.boundingBox())!)
  }
  const centerY = (box: { y: number; height: number }): number => box.y + box.height / 2
  for (const box of boxes) {
    expect(box.y).toBeGreaterThanOrEqual(titleBox.y + titleBox.height)
    expect(centerY(box)).toBeCloseTo(centerY(boxes[0]!), 0)
    expect(box.x).toBeGreaterThanOrEqual(headerBox.x)
    expect(box.x + box.width).toBeLessThanOrEqual(headerBox.x + headerBox.width)
  }
  expect(await header.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
}

test.describe('reference controls', () => {
  test('keeps operations list endpoint links at least 24px', async ({ page }) => {
    const example = await serveExample({ content: taggedContent })
    await page.goto(example)

    const endpoints = page.locator('.endpoints a.endpoint')
    await expect(endpoints).toHaveCount(2)
    for (const endpoint of await endpoints.all()) {
      const box = await endpoint.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.height).toBeGreaterThanOrEqual(24)
    }
  })

  for (const width of [1440, 320]) {
    test(`keeps schema controls at least 24px at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      const example = await serveExample({ content, expandAllModelSections: true })
      await page.goto(`${example}#models`)

      const toggle = page.getByRole('button', { name: 'satellite', exact: true })
      const copyLink = page.getByRole('button', { name: 'Copy link to name', exact: true })

      for (const control of [toggle, copyLink]) {
        await control.scrollIntoViewIfNeeded()
        const box = await control.boundingBox()
        expect(box).not.toBeNull()
        expect(box!.width).toBeGreaterThanOrEqual(24)
        expect(box!.height).toBeGreaterThanOrEqual(24)
      }

      await toggle.click()
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      await expect(page.getByText('radius', { exact: true })).toBeVisible()
    })
  }

  for (const layout of ['modern', 'classic'] as const) {
    test(`uses complete property names for copy links in the ${layout} layout`, async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      const example = await serveExample({
        content: {
          openapi: '3.1.1',
          info: { title: 'Order API', version: '1.0.0' },
          paths: {},
          components: {
            schemas: {
              Order: {
                type: 'object',
                properties: {
                  'billing.address': { type: 'string' },
                  'shipping.address': { type: 'string' },
                  'trailing.': { type: 'string' },
                },
              },
            },
          },
        },
        layout,
        expandAllModelSections: true,
      })
      await page.goto(`${example}#models`)

      const billing = page.getByRole('button', { name: 'Copy link to billing.address', exact: true })
      const shipping = page.getByRole('button', { name: 'Copy link to shipping.address', exact: true })
      await expect(billing).toHaveCount(1)
      await expect(shipping).toHaveCount(1)
      await expect(page.getByRole('button', { name: 'Copy link to trailing.', exact: true })).toHaveCount(1)

      await billing.focus()
      await page.keyboard.press('Tab')
      await expect(shipping).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.getByText('Copied to the clipboard', { exact: true })).toBeVisible()
      await expect(shipping).toBeFocused()

      const copiedUrl = await page.evaluate(() => navigator.clipboard.readText())
      expect(new URL(copiedUrl).hash).toBe('#models/Order.shipping.address')
    })
  }

  test('shows the response copy button focus ring for keyboard navigation', async ({ page }) => {
    const example = await serveExample({ content })
    await page.goto(example)

    const response = page.locator('.response-card')
    const copyExample = response.getByRole('button')
    await expect(copyExample).toHaveCount(1)
    await copyExample.scrollIntoViewIfNeeded()
    // Tab away and back to exercise the browser's keyboard focus-visible state.
    await copyExample.focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(copyExample).toBeFocused()
    await expect(copyExample).toHaveCSS('opacity', '1')
    expect(await copyExample.evaluate((element) => element.matches(':focus-visible'))).toBe(true)
    const outline = await copyExample.evaluate((element) => {
      const style = getComputedStyle(element)
      return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth), color: style.outlineColor }
    })
    expect(outline.style).not.toBe('none')
    expect(outline.width).toBeGreaterThan(0)
    expect(outline.color).not.toBe('rgba(0, 0, 0, 0)')
  })

  test('keeps heading copy buttons inside the page at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const example = await serveExample({ content, expandAllModelSections: true })
    await page.goto(example)

    const headingLinks = page.getByRole('button', { name: 'Copy link', exact: true })
    await expect(headingLinks.first()).toBeAttached()
    for (const copyLink of await headingLinks.all()) {
      await copyLink.focus()
      const box = await copyLink.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.x + box!.width).toBeLessThanOrEqual(320)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })

  test('lets a collapsed preview run up to the copy-link icon', async ({ page }) => {
    const example = await serveExample({ content: collapsedPreviewContent, expandAllModelSections: true })
    await page.goto(`${example}#models`)

    const copyLink = page.getByRole('button', { name: 'Copy link to atmosphere', exact: true })
    await copyLink.scrollIntoViewIfNeeded()

    const geometry = await copyLink.evaluate((button) => {
      const heading = button.parentElement!
      const preview = heading.querySelector('.property-collapsed-preview')!
      const icon = button.querySelector('svg')!
      const previewRight = preview.getBoundingClientRect().right
      return {
        truncated: preview.scrollWidth > preview.clientWidth,
        gapToIcon: icon.getBoundingClientRect().left - previewRight,
        trailingExtent: heading.getBoundingClientRect().right - previewRight,
        iconWidth: icon.getBoundingClientRect().width,
      }
    })

    // The preview fills the line, so whatever the button lays out is width the preview loses.
    expect(geometry.truncated).toBe(true)
    expect(geometry.gapToIcon).toBeCloseTo(10, 0)
    // Only the gap and the icon take room; the 24px hit box overhangs the line end.
    expect(geometry.trailingExtent).toBeCloseTo(geometry.gapToIcon + geometry.iconWidth, 0)

    const box = await copyLink.boundingBox()
    expect(box!.width).toBeGreaterThanOrEqual(24)
    expect(box!.height).toBeGreaterThanOrEqual(24)

    await page.getByRole('button', { name: 'atmosphere', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(copyLink).toBeFocused()
    await expect(copyLink).toHaveCSS('opacity', '1')
  })

  test('wraps operation header actions inside the page at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    // Russian labels are longer than English ones. The row of actions holds icons only now: the authentication
    // badge sits beside the client picker in the header of the request example.
    const example = await serveExample({ content: securedOperationContent, localization: { locale: 'ru' } })
    await page.goto(example)

    const copyMarkdown = page.getByRole('button', { name: 'Копировать как Markdown' })
    await expect(copyMarkdown).toBeVisible()
    const box = await copyMarkdown.boundingBox()
    expect(box!.x + box!.width).toBeLessThanOrEqual(320)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

    // The long badge label leaves the title no room beside it, so the badge and the client picker take the line
    // under the title
    const header = page
      .getByRole('group', { name: 'Запрос (get /planets)', exact: true })
      .locator('.scalar-card-header')
    await expectControlsUnderTitle(header, 'Запрос', [
      header.getByRole('button', { name: 'Требуется аутентификация', exact: true }),
      header.getByRole('button', { name: /^Изменить язык примера кода/ }),
    ])
  })

  for (const width of [320, 393, 1920]) {
    test(`wraps an operation title without spaces inside the page at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      const example = await serveExample({ content: unbrokenTitleContent })
      await page.goto(example)

      const title = page.getByRole('heading', { name: 'order.purchase.created', exact: true })
      await expect(title).toBeVisible()
      await title.scrollIntoViewIfNeeded()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

      const operation = page.getByRole('region', { name: 'order.purchase.created', exact: true })

      // The request bar under the title holds the method, the path and Test Request
      const bar = operation.locator('.operation-request-bar')
      const testRequest = bar.getByRole('button', {
        name: 'Test Request (post order.purchase.created)',
        exact: true,
      })
      await expect(bar.locator('.operation-request-bar-method')).toHaveText('post')
      await expect(bar.locator('.operation-request-bar-path')).toHaveText('order.purchase.created')
      await expect(testRequest.getByText('Test', { exact: true })).toBeVisible()

      const titleBox = await title.boundingBox()
      const barBox = await bar.boundingBox()
      const buttonBox = await testRequest.boundingBox()
      expect(titleBox).not.toBeNull()
      expect(barBox).not.toBeNull()
      expect(buttonBox).not.toBeNull()
      expect(barBox!.y).toBeGreaterThanOrEqual(titleBox!.y + titleBox!.height)
      expect(barBox!.x).toBeGreaterThanOrEqual(0)
      expect(barBox!.x + barBox!.width).toBeLessThanOrEqual(width)
      // However the path wraps, the button keeps its place inside the bar
      expect(buttonBox!.x).toBeGreaterThanOrEqual(barBox!.x)
      expect(buttonBox!.x + buttonBox!.width).toBeLessThanOrEqual(barBox!.x + barBox!.width)
      expect(buttonBox!.y).toBeGreaterThanOrEqual(barBox!.y)
      expect(buttonBox!.y + buttonBox!.height).toBeLessThanOrEqual(barBox!.y + barBox!.height)

      // Ask AI and Copy as Markdown are icons, so they share one line of the row of actions at every width
      const agentBox = await operation.locator('.agent-button-container').boundingBox()
      const copyMarkdownBox = await operation
        .getByRole('button', { name: 'Copy as Markdown', exact: true })
        .boundingBox()
      expect(agentBox).not.toBeNull()
      expect(copyMarkdownBox).not.toBeNull()
      expect(agentBox!.height).toBeCloseTo(copyMarkdownBox!.height, 1)
      expect(copyMarkdownBox!.y).toBeCloseTo(agentBox!.y, 1)
      expect(copyMarkdownBox!.x).toBeGreaterThanOrEqual(agentBox!.x + agentBox!.width)
      expect(agentBox!.x).toBeGreaterThanOrEqual(0)
      expect(copyMarkdownBox!.x + copyMarkdownBox!.width).toBeLessThanOrEqual(width)

      await expect(operation).toHaveScreenshot(`operation-title-wrap-${width}.png`)
    })
  }

  test('keeps a short request title on one line beside a long example name at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const exampleName = 'Earth from the extended planetary catalog used for this long example'
    const example = await serveExample({ content: requestExamplesContent(exampleName) })
    await page.goto(example)

    const card = page.getByRole('group', { name: 'Request (post /planets)', exact: true })
    const title = card.getByText('Request', { exact: true })
    const picker = card.getByRole('button', { name: `Request example: ${exampleName}`, exact: true })
    await expect(title).toBeVisible()
    await expect(picker).toBeVisible()
    expect(
      await title.evaluate(
        (element) => element.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(element).lineHeight),
      ),
    ).toBe(1)
    expect(
      await card.locator('.scalar-card-header').evaluate((header) => header.scrollWidth - header.clientWidth),
    ).toBe(0)
  })

  test('moves a long client name under the request title at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const example = await serveExample({
      content: requestExamplesContent(),
      defaultHttpClient: 'powershell/restmethod',
    })
    await page.goto(example)

    const header = page
      .getByRole('group', { name: 'Request (post /planets)', exact: true })
      .locator('.scalar-card-header')
    const clientPicker = header.getByRole('button', {
      name: 'Change code sample language: PowerShell Invoke-RestMethod',
      exact: true,
    })
    await expectControlsUnderTitle(header, 'Request', [clientPicker])

    // The example picker stays beside the title, and the client picker no longer runs over it
    const [titleBox, pickerBox, clientPickerBox] = await Promise.all([
      header.getByText('Request', { exact: true }).boundingBox(),
      header.getByRole('button', { name: 'Request example: Earth', exact: true }).boundingBox(),
      clientPicker.boundingBox(),
    ])
    expect(pickerBox!.x).toBeGreaterThanOrEqual(titleBox!.x + titleBox!.width)
    expect(pickerBox!.y + pickerBox!.height).toBeLessThanOrEqual(clientPickerBox!.y)
  })

  for (const width of [320, 375]) {
    test(`moves the authentication and a long client name under the request title at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      const example = await serveExample({
        content: securedOperationContent,
        defaultHttpClient: 'powershell/restmethod',
      })
      await page.goto(example)

      // Neither is hidden to make room: they keep their names, and their labels wrap inside them if they must
      const header = page
        .getByRole('group', { name: 'Request (get /planets)', exact: true })
        .locator('.scalar-card-header')
      await expectControlsUnderTitle(header, 'Request', [
        header.getByRole('button', { name: 'Auth Required', exact: true }),
        header.getByRole('button', { name: 'Change code sample language: PowerShell Invoke-RestMethod', exact: true }),
      ])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })
  }

  for (const width of [320, 390, 1440]) {
    test(`keeps the request example name visible in the header at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      const example = await serveExample({ content: requestExamplesContent() })
      await page.goto(example)

      const card = page.getByRole('group', { name: 'Request (post /planets)', exact: true })
      const header = card.locator('.scalar-card-header')
      const title = header.getByText('Request', { exact: true })
      const picker = header.getByRole('button', { name: 'Request example: Earth', exact: true })
      const clientPicker = header.getByRole('button', { name: /^Change code sample language/ })
      await picker.scrollIntoViewIfNeeded()
      await expect(title).toBeVisible()
      await expect(picker).toBeVisible()
      await expect(clientPicker).toBeVisible()

      // The whole name shows, and the caret stays inside the button instead of running under the client picker
      const name = picker.getByText('Earth', { exact: true })
      expect(await name.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
      const pickerBox = (await picker.boundingBox())!
      const caretBox = (await picker.locator('svg').boundingBox())!
      expect(caretBox.x + caretBox.width).toBeLessThanOrEqual(pickerBox.x + pickerBox.width)

      // One row at every width: the title, the example picker beside it, and the client picker after both
      const titleBox = (await title.boundingBox())!
      const clientPickerBox = (await clientPicker.boundingBox())!
      expect(pickerBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width)
      expect(clientPickerBox.x).toBeGreaterThanOrEqual(pickerBox.x + pickerBox.width)
      expect(pickerBox.y).toBeCloseTo(titleBox.y, 0)
      expect(clientPickerBox.y).toBeCloseTo(titleBox.y, 0)

      // The card ends with its code: Test Request and the agent field moved out of it, so nothing wraps below
      await expect(card.getByRole('button', { name: /^Test Request/ })).toHaveCount(0)
      await expect(card.getByRole('textbox', { name: 'Ask AI Agent' })).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

      // The picker still works from the keyboard
      await picker.focus()
      await expect(header).toHaveScreenshot(`request-example-header-${width}.png`)
      await page.keyboard.press('ArrowDown')
      await expect(page.getByRole('option', { name: 'Mars', exact: true })).toBeVisible()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(card.getByRole('button', { name: 'Request example: Mars', exact: true })).toBeFocused()
    })
  }
})
