import { type JSHandle, type Locator, type Page, expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const LONG_PATH = '/organizations/{organizationId}/warehouses/{warehouseId}/inventory/{itemId}/movements'

/** The same path with hyphenated variables, which a browser may break a line inside */
const LONG_HYPHENATED_PATH = '/organizations/{organization-id}/warehouses/{warehouse-id}/inventory/{item-id}/movements'

/**
 * How far under the row of actions the request example starts: 16px, less the 5.75px it is lifted by so
 * that the title of its card lines up with the first line of the description beside it
 */
const EXAMPLES_GAP = 16 - 5.75

/** Makes an operation several windows tall, so its request bar has room to follow the scroll */
const longDescription = Array.from({ length: 40 }, (_, index) => `Paragraph ${index + 1} of the description.`).join(
  '\n\n',
)

/** Two tall operations under one tag. With `nested` that tag has a parent, which adds the breadcrumb. */
const createContent = ({ nested = false }: { nested?: boolean } = {}) => ({
  // A tag names its parent since OpenAPI 3.2
  openapi: '3.2.1',
  info: { title: 'Projects API', version: '1.0.0' },
  tags: nested ? [{ name: 'Projects' }, { name: 'Internal', parent: 'Projects' }] : [{ name: 'Projects' }],
  paths: {
    '/projects': {
      post: {
        summary: 'Create project',
        description: longDescription,
        tags: [nested ? 'Internal' : 'Projects'],
        responses: { '201': { description: 'The project was created.' } },
      },
    },
    '/projects/{projectId}': {
      get: {
        summary: 'Read project',
        description: longDescription,
        tags: [nested ? 'Internal' : 'Projects'],
        parameters: [{ name: 'projectId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'The project was found.' } },
      },
    },
  },
})

/** A single operation with this path, which is far too long for one line of a phone screen */
const createLongPathContent = (path: string): Record<string, unknown> => ({
  openapi: '3.1.1',
  info: { title: 'Inventory API', version: '1.0.0' },
  paths: {
    [path]: {
      get: { summary: 'List movements', responses: { '200': { description: 'The movements of the item.' } } },
    },
  },
})

/** A single operation whose path is far too long for one line of a phone screen */
const longPathContent = createLongPathContent(LONG_PATH)

const topOf = (locator: Locator): Promise<number> =>
  locator.evaluate((element) => Math.round(element.getBoundingClientRect().top))

/** Whether a pointer reaches the element itself from its top edge to its bottom edge, with nothing drawn over it */
const isUncovered = (locator: Locator): Promise<boolean> =>
  locator.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    const x = left + width / 2

    return [top + 1, top + height / 2, top + height - 1].every((y) =>
      element.contains(element.ownerDocument.elementFromPoint(x, y)),
    )
  })

/** Scrolls the page until the top of the operation is `offset` pixels above the top of the window */
const scrollPastTop = (operation: Locator, offset: number): Promise<void> =>
  operation.evaluate((element, offset) => {
    window.scrollBy({ top: element.getBoundingClientRect().top + offset, behavior: 'instant' })
  }, offset)

/**
 * Records every value `data-scalar-request-morph` takes on the root element, with `null` for its
 * removal. The client opens in a view transition that needs the attribute for a moment: `from`
 * while the browser captures the bar, `to` while the client grows out of it. Record the
 * path carrying the actual transition name on the client side.
 */
const recordMorph = (page: Page): Promise<JSHandle<{ states: (string | null)[]; paths: (string | null)[] }>> =>
  page.evaluateHandle(() => {
    const name = 'data-scalar-request-morph'
    const root = document.documentElement
    const states: (string | null)[] = []
    const paths: (string | null)[] = []

    new MutationObserver((records) => {
      // A record holds the value before its change, so the value after it is the next record's old value
      records.forEach((_, index) => {
        const next = records[index + 1]
        states.push(next ? next.oldValue : root.getAttribute(name))
      })
      if (root.getAttribute(name) === 'to') {
        for (const element of document.querySelectorAll('dialog[open] [data-addressbar-part="url"] *')) {
          if (getComputedStyle(element).viewTransitionName === 'scalar-request-path') {
            paths.push(element.textContent)
          }
        }
      }
    }).observe(root, { attributes: true, attributeFilter: [name], attributeOldValue: true })

    return { states, paths }
  })

type RequestBar = {
  operation: Locator
  bar: Locator
  copy: Locator
  testRequest: Locator
}

/** Opens the reference on GET /projects/{projectId} and returns its request bar with the controls in it */
const openReadProject = async (page: Page): Promise<RequestBar> => {
  const example = await serveExample({ content: createContent() })
  await page.goto(`${example}#tag/projects/GET/projects/{projectId}`)

  const operation = page.getByRole('region', { name: 'Read project', exact: true })
  const bar = operation.locator('.operation-request-bar')
  await expect(bar).toBeInViewport()

  return {
    operation,
    bar,
    copy: bar.getByRole('button', { name: 'Copy endpoint URL', exact: true }),
    testRequest: bar.getByRole('button', { name: 'Test Request (get /projects/{projectId})', exact: true }),
  }
}

test.describe('request bar', () => {
  test('shows the method and the path under the operation title', async ({ page }) => {
    const { operation, bar, testRequest } = await openReadProject(page)
    const heading = operation.getByRole('heading', { name: 'Read project', exact: true })

    await expect(bar.locator('.operation-request-bar-method')).toHaveText('get')
    await expect(bar.locator('.operation-request-bar-path')).toHaveText('/projects/{projectId}')
    // A path variable is set apart from the fixed parts of the path
    await expect(bar.locator('.operation-request-bar-variable')).toHaveText('{projectId}')
    // The button reads "Test", and its name still says which request it sends
    await expect(testRequest.getByText('Test', { exact: true })).toBeVisible()

    const headingBox = (await heading.boundingBox())!
    const barBox = (await bar.boundingBox())!
    const gap = barBox.y - (headingBox.y + headingBox.height)
    expect(gap).toBeGreaterThanOrEqual(0)
    expect(gap).toBeLessThan(24)
    expect(barBox.x).toBeCloseTo(headingBox.x, 0)

    // The row of actions beside the bar starts on the same line, and the request example under it
    const row = operation.locator('.operation-auth')
    expect(await topOf(row)).toBe(await topOf(bar))
    const rowBox = (await row.boundingBox())!
    expect(rowBox.height).toBeCloseTo(barBox.height, 0)
    expect(await topOf(operation.locator('.examples'))).toBe(Math.round(rowBox.y + rowBox.height + EXAMPLES_GAP))
  })

  test('stays in view while its operation scrolls, and leaves with it', async ({ page }) => {
    const example = await serveExample({ content: createContent() })
    await page.goto(`${example}#tag/projects/POST/projects`)

    const operation = page.getByRole('region', { name: 'Create project', exact: true })
    const heading = operation.getByRole('heading', { name: 'Create project', exact: true })
    const bar = operation.locator('.operation-request-bar')
    await expect(heading).toBeInViewport()

    // The title scrolls away, the bar comes to rest 12px below the top of the window, level with the search of
    // the sidebar
    await scrollPastTop(operation, 900)
    await expect(heading).not.toBeInViewport()
    await expect.poll(() => topOf(bar)).toBe(12)
    await expect.poll(() => isUncovered(bar)).toBe(true)
    await scrollPastTop(operation, 1500)
    await expect.poll(() => topOf(bar)).toBe(12)

    // Past the end of the operation its bar is gone, and the next operation shows its own
    await operation.evaluate((element) => {
      window.scrollBy({ top: element.getBoundingClientRect().bottom + 10, behavior: 'instant' })
    })
    await expect(bar).not.toBeInViewport()
    await expect(
      page.getByRole('region', { name: 'Read project', exact: true }).locator('.operation-request-bar'),
    ).toBeInViewport()
  })

  test('keeps external docs visible below a tall request example while it sticks', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 640 })
    const content = createContent()
    const operation = {
      summary: 'Create project',
      description: longDescription,
      tags: ['Projects'],
      externalDocs: { url: 'https://example.com/docs', description: 'Read the project docs' },
      'x-codeSamples': [
        { lang: 'shell', label: 'cURL', source: Array(80).fill('curl https://example.com').join('\n') },
      ],
    }
    const example = await serveExample({
      content: { ...content, paths: { ...content.paths, '/projects': { post: operation } } },
      showSidebar: false,
    })
    await page.goto(`${example}#tag/projects/POST/projects`)

    const region = page.getByRole('region', { name: 'Create project', exact: true })
    const card = region.getByRole('group', { name: 'Request (post /projects)', exact: true })
    const docs = region.getByRole('link', { name: 'Read the project docs', exact: true })
    await expect(card).toBeVisible()
    await scrollPastTop(region, 500)
    // It rests under the row of actions, which rests level with the 32px bar 12px from the top
    await expect.poll(() => topOf(card)).toBe(Math.round(12 + 32 + EXAMPLES_GAP))
    await expect(docs).toBeInViewport({ ratio: 1 })
  })

  test('rests below the breadcrumb of a nested tag', async ({ page }) => {
    const example = await serveExample({ content: createContent({ nested: true }) })
    await page.goto(`${example}#tag/internal/POST/projects`)

    const operation = page.getByRole('region', { name: 'Create project', exact: true })
    const bar = operation.locator('.operation-request-bar')
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
    await expect(operation.getByRole('heading', { name: 'Create project', exact: true })).toBeInViewport()

    await scrollPastTop(operation, 400)

    // The breadcrumb takes the first 48px, and the bar keeps its 12px from there
    await expect.poll(() => topOf(breadcrumb)).toBe(0)
    await expect.poll(() => topOf(bar)).toBe(60)
    // The row of actions rests beside it, with the request example under the row
    const row = operation.locator('.operation-auth')
    await expect.poll(() => topOf(row)).toBe(60)
    const rowBox = (await row.boundingBox())!
    await expect
      .poll(() => topOf(operation.locator('.examples')))
      .toBe(Math.round(rowBox.y + rowBox.height + EXAMPLES_GAP))
    // Neither is drawn over the other
    await expect.poll(() => isUncovered(bar)).toBe(true)
    await expect.poll(() => isUncovered(breadcrumb.getByRole('button', { name: 'Projects', exact: true }))).toBe(true)
  })

  test('follows below the mobile header at 390px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const example = await serveExample({ content: createContent() })
    await page.goto(`${example}#tag/projects/POST/projects`)

    const operation = page.getByRole('region', { name: 'Create project', exact: true })
    const bar = operation.locator('.operation-request-bar')
    await expect(operation.getByRole('heading', { name: 'Create project', exact: true })).toBeInViewport()

    await scrollPastTop(operation, 700)

    // 50px of header, and the 12px the bar keeps from it
    await expect.poll(() => topOf(bar)).toBe(62)
    await expect.poll(() => isUncovered(bar)).toBe(true)
  })

  test('wraps a long path inside the page at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const example = await serveExample({ content: longPathContent })
    await page.goto(example)

    const bar = page.getByRole('region', { name: 'List movements', exact: true }).locator('.operation-request-bar')
    const path = bar.locator('.operation-request-bar-path')
    const testRequest = bar.getByRole('button', { name: `Test Request (get ${LONG_PATH})`, exact: true })
    await bar.scrollIntoViewIfNeeded()
    await expect(path).toHaveText(LONG_PATH)

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

    // The whole path is there, on as many lines as it needs
    const lines = await path.evaluate(
      (element) => element.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(element).lineHeight),
    )
    expect(lines).toBeGreaterThanOrEqual(2)

    // The bar stays inside the page, and the button inside the bar, clear of every path variable
    const barBox = (await bar.boundingBox())!
    const buttonBox = (await testRequest.boundingBox())!
    expect(barBox.x).toBeGreaterThanOrEqual(0)
    expect(barBox.x + barBox.width).toBeLessThanOrEqual(320)
    expect(buttonBox.x + buttonBox.width).toBeLessThanOrEqual(barBox.x + barBox.width)
    const variables = bar.locator('.operation-request-bar-variable')
    await expect(variables).toHaveText(['{organizationId}', '{warehouseId}', '{itemId}'])
    for (const variable of await variables.all()) {
      const box = (await variable.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(barBox.x)
      expect(box.x + box.width).toBeLessThanOrEqual(buttonBox.x)
    }
    await expect.poll(() => isUncovered(testRequest)).toBe(true)
  })

  test('moves a hyphenated path variable to the next line whole', async ({ page }) => {
    const example = await serveExample({ content: createLongPathContent(LONG_HYPHENATED_PATH) })
    await page.goto(example)

    const path = page
      .getByRole('region', { name: 'List movements', exact: true })
      .locator('.operation-request-bar-path')
    await expect(path).toHaveText(LONG_HYPHENATED_PATH)

    // A line may break after a hyphen, which must not split a variable that fits on the next line
    for (let width = 320; width <= 1280; width += 20) {
      await page.setViewportSize({ width, height: 900 })

      // The variables drawn over two lines, although each would fit on one line with its slash. The
      // pixel of room keeps a variable that only just fits from counting, since it may have to break.
      const split = await path.evaluate((element) => {
        const width = element.getBoundingClientRect().width

        return [...element.querySelectorAll<HTMLElement>('.operation-request-bar-variable')]
          .filter((variable) => {
            const rects = [...variable.getClientRects()]
            const lines = new Set(rects.map((rect) => Math.round(rect.top)))
            const slash = variable.previousElementSibling?.getBoundingClientRect().width ?? 0
            const length = rects.reduce((sum, rect) => sum + rect.width, 0)

            return lines.size > 1 && length + slash < width - 1
          })
          .map((variable) => variable.textContent)
      })

      expect(split, `at ${width}px`).toStrictEqual([])
    }
  })

  test('keeps a long translated Test label and the path inside the page at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const label = 'Try this endpoint in the interactive API client'
    const example = await serveExample({
      content: createContent(),
      localization: { translations: { operation: { testRequest: label } } },
    })
    await page.goto(`${example}#tag/projects/POST/projects`)

    const bar = page.getByRole('region', { name: 'Create project', exact: true }).locator('.operation-request-bar')
    const path = bar.getByText('/projects', { exact: true })
    const button = bar.getByRole('button', { name: `${label} (post /projects)`, exact: true })
    await expect(button.getByText(label, { exact: true })).toBeVisible()

    const barBox = (await bar.boundingBox())!
    const buttonBox = (await button.boundingBox())!
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    expect((await path.boundingBox())!.width).toBeGreaterThan(0)
    expect(buttonBox.x + buttonBox.width).toBeLessThanOrEqual(barBox.x + barBox.width)
  })

  // The direction comes with the language, or is set on its own. The bar follows the direction either way.
  for (const [name, localization] of [
    ['in Arabic', { locale: 'ar' }],
    ['when the direction is set to right to left', { direction: 'rtl' }],
  ] as const) {
    test(`keeps the method and the path at the start of the bar ${name}`, async ({ page }) => {
      const example = await serveExample({ content: createContent(), localization })
      await page.goto(`${example}#tag/projects/POST/projects`)

      const bar = page.getByRole('region', { name: 'Create project', exact: true }).locator('.operation-request-bar')
      await expect(bar).toBeInViewport()

      const barBox = (await bar.boundingBox())!
      const methodBox = (await bar.locator('.operation-request-bar-method').boundingBox())!
      const pathBox = (await bar.locator('.operation-request-bar-path').boundingBox())!

      // The address still reads left to right, and ends at the 12px the bar keeps at its start, on the right
      expect(methodBox.x).toBeLessThan(pathBox.x)
      expect(barBox.x + barBox.width - (pathBox.x + pathBox.width)).toBeCloseTo(12, 0)
    })
  }

  test('stops following when a registered header leaves too little room', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 510 })
    const example = await serveExample({
      content: createContent(),
      customCss: '.review-header { position: fixed; inset: 0 0 auto; height: 40px; }',
    })
    await page.goto(`${example}#tag/projects/POST/projects`)

    const operation = page.getByRole('region', { name: 'Create project', exact: true })
    const bar = operation.locator('.operation-request-bar')
    await expect(bar).toBeInViewport()
    await page.evaluate(() => {
      const header = document.createElement('header')
      header.className = 'review-header'
      header.setAttribute('data-scalar-scroll-header', '')
      document.body.prepend(header)
    })

    await scrollPastTop(operation, 400)
    await expect.poll(() => topOf(bar)).toBe(52)
    await page.locator('header.review-header').evaluate((header) => {
      header.style.height = '340px'
    })
    await expect(bar).not.toBeInViewport()
    await page.locator('header.review-header').evaluate((header) => {
      header.style.height = '40px'
    })
    await expect.poll(() => topOf(bar)).toBe(52)
  })

  test('keeps the method legible against the rendered bar background', async ({ page }) => {
    const customCss = '.light-mode { --scalar-background-1: #ccc; --scalar-background-2: #ccc; }'
    const example = await serveExample({ content: createContent(), darkMode: false, customCss })
    await page.goto(`${example}#tag/projects/POST/projects`)

    const method = page
      .getByRole('region', { name: 'Create project', exact: true })
      .locator('.operation-request-bar')
      .getByText('post', { exact: true })
    /** The color the bar picked for its method, which stays empty until it has measured the palette */
    const readableColor = (): Promise<string> =>
      method.evaluate((label) => label.style.getPropertyValue('--operation-request-bar-method-readable'))
    const measureContrast = (): Promise<number> =>
      method.evaluate((label) => {
        const canvas = document.createElement('canvas').getContext('2d')!
        const luminance = (color: string): number => {
          canvas.fillStyle = color
          canvas.fillRect(0, 0, 1, 1)
          const [red, green, blue] = Array.from(canvas.getImageData(0, 0, 1, 1).data, (channel) => {
            const value = channel / 255
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
          })
          return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
        }

        const bar = label.closest('.operation-request-bar')!
        const background = luminance(getComputedStyle(bar).backgroundColor)
        const foreground = luminance(getComputedStyle(label).color)
        return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)
      })
    await expect.poll(readableColor).not.toBe('')
    await expect.poll(measureContrast).toBeGreaterThanOrEqual(4.5)

    const relativeColor = await method.evaluate((label) => getComputedStyle(label).color)

    // Exercise the non-relative CSS color used by browsers without relative OKLab. Such a browser has
    // the plain color from the start, and the bar measures the palette when it mounts.
    const plainColorExample = await serveExample({
      content: createContent(),
      darkMode: false,
      customCss: `${customCss} .operation-request-bar-method { --operation-request-bar-method-preferred: var(--operation-request-bar-method-color) !important; }`,
    })
    await page.goto(`${plainColorExample}#tag/projects/POST/projects`)
    await expect.poll(readableColor).not.toBe('')
    await expect(method).not.toHaveCSS('color', relativeColor)
    await expect.poll(measureContrast).toBeGreaterThanOrEqual(4.5)
  })

  test('shows the copy button on hover and for keyboard focus only', async ({ page }) => {
    const { operation, bar, copy, testRequest } = await openReadProject(page)

    await expect(copy).toHaveCSS('opacity', '0')
    await bar.hover()
    await expect(copy).toHaveCSS('opacity', '1')
    await page.mouse.move(0, 0)
    await expect(copy).toHaveCSS('opacity', '0')

    // Copy as Markdown is the control before the bar
    await operation.getByRole('button', { name: 'Copy as Markdown', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(copy).toBeFocused()
    await expect(copy).toHaveCSS('opacity', '1')

    // It stays for as long as focus is in the bar, so it does not flicker on the way to Test Request
    await page.keyboard.press('Tab')
    await expect(testRequest).toBeFocused()
    await expect(copy).toHaveCSS('opacity', '1')
    await page.keyboard.press('Tab')
    await expect(testRequest).not.toBeFocused()
    await expect(copy).toHaveCSS('opacity', '0')
  })

  test('copies the path and announces it', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const { bar, copy } = await openReadProject(page)

    // The button names itself in a tooltip, so the words never cover the path
    const tooltip = page.locator('#scalar-tooltip')
    await copy.focus()
    await expect(tooltip).toHaveText('Copy endpoint URL')
    await page.keyboard.press('Enter')

    // A live region beside the button, like the copy buttons of the row of actions. No role: the
    // reference keeps `status` for the regions it announces the page with.
    await expect(bar.locator('[aria-live="polite"]')).toHaveText('Copied')
    await expect(tooltip).toHaveText('Copied')
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('/projects/{projectId}')
    // The button keeps its name while it says "Copied", and focus never left it
    await expect(copy).toHaveAccessibleName('Copy endpoint URL')
    await expect(copy).toBeFocused()
  })

  test('keeps the copy button inside the bar when Test Request is hidden', async ({ page }) => {
    const example = await serveExample({ content: createContent(), hideTestRequestButton: true })
    await page.goto(`${example}#tag/projects/POST/projects`)

    const bar = page.getByRole('region', { name: 'Create project', exact: true }).locator('.operation-request-bar')
    const copy = bar.getByRole('button', { name: 'Copy endpoint URL', exact: true })
    await expect(bar.getByRole('button', { name: /^Test Request/ })).toHaveCount(0)
    await bar.hover()
    await expect(copy).toBeVisible()

    // The copy button ends the bar, with as much room from its end as from its top and bottom
    const barBox = (await bar.boundingBox())!
    const copyBox = (await copy.boundingBox())!
    const above = copyBox.y - barBox.y
    expect(above).toBeGreaterThan(0)
    expect(barBox.y + barBox.height - (copyBox.y + copyBox.height)).toBeCloseTo(above, 0)
    expect(barBox.x + barBox.width - (copyBox.x + copyBox.width)).toBeCloseTo(above, 0)
  })

  test('grows the client out of the bar, and back into it on Escape', async ({ page }) => {
    const { testRequest } = await openReadProject(page)
    const morph = await recordMorph(page)

    await testRequest.click()

    const dialog = page.getByRole('dialog', { name: 'API Client', exact: true })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Close Client', exact: true })).toBeFocused()
    await expect
      .poll(() => morph.jsonValue())
      .toStrictEqual({
        states: ['from', 'to', null],
        paths: ['/projects/{projectId}'],
      })
    await expect(page.locator('html')).not.toHaveAttribute('data-scalar-request-morph')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(testRequest).toBeFocused()
    // The client goes back the way it came: captured open first, then the page with the bar
    await expect
      .poll(() => morph.jsonValue())
      .toStrictEqual({
        states: ['from', 'to', null, 'to', 'from', null],
        paths: ['/projects/{projectId}', '/projects/{projectId}'],
      })
    await expect(page.locator('html')).not.toHaveAttribute('data-scalar-request-morph-closing')
  })

  // The motion that is left runs for a hundredth of a millisecond. A switch of visibility used to
  // become such a transition too, so the dialog was still hidden while it looked for something to
  // focus, and focus stayed on the page.
  test('opens the client without the transition under reduced motion, and moves focus into it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const { testRequest } = await openReadProject(page)
    const morph = await recordMorph(page)

    await testRequest.focus()
    await page.keyboard.press('Enter')

    const dialog = page.getByRole('dialog', { name: 'API Client', exact: true })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Close Client', exact: true })).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(testRequest).toBeFocused()
    // From opening to closing the root element never carried the attribute
    expect(await morph.jsonValue()).toStrictEqual({ states: [], paths: [] })
  })
})
