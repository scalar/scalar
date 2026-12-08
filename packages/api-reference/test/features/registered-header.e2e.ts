import { join } from 'node:path'

import { type FrameLocator, type Locator, type Page, expect, test } from '@playwright/test'
import { serveHTMLExample } from '@test/utils/serve-example'

const fixture = join(import.meta.dirname, '../fixtures/registered-header.html')

const topOf = (locator: Locator): Promise<number> =>
  locator.evaluate((element) => Math.round(element.getBoundingClientRect().top))

const scrollShortPane = (page: Page, height: number): Promise<void> =>
  page.locator('#app').evaluate((element, height) => {
    const pane = document.createElement('div')
    pane.id = 'host-scrollport'
    pane.style.cssText = `height: ${height}px; overflow: auto;`
    document.body.style.paddingTop = '0'
    element.before(pane)
    pane.append(element)
    pane.scrollTop = 650
  }, height)

const narrowHeader = (header: Locator): Promise<void> =>
  header.evaluate((element) => {
    element.style.right = 'auto'
    element.style.width = '126px'
    element.style.boxSizing = 'border-box'
  })

const getSidebarSearch = async (scope: Page | FrameLocator): Promise<{ sidebar: Locator; search: Locator }> => {
  const sidebar = scope.getByRole('complementary', { name: 'Sidebar for Projects API' })
  const search = sidebar.getByRole('button', { name: /Search/ })
  await expect(search).toBeVisible()
  return { sidebar, search }
}

const openSearch = async (search: Locator): Promise<void> => {
  await search.click()
  await expect(search.page().getByRole('dialog', { name: 'Search', exact: true })).toBeVisible()
}

const selectSearchOperation = async (search: Locator, name: string): Promise<void> => {
  await openSearch(search)
  const dialog = search.page().getByRole('dialog', { name: 'Search', exact: true })
  const input = dialog.getByRole('combobox')
  await input.fill(name)
  await expect(dialog.getByRole('option', { name })).toBeVisible()
  await input.press('ArrowDown')
  await input.press('Enter')
}

/** Whether a pointer reaches the element itself from its top edge to its bottom edge, with nothing drawn over it */
const isUncovered = (locator: Locator): Promise<boolean> =>
  locator.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    const x = left + width / 2
    return [top + 1, top + height / 2, top + height - 1].every((y) =>
      element.contains(element.ownerDocument.elementFromPoint(x, y)),
    )
  })

const expectHeadingVisible = async (page: Page, name: string): Promise<void> => {
  const heading = page.getByRole('heading', { name, exact: true })
  await expect(heading).toBeInViewport({ ratio: 1 })
  await expect.poll(() => isUncovered(heading)).toBe(true)
}

const openClippedSearch = async (search: Locator): Promise<void> => {
  const point = await search.evaluate((element) => {
    const { left, top, width, bottom } = element.getBoundingClientRect()
    const paneBottom = element.closest('#host-scrollport')?.getBoundingClientRect().bottom ?? window.innerHeight
    return { x: left + width / 2, y: (top + Math.min(bottom, paneBottom)) / 2 }
  })
  await search.page().mouse.click(point.x, point.y)
  await expect(search.page().getByRole('dialog', { name: 'Search', exact: true })).toBeVisible()
}

test.describe('registered host header', () => {
  let server: Awaited<ReturnType<typeof serveHTMLExample>>

  test.beforeAll(async () => {
    server = await serveHTMLExample(fixture)
  })

  test.afterAll(() => server?.shutdown())

  test('keeps desktop Search clickable at the current page scroll position', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await page.keyboard.press('Tab')
    await expect(search).toBeFocused()
    await expect(search).toHaveCSS('outline-style', 'solid')
    await expect.poll(() => topOf(search)).toBeGreaterThanOrEqual(96)
    await search.click()

    const dialog = page.getByRole('dialog', { name: 'Search', exact: true })
    const input = dialog.getByRole('combobox')
    await expect(input).toBeFocused()
    expect(await page.evaluate(() => window.scrollY)).toBe(650)
    await input.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(search).toBeFocused()

    await search.press('Enter')
    await input.fill('Read project 4')
    await expect(dialog.getByRole('option', { name: /Read project 4/ })).toBeVisible()
    await input.press('ArrowDown')
    await input.press('Enter')
    await expect(dialog).toBeHidden()
    const operation = page.getByRole('region', { name: 'Read project 4', exact: true })
    await expect(operation).toBeInViewport()
    await expect.poll(() => topOf(operation)).toBeGreaterThanOrEqual(96)
  })

  test('refreshes registered headers for page scrolling and skips unrelated panes', async ({ page }) => {
    await page.goto(`${server.url}?adjacent-scrollport`)
    const { sidebar } = await getSidebarSearch(page)
    await page.evaluate(async () => {
      // The sidebar can already be at 96px while the page scroll event is still pending.
      const scrolled = new Promise<void>((resolve) => {
        document.addEventListener('scrollend', () => resolve(), { once: true })
      })
      window.scrollTo({ top: 650, behavior: 'instant' })
      await scrolled
    })
    await expect.poll(() => topOf(sidebar)).toBe(96)

    const refreshes = await sidebar.evaluate(async (element) => {
      const header = document.querySelector('.host-header')
      const adjacentScroller = document.getElementById('host-pane')
      if (!adjacentScroller) {
        throw new Error('Expected the adjacent host scrollport')
      }
      const nestedScroller = document.createElement('div')
      const content = document.createElement('div')
      nestedScroller.style.cssText = 'position: absolute; width: 20px; height: 20px; overflow: auto'
      content.style.height = '100px'
      nestedScroller.append(content)
      element.append(nestedScroller)

      const observe = IntersectionObserver.prototype.observe
      let observations = 0
      IntersectionObserver.prototype.observe = function (target) {
        if (target === header) {
          observations++
        }
        observe.call(this, target)
      }

      const waitForHeaderRefreshes = async (): Promise<void> => {
        let previous: number
        do {
          previous = observations
          await new Promise<void>((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
          })
        } while (observations !== previous)
      }

      // A captured scroll schedules its measurement before this listener's animation frame.
      const countRefreshes = (target: EventTarget, scroll: () => void): Promise<number> =>
        new Promise((resolve) => {
          target.addEventListener(
            'scroll',
            () => {
              const before = observations
              requestAnimationFrame(() => resolve(observations - before))
            },
            { once: true },
          )
          scroll()
        })

      try {
        // Let observer work from page scrolling and pane setup finish before sampling pane scrolls.
        await waitForHeaderRefreshes()
        const nested = await countRefreshes(nestedScroller, () => {
          nestedScroller.scrollTop = 50
        })
        const adjacent = await countRefreshes(adjacentScroller, () => {
          adjacentScroller.scrollTop = 50
        })
        const viewport = await countRefreshes(document, () => window.scrollTo({ top: 700, behavior: 'instant' }))
        return { nested, adjacent, viewport }
      } finally {
        IntersectionObserver.prototype.observe = observe
        nestedScroller.remove()
      }
    })

    expect(refreshes.nested).toBe(0)
    expect(refreshes.adjacent).toBe(0)
    expect(refreshes.viewport).toBeGreaterThan(0)
  })

  test('refreshes header clearance after the reference changes its containing slot', async ({ page }) => {
    await page.goto(`${server.url}?slotted-scrollport`)
    const { sidebar, search } = await getSidebarSearch(page)
    await expect.poll(() => topOf(sidebar)).toBe(120)

    await page.locator('#app').evaluate(async (element) => {
      const firstSlot = element.assignedSlot
      if (!firstSlot) {
        throw new Error('Expected the reference to be assigned to the first slot')
      }
      const reassigned = new Promise<void>((resolve) => {
        firstSlot.addEventListener('slotchange', () => resolve(), { once: true })
      })
      element.slot = 'second'
      await reassigned
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    })
    await page.locator('#second-scrollport').evaluate((element) => {
      element.scrollTop = 60
    })
    await expect(page.locator('#second-scrollport')).toHaveJSProperty('scrollTop', 60)
    await expect.poll(() => topOf(sidebar)).toBe(120)
    await openSearch(search)
  })

  test('updates the offset for resized and stacked headers and honors the manual reservation', async ({ page }) => {
    await page.goto(server.url)
    const sidebar = page.getByRole('complementary', { name: 'Sidebar for Projects API' })
    await expect(sidebar.getByRole('button', { name: /Search/ })).toBeVisible()
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(96)

    const header = page.getByRole('banner', { name: 'Host navigation' })
    await header.evaluate((element) => {
      element.style.height = '120px'
    })
    await expect.poll(() => topOf(sidebar)).toBe(120)

    await header.evaluate((element) => {
      element.style.paddingInline = '0px'
      element.style.width = '0px'
      element.style.overflow = 'hidden'
    })
    await expect.poll(() => topOf(sidebar)).toBe(0)
    await header.evaluate((element) => element.style.removeProperty('width'))
    await expect.poll(() => topOf(sidebar)).toBe(120)

    await header.evaluate((element) => {
      element.style.visibility = 'collapse'
      element.style.height = '500px'
    })
    await expect.poll(() => topOf(sidebar)).toBe(0)
    await page.locator('.host-header').evaluate((element) => {
      element.style.removeProperty('visibility')
      element.style.height = '120px'
    })
    await expect.poll(() => topOf(sidebar)).toBe(120)

    await header.evaluate((element) => {
      const tabs = document.createElement('nav')
      tabs.setAttribute('data-scalar-scroll-header', '')
      tabs.setAttribute('aria-label', 'Host tabs')
      tabs.style.cssText = 'position: fixed; inset: 120px 0 auto; height: 32px'
      element.after(tabs)
    })
    await expect.poll(() => topOf(sidebar)).toBe(152)

    await page.evaluate(() => document.documentElement.style.setProperty('--scalar-custom-header-height', '160px'))
    await expect.poll(() => topOf(sidebar)).toBe(160)

    await page.getByRole('navigation', { name: 'Host tabs' }).evaluate((element) => element.remove())
    await header.evaluate((element) => element.removeAttribute('data-scalar-scroll-header'))
    await expect.poll(() => topOf(sidebar)).toBe(160)

    await page.evaluate(() => document.documentElement.style.removeProperty('--scalar-custom-header-height'))
    await expect.poll(() => topOf(sidebar)).toBe(0)
  })

  test('keeps the sidebar below a sticky host header once it pins', async ({ page }) => {
    await page.goto(server.url)
    const header = page.getByRole('banner', { name: 'Host navigation' })
    await header.evaluate((element) => {
      element.style.position = 'sticky'
    })
    const sidebar = page.getByRole('complementary', { name: 'Sidebar for Projects API' })
    await expect(sidebar.getByRole('button', { name: /Search/ })).toBeVisible()

    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(header)).toBe(0)
    await expect.poll(() => topOf(sidebar)).toBe(96)
  })

  test('keeps Search below registered bars that have vertical gaps', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    const header = page.getByRole('banner', { name: 'Host navigation' })
    await header.evaluate((element) => {
      element.style.top = '8px'
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(104)

    await header.evaluate((element) => {
      element.style.removeProperty('top')
      const tabs = document.createElement('nav')
      tabs.setAttribute('data-scalar-scroll-header', '')
      tabs.style.cssText = 'position: fixed; inset: 104px 0 auto; height: 48px; z-index: 1000'
      element.after(tabs)
    })
    await expect.poll(() => topOf(sidebar)).toBe(152)
    await openSearch(search)
  })

  test('clears a gapped registered header while the sidebar scrolls towards its sticky position', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      document.body.style.paddingTop = '120px'
      element.style.top = '64px'
      element.style.height = '56px'
    })
    await expect.poll(() => topOf(sidebar)).toBe(120)
    await page.evaluate(() => window.scrollTo({ top: 60, behavior: 'instant' }))

    await expect.poll(() => topOf(sidebar)).toBe(120)
    await openSearch(search)
    await page.keyboard.press('Escape')
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(0)
  })

  test('keeps operation links reachable when moving Search below registered headers', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      document.body.style.paddingTop = '234px'
      element.style.height = '49px'

      const tabs = document.createElement('nav')
      tabs.setAttribute('data-scalar-scroll-header', '')
      tabs.style.cssText = 'position: fixed; inset: 206px 0 auto; height: 28px; z-index: 1000'
      element.after(tabs)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(sidebar)).toBe(234)
    await openSearch(search)
    await page.keyboard.press('Escape')
    await sidebar.getByRole('link', { name: /^Read project 3/ }).click()
    await expect(page).toHaveURL(/#GET\/projects\/3$/)
  })

  test('keeps the operation list usable when clearing a second bar would push the links out of view', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 400 })
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      document.documentElement.style.setProperty('--scalar-custom-header-height', '70px')
      const tabs = document.createElement('nav')
      tabs.setAttribute('data-scalar-scroll-header', '')
      tabs.style.cssText = 'position: fixed; inset: 210px 0 auto; height: 140px; z-index: 1000'
      element.after(tabs)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
    await page.keyboard.press('Escape')

    const point = await sidebar.getByRole('link', { name: /^Read project 1\b/ }).evaluate((element) => {
      const { left, top, width, height } = element.getBoundingClientRect()
      const x = left + width / 2
      const y = top + height / 2
      return { x, y, receivesClick: element.contains(element.ownerDocument.elementFromPoint(x, y)) }
    })
    expect(point.receivesClick).toBe(true)
    await page.mouse.click(point.x, point.y)
    await expect(page).toHaveURL(/#GET\/projects\/1$/)
  })

  test('remeasures the clearance when Search is enabled after scrolling', async ({ page }) => {
    await page.goto(`${server.url}/?hide-search`)
    const sidebar = page.getByRole('complementary', { name: 'Sidebar for Projects API' })
    await expect(sidebar).toBeVisible()
    await expect(sidebar.getByRole('button', { name: /Search/ })).toHaveCount(0)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.style.top = '12px'
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(0)
    await page.evaluate(() => document.dispatchEvent(new Event('show-reference-search')))
    await expect.poll(() => topOf(sidebar)).toBe(108)
    await openSearch(sidebar.getByRole('button', { name: /Search/ }))
  })

  test('reserves only the visible portion of a clipped registered header', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      const wrapper = document.createElement('div')
      wrapper.id = 'host-navigation-clip'
      wrapper.style.cssText = 'position: fixed; inset: 0 0 auto; height: 0; overflow: hidden; transform: translateZ(0)'
      element.style.height = '800px'
      element.before(wrapper)
      wrapper.append(element)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(0)

    await page.locator('#host-navigation-clip').evaluate((element) => {
      element.style.height = '48px'
    })
    await expect.poll(() => topOf(sidebar)).toBe(48)
    await openSearch(search)
  })

  test('clears a registered header when its wrapper state makes it visible', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.addStyleTag({ content: '#host-navigation-wrapper[data-state="closed"] { visibility: hidden }' })
    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      const wrapper = document.createElement('div')
      wrapper.id = 'host-navigation-wrapper'
      wrapper.setAttribute('data-state', 'closed')
      element.before(wrapper)
      wrapper.append(element)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(0)
    await page.locator('#host-navigation-wrapper').evaluate((element) => element.setAttribute('data-state', 'open'))

    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('keeps Search reachable when a registered header becomes transparent and non-interactive', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(96)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.style.height = '50dvh'
      element.style.opacity = '0'
      element.style.pointerEvents = 'none'
    })

    await expect.poll(() => topOf(sidebar)).toBe(0)
    await openSearch(search)
  })

  test('uses the rendered opacity of a registered header and keeps clearing its pointer-enabled children', async ({
    page,
  }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)
    const header = page.getByRole('banner', { name: 'Host navigation' })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(96)

    await header.evaluate((element) => {
      const wrapper = document.createElement('div')
      wrapper.style.cssText = 'opacity: 0; pointer-events: none;'
      element.before(wrapper)
      wrapper.append(element)
      element.style.height = '50dvh'

      const overlay = document.createElement('span')
      overlay.style.cssText = 'position: absolute; top: 0; right: 0; width: 24px; height: 24px; pointer-events: auto;'
      element.append(overlay)
    })
    await expect.poll(() => topOf(sidebar)).toBe(0)
    await openSearch(search)
    await page.keyboard.press('Escape')

    await header.evaluate((element) => {
      const overlay = element.lastElementChild
      if (overlay instanceof HTMLElement) {
        overlay.style.cssText = 'position: absolute; inset: 0; pointer-events: auto;'
      }
      element.style.height = '96px'
    })
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('clears pointer-enabled controls that scroll into a transparent registered header', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)
    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.style.cssText = 'display: block; padding: 0; opacity: 0; pointer-events: none;'
      const scroller = document.createElement('div')
      scroller.id = 'host-header-scrollport'
      scroller.style.cssText = 'height: 96px; overflow: auto;'
      const spacer = document.createElement('div')
      spacer.style.height = '96px'
      const action = document.createElement('button')
      action.textContent = 'Host action'
      action.style.cssText = 'display: block; width: 100%; height: 96px; pointer-events: auto;'
      scroller.append(spacer, action)
      element.replaceChildren(scroller)
      window.scrollTo({ top: 650, behavior: 'instant' })
    })
    await expect.poll(() => topOf(sidebar)).toBe(0)

    await page.locator('#host-header-scrollport').evaluate((element) => {
      element.scrollTop = 96
    })
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('updates the offset when a host stylesheet moves a registered header', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)
    const header = page.getByRole('banner', { name: 'Host navigation' })
    await header.evaluate((element) => {
      element.style.top = '120px'
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(0)

    await page.addStyleTag({ content: '.host-header { top: 0 !important; }' })
    await expect.poll(() => topOf(header)).toBe(0)
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  for (const { name, query } of [
    { name: 'the document body', query: '' },
    { name: 'the reference shadow root', query: '?shadow&local-header' },
  ]) {
    test(`remeasures when stylesheet text changes in ${name}`, async ({ page }) => {
      await page.goto(`${server.url}/${query}`)
      const { sidebar, search } = await getSidebarSearch(page)
      const header = page.getByRole('banner', { name: 'Host navigation' })

      await header.evaluate((element) => {
        const scope = element.getRootNode()
        const container = scope instanceof ShadowRoot ? scope : document.body
        const stylesheet = document.createElement('style')
        stylesheet.id = 'host-navigation-style'
        stylesheet.textContent = '.host-header { top:0 }'
        container.append(stylesheet)
      })
      await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
      await expect.poll(() => topOf(sidebar)).toBe(96)

      await header.evaluate((element) => {
        const scope = element.getRootNode() as Document | ShadowRoot
        const text = scope.querySelector('#host-navigation-style')?.firstChild
        if (text instanceof Text) {
          text.data = '.host-header { top:32px }'
        }
      })
      await expect.poll(() => topOf(header)).toBe(32)
      await expect.poll(() => topOf(sidebar)).toBe(128)
      await openSearch(search)
    })
  }

  test('updates the offset when a host control repositions a registered header through CSS', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)
    await page.addStyleTag({ content: 'body:has(#host-trigger:checked) .host-header { top: 64px; }' })
    await page.evaluate(() => {
      const input = document.createElement('input')
      input.id = 'host-trigger'
      input.type = 'checkbox'
      input.setAttribute('aria-label', 'Move host navigation')
      input.style.cssText = 'position: fixed; right: 24px; bottom: 24px; z-index: 1000'
      document.body.append(input)
      window.scrollTo({ top: 650, behavior: 'instant' })
    })
    await expect.poll(() => topOf(sidebar)).toBe(96)

    await page.getByRole('checkbox', { name: 'Move host navigation' }).check()
    const header = page.getByRole('banner', { name: 'Host navigation' })
    await expect.poll(() => topOf(header)).toBe(64)
    await expect.poll(() => topOf(sidebar)).toBe(0)
    await openSearch(search)
  })

  test('clears a registered header that slides into view after scrolling', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    const header = page.getByRole('banner', { name: 'Host navigation' })
    await header.evaluate((element) => {
      element.style.transform = 'translateY(-100%)'
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(0)
    await header.evaluate((element) => {
      element.style.transition = 'transform 180ms linear'
      element.style.transform = 'none'
    })

    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('keeps Search reachable while a registered header moves within the viewport', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)
    const header = page.getByRole('banner', { name: 'Host navigation' })
    await header.evaluate((element) => {
      element.style.transform = 'translateY(100px)'
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(0)
    await header.evaluate((element) => {
      element.style.transition = 'transform 2s linear'
      element.style.transform = 'none'
    })

    await expect
      .poll(
        () =>
          search.evaluate((element) => {
            const headerTop = document.querySelector('.host-header')?.getBoundingClientRect().top ?? 0
            const { left, top, width, height } = element.getBoundingClientRect()
            return (
              headerTop > 0 &&
              headerTop < 35 &&
              element.contains(document.elementFromPoint(left + width / 2, top + height / 2))
            )
          }),
        { intervals: [50, 100] },
      )
      .toBe(true)
    await expect.poll(() => topOf(sidebar)).toBe(96)
  })

  test('keeps desktop Search below a sidebar-local header reservation', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)
    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.removeAttribute('data-scalar-scroll-header')
    })
    await page.addStyleTag({ content: '.t-doc__sidebar { --refs-header-height: 96px; }' })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('keeps the shell sidebar below its local reservation when a host header is registered', async ({ page }) => {
    await page.goto(`${server.url}?shell`)
    const { sidebar, search } = await getSidebarSearch(page)
    await page.addStyleTag({ content: '.t-doc__sidebar { --refs-header-height: 204px; }' })
    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      const tabs = document.createElement('nav')
      tabs.style.cssText = 'position: fixed; inset: 96px 0 auto; height: 108px; z-index: 1000'
      element.after(tabs)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(sidebar)).toBe(204)
    await openSearch(search)
  })

  for (const { layout, query } of [
    { layout: 'embedded reference', query: '' },
    { layout: 'localhost shell', query: '?shell' },
  ]) {
    test(`honors an independent sidebar reservation in the ${layout}`, async ({ page }) => {
      await page.goto(`${server.url}${query}`)
      const { sidebar, search } = await getSidebarSearch(page)
      await page.addStyleTag({
        content: `
          .scalar-api-reference { --scalar-custom-header-height: 120px; }
          .t-doc__sidebar { --refs-header-height: 56px; }
          .host-header { left: 30%; height: 120px; }
        `,
      })
      await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

      await expect.poll(() => topOf(sidebar)).toBe(56)
      await openSearch(search)
    })
  }

  test('honors a card theme reservation in a short desktop embed', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 190 })
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)
    await page.addStyleTag({
      content: `
        .scalar-api-reference { --scalar-custom-header-height: 180px; --refs-header-height: 56px; }
        .host-header { left: 30%; height: 180px; }
      `,
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(sidebar)).toBe(56)
    await openSearch(search)
  })

  test('honors a card theme reservation in a short localhost shell', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 195 })
    await page.goto(`${server.url}?shell`)
    const { sidebar, search } = await getSidebarSearch(page)
    await page.addStyleTag({
      content: `
        .scalar-api-reference { --scalar-custom-header-height: 120px; --refs-header-height: 56px; }
        .host-header { left: 30%; height: 120px; }
      `,
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(sidebar)).toBe(56)
    await openSearch(search)
  })

  test('keeps desktop Search below the themed header height as a registered bar resizes', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)
    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.removeAttribute('data-scalar-scroll-header')
    })
    await page.addStyleTag({ content: '.scalar-api-reference { --refs-header-height: 96px; }' })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    const input = page.getByRole('dialog', { name: 'Search', exact: true }).getByRole('combobox')
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
    await input.press('Escape')

    const tabs = page.getByRole('navigation', { name: 'Host tabs' })
    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      const tabs = document.createElement('nav')
      tabs.setAttribute('data-scalar-scroll-header', '')
      tabs.setAttribute('aria-label', 'Host tabs')
      tabs.style.cssText = 'position: fixed; inset: 0 0 auto; height: 120px; z-index: 1001'
      element.after(tabs)
    })
    await expect.poll(() => topOf(sidebar)).toBe(120)
    await tabs.evaluate((element) => {
      element.style.height = '24px'
    })

    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
    await input.press('Escape')

    await tabs.evaluate((element) => {
      element.style.height = '110px'
      document.documentElement.style.setProperty('--scalar-custom-header-height', '120px')
    })
    await expect.poll(() => topOf(sidebar)).toBe(120)
    await openSearch(search)
  })

  test('clears registered bars stacked below a manual reservation', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.style.top = '48px'
      element.style.height = '48px'
      document.documentElement.style.setProperty('--scalar-custom-header-height', '3rem')
    })
    await sidebar.evaluate((element) => {
      element.style.scrollMarginTop = '0px'
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await expect(sidebar).toHaveCSS('scroll-margin-top', '0px')
    await openSearch(search)
  })

  test('includes the configured desktop header height when clearing registered bars', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      document.documentElement.style.setProperty('--scalar-header-height', '60px')
      element.style.height = '20px'

      const tabs = document.createElement('nav')
      tabs.setAttribute('data-scalar-scroll-header', '')
      tabs.style.cssText = 'position: fixed; inset: 90px 0 auto; height: 60px; z-index: 1000'
      element.after(tabs)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(sidebar)).toBe(210)
    await openSearch(search)
  })

  test('preserves a larger manual reservation with a percentage-based calculation', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.style.height = '48px'
      document.documentElement.style.setProperty('--scalar-custom-header-height', 'calc(10% + 16px)')
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('uses the desktop card reservation when the sidebar sets a different CSS value', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.locator('.scalar-api-reference').evaluate((element) => {
      element.style.setProperty('--scalar-custom-header-height', '150px')
    })
    await sidebar.evaluate((element) => {
      element.style.setProperty('--scalar-custom-header-height', '48px')
    })
    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      const strip = document.createElement('div')
      strip.style.cssText = 'position: fixed; inset: 96px 0 auto; height: 54px; z-index: 1000'
      element.after(strip)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(150)
    await openSearch(search)
  })

  test('clears a registered header that covers only part of the sidebar', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await narrowHeader(page.getByRole('banner', { name: 'Host navigation' }))
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('keeps Search reachable beside a tall registered rail that only overlaps the sidebar padding', async ({
    page,
  }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.style.cssText = 'right: auto; width: 8px; height: 100dvh; padding: 0; overflow: hidden;'
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(0)
    await openSearch(search)
  })

  test('keeps Search reachable when moving below a tall registered rail would hide it', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)
    const header = page.getByRole('banner', { name: 'Host navigation' })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(96)

    await header.evaluate((element) => {
      element.style.cssText = 'right: auto; width: 32px; height: 100dvh; padding: 0; overflow: hidden;'
    })
    await expect.poll(() => topOf(sidebar)).toBe(0)
    await openSearch(search)
  })

  test('clears the registered header when Search only partly fits in a short scrollport', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await scrollShortPane(page, 136)
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('keeps the operation list scrollable in the space below a registered header', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)
    await scrollShortPane(page, 285)

    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
    await page.keyboard.press('Escape')
    await sidebar.getByRole('link', { name: /^Read project 5\b/ }).click()
    await expect(page).toHaveURL(/#GET\/projects\/5$/)
  })

  test('keeps the document switcher and Search reachable below stacked bars in a short pane', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(`${server.url}/?multiple`)
    const { sidebar, search } = await getSidebarSearch(page)
    const switcher = sidebar.getByRole('button', { name: /^Projects API\b/ })
    await expect(switcher).toBeVisible()

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.style.top = '42px'
      element.style.height = '54px'
      const lowerBar = document.createElement('nav')
      lowerBar.setAttribute('data-scalar-scroll-header', '')
      lowerBar.style.cssText = 'position: fixed; inset: 102px 0 auto; height: 34px; z-index: 1000'
      element.after(lowerBar)
    })
    await scrollShortPane(page, 182)

    await expect.poll(() => topOf(sidebar)).toBe(136)
    await openClippedSearch(search)
    await page.keyboard.press('Escape')
    await switcher.click()
    await expect(switcher).toHaveAttribute('aria-expanded', 'true')
    const listbox = page.getByRole('listbox')
    await listbox.press('End')
    await listbox.press('Enter')
    await expect(page.getByRole('complementary', { name: 'Sidebar for Second API' })).toBeVisible()
  })

  for (const { name, query } of [
    { name: 'light DOM', query: '' },
    { name: 'shadow DOM', query: '?shadow' },
    { name: 'a host header in shadow DOM', query: '?shadow&local-header' },
  ]) {
    test(`clears the registered header in a partly offscreen scrollport with ${name}`, async ({ page }) => {
      await page.goto(`${server.url}/${query}`)
      const { sidebar, search } = await getSidebarSearch(page)

      await page.locator('#app').evaluate((mount) => {
        const scrollport = document.createElement('div')
        scrollport.style.cssText = 'height: 600px; overflow: auto'
        mount.before(scrollport)
        scrollport.append(mount)
        document.body.style.minHeight = '1800px'
        window.scrollTo({ top: 176, behavior: 'instant' })
        scrollport.scrollTop = 650
      })
      await expect.poll(() => topOf(sidebar)).toBe(96)
      await openSearch(search)
    })
  }

  for (const containment of [
    'contain: paint',
    'contain: layout paint',
    'contain: content',
    'contain: strict',
    'content-visibility: auto',
  ]) {
    test(`keeps Search clickable when ${containment} clips a taller scrollport`, async ({ page }) => {
      await page.goto(server.url)
      const { search } = await getSidebarSearch(page)
      await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
        element.style.height = '10px'
        const lowerBar = document.createElement('nav')
        lowerBar.setAttribute('data-scalar-scroll-header', '')
        lowerBar.style.cssText = 'position: fixed; inset: 47px 0 auto; height: 25px; z-index: 1000'
        element.after(lowerBar)
      })
      await scrollShortPane(page, 650)
      await page.locator('#host-scrollport').evaluate((pane, containment) => {
        const wrapper = document.createElement('div')
        wrapper.style.cssText = `height: 58px; ${containment}`
        pane.before(wrapper)
        wrapper.append(pane)
        pane.scrollTop = 650
      }, containment)

      await openSearch(search)
    })
  }

  for (const overflow of ['auto', 'clip'] as const) {
    test(`clears the registered header when an overflow:${overflow} ancestor clips the scrollport`, async ({
      page,
    }) => {
      await page.goto(server.url)
      const { sidebar, search } = await getSidebarSearch(page)

      await page.locator('#app').evaluate((mount, overflow) => {
        const header = document.querySelector<HTMLElement>('.host-header')!
        const outer = document.createElement('div')
        outer.style.cssText = `display: flow-root; height: 600px; overflow: ${overflow}; position: relative`
        const inner = document.createElement('div')
        inner.style.cssText = 'height: 600px; overflow: auto; margin-bottom: 300px'
        document.body.style.paddingTop = '200px'
        mount.before(outer)
        if (overflow === 'auto') {
          outer.append(header)
          header.style.position = 'sticky'
        } else {
          header.style.top = '200px'
          inner.style.marginTop = '-10px'
        }
        outer.append(inner)
        inner.append(mount)
        outer.scrollTop = 106
        inner.scrollTop = 650
      }, overflow)
      await expect.poll(() => topOf(sidebar)).toBe(296)
      await openSearch(search)
    })
  }

  test('clears the registered header in a scaled scrollport', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.locator('#app').evaluate((mount) => {
      const scrollport = document.createElement('div')
      scrollport.style.cssText =
        'height: 700px; overflow: auto; transform: scale(.75); transform-origin: top left; margin-top: -96px'
      mount.before(scrollport)
      scrollport.append(mount)
      scrollport.scrollTop = 650
    })
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('remeasures an existing scrollport when an adjacent host element moves it', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.locator('#app').evaluate((mount) => {
      document.body.style.paddingTop = '0'
      const spacer = document.createElement('div')
      spacer.id = 'host-spacer'
      spacer.style.height = '96px'
      const scrollport = document.createElement('div')
      scrollport.id = 'host-scrollport'
      scrollport.style.cssText = 'height: 700px; overflow: auto; overflow-anchor: none'
      mount.before(spacer, scrollport)
      scrollport.append(mount)
      scrollport.scrollTop = 650
    })
    const scrollport = page.locator('#host-scrollport')
    await expect.poll(() => topOf(scrollport)).toBe(96)
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await page.locator('#host-spacer').evaluate((element) => {
      element.style.height = '0px'
    })
    await expect.poll(() => topOf(scrollport)).toBe(0)
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('discovers a registered header added to the document of an iframe reference', async ({ page }) => {
    await page.goto(`${server.url}/?iframe`)
    const frame = page.frameLocator('iframe')
    const { sidebar, search } = await getSidebarSearch(frame)

    await search.evaluate((element) => {
      const document = element.ownerDocument
      const header = document.createElement('header')
      header.className = 'host-header'
      header.textContent = 'Frame navigation'
      header.setAttribute('data-scalar-scroll-header', '')
      document.body.prepend(header)
      document.defaultView?.scrollTo({ top: 650, behavior: 'instant' })
    })
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await search.click()
    await expect(frame.getByRole('dialog', { name: 'Search', exact: true })).toBeVisible()
  })

  test('keeps Search reachable when body overflow applies to the viewport', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.evaluate(() => {
      document.body.style.overflow = 'auto'
      window.scrollTo({ top: 900, behavior: 'instant' })
    })
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('keeps Search below the registered header when host overflow is on an inline wrapper', async ({ page }) => {
    await page.goto(server.url)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.locator('#app').evaluate((element) => {
      element.style.cssText = 'display: inline; overflow: auto'
    })
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await page.evaluate(() => document.documentElement.style.setProperty('--scalar-custom-header-height', '96px'))
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await openSearch(search)
  })

  test('keeps sidebar controls and operation jumps below the localhost toolbar', async ({ page }) => {
    await page.goto(`${server.url}/?shell`)
    const { sidebar, search } = await getSidebarSearch(page)

    const header = page.getByRole('banner', { name: 'Host navigation' })
    const toolbar = page.getByRole('region', { name: /developer tools/i })
    await page.evaluate(() => document.documentElement.style.setProperty('--scalar-custom-header-height', '0'))
    await narrowHeader(header)
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(toolbar)).toBe(96)
    await page.keyboard.press('Tab')
    await expect(toolbar.getByRole('link', { name: /Scalar/ })).toBeFocused()
    await expect.poll(() => topOf(sidebar)).toBe(144)
    await sidebar.getByRole('link', { name: /^Read project 4/ }).click()
    const operation = page.getByRole('region', { name: 'Read project 4', exact: true })
    await expect(operation).toBeInViewport()
    await expect.poll(() => topOf(operation)).toBeGreaterThanOrEqual(144)

    await openSearch(search)

    await page.keyboard.press('Escape')
    await header.evaluate((element) => element.removeAttribute('data-scalar-scroll-header'))
    await page.locator('.scalar-api-reference').evaluate((element) => {
      element.style.setProperty('--scalar-custom-header-height', '96px')
    })
    await expect.poll(() => topOf(toolbar)).toBe(0)
    await expect.poll(() => topOf(sidebar)).toBe(144)

    await toolbar.evaluate((element) => {
      element.style.setProperty('--scalar-custom-header-height', '96px')
    })
    await expect.poll(() => topOf(toolbar)).toBe(96)
  })

  test('preserves a larger manual reservation on the localhost toolbar', async ({ page }) => {
    await page.goto(`${server.url}/?shell`)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.evaluate(() => document.documentElement.style.setProperty('--scalar-custom-header-height', '150px'))
    await page.locator('.scalar-api-reference').evaluate((element) => {
      element.style.setProperty('--scalar-custom-header-height', '48px')
    })
    await narrowHeader(page.getByRole('banner', { name: 'Host navigation' }))
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    const toolbar = page.getByRole('region', { name: /developer tools/i })
    await expect.poll(() => topOf(toolbar)).toBe(150)
    await expect.poll(() => topOf(sidebar)).toBe(198)
    await openSearch(search)
  })

  test('clears Search below the registered header when the toolbar reserves space farther down', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 300 })
    await page.goto(`${server.url}/?shell`)
    const { sidebar, search } = await getSidebarSearch(page)
    const toolbar = page.getByRole('region', { name: /developer tools/i })
    await toolbar.evaluate((element) => {
      element.style.setProperty('--scalar-custom-header-height', '250px')
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(sidebar)).toBe(144)
    await expect.poll(() => topOf(toolbar)).toBe(250)
    await openSearch(search)
  })

  test('clears a registered header below the initial localhost toolbar position', async ({ page }) => {
    await page.goto(`${server.url}/?shell`)
    const { sidebar, search } = await getSidebarSearch(page)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.style.top = '60px'
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    const toolbar = page.getByRole('region', { name: /developer tools/i })
    await expect.poll(() => topOf(toolbar)).toBe(156)
    await expect.poll(() => topOf(sidebar)).toBe(204)
    await openSearch(search)
  })

  for (const { top, bottom, overlap } of [
    { top: 96, bottom: 275, overlap: 'the whole Configure button' },
    { top: 115, bottom: 280, overlap: 'the center of Configure' },
  ]) {
    test(`keeps Configure and Search reachable when a shared inset would cover ${overlap}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 300 })
      await page.goto(`${server.url}/?shell`)
      const { sidebar, search } = await getSidebarSearch(page)
      const toolbar = page.getByRole('region', { name: /developer tools/i })
      const configure = toolbar.getByRole('button', { name: 'Configure', exact: true })
      await expect(configure).toBeVisible()

      const header = page.getByRole('banner', { name: 'Host navigation' })
      await narrowHeader(header)
      await header.evaluate(
        (element, { top, bottom }) => {
          const lowerBar = document.createElement('nav')
          lowerBar.setAttribute('data-scalar-scroll-header', '')
          lowerBar.style.cssText = `position: fixed; inset: ${top}px 0 auto 300px; height: ${bottom - top}px; z-index: 1000`
          element.after(lowerBar)
        },
        { top, bottom },
      )
      await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

      await expect.poll(() => topOf(sidebar)).toBe(144)
      await configure.click({ trial: true })
      await openSearch(search)
    })
  }

  test('keeps operation jumps in view when the sidebar moves independently of the toolbar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 300 })
    await page.goto(`${server.url}/?shell`)
    const { sidebar, search } = await getSidebarSearch(page)
    const toolbar = page.getByRole('region', { name: /developer tools/i })

    const header = page.getByRole('banner', { name: 'Host navigation' })
    await narrowHeader(header)
    await header.evaluate((element) => {
      const lowerBar = document.createElement('nav')
      lowerBar.setAttribute('data-scalar-scroll-header', '')
      lowerBar.style.cssText = 'position: fixed; inset: 114px 0 0 300px; z-index: 1000'
      element.after(lowerBar)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(sidebar)).toBe(144)
    await expect.poll(() => topOf(toolbar)).toBe(0)
    await selectSearchOperation(search, 'Read project 4')

    const operation = page.getByRole('region', { name: 'Read project 4', exact: true })
    await expect(operation).toBeInViewport()
    await expect.poll(() => topOf(operation)).toBeGreaterThanOrEqual(48)
    await expect.poll(() => topOf(operation)).toBeLessThan(114)
  })

  test('keeps the full Search button and selected heading visible in a short shell', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 300 })
    await page.goto(`${server.url}/?shell`)
    const { sidebar, search } = await getSidebarSearch(page)

    const header = page.getByRole('banner', { name: 'Host navigation' })
    await narrowHeader(header)
    await header.evaluate((element) => {
      element.style.width = '96px'
      const lowerBar = document.createElement('nav')
      lowerBar.setAttribute('data-scalar-scroll-header', '')
      lowerBar.style.cssText = 'position: fixed; inset: 52px 0 auto 1000px; height: 184px; z-index: 1000'
      element.after(lowerBar)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(sidebar)).toBe(144)
    await expect(search).toBeInViewport({ ratio: 1 })
    await selectSearchOperation(search, 'Read project 4')
    await expectHeadingVisible(page, 'Read project 4')
  })

  for (const pointerEvents of ['auto', 'none']) {
    test(`clears the selected heading below a registered bar with pointer-events ${pointerEvents}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto(`${server.url}/?shell`)
      const { sidebar } = await getSidebarSearch(page)

      const header = page.getByRole('banner', { name: 'Host navigation' })
      await narrowHeader(header)
      await header.evaluate((element, pointerEvents) => {
        element.style.width = '220px'
        const lowerBar = document.createElement('nav')
        lowerBar.setAttribute('data-scalar-scroll-header', '')
        lowerBar.style.cssText =
          'position: fixed; inset: 216px 90px auto 300px; height: 72px; z-index: 1000; background: #23363f'
        lowerBar.style.pointerEvents = pointerEvents
        element.after(lowerBar)
      }, pointerEvents)
      await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

      await expect.poll(() => topOf(sidebar)).toBe(144)
      await sidebar.getByRole('link', { name: /^Read project 4\b/ }).click()
      await expect
        .poll(() => topOf(page.getByRole('heading', { name: 'Read project 4', exact: true })))
        .toBeGreaterThanOrEqual(288)
      await expectHeadingVisible(page, 'Read project 4')
    })
  }

  test('clears the selected heading below a registered bar wherever the page falls between two pixels', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(`${server.url}/?shell`)
    const { sidebar } = await getSidebarSearch(page)

    const header = page.getByRole('banner', { name: 'Host navigation' })
    await narrowHeader(header)
    await header.evaluate((element) => {
      element.style.width = '220px'
      const lowerBar = document.createElement('nav')
      lowerBar.setAttribute('data-scalar-scroll-header', '')
      lowerBar.style.cssText =
        'position: fixed; inset: 216px 90px auto 300px; height: 72px; z-index: 1000; background: #23363f'
      element.after(lowerBar)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(sidebar)).toBe(144)

    const heading = page.getByRole('heading', { name: 'Read project 4', exact: true })
    const exactTopOf = (locator: Locator): Promise<number> =>
      locator.evaluate((element) => element.getBoundingClientRect().top)

    // A scroll position is a whole number of pixels, and the heading can sit anywhere between two
    // of them. Whatever is left over, none of the heading stays under the bar, which ends at 288px.
    for (const fraction of [0, 0.2, 0.4, 0.6, 0.8]) {
      await page.locator('#app').evaluate((element, fraction) => {
        element.style.marginTop = `${fraction}px`
      }, fraction)
      await sidebar.getByRole('link', { name: /^Read project 2\b/ }).click()
      await expect(page.getByRole('heading', { name: 'Read project 2', exact: true })).toBeInViewport()
      await sidebar.getByRole('link', { name: /^Read project 4\b/ }).click()

      // Until the scroll arrives the heading is further down the page
      await expect.poll(() => exactTopOf(heading), { message: `with ${fraction}px left over` }).toBeLessThan(290)
      expect(await exactTopOf(heading), `with ${fraction}px left over`).toBeGreaterThanOrEqual(288)
      await expectHeadingVisible(page, 'Read project 4')
    }
  })

  test('keeps the localhost toolbar and Search clear of registered bars across both surfaces', async ({ page }) => {
    await page.goto(`${server.url}/?shell`)
    const toolbar = page.getByRole('region', { name: /developer tools/i })
    const configure = toolbar.getByRole('button', { name: 'Configure', exact: true })
    await expect(configure).toBeVisible()

    const header = page.getByRole('banner', { name: 'Host navigation' })
    await narrowHeader(header)
    await header.evaluate((element) => {
      const tabs = document.createElement('nav')
      tabs.setAttribute('data-scalar-scroll-header', '')
      tabs.setAttribute('aria-label', 'Host tabs')
      tabs.style.cssText = 'position: fixed; inset: 96px 0 auto 300px; height: 48px; z-index: 1000'
      element.after(tabs)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(toolbar)).toBe(144)

    await page.getByRole('navigation', { name: 'Host tabs' }).evaluate((element) => {
      element.style.top = '120px'
    })
    await expect.poll(() => topOf(toolbar)).toBe(168)

    await header.evaluate((element) => {
      const anotherBar = document.createElement('nav')
      anotherBar.setAttribute('data-scalar-scroll-header', '')
      anotherBar.style.cssText = 'position: fixed; top: 222px; left: 0; width: 126px; height: 48px; z-index: 1000'
      element.after(anotherBar)
    })
    await expect.poll(() => topOf(toolbar)).toBe(270)
    await expect
      .poll(() =>
        configure.evaluate((element) => {
          const { left, top, width, height } = element.getBoundingClientRect()
          return element.contains(document.elementFromPoint(left + width / 2, top + height / 2))
        }),
      )
      .toBe(true)

    const sidebar = page.getByRole('complementary', { name: 'Sidebar for Projects API' })
    await expect.poll(() => topOf(sidebar)).toBe(318)
    await openSearch(sidebar.getByRole('button', { name: /Search/ }))
  })

  test('keeps desktop breadcrumbs, the request bar and examples below registered headers', async ({ page }) => {
    await page.setViewportSize({ width: 1480, height: 800 })
    await page.goto(`${server.url}?nested-tags`)
    // Leave room for the example to pin while the operation scrolls.
    await page.addStyleTag({ content: '.operation-description { min-height: 520px; }' })
    const { sidebar, search } = await getSidebarSearch(page)
    await selectSearchOperation(search, 'Read project 4')

    const operation = page.getByRole('region', { name: 'Read project 4', exact: true })
    const example = operation.locator('.examples')
    const actions = operation.locator('.operation-auth')
    const requestBar = operation.locator('.operation-request-bar')
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
    await expect(example).toBeVisible()
    await operation.evaluate((element) => {
      window.scrollBy({ top: element.getBoundingClientRect().top + 160, behavior: 'instant' })
    })

    // The request bar rests 12px below the 48px breadcrumb. The actions keep level with the bar,
    // and the examples sit under the actions: a line of 32px lower, and a gap of 16px less the
    // 5.75px the examples are lifted by to line up with the description.
    await expect.poll(() => topOf(sidebar)).toBe(96)
    await expect.poll(() => topOf(breadcrumb)).toBe(96)
    await expect.poll(() => topOf(requestBar)).toBe(156)
    await expect.poll(() => topOf(actions)).toBe(156)
    await expect.poll(() => topOf(example)).toBe(198)
    await expect.poll(() => isUncovered(requestBar)).toBe(true)

    // A header over the content column can leave the sidebar at its normal inset.
    const hostHeader = page.getByRole('banner', { name: 'Host navigation' })
    await hostHeader.evaluate((element) => {
      element.style.left = '400px'
      element.style.height = '120px'
    })
    await expect.poll(() => topOf(sidebar)).toBe(0)
    await expect.poll(() => topOf(breadcrumb)).toBe(120)
    await expect.poll(() => topOf(requestBar)).toBe(180)
    await expect.poll(() => topOf(actions)).toBe(180)
    await expect.poll(() => topOf(example)).toBe(222)
    await expect.poll(() => isUncovered(requestBar)).toBe(true)

    await page.addStyleTag({ content: '.scalar-api-reference { --scalar-custom-header-height: 160px; }' })
    await expect.poll(() => topOf(breadcrumb)).toBe(160)
    await expect.poll(() => topOf(requestBar)).toBe(220)
    await expect.poll(() => topOf(actions)).toBe(220)
    await expect.poll(() => topOf(example)).toBe(262)
    await expect.poll(() => isUncovered(requestBar)).toBe(true)
    await breadcrumb.getByRole('button', { name: 'Projects', exact: true }).click()
  })

  test('keeps mobile breadcrumbs below a themed host header', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto(`${server.url}?nested-tags`)
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
    const projects = breadcrumb.getByRole('button', { name: 'Projects', exact: true })
    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.removeAttribute('data-scalar-scroll-header')
    })
    await page.addStyleTag({ content: '.scalar-api-reference { --refs-header-height: 96px; }' })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(breadcrumb)).toBe(96)
    await projects.click()
  })

  for (const { layout, width, query } of [
    { layout: 'mobile', width: 390, query: '?nested-tags' },
    { layout: 'localhost shell', width: 1280, query: '?nested-tags&shell' },
  ]) {
    for (const { scope, selector } of [
      { scope: 'content', selector: '.scalar-api-reference' },
      { scope: 'breadcrumb', selector: '.context-bar' },
    ]) {
      test(`keeps the ${layout} breadcrumb below its ${scope} reservation`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        await page.goto(`${server.url}${query}`)
        const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
        const projects = breadcrumb.getByRole('button', { name: 'Projects', exact: true })
        await page.addStyleTag({
          content: `
            #app ${selector} { --refs-header-height: 196px; }
            .t-doc__sidebar { --refs-header-height: 48px; }
          `,
        })
        await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
          const tabs = document.createElement('nav')
          tabs.style.cssText = 'position: fixed; inset: 146px 0 auto; height: 50px; z-index: 1000'
          tabs.textContent = 'Host tabs'
          element.after(tabs)
        })
        await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

        await expect.poll(() => topOf(breadcrumb)).toBe(196)
        await projects.click()
      })
    }
  }

  test('keeps the mobile menu and its Search button reachable after scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await page.goto(server.url)
    const openMenu = page.getByRole('button', { name: 'Open Menu' })
    await expect(openMenu).toBeVisible()

    await page.evaluate(() => document.documentElement.style.setProperty('--scalar-custom-header-height', '0'))
    const header = page.getByRole('banner', { name: 'Host navigation' })
    await narrowHeader(header)
    await header.evaluate((element) => {
      element.style.top = '8px'
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(openMenu)).toBeGreaterThanOrEqual(104)
    await page.keyboard.press('Tab')
    await expect(openMenu).toBeFocused()
    await openMenu.press('Enter')

    const sidebar = page.getByRole('complementary', { name: 'Sidebar for Projects API' })
    const search = sidebar.getByRole('button', { name: /Search/ })
    await search.click()
    const dialog = page.getByRole('dialog', { name: 'Search', exact: true })
    await expect(dialog.getByRole('combobox')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(search).toBeFocused()
    await page.getByRole('button', { name: 'Close Menu' }).press('Enter')
    await expect(sidebar).toBeHidden()

    await openMenu.click()
    await sidebar.getByRole('link', { name: /^Read project 4/ }).click()
    const operation = page.getByRole('region', { name: 'Read project 4', exact: true })
    await expect(operation).toBeInViewport()
    await expect.poll(() => topOf(operation)).toBeGreaterThanOrEqual(154)
  })

  test('keeps mobile operation jumps in view when the menu offset leaves a gap between host bars', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 360 })
    await page.goto(server.url)
    const openMenu = page.getByRole('button', { name: 'Open Menu' })
    await expect(openMenu).toBeVisible()

    const header = page.getByRole('banner', { name: 'Host navigation' })
    await narrowHeader(header)
    await header.evaluate((element) => {
      element.style.width = '50px'
      const lowerBar = document.createElement('nav')
      lowerBar.setAttribute('data-scalar-scroll-header', '')
      lowerBar.style.cssText = 'position: fixed; inset: 114px 0 0 190px; z-index: 1000'
      element.after(lowerBar)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(openMenu)).toBeGreaterThanOrEqual(96)
    await openMenu.click()
    const { search } = await getSidebarSearch(page)
    await selectSearchOperation(search, 'Read project 4')
    await expectHeadingVisible(page, 'Read project 4')
  })

  test('reveals the selected heading in a short mobile viewport beneath the registered menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 220 })
    await page.goto(server.url)
    const openMenu = page.getByRole('button', { name: 'Open Menu' })
    await expect(openMenu).toBeVisible()
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(openMenu)).toBeGreaterThanOrEqual(96)
    await openMenu.click()
    const { search } = await getSidebarSearch(page)
    await selectSearchOperation(search, 'Read project 4')
    await expectHeadingVisible(page, 'Read project 4')
  })

  for (const overflow of ['clip', 'hidden']) {
    test(`reveals the selected mobile heading inside an outer overflow ${overflow} wrapper`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 720 })
      await page.goto(server.url)
      const openMenu = page.getByRole('button', { name: 'Open Menu' })
      await expect(openMenu).toBeVisible()
      await scrollShortPane(page, 500)
      await page.locator('#host-scrollport').evaluate((pane, overflow) => {
        const wrapper = document.createElement('div')
        wrapper.style.cssText = `height: 220px; overflow: ${overflow};`
        pane.before(wrapper)
        wrapper.append(pane)
        pane.scrollTop = 650
      }, overflow)

      await expect.poll(() => topOf(openMenu)).toBeGreaterThanOrEqual(96)
      await openMenu.click()
      const { search } = await getSidebarSearch(page)
      await selectSearchOperation(search, 'Read project 4')
      await expectHeadingVisible(page, 'Read project 4')
    })
  }

  test('clears a registered bar that only covers the upper part of a mobile operation heading', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 720 })
    await page.goto(server.url)
    const openMenu = page.getByRole('button', { name: 'Open Menu' })
    await expect(openMenu).toBeVisible()
    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      const lowerBar = document.createElement('nav')
      lowerBar.setAttribute('data-scalar-scroll-header', '')
      lowerBar.style.cssText = 'position: fixed; inset: 231px 0 auto; height: 14px; z-index: 1000; background: #23363f'
      element.after(lowerBar)
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

    await expect.poll(() => topOf(openMenu)).toBeGreaterThanOrEqual(96)
    await openMenu.click()
    const { search } = await getSidebarSearch(page)
    await selectSearchOperation(search, 'Read project 4')
    await expectHeadingVisible(page, 'Read project 4')
  })

  test('updates the closed mobile menu when an inherited manual reservation changes', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await page.goto(server.url)
    const openMenu = page.getByRole('button', { name: 'Open Menu' })
    await expect(openMenu).toBeVisible()

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.style.top = '64px'
      element.style.height = '48px'
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(openMenu)).toBeLessThan(64)
    await page.evaluate(() => document.documentElement.style.setProperty('--scalar-custom-header-height', '64px'))

    await expect.poll(() => topOf(openMenu)).toBeGreaterThanOrEqual(112)
    await openMenu.click()
    await expect(page.getByRole('button', { name: 'Close Menu' })).toBeVisible()
  })

  test('keeps mobile Search below a registered bar that starts below the closed menu', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await page.goto(server.url)
    const openMenu = page.getByRole('button', { name: 'Open Menu' })
    await expect(openMenu).toBeVisible()

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.style.top = '64px'
      element.style.height = '48px'
    })
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect.poll(() => topOf(openMenu)).toBeLessThan(64)
    await openMenu.click()

    const { search } = await getSidebarSearch(page)
    await expect.poll(() => topOf(search)).toBeGreaterThanOrEqual(112)
    await openSearch(search)
  })

  test('keeps mobile controls below the registered header when the open menu only partly fits', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto(server.url)
    const openMenu = page.getByRole('button', { name: 'Open Menu' })
    await expect(openMenu).toBeVisible()
    await scrollShortPane(page, 170)
    await expect.poll(() => topOf(openMenu)).toBeGreaterThanOrEqual(96)
    await openMenu.click()

    const { search } = await getSidebarSearch(page)
    const closeMenu = page.getByRole('button', { name: 'Close Menu' })
    await expect.poll(() => topOf(closeMenu)).toBeGreaterThanOrEqual(96)
    await openClippedSearch(search)
  })

  for (const { obstruction, bars } of [
    { obstruction: 'outside the viewport', bars: [{ top: 182, height: 88 }] },
    {
      obstruction: 'behind another registered bar',
      bars: [
        { top: 182, height: 38 },
        { top: 248, height: 52 },
      ],
    },
  ]) {
    test(`keeps mobile Search reachable when moving it would put it ${obstruction}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 300 })
      await page.goto(server.url)
      const openMenu = page.getByRole('button', { name: 'Open Menu' })
      await expect(openMenu).toBeVisible()

      await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element, bars) => {
        document.documentElement.style.setProperty('--scalar-custom-header-height', '96px')
        for (const { top, height } of bars) {
          const lowerBar = document.createElement('nav')
          lowerBar.setAttribute('data-scalar-scroll-header', '')
          lowerBar.style.cssText = `position: fixed; inset: ${top}px 0 auto; height: ${height}px; z-index: 1000`
          element.after(lowerBar)
        }
      }, bars)
      await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))

      await openMenu.click()
      const { search } = await getSidebarSearch(page)
      await openSearch(search)
    })
  }

  test('honors a manual reservation on the mobile bar itself', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await page.goto(server.url)
    const openMenu = page.getByRole('button', { name: 'Open Menu' })
    await expect(openMenu).toBeVisible()

    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    const mobileBar = page.locator('.t-doc__header')
    await expect.poll(() => topOf(mobileBar)).toBe(96)
    await mobileBar.evaluate((element) => {
      element.style.setProperty('--scalar-custom-header-height', '150px')
    })
    await expect.poll(() => topOf(mobileBar)).toBe(150)

    await page.getByRole('banner', { name: 'Host navigation' }).evaluate((element) => {
      element.removeAttribute('data-scalar-scroll-header')
    })
    await mobileBar.evaluate((element) => {
      element.style.setProperty('--scalar-custom-header-height', '96px')
    })
    await expect.poll(() => topOf(mobileBar)).toBe(96)
    await openMenu.click()
    await expect(page.getByRole('button', { name: 'Close Menu' })).toBeVisible()
  })
})
