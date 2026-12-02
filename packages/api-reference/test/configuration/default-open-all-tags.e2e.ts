import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

const content = {
  openapi: '3.1.1',
  info: { title: 'Test API', version: '1.0.0' },
  paths: {
    '/planets': {
      get: { summary: 'Get all planets', tags: ['Planets'] },
    },
    '/moons': {
      get: { summary: 'Get all moons', tags: ['Moons'] },
    },
  },
}

const asyncApiContent = {
  asyncapi: '3.1.0',
  info: { title: 'Test Events', version: '1.0.0' },
  channels: {
    userEvents: {
      address: 'user-events',
      messages: { userDeleted: { payload: { type: 'object' } } },
    },
  },
  operations: {
    sendUserDeleted: { title: 'Send user deleted', action: 'send', channel: { $ref: '#/channels/userEvents' } },
  },
}

test.describe('defaultOpenAllTags', () => {
  test('opens only the first tag by default', async ({ page }) => {
    const example = await serveExample({ content })

    await page.goto(example)

    await expect(page.getByRole('heading', { name: 'Get all planets' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Get all moons' })).not.toBeVisible()
  })

  test('opens all tags when set to true', async ({ page }) => {
    const example = await serveExample({ defaultOpenAllTags: true, content })

    await page.goto(example)

    await expect(page.getByRole('heading', { name: 'Get all planets' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Get all moons' })).toBeVisible()
  })

  test('opens modern AsyncAPI sidebar channels and renders offscreen content on navigation', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    const example = await serveExample({
      defaultOpenAllTags: true,
      layout: 'modern',
      content: {
        ...asyncApiContent,
        info: {
          ...asyncApiContent.info,
          // Keep the channel beyond the lazy loader's viewport margin.
          description: 'This reference documents user events.\n\n'.repeat(100),
        },
      },
    })

    await page.goto(example)

    const sidebar = page.getByRole('complementary', { name: 'Sidebar for' })
    const operationLink = sidebar.getByRole('link', { name: 'Send user deleted' })
    const operationHeading = page.getByRole('heading', { name: 'Send user deleted', exact: true })
    await expect(operationLink).toBeVisible()
    await expect(operationHeading).toHaveCount(0)

    await operationLink.focus()
    await page.keyboard.press('Enter')

    await expect(operationHeading).toBeInViewport()
  })

  test('opens classic AsyncAPI channel accordions while leaving message details collapsed', async ({ page }) => {
    const example = await serveExample({ content: asyncApiContent, defaultOpenAllTags: true, layout: 'classic' })

    await page.goto(example)

    const channel = page.getByRole('region', { name: 'user-events', exact: true })
    await expect(channel.getByRole('button', { name: /^user-events/ })).toHaveAttribute('aria-expanded', 'true')
    await expect(channel.getByRole('button', { name: 'userDeleted', exact: true })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})
