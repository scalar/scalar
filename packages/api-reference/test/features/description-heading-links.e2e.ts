import { type Locator, expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const spacer = Array.from({ length: 30 }, () => 'Setup instructions.').join('\n\n')
/**
 * The spacer after the heading leaves the page room to scroll the heading up to the request bar.
 * Without it the page would end just below the heading in the last operation, so no jump could
 * take that heading under the bar, and the check that it lands clear of the bar would pass
 * whatever its scroll margin is.
 */
const description = (label: string): string =>
  `[${label}](#getting-ready)\n\n${spacer}\n\n## Getting Ready\n\nSetup details.\n\n${spacer}`

/**
 * Whether a pointer reaches the element itself from its top edge to its bottom edge. A jump can
 * scroll its heading into the viewport and still leave it behind the request bar, which stays at
 * the top of a modern operation.
 */
const isUncovered = (locator: Locator): Promise<boolean> =>
  locator.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    const x = left + width / 2

    return [top + 1, top + height / 2, top + height - 1].every((y) =>
      element.contains(element.ownerDocument.elementFromPoint(x, y)),
    )
  })

const configurations = [
  { layout: 'modern', pathRouting: undefined },
  { layout: 'classic', pathRouting: undefined },
  { layout: 'modern', pathRouting: { basePath: '/docs' } },
] as const

for (const { layout, pathRouting } of configurations) {
  const routing = pathRouting ? 'path' : 'hash'
  test(`jumps to the heading in each ${layout} operation description with ${routing} routing`, async ({ page }) => {
    const example = await serveExample({
      layout,
      pathRouting,
      content: {
        openapi: '3.1.2',
        info: { title: 'Widgets API', version: '1.0.0' },
        paths: {
          '/first': {
            get: { description: description('Jump to first setup'), responses: { '204': { description: 'OK' } } },
          },
          '/second': {
            get: { description: description('Jump to second setup'), responses: { '204': { description: 'OK' } } },
          },
        },
      },
    })

    for (const name of ['first', 'second']) {
      const operationRoute = `tag/default/GET/${name}`
      const url = pathRouting
        ? `${example}${pathRouting.basePath}/${operationRoute}`
        : `${example}/?operation=${name}#${operationRoute}`
      await page.goto(url)
      const jump = page.getByRole('link', { name: `Jump to ${name} setup`, exact: true })
      const operation = page.locator('[data-scalar-operation]').filter({ has: jump })
      const target = operation.getByRole('heading', { name: 'Getting Ready', exact: true })

      await jump.scrollIntoViewIfNeeded()
      await expect(target).not.toBeInViewport()
      await jump.focus()
      await jump.press('Enter')
      await expect(target).toBeInViewport()

      if (layout === 'modern') {
        // The jump scrolls far enough for the request bar to be stuck at the top of the
        // operation. The heading lands below the bar, not behind it.
        await expect(operation.locator('.operation-request-bar')).toBeInViewport()
        await expect.poll(() => isUncovered(target)).toBe(true)
      }
    }
  })
}

test('jumps to a repeated heading from a mixed-case fragment without punctuation', async ({ page }) => {
  const example = await serveExample({
    content: {
      openapi: '3.1.2',
      info: { title: 'Widgets API', version: '1.0.0' },
      paths: {
        '/widgets': {
          get: {
            description: [
              '[Jump to second install](#Step-1-Install-1)',
              '## Step 1: Install',
              spacer,
              '## Step 1: Install',
              'Reinstall instructions.',
              // Room to scroll the heading up to the request bar (see `description`)
              spacer,
            ].join('\n\n'),
            responses: { '204': { description: 'OK' } },
          },
        },
      },
    },
  })
  await page.goto(`${example}#tag/default/GET/widgets`)

  const jump = page.getByRole('link', { name: 'Jump to second install', exact: true })
  const secondHeading = page.getByRole('heading', { name: 'Step 1: Install', exact: true }).nth(1)
  await jump.scrollIntoViewIfNeeded()
  await expect(secondHeading).not.toBeInViewport()
  await jump.press('Enter')
  await expect(secondHeading).toBeInViewport()

  // The request bar is stuck at the top of the operation by now, and the heading is clear of it
  await expect(page.locator('.operation-request-bar')).toBeInViewport()
  await expect.poll(() => isUncovered(secondHeading)).toBe(true)
})
