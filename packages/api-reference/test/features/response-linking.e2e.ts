import { type Locator, type Page, expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

/**
 * Mocks for lazy loading, remove after lazy bus is fixed.
 *
 * Runs idle/animation/timeout callbacks (almost) immediately so the lazy bus
 * settles deterministically within the test.
 */
const mockLazyTimers = (page: Page) =>
  page.addInitScript(() => {
    window.requestIdleCallback = (cb: IdleRequestCallback): number => {
      cb({ didTimeout: false, timeRemaining: () => 0 } as IdleDeadline)
      return 1
    }

    const originalRAF = window.requestAnimationFrame
    window.requestAnimationFrame = (callback: FrameRequestCallback): number => {
      setTimeout(() => callback(performance.now()), 0)
      return originalRAF(callback)
    }

    const originalSetTimeout = window.setTimeout
    window.setTimeout = ((callback: TimerHandler, delay?: number, ...args: any[]) => {
      const testDelay = delay ? Math.min(delay / 10, 10) : 0
      return originalSetTimeout(callback, testDelay, ...args)
    }) as typeof setTimeout
  })

/**
 * Whether a pointer reaches the element itself from its top edge to its bottom edge. A deep link
 * can scroll its target into the viewport and still leave it behind the request bar, which stays
 * at the top of the operation.
 */
const isUncovered = (locator: Locator): Promise<boolean> =>
  locator.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    const x = left + width / 2

    return [top + 1, top + height / 2, top + height - 1].every((y) =>
      element.contains(element.ownerDocument.elementFromPoint(x, y)),
    )
  })

/** Where the element starts, in whole pixels from the top of the window */
const topOf = (locator: Locator): Promise<number> =>
  locator.evaluate((element) => Math.round(element.getBoundingClientRect().top))

test.describe('response linking with multiple media types', () => {
  for (const routing of ['hash', 'path'] as const) {
    test(`copied property links restore the media type with ${routing} routing`, async ({ page, context }) => {
      await context.grantPermissions(['clipboard-write', 'clipboard-read'])
      const path = '/orders.responses.200.json'
      const example = await serveExample({
        pathRouting: routing === 'path' ? { basePath: '/docs' } : undefined,
        // The redirect callback receives the path and hash without query parameters.
        redirect: routing === 'path' ? (path) => path : undefined,
        content: {
          openapi: '3.1.0',
          info: { title: 'Orders API', version: '1.0.0' },
          paths: {
            [path]: {
              get: {
                responses: {
                  '200': {
                    description: 'Order details',
                    content: {
                      'application/json': {
                        schema: { type: 'object', properties: { status: { type: 'string' } } },
                      },
                      'application/xml': {
                        schema: { type: 'object', properties: { xmlOnlyField: { type: 'string' } } },
                      },
                    },
                  },
                },
              },
            },
            // One more operation below the target, tall enough for the page to scroll the property all the
            // way up to the request bar of its operation. Without it the page ends right below the property
            // and the scroll stops short, so the property lands far below the bar whatever its margin is. It
            // is not a GET and has no responses, so the sidebar link for GET and the Responses list that this
            // test looks up still match one element each.
            '/orders': {
              post: {
                summary: 'Create an order',
                description: Array.from({ length: 12 }, () => 'Places a new order.').join('\n\n'),
              },
            },
          },
        },
      })

      await page.goto(routing === 'path' ? `${example}/docs` : example)
      const responses = page.getByRole('list', { name: 'Responses', exact: true })
      const disclosure = responses.getByRole('button', { name: /^200\b/ })
      await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
      await disclosure.focus()
      await page.keyboard.press('Tab')
      await expect(responses.getByRole('button', { name: 'Selected Content Type: application/json' })).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('option', { name: 'application/xml', exact: true })).toBeVisible()
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')
      await disclosure.press('Enter')
      await responses.getByRole('button', { name: 'Copy link to xmlOnlyField', exact: true }).press('Enter')
      await expect(page.getByText('Copied to the clipboard', { exact: true })).toBeVisible()
      const copiedUrl = await page.evaluate(() => navigator.clipboard.readText())
      const parameters = new URL(copiedUrl).searchParams
      expect(parameters.get('scalar-response-media-type')).toBe('application/xml')
      expect(parameters.get('scalar-response-operation')).toBe(`GET${path}`)

      const freshPage = await context.newPage()
      await freshPage.goto(copiedUrl)
      const freshResponses = freshPage.getByRole('list', { name: 'Responses', exact: true })
      const freshDisclosure = freshResponses.getByRole('button', { name: /^200\b/ })
      const xmlProperty = freshResponses.getByRole('button', { name: 'Copy link to xmlOnlyField', exact: true })
      const freshBar = freshPage.getByRole('region', { name: path, exact: true }).locator('.operation-request-bar')
      await expect(freshResponses.getByRole('button', { name: 'Selected Content Type: application/xml' })).toBeVisible()
      await expect(freshDisclosure).toHaveAttribute('aria-expanded', 'true')
      await expect(xmlProperty).toBeInViewport()
      // The bar rests at the top of the window by now, so the check below can see whether it covers the property
      await expect.poll(() => topOf(freshBar)).toBe(12)
      // In view is not enough: the request bar of the operation must not be drawn over the property
      await expect.poll(() => isUncovered(xmlProperty)).toBe(true)
      await expect(freshPage.locator('[id$=".responses.200.xmlOnlyField"]')).toBeFocused()
      await expect(freshPage.getByRole('button', { name: 'Copy XML code' })).toBeVisible()

      if (routing === 'hash') {
        // Opening the same link in an already-rendered operation must reopen
        // its disclosure and restore XML even after the reader selects JSON.
        await freshDisclosure.press('Enter')
        const picker = freshResponses.getByRole('button', { name: 'Selected Content Type: application/xml' })
        await picker.press('Enter')
        await freshPage.keyboard.press('Home')
        await freshPage.keyboard.press('Enter')
        await expect(
          freshResponses.getByRole('button', { name: 'Selected Content Type: application/json' }),
        ).toBeVisible()
        await freshPage.evaluate((url) => history.replaceState({}, '', url), copiedUrl)
        await freshPage.getByRole('link', { name: /HTTP Method: GET/ }).click()
        await freshPage.goBack()
        await expect(freshDisclosure).toHaveAttribute('aria-expanded', 'true')
        await expect(xmlProperty).toBeInViewport()
        await expect.poll(() => topOf(freshBar)).toBe(12)
        await expect.poll(() => isUncovered(xmlProperty)).toBe(true)
      }
    })
  }
})

test.describe('response linking', () => {
  /* We need to retry this test because it's flaky on CI */
  test.describe.configure({ retries: 3 })

  test('anchor links to response properties scroll into view on a fresh load', async ({ page }) => {
    await mockLazyTimers(page)

    // Enough filler operations that the target operation is offscreen (and
    // therefore lazily rendered as a placeholder) when the deep link loads.
    // This is the condition under which the bug appeared.
    const paths: Record<string, unknown> = {}
    for (let index = 0; index < 20; index++) {
      paths[`/filler-${index}`] = {
        get: { summary: `Filler ${index}`, tags: ['filler-tag'], responses: { '200': { description: 'OK' } } },
      }
    }
    paths['/target'] = {
      get: {
        summary: 'Get all users',
        tags: ['target-tag'],
        responses: {
          '200': {
            description: 'OK',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    myCustomResponseProperty: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    }
    // One more operation below the target, so the page can scroll the property
    // all the way up to the request bar of its operation.
    paths['/after'] = {
      get: { summary: 'After the target', tags: ['target-tag'], responses: { '200': { description: 'OK' } } },
    }

    const example = await serveExample({
      pathRouting: { basePath: '/custom-base-path' },
      // Response properties only render (and therefore have anchors) when the
      // responses are expanded.
      expandAllResponses: true,
      content: {
        openapi: '3.1.1',
        info: { title: 'Test API', version: '1.0.0' },
        paths,
      },
    })

    // The request bar only follows the scroll in a window of 480px or more.
    await page.setViewportSize({ width: 1024, height: 600 })
    await page.goto(`${example}/custom-base-path/tag/target-tag/GET/target`)

    // The response property has an anchor link.
    const button = page.getByRole('button', { name: 'Copy link to myCustomResponseProperty', exact: true })
    await expect(button).toBeVisible()

    // Read the anchor id and build a path-routing deep link from it.
    const anchorId = await page.locator('[id$=".responses.200.myCustomResponseProperty"]').first().getAttribute('id')
    expect(anchorId).toBeTruthy()
    const deepLink = `${example}/custom-base-path/${anchorId!.replace(/^[^/]+\//, '')}`

    // A fresh navigation must render the (lazy) operation and scroll the response
    // property into view.
    await page.goto(deepLink)

    const target = page.locator(`[id="${anchorId}"]`)
    await expect(target).toBeInViewport({ timeout: 6000 })

    // The request bar is stuck at the top of the operation by now. The property
    // lands below it, not behind it.
    await expect(
      page.getByRole('region', { name: 'Get all users', exact: true }).locator('.operation-request-bar'),
    ).toBeInViewport()
    await expect.poll(() => isUncovered(target)).toBe(true)
  })

  test('anchor links reveal response properties hidden in a collapsed response', async ({ page }) => {
    await mockLazyTimers(page)

    const example = await serveExample({
      pathRouting: { basePath: '/custom-base-path' },
      // No `expandAllResponses`: responses start collapsed.
      content: {
        openapi: '3.1.1',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {
          '/users': {
            get: {
              summary: 'Get all users',
              tags: ['user-tag'],
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        properties: {
                          myCustomResponseProperty: { type: 'string' },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          // One more operation below the target, so the page can scroll the
          // property all the way up to the request bar of its operation.
          '/users/{userId}': {
            get: { summary: 'Get a user', tags: ['user-tag'], responses: { '200': { description: 'OK' } } },
          },
        },
      },
    })

    // The request bar only follows the scroll in a window of 480px or more.
    await page.setViewportSize({ width: 1024, height: 600 })
    await page.goto(`${example}/custom-base-path/tag/user-tag/GET/users`)

    const button = page.getByRole('button', { name: 'Copy link to myCustomResponseProperty', exact: true })

    // The property is hidden inside the collapsed response on load.
    await expect(button).toHaveCount(0)

    // Expand the response so the anchor exists, then read its id and build a deep
    // link (going through the clipboard copy flow is flaky in CI).
    await page.getByRole('button', { name: /200/ }).first().click()
    const anchorId = await page.locator('[id$=".responses.200.myCustomResponseProperty"]').first().getAttribute('id')
    expect(anchorId).toBeTruthy()
    const deepLink = `${example}/custom-base-path/${anchorId!.replace(/^[^/]+\//, '')}`

    // Fresh navigation: the response starts collapsed again, but the deep link
    // must reveal the hidden property and scroll it into view.
    await page.goto(deepLink)

    const target = page.locator(`[id="${anchorId}"]`)
    await expect(target).toBeInViewport({ timeout: 6000 })

    // Revealed below the request bar, which is stuck at the top of the
    // operation, not behind it.
    await expect(
      page.getByRole('region', { name: 'Get all users', exact: true }).locator('.operation-request-bar'),
    ).toBeInViewport()
    await expect.poll(() => isUncovered(target)).toBe(true)
  })
})
