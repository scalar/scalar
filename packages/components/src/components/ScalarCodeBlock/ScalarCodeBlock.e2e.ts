import { expect, takeSnapshot, test } from '@test/helpers'

const stories = ['Base', 'JSON String', 'Bordered']

test.describe('ScalarCodeBlock', () => {
  // The ligature glyphs these snapshots guard cover a few hundred pixels, which the project wide
  // ratio would wave through, so hold these tests to an absolute budget instead
  test.use({ background: true, maxDiffPixels: 100 })
  stories.forEach((story) => test(story, takeSnapshot))

  test('Ligatures', async ({ page, snapshot }) => {
    // The component disables ligatures, so turn them back on to capture the glyphs it suppresses
    await page.addStyleTag({
      content: '.scalar-code-block pre { font-variant-ligatures: normal; }',
    })

    await snapshot()
  })

  test('Single Line', async ({ page, snapshot }) => {
    await snapshot()

    // The copy button floats over the end of a one-liner, so the end of the line has to clear it
    await page
      .locator('.scalar-code-block .custom-scroll')
      .evaluate((element) => element.scrollTo({ left: element.scrollWidth }))

    await snapshot('scrolled')
  })

  test('In Card', async ({ page, snapshot }) => {
    // Move the mouse over the code to reveal the copy button and its language label. Hovering the
    // locator would scroll it into view first, and the scroll position is what this test is about
    const box = await page.locator('.scalar-card-content:has(.scalar-code-block)').boundingBox()
    await page.mouse.move((box?.x ?? 0) + 20, (box?.y ?? 0) + 20)

    await snapshot()

    // The code block scrolls, not the card, so the copy button stays put in the corner
    await page
      .locator('.scalar-code-block .custom-scroll')
      .evaluate((element) => element.scrollTo({ left: element.scrollWidth }))

    await snapshot('scrolled')
  })

  test('Virtualized In Card', async ({ mountedStory, snapshot }) => {
    const scroller = mountedStory.getByRole('group', { name: 'Code sample' })
    await expect(scroller).not.toContainText('Item 120')

    await scroller.evaluate((element) => element.scrollTo({ top: element.scrollHeight }))

    await expect(scroller.locator('.hljs-string').filter({ hasText: 'Item 120' })).toHaveCount(1)
    await expect(mountedStory.getByRole('button', { name: 'Copy JSON code' })).toBeInViewport()
    await snapshot('scrolled')
  })

  test.describe('Virtualized layout', () => {
    test.use({ component: 'ScalarCodeBlock', story: 'Virtualized In Card' })

    test('aligns the code with the card and respects changes to the line height', async ({ mountedStory, page }) => {
      const scroller = mountedStory.getByRole('group', { name: 'Code sample' })
      const measureFirstLine = () =>
        scroller.evaluate((element) => {
          const row = element.querySelector<HTMLElement>('[data-code-line="0"]')!
          const text = row.querySelector('.scalar-code-fold-text')!
          return {
            inset: text.getBoundingClientRect().left - element.getBoundingClientRect().left,
            padding: Number.parseFloat(getComputedStyle(element).paddingLeft),
            height: row.getBoundingClientRect().height,
            defaultHeight: Number.parseFloat(getComputedStyle(row).fontSize) * 1.4,
          }
        })

      const { inset, padding, height, defaultHeight } = await measureFirstLine()
      expect(inset).toBe(padding)
      expect(height).toBeCloseTo(defaultHeight, 1)

      // A theme can change the spacing while the scroller is already mounted.
      await scroller.evaluate((element) => element.style.setProperty('--scalar-code-line-height', '27.5px'))
      await expect.poll(async () => (await measureFirstLine()).height).toBe(27.5)

      await scroller.focus()
      await scroller.press('Control+End')
      const finalItem = scroller.locator('.hljs-string').filter({ hasText: 'Item 120' })
      await expect(finalItem).toBeInViewport()

      await page.setViewportSize({ width: 1280, height: 960 })
      await page.evaluate(() => {
        document.documentElement.style.zoom = '2'
      })
      await scroller.press('Control+Home')
      await expect(finalItem).not.toBeInViewport()
      await scroller.press('Control+End')
      await expect(finalItem).toBeInViewport()
    })
  })

  test.describe('Log copy', () => {
    const content = 'INFO ready\nWARN Queue busy'

    test.use({
      component: 'ScalarCodeBlock',
      story: 'Bordered',
      args: { content, lang: 'log' },
      permissions: ['clipboard-read', 'clipboard-write'],
    })

    test('copies the log by keyboard and announces completion', async ({ mountedStory, page }) => {
      const copy = mountedStory.getByRole('button', { name: 'Copy Log code', exact: true })
      await expect(copy).toHaveCount(1)
      await page.keyboard.press('Tab')
      await expect(mountedStory.getByRole('group', { name: 'Code sample' })).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(copy).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(mountedStory.getByRole('alert')).toHaveText('Copied')
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(content)
    })
  })
})
