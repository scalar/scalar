import { type JSHandle, type Locator, type Page, expect, test } from '@playwright/test'
import { isUncovered, topOf } from '@test/utils/geometry'
import { serveExample } from '@test/utils/serve-example'

const LONG_PATH = '/organizations/{organizationId}/warehouses/{warehouseId}/inventory/{itemId}/movements'

/**
 * How far under the row of actions the request example starts: 16px, less the 5.75px it is lifted by so
 * that the title of its card lines up with the first line of the description beside it
 */
const EXAMPLES_GAP = 16 - 5.75

/** Makes an operation several windows tall, so its request bar has room to follow the scroll */
const longDescription = Array.from({ length: 40 }, (_, index) => `Paragraph ${index + 1} of the description.`).join(
  '\n\n',
)

/** Two tall operations under one tag */
const createContent = () => ({
  openapi: '3.2.1',
  info: { title: 'Projects API', version: '1.0.0' },
  tags: [{ name: 'Projects' }],
  paths: {
    '/projects': {
      post: {
        summary: 'Create project',
        description: longDescription,
        tags: ['Projects'],
        responses: { '201': { description: 'The project was created.' } },
      },
    },
    '/projects/{projectId}': {
      get: {
        summary: 'Read project',
        description: longDescription,
        tags: ['Projects'],
        parameters: [{ name: 'projectId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'The project was found.' } },
      },
    },
  },
})

/** A single operation whose path is far too long for one line of a phone screen */
const longPathContent = {
  openapi: '3.1.1',
  info: { title: 'Inventory API', version: '1.0.0' },
  paths: {
    [LONG_PATH]: {
      get: { summary: 'List movements', responses: { '200': { description: 'The movements of the item.' } } },
    },
  },
}

/** The long path, after an operation with a short one */
const shortAndLongPathContent = {
  ...longPathContent,
  paths: {
    '/items': {
      post: { summary: 'Create item', responses: { '201': { description: 'The item was created.' } } },
    },
    ...longPathContent.paths,
  },
}

/** Where the letters of a path end, wherever it is scrolled to, leaving out any room after them */
const lettersEnd = (path: Locator): Promise<number> =>
  path.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    return range.getBoundingClientRect().right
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
  test('sits under the operation title, level with the row of actions above the request example', async ({ page }) => {
    const { operation, bar } = await openReadProject(page)
    const heading = operation.getByRole('heading', { name: 'Read project', exact: true })

    // A path that fits does not fade
    await expect(bar.locator('.operation-request-bar-path')).toHaveCSS('mask-image', 'none')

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

  test('keeps a long path on one line at 320px, where it scrolls under a fade', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const example = await serveExample({ content: longPathContent })
    await page.goto(example)

    const bar = page.getByRole('region', { name: 'List movements', exact: true }).locator('.operation-request-bar')
    const addressText = bar.locator('.operation-request-bar-address-text')
    const path = bar.locator('.operation-request-bar-path')
    const copy = bar.getByRole('button', { name: 'Copy endpoint URL', exact: true })
    const testRequest = bar.getByRole('button', { name: `Test Request (get ${LONG_PATH})`, exact: true })
    /** Whether a pointer at the middle of the copy button reaches the path under it */
    const pathTakesPointerUnderCopy = (): Promise<boolean> =>
      copy.evaluate((element) => {
        const { left, top, width, height } = element.getBoundingClientRect()
        const target = document.elementFromPoint(left + width / 2, top + height / 2)
        return Boolean(
          element.closest('.operation-request-bar')?.querySelector('.operation-request-bar-path')?.contains(target),
        )
      })
    await bar.scrollIntoViewIfNeeded()
    await expect(path).toHaveText(LONG_PATH)

    // The page does not widen, and the bar keeps the height of one line
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    expect((await bar.boundingBox())!.height).toBe(32)

    // The path scrolls sideways, and no scrollbar takes room under it
    const scroller = await path.evaluate((element: HTMLElement) => ({
      hidden: element.scrollWidth - element.clientWidth,
      scrollbar: element.offsetHeight - element.clientHeight,
    }))
    expect(scroller.hidden).toBeGreaterThan(0)
    expect(scroller.scrollbar).toBe(0)
    // It fades out where it runs on past the end of the address
    await expect(path).not.toHaveCSS('mask-image', 'none')

    // The path runs on to just before Test, which stays inside the bar, with nothing drawn over it
    const barBox = (await bar.boundingBox())!
    const pathBox = (await path.boundingBox())!
    const buttonBox = (await testRequest.boundingBox())!
    expect(barBox.x).toBeGreaterThanOrEqual(0)
    expect(barBox.x + barBox.width).toBeLessThanOrEqual(320)
    expect(buttonBox.x - (pathBox.x + pathBox.width)).toBeCloseTo(10, 0)
    expect(buttonBox.x + buttonBox.width).toBeLessThanOrEqual(barBox.x + barBox.width)
    await expect.poll(() => isUncovered(testRequest)).toBe(true)

    // At rest nothing clears the end of the path for the copy button, and the hidden button lets the pointer through,
    // so a finger on the end of the path scrolls it on a touch screen that also has a trackpad
    await expect(addressText).toHaveCSS('mask-image', 'none')
    expect(await pathTakesPointerUnderCopy()).toBe(true)

    // The copy button takes no room of its own: it comes over the end of the path, beside Test, and the letters
    // under it fade out of its way. The mask slides in, clear under the button and fading in front of it.
    await path.hover()
    await expect(copy).toHaveCSS('opacity', '1')
    await expect(addressText).toHaveCSS('mask-position', '-36px 0px')
    await expect(addressText).toHaveCSS(
      'mask-image',
      'linear-gradient(to left, rgba(0, 0, 0, 0) 20px, rgb(0, 0, 0) 36px)',
    )
    const copyBox = (await copy.boundingBox())!
    expect(copyBox.x).toBeLessThan(pathBox.x + pathBox.width)
    expect(buttonBox.x - (copyBox.x + copyBox.width)).toBeCloseTo(6, 0)
    await expect.poll(() => isUncovered(copy)).toBe(true)

    // Scrolled to its end, the last letter of the path clears the copy button and the fade in front of it
    expect(await lettersEnd(path)).toBeGreaterThan(pathBox.x + pathBox.width)
    await path.evaluate((element) => element.scrollTo({ left: element.scrollWidth, behavior: 'instant' }))
    expect(copyBox.x - (await lettersEnd(path))).toBeGreaterThan(15)
  })

  for (const arrow of ['ArrowRight', 'ArrowLeft'] as const) {
    test(`tabs to an overflowing path and scrolls it with ${arrow}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 900 })
      const example = await serveExample({ content: longPathContent })
      await page.goto(example)

      const operation = page.getByRole('region', { name: 'List movements', exact: true })
      const path = operation.locator('.operation-request-bar-path')
      const copy = operation.getByRole('button', { name: 'Copy endpoint URL', exact: true })

      // Safari needs the explicit Tab stop even though Chromium can focus the scroller on its own.
      await expect(path).toHaveAttribute('tabindex', '0')
      await operation.getByRole('button', { name: 'Copy as Markdown', exact: true }).focus()
      await page.keyboard.press('Tab')
      await expect(path).toBeFocused()

      // Give each direction its own page so the browser can start a fresh keyboard scroll.
      const left = arrow === 'ArrowLeft'
      const startingPosition = await path.evaluate((element, left) => {
        element.scrollTo({ left: left ? element.scrollWidth : 0, behavior: 'instant' })
        return element.scrollLeft
      }, left)
      const distanceScrolled = (): Promise<number> =>
        path.evaluate(
          (element, { left, startingPosition }) =>
            left ? startingPosition - element.scrollLeft : element.scrollLeft - startingPosition,
          { left, startingPosition },
        )
      await page.keyboard.press(arrow)
      await expect.poll(distanceScrolled).toBeGreaterThan(0)

      await page.keyboard.press('Tab')
      await expect(copy).toBeFocused()
    })
  }

  test('puts a long translated Test label under the path, as wide as the bar, at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const label = 'Try this endpoint in the interactive API client'
    const example = await serveExample({
      content: createContent(),
      localization: { translations: { operation: { testRequest: label } } },
    })
    await page.goto(`${example}#tag/projects/POST/projects`)

    const bar = page.getByRole('region', { name: 'Create project', exact: true }).locator('.operation-request-bar')
    const path = bar.getByText('/projects', { exact: true })
    const copy = bar.getByRole('button', { name: 'Copy endpoint URL', exact: true })
    const button = bar.getByRole('button', { name: `${label} (post /projects)`, exact: true })
    await expect(button.getByText(label, { exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

    const barBox = (await bar.boundingBox())!
    const pathBox = (await path.boundingBox())!
    const copyBox = (await copy.boundingBox())!
    const buttonBox = (await button.boundingBox())!

    // The button takes a line of its own, with as much room from the sides of the bar as from its bottom
    expect(buttonBox.y).toBeGreaterThan(pathBox.y + pathBox.height)
    const below = barBox.y + barBox.height - (buttonBox.y + buttonBox.height)
    expect(below).toBeGreaterThan(0)
    expect(buttonBox.x - barBox.x).toBeCloseTo(below, 0)
    expect(barBox.x + barBox.width - (buttonBox.x + buttonBox.width)).toBeCloseTo(below, 0)

    // The copy button stays at the end of the line of the path
    expect(copyBox.y + copyBox.height).toBeLessThan(buttonBox.y)
    expect(copyBox.x).toBeGreaterThan(pathBox.x + pathBox.width)
    expect(barBox.x + barBox.width - (copyBox.x + copyBox.width)).toBeCloseTo(copyBox.y - barBox.y, 0)
  })

  // The direction comes with the language, or is set on its own. The bar follows the direction either way.
  for (const [name, localization] of [
    ['in Arabic', { locale: 'ar' }],
    ['when the direction is set to right to left', { direction: 'rtl' }],
  ] as const) {
    test(`keeps the method and the path at the start of the bar ${name}`, async ({ page }) => {
      const example = await serveExample({ content: shortAndLongPathContent, localization })
      await page.goto(example)

      const bar = page.getByRole('region', { name: 'Create item', exact: true }).locator('.operation-request-bar')
      await bar.scrollIntoViewIfNeeded()
      const barBox = (await bar.boundingBox())!
      const methodBox = (await bar.locator('.operation-request-bar-method').boundingBox())!
      const path = bar.locator('.operation-request-bar-path')
      const pathBox = (await path.boundingBox())!

      // The address still reads left to right, and its letters end at the 12px the bar keeps at its start, on the
      // right, with no room after them
      expect(methodBox.x).toBeLessThan(pathBox.x)
      expect(barBox.x + barBox.width - (await lettersEnd(path))).toBeCloseTo(12, 0)

      // A long path fills the address, and leaves the copy button a room of its own beside the method
      const longBar = page
        .getByRole('region', { name: 'List movements', exact: true })
        .locator('.operation-request-bar')
      await longBar.scrollIntoViewIfNeeded()
      const longMethodBox = (await longBar.locator('.operation-request-bar-method').boundingBox())!
      const copyBox = (await longBar.locator('.operation-request-bar-copy').boundingBox())!
      expect(copyBox.x + copyBox.width).toBeLessThan(longMethodBox.x)
    })
  }

  test('keeps a left-to-right reference on a right-to-left page left to right, copy button included', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const example = await serveExample({ content: longPathContent })
    await page.goto(example)
    await page.locator('html').evaluate((element) => element.setAttribute('dir', 'rtl'))

    const bar = page.getByRole('region', { name: 'List movements', exact: true }).locator('.operation-request-bar')
    await bar.scrollIntoViewIfNeeded()
    const pathBox = (await bar.locator('.operation-request-bar-path').boundingBox())!
    const buttonBox = (await bar
      .getByRole('button', { name: `Test Request (get ${LONG_PATH})`, exact: true })
      .boundingBox())!

    // The path still runs on to just before Test, under where the copy button comes
    expect(buttonBox.x - (pathBox.x + pathBox.width)).toBeCloseTo(10, 0)
  })

  test.describe('on a touch screen', () => {
    test.use({ hasTouch: true })

    test('always shows the copy button, in a room of its own after a long path', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 900 })
      const example = await serveExample({ content: longPathContent })
      await page.goto(example)

      const bar = page.getByRole('region', { name: 'List movements', exact: true }).locator('.operation-request-bar')
      const copy = bar.getByRole('button', { name: 'Copy endpoint URL', exact: true })
      await bar.scrollIntoViewIfNeeded()

      // There is nothing to hover, so the button is there from the start
      await expect(copy).toHaveCSS('opacity', '1')

      // The path ends 12px before the room of the button, which the button reaches 4px into, and Test is 6px on
      const pathBox = (await bar.locator('.operation-request-bar-path').boundingBox())!
      const copyBox = (await copy.boundingBox())!
      const buttonBox = (await bar
        .getByRole('button', { name: `Test Request (get ${LONG_PATH})`, exact: true })
        .boundingBox())!
      expect(copyBox.x - (pathBox.x + pathBox.width)).toBeCloseTo(8, 0)
      expect(buttonBox.x - (copyBox.x + copyBox.width)).toBeCloseTo(6, 0)
    })
  })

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

  test('skips a path when only the space reserved for the copy button overflows', async ({ page }) => {
    const { operation, bar, copy } = await openReadProject(page)
    const path = bar.locator('.operation-request-bar-path')
    const textWidth = Math.ceil((await lettersEnd(path)) - (await path.boundingBox())!.x)
    await path.evaluate((element, width) => {
      element.style.maxWidth = `${width}px`
    }, textWidth + 2)

    const widths = await path.evaluate((element) => ({ visible: element.clientWidth, scrollable: element.scrollWidth }))
    expect(widths.visible).toBeGreaterThan(textWidth)
    expect(widths.scrollable).toBeGreaterThan(widths.visible)

    await operation.getByRole('button', { name: 'Copy as Markdown', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(copy).toBeFocused()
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
    const { bar, testRequest } = await openReadProject(page)
    const morph = await recordMorph(page)
    // Whether the bar is away at each step of the transitions, read before the browser takes its picture
    const away = await page.evaluateHandle(() => {
      const steps: boolean[] = []
      new MutationObserver(() => {
        steps.push(document.querySelector('.operation-request-bar[data-scalar-request-morph-away]') !== null)
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-scalar-request-morph'] })

      return steps
    })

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
    // The bar became the address bar of the client, so it does not show behind the client, and keeps its place
    await expect(bar).toHaveCSS('opacity', '0')
    await expect(bar).toBeInViewport()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(testRequest).toBeFocused()
    await expect(bar).toHaveCSS('opacity', '1')
    // The client goes back the way it came: captured open first, then the page with the bar
    await expect
      .poll(() => morph.jsonValue())
      .toStrictEqual({
        states: ['from', 'to', null, 'to', 'from', null],
        paths: ['/projects/{projectId}', '/projects/{projectId}'],
      })
    await expect(page.locator('html')).not.toHaveAttribute('data-scalar-request-morph-closing')
    // The bar is away from the moment the client has it until the client goes back. It is on the page again for the
    // picture the address bar shrinks into.
    expect(await away.jsonValue()).toStrictEqual([false, true, true, true, false, false])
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
