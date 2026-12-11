import { type Page, expect, test } from '@playwright/test'
import { isUncovered, topOf } from '@test/utils/geometry'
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
      const copied = new URL(copiedUrl)
      const target = 'responses.200.xmlOnlyField'
      expect(copied.hash).toBe(`${routing === 'path' ? '#' : `#GET${path}`}::${target}@application/xml`)
      expect(copied.search).toBe('')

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

      const legacyUrl = new URL(example)
      legacyUrl.searchParams.set('scalar-response-operation', `GET${path}`)
      legacyUrl.searchParams.set('scalar-response-media-type', 'application/xml')
      if (routing === 'path') {
        legacyUrl.pathname = `/docs/GET${path}.${target}`
      } else {
        legacyUrl.hash = `GET${path}.${target}`
      }
      const legacyPage = await context.newPage()
      await legacyPage.goto(legacyUrl.href)
      await expect(legacyPage.getByRole('button', { name: 'Selected Content Type: application/xml' })).toBeVisible()
      await expect(legacyPage.locator('[tabindex="-1"]:focus')).toHaveText('xmlOnlyField')
      await legacyPage.close()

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

    await page.setViewportSize({ width: 1024, height: 400 })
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

    await expect(page.locator(`[id="${anchorId}"]`)).toBeInViewport({ timeout: 6000 })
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
        },
      },
    })

    await page.setViewportSize({ width: 1024, height: 400 })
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

    await expect(page.locator(`[id="${anchorId}"]`)).toBeInViewport({ timeout: 6000 })
  })
})

test.describe('nested response property links', () => {
  for (const routing of ['hash', 'path'] as const) {
    test(`copied array item links reveal the exact property with ${routing} routing`, async ({ page, context }) => {
      await context.grantPermissions(['clipboard-write', 'clipboard-read'])
      const operationPath = '/customers.body.json/%2F'
      const literalField = 'customers.~items.~p-contact.~p-email'
      const example = await serveExample({
        pathRouting: routing === 'path' ? { basePath: '/docs' } : undefined,
        content: {
          openapi: '3.1.0',
          info: { title: 'Customers API', version: '1.0.0' },
          paths: {
            [operationPath]: {
              get: {
                responses: {
                  '200': {
                    description: 'Customers',
                    content: {
                      'application/json': {
                        schema: {
                          type: 'object',
                          properties: {
                            status: { type: 'string' },
                            [literalField]: { type: 'string' },
                            audit: { type: 'object', properties: { owner: { type: 'string' } } },
                            customers: {
                              type: 'array',
                              items: {
                                type: 'object',
                                properties: {
                                  'contact.email': { type: 'string' },
                                  contact: {
                                    type: 'object',
                                    properties: { email: { type: 'string' } },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      })

      await page.goto(routing === 'path' ? `${example}/docs` : example)
      const responses = page.getByRole('list', { name: 'Responses', exact: true })
      const disclosure = responses.getByRole('button', { name: /^200\b/ })
      await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
      await disclosure.press('Enter')
      await responses.getByRole('button', { name: 'customers', exact: true }).press('Enter')
      await responses.getByRole('button', { name: 'contact', exact: true }).press('Enter')

      const copyLink = responses.getByRole('button', { name: 'Copy link to email', exact: true })
      await copyLink.press('Enter')
      await expect(page.getByText('Copied to the clipboard', { exact: true })).toBeVisible()
      const copiedUrl = await page.evaluate(() => navigator.clipboard.readText())

      const freshPage = await context.newPage()
      await freshPage.goto(copiedUrl)
      const freshResponses = freshPage.getByRole('list', { name: 'Responses', exact: true })
      await expect(freshResponses.getByRole('button', { name: /^200\b/ })).toHaveAttribute('aria-expanded', 'true')
      await expect(freshResponses.getByRole('button', { name: 'customers', exact: true })).toHaveAttribute(
        'aria-expanded',
        'true',
      )
      await expect(freshResponses.getByRole('button', { name: 'contact', exact: true })).toHaveAttribute(
        'aria-expanded',
        'true',
      )
      await expect(freshResponses.getByRole('button', { name: 'audit', exact: true })).toHaveAttribute(
        'aria-expanded',
        'false',
      )
      await expect(
        freshResponses.getByRole('button', { name: 'Copy link to contact.email', exact: true }),
      ).toBeVisible()
      const target = freshPage.locator('[tabindex="-1"]:focus')
      await expect(target).toHaveText('email')
      await expect(target).toBeInViewport()

      if (routing === 'hash') {
        const freshDisclosure = freshResponses.getByRole('button', { name: /^200\b/ })
        await freshDisclosure.press('Enter')
        await expect(freshDisclosure).toHaveAttribute('aria-expanded', 'false')
        await freshPage.getByRole('link', { name: /HTTP Method: GET/ }).click()
        await freshPage.goBack()
        await expect(freshDisclosure).toHaveAttribute('aria-expanded', 'true')
        await expect(target).toHaveText('email')
      }

      const encodedPath = operationPath.replaceAll('%', '%25')
      const previewAnchor = `GET${encodedPath}.responses.200.${literalField}`
      const previewUrl = new URL(example)
      if (routing === 'path') {
        previewUrl.pathname = `/docs/${previewAnchor}`
      } else {
        previewUrl.hash = previewAnchor
      }
      previewUrl.searchParams.set('scalar-schema-anchor', '1')
      await page.goto(previewUrl.href)
      await expect(page.locator('[tabindex="-1"]:focus')).toHaveText('email')

      previewUrl.searchParams.delete('scalar-schema-anchor')
      await page.goto(previewUrl.href)
      await expect(page.locator('[tabindex="-1"]:focus')).toHaveText(literalField)

      const legacyUrl =
        routing === 'path'
          ? `${example}/docs/GET${encodedPath}.responses.200.status`
          : `${example}#GET${encodedPath}.responses.200.status`
      await page.goto(legacyUrl)
      await expect(page.locator('[id$=".responses.200.status"]')).toBeFocused()
    })
  }
})
