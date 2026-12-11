import { type Page, expect, test } from '@playwright/test'
import { isUncovered } from '@test/utils/geometry'
import { serveExample } from '@test/utils/serve-example'

/**
 * Mocks for lazy loading, remove after lazy bus is fixed.
 *
 * Runs idle/animation/timeout callbacks (almost) immediately so the lazy bus
 * settles deterministically within the test.
 */
const mockLazyTimers = (page: Page) =>
  page.addInitScript(() => {
    // Mock requestIdleCallback to run immediately
    window.requestIdleCallback = (cb: IdleRequestCallback): number => {
      cb({
        didTimeout: false,
        timeRemaining: () => 0,
      } as IdleDeadline)
      return 1
    }

    // Mock requestAnimationFrame to run immediately
    const originalRAF = window.requestAnimationFrame
    window.requestAnimationFrame = (callback: FrameRequestCallback): number => {
      setTimeout(() => callback(performance.now()), 0)
      return originalRAF(callback)
    }

    // Mock lazy-loading timeouts to run faster in tests
    const originalSetTimeout = window.setTimeout
    window.setTimeout = ((callback: TimerHandler, delay?: number, ...args: any[]) => {
      // Keep longer UI timers intact, including the copy success message.
      const testDelay = delay && delay <= 100 ? Math.min(delay / 10, 10) : delay
      return originalSetTimeout(callback, testDelay, ...args)
    }) as typeof setTimeout
  })

/**
 * An operation after the one under test. Without it the page ends right below the target, so a
 * deep link could not scroll the target up to the request bar and nothing would show it landing
 * behind the bar.
 */
const trailingOperation = {
  get: {
    summary: 'Get a user',
    tags: ['user-tag'],
    description: Array.from({ length: 12 }, () => 'Returns a single user.').join('\n\n'),
  },
}

test.describe('parameter linking', () => {
  /* We need to retry this test because it's flaky on CI */
  test.describe.configure({ retries: 3 })

  test.use({
    permissions: ['clipboard-write', 'clipboard-read'],
  })

  test('requestBody parameters have anchor links', async ({ page }) => {
    await mockLazyTimers(page)

    const example = await serveExample({
      // If it works with pathRouting, it probably works without it too.
      pathRouting: {
        basePath: '/custom-base-path',
      },
      content: {
        openapi: '3.1.1',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/users': {
            get: {
              summary: 'Get all users',
              tags: ['user-tag'],
              parameters: [
                {
                  name: 'myCustomQueryParameter',
                  in: 'query',
                  required: true,
                },
                {
                  name: 'myCustomHeaderParameter',
                  in: 'header',
                  required: true,
                },
                {
                  name: 'myCustomPathParameter',
                  in: 'path',
                  required: true,
                },
                {
                  name: 'myCustomCookieParameter',
                  in: 'cookie',
                  required: true,
                },
              ],
              requestBody: {
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        myCustomBodyParameter: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
          '/users/{userId}': trailingOperation,
        },
      },
    })

    // Set viewport to a small height to test that the button is not in the viewport.
    // The request bar only follows the scroll in a window of 480px or more, so it is not smaller.
    await page.setViewportSize({ width: 1024, height: 600 })
    await page.goto(example)

    // Before
    await page.hover('text=myCustomBodyParameter')

    const button = page.getByRole('button', { name: 'Copy link to myCustomBodyParameter', exact: true })
    await expect(button).toBeVisible()

    // Click
    await page.getByRole('button', { name: 'myCustomBodyParameter' }).click()
    await expect(button).toBeInViewport()

    // Should show a success message
    await expect(
      page.getByRole('region', { name: /Notifications/ }).getByText('Copied to the clipboard', { exact: true }),
    ).toBeVisible()

    // Scroll to the top of the page
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(button).not.toBeInViewport()

    const clipboard = await page.evaluate(() => navigator.clipboard.readText())
    expect(clipboard).toContain('myCustomBodyParameter')

    await page.goto(clipboard)

    await expect(button).toBeInViewport()

    // The request bar is stuck at the top of the operation by now. The parameter lands below it.
    await expect(
      page.getByRole('region', { name: 'Get all users', exact: true }).locator('.operation-request-bar'),
    ).toBeInViewport()
    await expect.poll(() => isUncovered(button)).toBe(true)
  })

  test('anchor links reveal requestBody parameters hidden in the collapsed section', async ({ page }) => {
    await mockLazyTimers(page)

    // More than 12 properties forces the overflow into a collapsed
    // "Show 1 more property" section that is hidden by default.
    const properties = Object.fromEntries(
      Array.from({ length: 13 }, (_, index) => [
        `property${String(index + 1).padStart(2, '0')}`,
        { type: 'string' as const },
      ]),
    )
    /** The last property always lands in the collapsed (hidden) section. */
    const hiddenProperty = 'property13'

    const example = await serveExample({
      pathRouting: {
        basePath: '/custom-base-path',
      },
      content: {
        openapi: '3.1.1',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/users': {
            get: {
              summary: 'Get all users',
              tags: ['user-tag'],
              requestBody: {
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties,
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    await page.setViewportSize({ width: 1024, height: 600 })
    await page.goto(example)

    const hiddenButton = page.getByRole('button', { name: `Copy link to ${hiddenProperty}`, exact: true })

    // The overflow property is hidden behind the collapsed section on load.
    await expect(hiddenButton).toHaveCount(0)

    // Expand the collapsed section so the property's anchor exists, then read its
    // id. We build the deep link from the id instead of going through the clipboard
    // copy flow, which is flaky in CI.
    await page.getByRole('button', { name: /Show 1 more property/ }).click()
    const anchorId = await page.locator(`[id$=".body.${hiddenProperty}"]`).first().getAttribute('id')
    expect(anchorId).toBeTruthy()

    // Path-routing deep link: base path + the id without the document slug segment.
    const deepLink = `${example}/custom-base-path/${anchorId!.replace(/^[^/]+\//, '')}`

    // Fresh navigation: the section starts collapsed again, but the deep link
    // must reveal the hidden property and scroll it into view.
    await page.goto(deepLink)

    await expect(hiddenButton).toBeInViewport()
  })
})

test('restores a secondary request media type when reopening a copied nested link', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read'])
  const example = await serveExample({
    content: {
      openapi: '3.1.0',
      info: { title: 'Request media types', version: '1.0.0' },
      paths: {
        '/files': {
          post: {
            requestBody: {
              content: {
                'application/json': { schema: { type: 'object', properties: { jsonOnly: { type: 'string' } } } },
                'application/xml': {
                  schema: {
                    type: 'object',
                    properties: {
                      items: { type: 'array', items: { type: 'object', properties: { xmlOnly: { type: 'string' } } } },
                    },
                  },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    },
  })
  await page.goto(example)
  await page.getByRole('button', { name: 'Selected Content Type: application/json' }).first().press('Enter')
  await page.getByRole('option', { name: 'application/xml', exact: true }).click()
  await page.getByRole('button', { name: 'items', exact: true }).press('Enter')
  await page.getByRole('button', { name: 'Copy link to xmlOnly', exact: true }).press('Enter')
  await expect(page.getByText('Copied to the clipboard', { exact: true })).toBeVisible()

  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(new URL(copied).hash).toBe('#POST/files::body.items.xmlOnly@application/xml')
  expect(new URL(copied).search).toBe('')
  const fresh = await context.newPage()
  await fresh.goto(copied)
  await expect(fresh.getByRole('button', { name: 'Selected Content Type: application/xml' }).first()).toBeVisible()
  await expect(fresh.locator('[id$=".~p-xmlOnly"]')).toBeFocused()
})
