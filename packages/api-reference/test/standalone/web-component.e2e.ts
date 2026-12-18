import { join } from 'node:path'

import { type Page, expect, test } from '@playwright/test'

const bundle = join(import.meta.dirname, '../../dist/webComponent/component.js')
const standaloneBundle = join(import.meta.dirname, '../../dist/browser/standalone.js')

// Linux WebKit reports a Mac user agent, so use the modifier the page uses for Search.
const searchShortcut = (page: Page, key = 'k'): Promise<string> =>
  page.evaluate((shortcutKey) => `${/Mac/.test(navigator.userAgent) ? 'Meta' : 'Control'}+${shortcutKey}`, key)

// Test the shipped bundle without depending on a CDN or an API server.
test('web component isolates CSS, updates configuration, and survives reconnection', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('https://component.example.test/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<style>button { background: rgb(255, 0, 0) !important; }</style><button id="host-button">Host button</button><scalar-api-reference></scalar-api-reference>',
    }),
  )
  await page.goto('https://component.example.test/')
  await page.evaluate(() => {
    Object.assign(document.querySelector('scalar-api-reference')!, {
      configuration: {
        content: { openapi: '3.1.0', info: { title: 'Shadow API', version: '1.0.0' }, paths: {} },
        showDeveloperTools: 'never',
        darkMode: false,
      },
    })
  })
  await page.addScriptTag({ path: bundle })
  const element = page.locator('scalar-api-reference')
  await expect(element.getByRole('heading', { name: 'Shadow API', exact: true })).toBeVisible()
  await expect(page.locator('#host-button')).toHaveCSS('background-color', 'rgb(255, 0, 0)')
  await expect(element.getByRole('button', { name: 'Open Search', exact: false })).not.toHaveCSS(
    'background-color',
    'rgb(255, 0, 0)',
  )
  expect(await element.evaluate((el) => el.shadowRoot !== null)).toBe(true)
  expect(await element.evaluate((el) => getComputedStyle(el).getPropertyValue('--scalar-font-size-1').trim())).toBe(
    '21px',
  )

  // Loading the same browser script twice must not attempt a duplicate registration.
  await page.addScriptTag({ path: bundle })
  await element.evaluate((el) => {
    Object.assign(el, {
      configuration: {
        content: { openapi: '3.1.0', info: { title: 'Updated API', version: '2.0.0' }, paths: {} },
        showDeveloperTools: 'never',
        darkMode: false,
      },
    })
  })
  await expect(element.getByRole('heading', { name: 'Updated API', exact: true })).toBeVisible()
  await element.evaluate(async (el) => {
    el.remove()
    await new Promise((resolve) => setTimeout(resolve, 0))
    document.body.append(el)
  })
  await expect(element.getByRole('heading', { name: 'Updated API', exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('web component and Scalar host share their saved theme across bundles and reloads', async ({ page }) => {
  await page.route('https://component.example.test/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><div id="host-reference"></div><scalar-api-reference></scalar-api-reference>',
    }),
  )
  await page.goto('https://component.example.test/')
  await page.evaluate(() => localStorage.setItem('colorMode', 'light'))

  const mountReferences = async (): Promise<void> => {
    await page.addScriptTag({ path: standaloneBundle })
    await page.evaluate(() => {
      const configuration = {
        content: { openapi: '3.1.0', info: { title: 'Theme API', version: '1.0.0' }, paths: {} },
        showDeveloperTools: 'never',
        darkMode: true,
        withDefaultFonts: false,
        telemetry: false,
      } as const
      window.Scalar.createApiReference('#host-reference', configuration)
      Object.assign(document.querySelector('scalar-api-reference')!, { configuration })
    })
    await page.addScriptTag({ path: bundle })
  }

  await mountReferences()
  const host = page.locator('#host-reference')
  const element = page.locator('scalar-api-reference')
  const useDark = { name: 'Set dark mode', exact: true }
  const useLight = { name: 'Set light mode', exact: true }
  await expect(element.getByRole('button', useDark)).toBeVisible()

  await host.getByRole('button', useDark).click()
  await expect(element.getByRole('button', useLight)).toBeVisible()
  await expect(page.locator('body')).toHaveClass(/\bdark-mode\b/)
  expect(await page.evaluate(() => localStorage.getItem('colorMode'))).toBe('dark')

  await element.getByRole('button', useLight).click()
  await expect(host.getByRole('button', useDark)).toBeVisible()
  await expect(page.locator('body')).toHaveClass(/\blight-mode\b/)
  expect(await page.evaluate(() => localStorage.getItem('colorMode'))).toBe('light')

  await page.reload()
  await mountReferences()
  await expect(host.getByRole('button', useDark)).toBeVisible()
  await expect(element.getByRole('button', useDark)).toBeVisible()
})

test('Ask AI settings follow the embedded reference color mode and its forced override', async ({ page }) => {
  const pageUrl = 'http://localhost/'
  await page.route(pageUrl, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<scalar-api-reference></scalar-api-reference>' }),
  )
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto(pageUrl)
  await page.evaluate(() => {
    Object.assign(document.querySelector('scalar-api-reference')!, {
      configuration: {
        content: { openapi: '3.1.0', info: { title: 'Ask AI API', version: '1.0.0' }, paths: {} },
        darkMode: true,
        showDeveloperTools: 'never',
        telemetry: false,
        withDefaultFonts: false,
      },
    })
  })
  await page.addScriptTag({ path: bundle })
  const element = page.locator('scalar-api-reference')
  await element.getByRole('button', { name: 'Ask AI', exact: true }).click()
  await element
    .getByRole('button', { name: 'Scalar', exact: true })
    .and(element.locator('button[type="button"]'))
    .press('Enter')

  const settings = element
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: 'Settings', exact: true }) })
  const setLight = settings.getByRole('button', { name: 'Set light mode' })
  const setDark = settings.getByRole('button', { name: 'Set dark mode' })
  await expect(setLight).toBeEnabled()
  await setLight.click()
  await expect(setDark).toBeEnabled()
  expect(await page.evaluate(() => localStorage.getItem('colorMode'))).toBe('light')

  await element.evaluate((el) => {
    const reference = el as HTMLElement & { configuration: Record<string, unknown> }
    reference.configuration = { ...reference.configuration, forceDarkModeState: 'dark' }
  })
  await expect(setLight).toBeDisabled()
  expect(await page.evaluate(() => localStorage.getItem('colorMode'))).toBe('light')

  await element.evaluate((el) => {
    const reference = el as HTMLElement & { configuration: Record<string, unknown> }
    reference.configuration = { ...reference.configuration, forceDarkModeState: undefined }
  })
  await expect(setDark).toBeEnabled()
})

test('embedded search stays styled, traps focus, dismisses, and cleans up', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('https://component.example.test/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<style>button, input, dialog { background: rgb(255, 0, 0) !important; } .opacity-0 { opacity: 0 !important; } .border { border: 9px solid red !important; } h1, h2 { font-size: 3px !important; }</style><button id="host">Host</button><scalar-api-reference id="first"></scalar-api-reference>',
    }),
  )
  await page.goto('https://component.example.test/')
  await page.evaluate(() => {
    document.documentElement.style.setProperty('overflow', 'scroll', 'important')
    for (const element of document.querySelectorAll('scalar-api-reference')) {
      Object.assign(element, {
        configuration: {
          content: { openapi: '3.1.0', info: { title: 'Search API', version: '1.0.0' }, paths: {} },
          showDeveloperTools: 'never',
          darkMode: false,
        },
      })
    }
  })
  await page.addScriptTag({ path: bundle })
  const first = page.locator('scalar-api-reference#first')
  const trigger = first.getByRole('button', { name: 'Open Search', exact: false })
  const dialog = first.getByRole('dialog')
  const input = dialog.getByRole('combobox')
  const shortcut = await searchShortcut(page)
  const host = page.getByRole('button', { name: 'Host', exact: true })
  await expect(trigger).toBeVisible()
  await host.press(shortcut)
  await expect(host).toBeFocused()
  await expect(dialog).toBeHidden()

  // Reproduce browsers that leave a clicked button unfocused.
  await trigger.evaluate((button) => {
    button.addEventListener('mousedown', (event) => event.preventDefault(), { once: true })
  })
  await trigger.click()
  await expect(dialog).toBeVisible()
  await expect(input).toBeFocused()
  await expect(input).not.toHaveCSS('background-color', 'rgb(255, 0, 0)')
  expect(await page.evaluate(() => document.body.querySelectorAll('[role="dialog"], dialog').length)).toBe(0)
  const screenshot = testInfo.outputPath('embedded-search.png')
  await page.screenshot({ path: screenshot, animations: 'disabled' })
  await testInfo.attach('Embedded search', { path: screenshot, contentType: 'image/png' })
  await input.fill('Search')
  for (let index = 0; index < 5; index++) {
    await page.keyboard.press('Tab')
    // Native dialogs can yield focus to browser chrome, but never to the page behind them.
    expect(
      await dialog.evaluate((el) => {
        const active = (el.getRootNode() as ShadowRoot).activeElement
        return active ? el.contains(active) : document.activeElement === document.body
      }),
    ).toBe(true)
  }
  await page.locator('#host').evaluate((el) => el.focus())
  await expect(page.locator('#host')).not.toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(page.locator('html')).toHaveCSS('overflow', 'scroll')
  expect(await page.locator('html').evaluate((el) => el.style.getPropertyPriority('overflow'))).toBe('important')

  await trigger.press(shortcut)
  await expect(dialog).toBeVisible()
  const inputBounds = await input.boundingBox()
  expect(inputBounds).not.toBeNull()
  await page.mouse.move(inputBounds!.x + 10, inputBounds!.y + 10)
  await page.mouse.down()
  await page.mouse.move(4, 4)
  await page.mouse.up()
  await expect(dialog).toBeVisible()
  await page.mouse.click(4, 4)
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()

  await trigger.click()
  await expect(dialog).toBeVisible()
  await first.evaluate((el) => el.remove())
  await expect(page.locator('html')).toHaveCSS('overflow', 'scroll')
  expect(await page.locator('html').evaluate((el) => el.style.getPropertyPriority('overflow'))).toBe('important')
  await page.locator('#host').focus()
  await expect(page.locator('#host')).toBeFocused()
  expect(errors).toEqual([])
})

test('mobile embed uses one Search dialog from the sidebar and Test Request', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.route('https://component.example.test/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><scalar-api-reference></scalar-api-reference>',
    }),
  )
  await page.goto('https://component.example.test/')
  await page.evaluate(() => {
    Object.assign(document.querySelector('scalar-api-reference')!, {
      configuration: {
        content: {
          openapi: '3.1.0',
          info: { title: 'Mobile Search API', version: '1.0.0' },
          paths: { '/ping': { get: { summary: 'Ping', responses: { '200': { description: 'OK' } } } } },
        },
        searchHotKey: 'f',
        showDeveloperTools: 'never',
      },
    })
  })
  await page.addScriptTag({ path: bundle })
  const element = page.locator('scalar-api-reference')
  const shortcut = await searchShortcut(page, 'f')
  const search = element.getByRole('dialog', { name: 'Search', exact: true })
  const openDialogs = element.locator('dialog[open]')

  await element.getByRole('button', { name: 'Open Menu', exact: true }).click()
  const searchButton = element.getByRole('button', { name: 'Open Search', exact: false })
  await searchButton.press(await searchShortcut(page))
  await expect(openDialogs).toHaveCount(0)
  await searchButton.press(shortcut)
  await expect(search.getByRole('combobox')).toBeFocused()
  await expect(openDialogs).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(openDialogs).toHaveCount(0)
  await expect(searchButton).toBeFocused()
  await element.getByRole('button', { name: 'Close Menu', exact: true }).click()

  const trigger = element.getByRole('button', { name: 'Test Request (get /ping)', exact: true }).first()
  await trigger.press('Enter')
  const client = element.getByRole('dialog', { name: 'API Client', exact: true })
  const close = client.getByRole('button', { name: 'Close Client', exact: true })
  await expect(close).toBeInViewport()
  await expect(close).toBeFocused()
  await page.keyboard.press(shortcut)
  await expect(search.getByRole('combobox')).toBeFocused()
  await expect(openDialogs).toHaveCount(2)
  await page.keyboard.press('Escape')
  await expect(openDialogs).toHaveCount(1)
  await expect(close).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(openDialogs).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('tooltips stay inside embedded dialogs and disappear when the embed unmounts', async ({ page }, testInfo) => {
  // The SDK tool opens a side panel on wide screens.
  await page.setViewportSize({ width: 900, height: 720 })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('https://component.example.test/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<style>[role="tooltip"] { color: rgb(255, 0, 0) !important; }</style><scalar-api-reference></scalar-api-reference>',
    }),
  )
  await page.goto('https://component.example.test/')
  await page.evaluate(() =>
    Object.assign(document.querySelector('scalar-api-reference')!, {
      configuration: {
        content: { openapi: '3.1.0', info: { title: 'Tooltip API', version: '1.0.0' }, paths: {} },
        showDeveloperTools: 'always',
        darkMode: false,
      },
    }),
  )
  await page.addScriptTag({ path: bundle })
  const element = page.locator('scalar-api-reference')
  await element.getByRole('button', { name: 'Generate SDK', exact: true }).click()
  const dialog = element.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveAccessibleName('Everything your API needs, from one OpenAPI document')
  await dialog.getByRole('link', { name: 'Message Marc on X', exact: false }).hover()
  const tooltip = dialog.getByRole('tooltip')
  await expect(tooltip).toHaveText('or just DM me on X!')
  await expect(tooltip).toBeVisible()
  await expect(tooltip).not.toHaveCSS('color', 'rgb(255, 0, 0)')
  const screenshot = testInfo.outputPath('embedded-tooltip.png')
  await page.screenshot({ path: screenshot, animations: 'disabled' })
  await testInfo.attach('Embedded tooltip', { path: screenshot, contentType: 'image/png' })
  expect(await page.evaluate(() => document.querySelector('[role="tooltip"]'))).toBeNull()
  await element.evaluate((el) => el.remove())
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('embedded request client keeps focus, styles, and lifecycle inside its shadow root', async ({
  page,
}, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('https://component.example.test/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<style>button, input, dialog { background: rgb(255, 0, 0) !important; }</style><button id="host">Host button</button><scalar-api-reference></scalar-api-reference>',
    }),
  )
  await page.goto('https://component.example.test/')
  await page.evaluate(() => {
    document.documentElement.style.setProperty('overflow', 'scroll', 'important')
    document.body.style.overflow = 'auto'
    Object.assign(document.querySelector('scalar-api-reference')!, {
      configuration: {
        content: {
          openapi: '3.1.0',
          info: { title: 'Request API', version: '1.0.0' },
          paths: {
            '/ping': {
              post: {
                summary: 'Ping',
                requestBody: {
                  content: { 'application/json': { schema: { type: 'string' }, example: 'ping' } },
                },
                responses: { '200': { description: 'OK' } },
              },
            },
          },
        },
        darkMode: false,
        showDeveloperTools: 'never',
      },
    })
  })
  await page.addScriptTag({ path: bundle })
  const element = page.locator('scalar-api-reference')
  const trigger = element.getByRole('button', { name: 'Test Request (post /ping)', exact: true }).first()
  // Reproduce browsers that leave a clicked button unfocused.
  await trigger.evaluate((button) => {
    button.addEventListener('mousedown', (event) => event.preventDefault(), { once: true })
  })
  await trigger.click()
  const dialog = element.getByRole('dialog', { name: 'API Client', exact: true })
  await expect(dialog).toBeVisible()
  const close = dialog.getByRole('button', { name: 'Close Client', exact: true })
  await expect(close).toBeFocused()
  await expect(close).not.toHaveCSS('background-color', 'rgb(255, 0, 0)')
  expect(await page.evaluate(() => document.querySelector('[role="dialog"], dialog'))).toBeNull()
  await page.locator('#host').evaluate((el) => el.focus())
  await expect(page.locator('#host')).not.toBeFocused()
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')
  const editor = dialog.locator('.cm-editor').filter({ has: page.locator('[contenteditable="true"]') })
  const editorContent = editor.locator('.cm-content')
  await editorContent.click()
  await expect(editorContent).toBeFocused()
  await expect(editor).toHaveCSS('outline-style', 'none')
  await expect(editorContent).toHaveCSS('padding-top', '8px')
  const screenshot = testInfo.outputPath('embedded-request-client.png')
  await page.screenshot({ path: screenshot, animations: 'disabled' })
  await testInfo.attach('Embedded Test Request dialog', { path: screenshot, contentType: 'image/png' })
  await close.focus()
  await page.keyboard.press(await searchShortcut(page))
  const search = element.getByRole('dialog', { name: 'Search', exact: true })
  await expect(search.getByRole('combobox')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(search).not.toBeVisible()
  await expect(dialog).toBeVisible()
  await expect(close).toBeFocused()
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(page.locator('html')).toHaveCSS('overflow', 'scroll')
  expect(await page.locator('html').evaluate((el) => el.style.getPropertyPriority('overflow'))).toBe('important')
  await expect(page.locator('body')).toHaveCSS('overflow', 'auto')
  await trigger.press('Enter')
  await expect(dialog).toBeVisible()
  await expect(close).toBeFocused()
  await close.click()
  await expect(dialog).not.toBeVisible()
  await trigger.click()
  await expect(dialog).toBeVisible()
  await element.evaluate((el) => el.remove())
  await expect(page.locator('html')).toHaveCSS('overflow', 'scroll')
  expect(await page.locator('html').evaluate((el) => el.style.getPropertyPriority('overflow'))).toBe('important')
  await expect(page.locator('body')).toHaveCSS('overflow', 'auto')
  await page.locator('#host').focus()
  await expect(page.locator('#host')).toBeFocused()
  expect(errors).toEqual([])
})

test('embedded toasts stay styled without injecting host styles', async ({ page }, testInfo) => {
  await page.route('https://component.example.test/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<style>[data-sonner-toast], button { background: rgb(255, 0, 0) !important; }</style><button id="host-button">Host button</button><scalar-api-reference id="first"></scalar-api-reference>',
    }),
  )
  await page.goto('https://component.example.test/')
  await page.evaluate(() => {
    // Exercise the real error notification without depending on browser clipboard permissions.
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    Object.assign(document.getElementById('first')!, {
      configuration: {
        content: {
          openapi: '3.1.0',
          info: { title: 'Toast API', version: '1.0.0' },
          paths: {
            '/ping/{id}': {
              get: {
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: { '200': { description: 'OK' } },
              },
            },
          },
        },
        showDeveloperTools: 'never',
        darkMode: false,
      },
    })
  })
  await page.addScriptTag({ path: bundle })
  const first = page.locator('scalar-api-reference#first')
  await first.getByRole('button', { name: 'Copy as Markdown', exact: true }).click()
  const alert = first.getByRole('listitem').filter({ hasText: 'Failed to copy Markdown' })
  await expect(alert).toBeVisible()
  await expect(alert).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(page.locator('#host-button')).toHaveCSS('background-color', 'rgb(255, 0, 0)')
  await expect(page.locator('head style[data-scalar-toasts]')).toHaveCount(0)
  await alert.hover()
  await page.screenshot({ path: testInfo.outputPath('embedded-toast.png') })
  await page.locator('#host-button').hover()
  await expect(alert).toHaveCount(0)
  await first.getByRole('button', { name: 'Test Request (get /ping/{id})', exact: true }).click()
  const client = first.getByRole('dialog', { name: 'API Client', exact: true })
  await client.getByRole('button', { name: 'Send get request to /ping/{id}', exact: true }).click()
  const clientToast = client.getByRole('listitem').filter({ hasText: 'Path parameters must have values.' })
  await expect(clientToast).toBeVisible()
  await expect(clientToast).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await client.getByRole('button', { name: 'Close Client', exact: true }).click()
  await expect(client).toBeHidden()
  await first.getByRole('button', { name: 'Copy as Markdown', exact: true }).click()
  await expect(alert).toBeVisible()
  await first.evaluate((el) => el.remove())
  await expect(page.getByText('Failed to copy Markdown', { exact: true })).toHaveCount(0)
})
