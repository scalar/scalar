import { expect, test } from '@playwright/test'
import galaxy from '@scalar/galaxy/latest.json' with { type: 'json' }
import type { HtmlRenderingConfiguration } from '@scalar/types/api-reference'
import { serveExample } from '@test/utils/serve-example'

test.describe('hiddenClients', () => {
  test('default value shows all clients', async ({ page }) => {
    const example = await serveExample({
      // Use a local copy because the registry contains `x-codeSamples` property
      // which modifies the request to use custom `csharp` / `typescript` snippets.
      content: galaxy,
    })

    await page.goto(example)

    await expect(page.getByText('Client Libraries')).toBeVisible()

    await expect(page.getByRole('tab', { name: 'Shell', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Ruby', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Node.js', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'PHP', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Python', exact: true })).toBeVisible()

    await expect(page.getByRole('tabpanel', { name: 'Shell', exact: true })).toBeVisible()
    await expect(page.getByRole('tabpanel', { name: 'Ruby', exact: true })).not.toBeVisible()

    await expect(page.getByLabel('Create a user').getByTestId('client-picker')).toHaveText('Shell Curl')

    await page.getByRole('tab', { name: 'Ruby', exact: true }).click()

    await expect(page.getByRole('tabpanel', { name: 'Ruby', exact: true })).toBeVisible()
    await expect(page.getByRole('tabpanel', { name: 'Shell', exact: true })).not.toBeVisible()

    await expect(page.getByLabel('Create a user').getByTestId('client-picker')).toHaveText('Ruby net::http')
  })

  test('empty array shows all clients', async ({ page }) => {
    const example = await serveExample({ hiddenClients: [] })

    await page.goto(example)

    await expect(page.getByText('Client Libraries')).toBeVisible()

    // Should show all major client categories
    await expect(page.getByRole('tab', { name: 'Shell', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Ruby', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Node.js', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'PHP', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Python', exact: true })).toBeVisible()
  })

  test('hides specific clients across all categories', async ({ page }) => {
    const example = await serveExample({ hiddenClients: ['fetch', 'axios'] })

    await page.goto(example)

    await expect(page.getByText('Client Libraries')).toBeVisible()

    // Should still show the client categories
    await expect(page.getByRole('tab', { name: 'Shell', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Ruby', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Node.js', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'PHP', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Python', exact: true })).toBeVisible()

    // Shows all clients but not axios and fetch
    await page.getByLabel('Create a user').getByTestId('client-picker').click()

    // Visible
    await expect(page.getByRole('listbox').getByRole('option', { name: 'Curl', exact: true })).toHaveCount(1)
    await expect(page.getByRole('listbox').getByRole('option', { name: 'undici', exact: true })).toHaveCount(1)
    await expect(page.getByRole('listbox').getByRole('option', { name: 'ofetch', exact: true })).toHaveCount(2)
    await expect(page.getByRole('listbox').getByRole('option', { name: 'XHR', exact: true })).toHaveCount(1)

    // Not visible
    await expect(page.getByRole('listbox').getByRole('option', { name: 'Fetch', exact: true })).toHaveCount(0)
    await expect(page.getByRole('listbox').getByRole('option', { name: 'Axios', exact: true })).toHaveCount(0)
  })

  test('hides entire categories when set to true', async ({ page }) => {
    const example = await serveExample({
      hiddenClients: {
        python: true,
      },
    })

    await page.goto(example)

    await expect(page.getByText('Client Libraries')).toBeVisible()

    // Other categories should still be visible
    await expect(page.getByRole('tab', { name: 'Shell', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Ruby', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Node.js', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'PHP', exact: true })).toBeVisible()

    // Python should be hidden
    await expect(page.getByRole('tab', { name: 'Python', exact: true })).not.toBeVisible()
  })

  test('hides specific clients within categories', async ({ page }) => {
    const example = await serveExample({
      hiddenClients: {
        node: ['fetch', 'axios'],
        js: ['jquery'],
      },
    })

    await page.goto(example)

    await expect(page.getByText('Client Libraries')).toBeVisible()

    await page.getByLabel('Create a user').getByTestId('client-picker').click()

    // Should have all clients but jQuery and fetch and axios
    await expect(page.getByRole('option', { name: 'ofetch', exact: true })).toHaveCount(2)
    await expect(page.getByRole('option', { name: 'XHR', exact: true })).toHaveCount(1)

    // Not visible
    await expect(page.getByRole('option', { name: 'fetch', exact: true })).toHaveCount(0)
    await expect(page.getByRole('option', { name: 'axios', exact: true })).toHaveCount(0)
    await expect(page.getByRole('option', { name: 'jQuery', exact: true })).toHaveCount(0)
  })

  test('handles mixed boolean and array values', async ({ page }) => {
    const example = await serveExample({
      content: galaxy,
      hiddenClients: {
        python: true,
        csharp: ['restsharp'],
      },
    })

    await page.goto(example)

    await expect(page.getByText('Client Libraries')).toBeVisible()

    // Tabs
    await expect(page.getByRole('tab', { name: 'Shell', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Ruby', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Node.js', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'PHP', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Python', exact: true })).not.toBeVisible()

    // Open dropdown
    await page.getByLabel('Create a user').getByTestId('client-picker').click()

    // XHR should be visible
    await expect(page.getByRole('listbox').getByRole('option', { name: 'XHR', exact: true })).toHaveCount(1)

    const listbox = page.getByRole('listbox')
    for (const language of ['C#', 'F#', 'Angular']) {
      const group = listbox.getByRole('group', { name: language, exact: true })
      await expect(group.getByRole('option', { name: 'HttpClient', exact: true })).toBeVisible()
    }
    await expect(listbox.getByRole('option', { name: 'RestSharp', exact: true })).toHaveCount(0)
  })

  test('hides all clients when set to true', async ({ page }) => {
    const example = await serveExample({ hiddenClients: true })

    await page.goto(example)

    // Client Libraries section should not be visible at all
    await expect(page.getByText('Client Libraries')).not.toBeVisible()
  })

  test('handles non-existent names gracefully', async ({ page }) => {
    const example = await serveExample({
      // Intentionally invalid target and client names to verify they are ignored at runtime.
      // Cast past the typed config, which only allows real ids.
      hiddenClients: {
        nonexistent: true,
        alsoNonexistent: ['fetch'],
        js: ['does-not-exist'],
      } as unknown as HtmlRenderingConfiguration['hiddenClients'],
    })

    await page.goto(example)

    await expect(page.getByText('Client Libraries')).toBeVisible()

    // Should still show all client categories since non-existent categories don't affect anything
    await expect(page.getByRole('tab', { name: 'Shell', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Ruby', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Node.js', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'PHP', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Python', exact: true })).toBeVisible()
  })
})
