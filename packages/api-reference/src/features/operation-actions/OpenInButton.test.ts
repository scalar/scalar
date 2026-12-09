import { ScalarDropdown } from '@scalar/components/dropdown'
import { enableConsoleError, enableConsoleWarn } from '@scalar/helpers/testing/console-spies'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import {
  OpenAPIDocumentSchema,
  type OpenApiDocument,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { renderToString } from '@vue/server-renderer'
import { type VueWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type App, createApp, createSSRApp, defineComponent, h } from 'vue'

import { provideLocalization } from '@/features/localization'

import { getMcpInstallLinks } from './mcp-install'
import OpenInButton from './OpenInButton.vue'

enableAutoUnmount(afterEach)

type Props = InstanceType<typeof OpenInButton>['$props']

/** A document that anyone can fetch, wherever the page showing it is served from. */
const PUBLIC_SOURCE = 'https://cdn.scalar.com/galaxy/openapi.json'

const MCP = { name: 'Galaxy MCP', url: 'https://mcp.scalar.com/galaxy' }

/** The prompt of a host that publishes a page of its own for the operation, such as Scalar Docs */
const HOST_PROMPT = 'Read from https://docs.scalar.com/galaxy/planets/get/index.md so I can ask questions about it.'

const createDocument = (sourceUrl?: string, title = 'Scalar Galaxy'): OpenApiDocument =>
  coerceValue(OpenAPIDocumentSchema, {
    openapi: '3.1.1',
    info: { title, version: '1.0.0' },
    paths: {},
    ...(sourceUrl ? { 'x-scalar-original-source-url': sourceUrl } : {}),
  })

/** The props of `GET /planets/{planetId}` in a document without a source */
const operation = { document: createDocument(), method: 'get', path: '/planets/{planetId}' } satisfies Props

/**
 * Mounts the button on the page, the way the reference does. The menu is teleported to the body,
 * and it only finds its trigger when that trigger is part of the page.
 */
const mountButton = async (props: Partial<Props> = {}): Promise<VueWrapper> => {
  const wrapper = mount(OpenInButton, { props: { ...operation, ...props }, attachTo: document.body })
  await flushPromises()

  return wrapper
}

const getTrigger = (): HTMLButtonElement | null => document.body.querySelector<HTMLButtonElement>('button')

/**
 * jsdom has no accessibility tree, so the name of an element is read the way a screen reader gets
 * it: its `aria-label`, or else its text without the parts hidden from assistive technology.
 */
const getAccessibleName = (element: Element): string => {
  const label = element.getAttribute('aria-label')
  if (label) {
    return label
  }

  const copy = element.cloneNode(true) as Element
  copy.querySelectorAll('[aria-hidden="true"]').forEach((part) => part.remove())

  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/** The name of a group: its `aria-label`, or the text of the element `aria-labelledby` points at */
const getGroupName = (group: Element): string => {
  const labelledBy = group.getAttribute('aria-labelledby')
  const heading = labelledBy ? document.getElementById(labelledBy) : null

  return heading ? (heading.textContent ?? '').trim() : (group.getAttribute('aria-label') ?? '')
}

/** Clicks the button the way a pointer does, which presses it before the click arrives */
const openMenu = async (): Promise<void> => {
  getTrigger()?.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
  await flushPromises()
  getTrigger()?.click()
  await flushPromises()
}

const getMenu = (): HTMLElement | null => document.body.querySelector<HTMLElement>('[role="menu"]')

/**
 * Presses a key on an element, focused first as it is for a key from the keyboard, and returns the
 * event so a test can tell whether it was handled
 */
const pressKey = async (target: Element | null, key: string): Promise<KeyboardEvent> => {
  if (target instanceof HTMLElement && document.activeElement !== target) {
    target.focus()
    await flushPromises()
  }
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  target?.dispatchEvent(event)
  await flushPromises()

  return event
}

/** The link the menu marks as active, which is the one Enter follows */
const getActiveLink = (): HTMLAnchorElement | undefined =>
  getMenuLinks().find((link) => link.id === getMenu()?.getAttribute('aria-activedescendant'))

/**
 * Serves the page of the test from another address for as long as the test runs: a `<base>` moves
 * the base URL of the page, which is what a relative source is resolved against.
 */
const setBaseUrl = (href: string): void => {
  const base = document.createElement('base')
  base.href = href
  document.head.append(base)
}

/** The links of the open menu, in the order they are listed */
const getMenuLinks = (): HTMLAnchorElement[] =>
  Array.from(document.body.querySelectorAll<HTMLAnchorElement>('[role="menu"] a[role="menuitem"]'))

const getMenuGroups = (): Element[] => Array.from(document.body.querySelectorAll('[role="menu"] [role="group"]'))

/** Reads the prompt back out of a link, from the query parameter its app takes it in */
const readPrompt = (link: HTMLAnchorElement): string | null => {
  const url = new URL(link.href)

  return url.searchParams.get('prompt') ?? url.searchParams.get('q') ?? url.searchParams.get('text')
}

describe('OpenInButton', () => {
  beforeEach(() => {
    // The button is expected to work without a single warning from Vue
    enableConsoleWarn()
    enableConsoleError()
  })

  afterEach(() => {
    document.head.querySelector('base')?.remove()
  })

  describe('visibility', () => {
    it('renders nothing for a document without a source URL and no MCP server', async () => {
      const wrapper = await mountButton()

      expect(getTrigger()).toBeNull()
      expect(wrapper.element.nodeType).toBe(Node.COMMENT_NODE)
    })

    it('renders nothing without a document', async () => {
      await mountButton({ document: undefined })

      expect(getTrigger()).toBeNull()
    })

    it.each([
      'http://localhost:3000/openapi.json',
      'http://127.0.0.1:8080/openapi.json',
      // The page of the test is served from localhost, so a relative source is local too
      '/openapi.json',
      'openapi.yaml',
      'file:///Users/marc/openapi.json',
    ])('renders nothing for the source %s, which no app could fetch', async (sourceUrl) => {
      await mountButton({ document: createDocument(sourceUrl) })

      expect(getTrigger()).toBeNull()
    })

    it.each([
      'http://192.168.1.20/openapi.json',
      'http://10.0.0.5:8080/openapi.json',
      'http://printer.local/openapi.json',
      'http://intranet/openapi.json',
    ])('renders nothing for the source %s, which is on a private network', async (sourceUrl) => {
      await mountButton({ document: createDocument(sourceUrl) })

      expect(getTrigger()).toBeNull()
    })

    it('renders nothing for a public source whose query carries a secret', async () => {
      await mountButton({ document: createDocument(`${PUBLIC_SOURCE}?api_key=secret`) })

      expect(getTrigger()).toBeNull()
    })

    it('renders the button for a relative source on a public page, and points the apps at its address', async () => {
      setBaseUrl('https://docs.scalar.com/reference/')
      await mountButton({ document: createDocument('../openapi.json') })
      await openMenu()

      expect(readPrompt(getMenuLinks()[0]!)).toContain('https://docs.scalar.com/openapi.json')
    })

    it('renders the button for a document with a public source, even on a local page', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })

      expect(getTrigger()).not.toBeNull()
    })

    it('renders the button for the prompt of a host, for a document without a source', async () => {
      await mountButton({ prompt: HOST_PROMPT })

      expect(getAccessibleName(getTrigger()!)).toBe('Open in')
    })

    it('renders the button when only an MCP server is configured', async () => {
      await mountButton({ mcp: MCP })

      expect(getTrigger()).not.toBeNull()
    })

    it('renders nothing when the only thing to offer is an MCP server that is disabled', async () => {
      await mountButton({ mcp: { ...MCP, disabled: true } })

      expect(getTrigger()).toBeNull()
    })

    it('renders nothing for an MCP configuration without a URL', async () => {
      await mountButton({ mcp: { name: 'Galaxy MCP' } })

      expect(getTrigger()).toBeNull()
    })

    it('appears and goes with the source of the document', async () => {
      const wrapper = await mountButton()
      expect(getTrigger()).toBeNull()

      await wrapper.setProps({ document: createDocument(PUBLIC_SOURCE) })
      expect(getTrigger()).not.toBeNull()

      await wrapper.setProps({ document: createDocument('http://localhost:3000/openapi.json') })
      expect(getTrigger()).toBeNull()
    })

    it.each<[string, Partial<Props>, Partial<Props>]>([
      [
        'its source moves to localhost',
        { document: createDocument(PUBLIC_SOURCE) },
        { document: createDocument('http://localhost:3000/openapi.json') },
      ],
      [
        'its MCP server is switched off',
        { document: createDocument('http://localhost:3000/openapi.json'), mcp: MCP },
        { mcp: { ...MCP, disabled: true } },
      ],
    ])('comes back closed and without a dropdown when %s while its menu is open', async (_name, shown, hidden) => {
      const wrapper = await mountButton(shown)
      await openMenu()
      expect(getMenu()).not.toBeNull()

      await wrapper.setProps(hidden)
      expect(getTrigger()).toBeNull()
      expect(getMenu()).toBeNull()

      // The button comes back as it was before anyone used it: closed, and without a dropdown
      await wrapper.setProps(shown)
      await flushPromises()
      expect(getMenu()).toBeNull()
      expect(getTrigger()?.getAttribute('aria-expanded')).toBe('false')
      expect(wrapper.findComponent(ScalarDropdown).exists()).toBe(false)

      await openMenu()
      expect(getMenu()).not.toBeNull()
      expect(document.activeElement).toBe(getMenu())
    })
  })

  describe('trigger', () => {
    it('is a button named "Open in" that says it opens a menu', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      const trigger = getTrigger()

      expect(trigger?.type).toBe('button')
      expect(getAccessibleName(trigger!)).toBe('Open in')
      expect(trigger?.getAttribute('aria-haspopup')).toBe('menu')
      expect(trigger?.getAttribute('aria-expanded')).toBe('false')
    })

    it('keeps the marks of the apps out of its name', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      const marks = Array.from(getTrigger()?.querySelectorAll('svg') ?? [])

      // Three marks and the caret, none of which a screen reader should read out
      expect(marks).toHaveLength(4)
      expect(marks.every((mark) => mark.closest('[aria-hidden="true"]') !== null)).toBe(true)
      expect(getTrigger()?.querySelector('title')).toBeNull()
    })

    it('reports the menu as expanded once it is open, and as collapsed again after Escape', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      const trigger = getTrigger()

      expect(document.body.querySelector('[role="menu"]')).toBeNull()

      await openMenu()

      const menu = document.body.querySelector<HTMLElement>('[role="menu"]')
      expect(trigger?.getAttribute('aria-expanded')).toBe('true')
      expect(menu).not.toBeNull()
      expect(trigger?.getAttribute('aria-controls')).toBe(menu?.id)
      // The menu takes its name from the button that opened it
      expect(menu?.getAttribute('aria-labelledby')).toBe(trigger?.id)

      menu?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await flushPromises()

      expect(trigger?.getAttribute('aria-expanded')).toBe('false')
      expect(document.body.querySelector('[role="menu"]')).toBeNull()
      expect(document.activeElement).toBe(trigger)
    })
  })

  describe('opening', () => {
    it('opens on the first click and closes on the second', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })

      await openMenu()
      expect(getMenu()).not.toBeNull()
      expect(document.activeElement).toBe(getMenu())

      getTrigger()?.click()
      await flushPromises()
      expect(getMenu()).toBeNull()
      expect(getTrigger()?.getAttribute('aria-expanded')).toBe('false')
    })

    it.each([
      ['Enter', 'Enter'],
      ['Space', ' '],
      ['the down arrow', 'ArrowDown'],
    ])('opens on %s with the first link active, and moves the focus into the menu', async (_name, key) => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })

      const event = await pressKey(getTrigger(), key)

      expect(getMenu()).not.toBeNull()
      expect(getTrigger()?.getAttribute('aria-expanded')).toBe('true')
      expect(document.activeElement).toBe(getMenu())
      expect(getAccessibleName(getActiveLink()!)).toBe('Open in ChatGPT')
      // Or Enter and Space would go on to click the button, and close the menu again
      expect(event.defaultPrevented).toBe(true)
    })

    it('opens on the up arrow with the last link active', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE), mcp: MCP })

      await pressKey(getTrigger(), 'ArrowUp')

      expect(document.activeElement).toBe(getMenu())
      expect(getAccessibleName(getActiveLink()!)).toBe('Install in VS Code')
    })

    it.each(['Tab', 'Escape', 'a', 'ArrowRight'])('stays closed on %j, and leaves the key alone', async (key) => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })

      const event = await pressKey(getTrigger(), key)

      expect(getMenu()).toBeNull()
      expect(getTrigger()?.getAttribute('aria-expanded')).toBe('false')
      expect(event.defaultPrevented).toBe(false)
    })

    it('walks the links with the arrow keys and follows the active one on Enter', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      await pressKey(getTrigger(), 'Enter')

      await pressKey(getMenu(), 'ArrowDown')
      expect(getAccessibleName(getActiveLink()!)).toBe('Open in Claude')
      await pressKey(getMenu(), 'ArrowDown')
      await pressKey(getMenu(), 'ArrowUp')
      expect(getAccessibleName(getActiveLink()!)).toBe('Open in Claude')

      // jsdom does not open tabs, so the test watches for the click the menu gives the link
      const followed: string[] = []
      for (const link of getMenuLinks()) {
        link.addEventListener('click', (event) => {
          event.preventDefault()
          followed.push(getAccessibleName(link))
        })
      }
      const trigger = getTrigger()
      await pressKey(getMenu(), 'Enter')

      expect(followed).toStrictEqual(['Open in Claude'])
      // The menu closes behind the link, and the focus is back where it came from
      expect(getMenu()).toBeNull()
      expect(document.activeElement).toBe(trigger)
    })

    it('opens again after it was closed, from the keyboard and from the pointer', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })

      await openMenu()
      await pressKey(getMenu(), 'Escape')
      expect(getMenu()).toBeNull()

      await pressKey(getTrigger(), 'Enter')
      expect(getAccessibleName(getActiveLink()!)).toBe('Open in ChatGPT')
      await pressKey(getMenu(), 'Escape')

      await openMenu()
      expect(getMenu()).not.toBeNull()
      expect(getTrigger()?.getAttribute('aria-expanded')).toBe('true')
    })

    it('closes on a press outside of the menu', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      await openMenu()

      document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
      document.body.click()
      await flushPromises()

      expect(getMenu()).toBeNull()
      expect(getTrigger()?.getAttribute('aria-expanded')).toBe('false')
    })

    it('opens the menu of the operation that was clicked, on a page with several', async () => {
      const Page = defineComponent({
        render: () => [
          h(OpenInButton, { ...operation, document: createDocument(PUBLIC_SOURCE) }),
          h(OpenInButton, { ...operation, document: createDocument(PUBLIC_SOURCE), path: '/moons' }),
        ],
      })
      mount(Page, { attachTo: document.body })
      await flushPromises()

      const [first, second] = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button'))
      second?.click()
      await flushPromises()

      expect(first?.getAttribute('aria-expanded')).toBe('false')
      expect(second?.getAttribute('aria-expanded')).toBe('true')
      expect(getMenu()?.getAttribute('aria-labelledby')).toBe(second?.id)
      expect(readPrompt(getMenuLinks()[0]!)).toContain('GET /moons operation')
    })

    it('opens the menu of its own button, on a page with two references whose ids share a prefix', async () => {
      // Every reference on a page is an application of its own, and they all get the same prefix for their ids
      const mountReference = (path: string): { app: App; container: HTMLElement } => {
        const container = document.createElement('div')
        document.body.append(container)

        const app = createApp({
          render: () => h(OpenInButton, { ...operation, document: createDocument(PUBLIC_SOURCE), path }),
        })
        app.config.idPrefix = 'scalar-refs'
        app.mount(container)

        return { app, container }
      }

      const references = [mountReference('/planets'), mountReference('/moons')]

      try {
        await flushPromises()

        const [first = null, second = null] = references.map(({ container }) => container.querySelector('button'))
        // The two buttons share an id, which a lookup by id would resolve to the first one
        expect(first?.id).toMatch(/^scalar-refs-/)
        expect(first?.id).toBe(second?.id)

        for (const [trigger, path] of [
          [first, '/planets'],
          [second, '/moons'],
        ] as const) {
          trigger?.click()
          await flushPromises()

          expect(trigger?.getAttribute('aria-expanded')).toBe('true')
          expect(readPrompt(getMenuLinks()[0]!)).toContain(`GET ${path} operation`)

          await pressKey(getMenu(), 'Escape')
          expect(getMenu()).toBeNull()
          expect(document.activeElement).toBe(trigger)

          await pressKey(trigger, 'Enter')
          expect(document.activeElement).toBe(getMenu())
          expect(getAccessibleName(getActiveLink()!)).toBe('Open in ChatGPT')
          expect(readPrompt(getMenuLinks()[0]!)).toContain(`GET ${path} operation`)

          await pressKey(getMenu(), 'Escape')
          expect(trigger?.getAttribute('aria-expanded')).toBe('false')
          expect(document.activeElement).toBe(trigger)
        }
      } finally {
        for (const { app, container } of references) {
          app.unmount()
          container.remove()
        }
      }
    })
  })

  describe('first use', () => {
    it.each([
      [
        'pressed',
        (trigger: HTMLButtonElement) => trigger.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })),
      ],
      ['focused', (trigger: HTMLButtonElement) => trigger.focus()],
    ])('creates no dropdown until the button is %s, and leaves the menu closed', async (_name, use) => {
      // A dropdown listens to the whole page to know when to close, and a page can have hundreds of buttons
      const addEventListener = vi.spyOn(window, 'addEventListener')

      try {
        const wrapper = await mountButton({ document: createDocument(PUBLIC_SOURCE) })

        expect(wrapper.findComponent(ScalarDropdown).exists()).toBe(false)
        expect(addEventListener).not.toHaveBeenCalled()

        use(getTrigger()!)
        await flushPromises()

        expect(wrapper.findComponent(ScalarDropdown).exists()).toBe(true)
        // The dropdown that now exists listens for clicks outside of it, so the spy does see listeners
        expect(addEventListener.mock.calls.map(([type]) => type)).toContain('click')
        // The click or key that follows is the one that opens the menu
        expect(getMenu()).toBeNull()
        expect(getTrigger()?.getAttribute('aria-expanded')).toBe('false')
      } finally {
        addEventListener.mockRestore()
      }
    })

    /** What the page sees of the first use, for example in analytics, which listen in the capture phase */
    const countUses = (): { seen: { click: number; keydown: number }; stop: () => void } => {
      const seen = { click: 0, keydown: 0 }
      const count = (event: Event): void => {
        if (event.type === 'click' || event.type === 'keydown') {
          seen[event.type] += 1
        }
      }
      document.addEventListener('click', count, true)
      document.addEventListener('keydown', count, true)

      return {
        seen,
        stop: () => {
          document.removeEventListener('click', count, true)
          document.removeEventListener('keydown', count, true)
        },
      }
    }

    it('opens on the first click, which the page sees once', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      const { seen, stop } = countUses()

      try {
        await openMenu()

        expect(getMenu()).not.toBeNull()
        expect(document.activeElement).toBe(getMenu())
        expect(seen).toStrictEqual({ click: 1, keydown: 0 })
      } finally {
        stop()
      }
    })

    it('opens on the first key with the first link active, which the page sees once', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      const { seen, stop } = countUses()

      try {
        const event = await pressKey(getTrigger(), 'Enter')

        expect(document.activeElement).toBe(getMenu())
        expect(getAccessibleName(getActiveLink()!)).toBe('Open in ChatGPT')
        expect(event.defaultPrevented).toBe(true)
        expect(seen).toStrictEqual({ click: 0, keydown: 1 })
      } finally {
        stop()
      }
    })

    it.each([
      // A screen reader can activate the button without pressing or focusing it first
      ['a click that comes alone', (trigger: HTMLButtonElement) => trigger.click(), { click: 1, keydown: 0 }],
      // A button focused before the page was ready saw no focus to create the dropdown on
      [
        'a key on a button that was not focused',
        (trigger: HTMLButtonElement) =>
          trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })),
        { click: 0, keydown: 1 },
      ],
    ])('opens for %s and moves the focus into the menu, which the page sees once', async (_name, use, expected) => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      const { seen, stop } = countUses()

      try {
        use(getTrigger()!)
        await flushPromises()

        expect(getMenu()).not.toBeNull()
        expect(getTrigger()?.getAttribute('aria-expanded')).toBe('true')
        expect(document.activeElement).toBe(getMenu())
        expect(seen).toStrictEqual(expected)
      } finally {
        stop()
      }
    })
  })

  describe('localization', () => {
    /** Mounts the button inside a reference with the given localization, as the reference provides it */
    const mountLocalized = async (locale?: string): Promise<void> => {
      const Reference = defineComponent({
        setup: () => {
          provideLocalization(locale ? { locale } : {})

          return () => h(OpenInButton, { ...operation, document: createDocument(PUBLIC_SOURCE) })
        },
      })
      mount(Reference, { attachTo: document.body })
      await flushPromises()
    }

    it.each([
      ['ar', 'ar', 'rtl'],
      [undefined, 'en', 'ltr'],
    ])(
      'gives the menu for the locale %s the language %s and the direction %s, as it renders outside the reference',
      async (locale, lang, dir) => {
        await mountLocalized(locale)
        await openMenu()

        const menu = getMenu()
        // Teleported to the body, so nothing around the menu carries them
        expect(menu?.parentElement?.closest('[data-v-app]')).toBeNull()
        expect(menu?.closest('[dir]')?.getAttribute('dir')).toBe(dir)
        expect(menu?.closest('[lang]')?.getAttribute('lang')).toBe(lang)
      },
    )
  })

  describe('apps', () => {
    it('lists the five apps as links, in order', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      await openMenu()

      expect(getMenuLinks().map(getAccessibleName)).toStrictEqual([
        'Open in ChatGPT',
        'Open in Claude',
        'Open in Perplexity',
        'Open in Grok',
        'Open in Cursor',
      ])
      expect(getMenuGroups().map(getGroupName)).toStrictEqual(['Open in'])
    })

    it('opens every app in a new tab that cannot reach back into the page', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      await openMenu()

      for (const link of getMenuLinks()) {
        expect(link.target).toBe('_blank')
        expect(link.rel.split(' ')).toContain('noopener')
        expect(link.rel.split(' ')).toContain('noreferrer')
      }
    })

    it('links every app to its own address', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      await openMenu()

      expect(getMenuLinks().map((link) => new URL(link.href).hostname)).toStrictEqual([
        'chatgpt.com',
        'claude.ai',
        'www.perplexity.ai',
        'grok.com',
        'cursor.com',
      ])
    })

    it('hands every app a prompt that points at the document and names the operation', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE) })
      await openMenu()

      const prompt = `Read the OpenAPI document at ${PUBLIC_SOURCE} so I can ask questions about the GET /planets/{planetId} operation.`

      expect(getMenuLinks().map(readPrompt)).toStrictEqual([prompt, prompt, prompt, prompt, prompt])
      // The prompt is encoded, so the braces of the path and the URL of the document survive the trip
      expect(getMenuLinks().at(-1)?.href).toContain(encodeURIComponent(prompt))
    })

    it('hands every app the prompt of the host, in place of one about the document', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE), prompt: HOST_PROMPT })
      await openMenu()

      expect(getMenuLinks().map(getAccessibleName)).toHaveLength(5)
      expect(getMenuLinks().map(readPrompt)).toStrictEqual([
        HOST_PROMPT,
        HOST_PROMPT,
        HOST_PROMPT,
        HOST_PROMPT,
        HOST_PROMPT,
      ])
    })

    it('names a webhook by its name instead of a method and a path', async () => {
      await mountButton({
        document: createDocument(PUBLIC_SOURCE),
        method: 'post',
        path: 'planetCreated',
        isWebhook: true,
      })
      await openMenu()

      const prompt = `Read the OpenAPI document at ${PUBLIC_SOURCE} so I can ask questions about the planetCreated webhook.`

      expect(getMenuLinks().map(readPrompt)).toStrictEqual([prompt, prompt, prompt, prompt, prompt])
    })

    it('points the apps at the new source when the document changes', async () => {
      const wrapper = await mountButton({ document: createDocument(PUBLIC_SOURCE) })

      await wrapper.setProps({ document: createDocument('https://cdn.scalar.com/mars/openapi.yaml') })
      await openMenu()

      expect(readPrompt(getMenuLinks()[0]!)).toContain('https://cdn.scalar.com/mars/openapi.yaml')
    })
  })

  describe('MCP', () => {
    it('lists the two install links alone when only an MCP server is configured', async () => {
      await mountButton({ mcp: MCP })
      await openMenu()

      const links = getMenuLinks()
      const expected = getMcpInstallLinks(MCP)

      expect(links.map(getAccessibleName)).toStrictEqual(['Install in Cursor', 'Install in VS Code'])
      expect(links.map((link) => link.getAttribute('href'))).toStrictEqual([expected.cursor, expected.vscode])
      expect(getMenuGroups().map(getGroupName)).toStrictEqual(['MCP'])
    })

    it('lists the apps first and the install links in a group of their own', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE), mcp: MCP })
      await openMenu()

      expect(getMenuLinks()).toHaveLength(7)
      expect(getMenuGroups().map(getGroupName)).toStrictEqual(['Open in', 'MCP'])
      expect(
        Array.from(getMenuGroups()[1]?.querySelectorAll('a') ?? []).map((link) => getAccessibleName(link)),
      ).toStrictEqual(['Install in Cursor', 'Install in VS Code'])
    })

    it('lists only the install links for a source whose query carries a secret', async () => {
      await mountButton({ document: createDocument(`${PUBLIC_SOURCE}?token=secret`), mcp: MCP })
      await openMenu()

      expect(getMenuGroups().map(getGroupName)).toStrictEqual(['MCP'])
      expect(getMenuLinks().map(getAccessibleName)).toStrictEqual(['Install in Cursor', 'Install in VS Code'])
      expect(getMenuLinks().some((link) => link.href.includes('secret'))).toBe(false)
    })

    it('leaves the install links out when the MCP server is disabled', async () => {
      await mountButton({ document: createDocument(PUBLIC_SOURCE), mcp: { ...MCP, disabled: true } })
      await openMenu()

      expect(getMenuLinks()).toHaveLength(5)
      expect(getMenuGroups().map(getGroupName)).toStrictEqual(['Open in'])
    })

    it('names the server after the document when the configuration gives no name', async () => {
      await mountButton({ document: createDocument(undefined, 'Scalar Galaxy'), mcp: { url: MCP.url } })
      await openMenu()

      const expected = getMcpInstallLinks({ name: 'Scalar Galaxy', url: MCP.url })

      expect(getMenuLinks().map((link) => link.getAttribute('href'))).toStrictEqual([expected.cursor, expected.vscode])
    })

    it('falls back to "API" when neither the configuration nor the document has a name', async () => {
      await mountButton({ document: undefined, mcp: { url: MCP.url } })
      await openMenu()

      const expected = getMcpInstallLinks({ name: 'API', url: MCP.url })

      expect(getMenuLinks().map((link) => link.getAttribute('href'))).toStrictEqual([expected.cursor, expected.vscode])
    })

    it('gives the heading of each menu an id of its own, as a page has one menu per operation', async () => {
      // Two operations of one reference, so they share one application like they do on a page
      const Page = defineComponent({
        render: () => [
          h(OpenInButton, { ...operation, mcp: MCP }),
          h(OpenInButton, { ...operation, path: '/moons', mcp: MCP }),
        ],
      })
      mount(Page, { attachTo: document.body })
      await flushPromises()

      const headingIds: (string | null | undefined)[] = []
      for (const trigger of document.body.querySelectorAll<HTMLButtonElement>('button')) {
        trigger.click()
        await flushPromises()
        // Opening a menu closes the other one, so each heading is read while its menu is open
        headingIds.push(getMenuGroups().at(-1)?.getAttribute('aria-labelledby'))
      }

      expect(headingIds).toHaveLength(2)
      expect(headingIds.every((id) => typeof id === 'string' && id.length > 0)).toBe(true)
      expect(new Set(headingIds).size).toBe(2)
    })
  })

  describe('server rendering', () => {
    const createApp = (props: Partial<Props>): App =>
      createSSRApp({ render: () => h(OpenInButton, { ...operation, ...props }) })

    /** Renders on the "server", then lets the browser take the markup over */
    const hydrate = async (
      props: Partial<Props>,
    ): Promise<{ container: HTMLElement; serverHtml: string; app: App }> => {
      const serverHtml = await renderToString(createApp(props))
      const container = document.createElement('div')
      container.innerHTML = serverHtml
      document.body.append(container)

      const app = createApp(props)
      app.mount(container)
      await flushPromises()

      return { container, serverHtml, app }
    }

    it('renders the button on the server for an absolute source, which is public whatever the page is', async () => {
      const { container, serverHtml, app } = await hydrate({ document: createDocument(PUBLIC_SOURCE) })

      try {
        expect(serverHtml).toContain('<button')
        expect(serverHtml).toContain('aria-haspopup="menu"')
        expect(serverHtml).toContain('aria-expanded="false"')
        // The browser takes the button over without Vue reporting a mismatch (see `beforeEach`)
        const trigger = container.querySelector('button')
        expect(getAccessibleName(trigger!)).toBe('Open in')

        trigger?.click()
        await flushPromises()
        expect(getMenuLinks()).toHaveLength(5)
      } finally {
        app.unmount()
        container.remove()
      }
    })

    it('leaves the button out on the server for a relative source, whose page the server does not know', async () => {
      setBaseUrl('https://docs.scalar.com/reference/')
      const { container, serverHtml, app } = await hydrate({ document: createDocument('/openapi.json') })

      try {
        expect(serverHtml).not.toContain('<button')
        // The browser adds it once it is mounted, without Vue reporting a mismatch (see `beforeEach`)
        expect(container.querySelector('button')).not.toBeNull()
      } finally {
        app.unmount()
        container.remove()
      }
    })

    it('renders the button on the server for an MCP server, which does not depend on the page', async () => {
      const { container, serverHtml, app } = await hydrate({ mcp: MCP })

      try {
        expect(serverHtml).toContain('<button')
        expect(getAccessibleName(container.querySelector('button')!)).toBe('Open in')
      } finally {
        app.unmount()
        container.remove()
      }
    })

    it('renders the button on the server for the prompt of a host, which does not depend on the page', async () => {
      const { container, serverHtml, app } = await hydrate({ prompt: HOST_PROMPT })

      try {
        expect(serverHtml).toContain('<button')
        // The browser takes the button over without Vue reporting a mismatch (see `beforeEach`)
        const trigger = container.querySelector('button')
        expect(getAccessibleName(trigger!)).toBe('Open in')

        trigger?.click()
        await flushPromises()
        expect(getMenuLinks().map(readPrompt)).toContain(HOST_PROMPT)
      } finally {
        app.unmount()
        container.remove()
      }
    })
  })
})
