import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const spacer = Array.from({ length: 30 }, () => 'Setup instructions.').join('\n\n')
const description = (label: string): string =>
  `[${label}](#getting-ready)\n\n${spacer}\n\n## Getting Ready\n\nSetup details.`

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
    }
  })
}
