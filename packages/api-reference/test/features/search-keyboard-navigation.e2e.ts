import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const searchDocument = {
  openapi: '3.2.0',
  info: { title: 'Search example', version: '1.0.0' },
  paths: {
    '/widgets': {
      get: {
        summary: 'List widgets',
        responses: { '200': { description: 'OK' } },
      },
    },
    '/gadgets': {
      post: {
        summary: 'Create gadgets',
        responses: { '201': { description: 'Created' } },
      },
    },
  },
}

test('recovers keyboard navigation after a search with no results', async ({ page }) => {
  const example = await serveExample({ content: searchDocument })

  await page.goto(example)
  await page.getByRole('button', { name: /open search/i }).click()

  const dialog = page.getByRole('dialog', { name: 'Search' })
  const input = dialog.getByRole('combobox', { name: 'Enter search query' })
  const listbox = dialog.getByRole('listbox', { name: 'Reference Search Results' })

  await input.fill('zzzzzzzz')
  await expect(listbox.getByRole('alert')).toHaveText('No results found')
  await input.press('ArrowDown')
  await input.press('ArrowDown')
  await expect(listbox.getByRole('option')).toHaveCount(0)
  await expect(input).not.toHaveAttribute('aria-activedescendant')

  await input.fill('List widgets')
  const result = listbox.getByRole('option', { name: /List widgets/i })
  await expect(result).toHaveAttribute('aria-selected', 'false')

  await input.press('ArrowDown')
  await expect(result).toHaveAttribute('aria-selected', 'true')
  await expect(input).toHaveAttribute('aria-activedescendant', (await result.getAttribute('id')) ?? '')
  await expect(input).toBeFocused()

  await input.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(new URL('#GET/widgets', example).href)
  await expect(page.getByRole('heading', { name: 'List widgets', exact: true })).toBeInViewport()
})

test('clears the keyboard selection when a query returns different results', async ({ page }) => {
  const example = await serveExample({ content: searchDocument })

  await page.goto(example)
  await page.getByRole('button', { name: /open search/i }).click()

  const dialog = page.getByRole('dialog', { name: 'Search' })
  const input = dialog.getByRole('combobox', { name: 'Enter search query' })
  const listbox = dialog.getByRole('listbox', { name: 'Reference Search Results' })

  await input.fill('List widgets')
  const widgets = listbox.getByRole('option', { name: /List widgets/i })
  await expect(widgets).toBeVisible()
  await input.press('ArrowDown')
  await expect(widgets).toHaveAttribute('aria-selected', 'true')

  await input.fill('Create gadgets')
  const gadgets = listbox.getByRole('option', { name: /Create gadgets/i })
  await expect(gadgets).toHaveAttribute('aria-selected', 'false')
  await expect(input).not.toHaveAttribute('aria-activedescendant')

  await input.press('Enter')
  await expect(dialog).toBeVisible()

  await input.press('ArrowDown')
  await expect(gadgets).toHaveAttribute('aria-selected', 'true')
  await input.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(new URL('#POST/gadgets', example).href)
})
