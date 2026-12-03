import { ScalarTeleport } from '@scalar/components/teleport'
import type { ApiReferenceConfiguration } from '@scalar/types/api-reference'
import { DOCUMENT_ROOT_SYMBOL } from '@scalar/use-hooks/useDocumentRoot'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'

import ApiReference from './ApiReference.vue'

enableAutoUnmount(afterEach)

const content = { openapi: '3.1.0', info: { title: 'Test API', version: '1.0.0' }, paths: {} }

/** Mounts a reference with a popup in its footer, the way a web component would when `root` is a shadow root */
const mountReference = async (
  root: Document | ShadowRoot,
  configuration: Partial<ApiReferenceConfiguration> = {},
): Promise<void> => {
  const container = document.createElement('div')
  ;(root instanceof Document ? root.body : root).append(container)

  mount(ApiReference, {
    attachTo: container,
    props: { configuration: { content, showDeveloperTools: 'never', ...configuration } },
    slots: { footer: () => h(ScalarTeleport, () => h('div', { id: 'popup' })) },
    global: { provide: { [DOCUMENT_ROOT_SYMBOL]: root } },
  })
  await flushPromises()
}

const createShadowRoot = (): ShadowRoot => {
  const host = document.createElement('div')
  document.body.append(host)
  return host.attachShadow({ mode: 'open' })
}

/** The color mode an element in the embed inherits from its closest themed ancestor */
const getInheritedMode = (root: Document | ShadowRoot, selector: string): string | undefined => {
  const themed = root.querySelector(selector)?.closest('.dark-mode, .light-mode')
  return ['dark-mode', 'light-mode'].find((mode) => themed?.classList.contains(mode))
}

describe('ApiReference.color-mode', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  beforeEach(() => {
    localStorage.clear()
    document.body.replaceChildren()
    document.body.className = 'light-mode'
  })

  it('themes the reference and its popups inside a shadow root', async () => {
    const root = createShadowRoot()
    await mountReference(root, { darkMode: true })

    expect(getInheritedMode(root, '.scalar-api-reference')).toBe('dark-mode')
    expect(getInheritedMode(root, '#popup')).toBe('dark-mode')
    expect(root.querySelector('.scalar-api-reference')?.contains(root.querySelector('#popup'))).toBe(false)
    expect(document.body.className).toBe('light-mode')
  })

  it.each(['dark', 'light'])('follows a %s system preference inside a shadow root', async (preference) => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === `(prefers-color-scheme: ${preference})`,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    const root = createShadowRoot()
    await mountReference(root)

    expect(getInheritedMode(root, '.scalar-api-reference')).toBe(`${preference}-mode`)
  })

  it('themes the localhost shell inside a shadow root', async () => {
    const root = createShadowRoot()
    await mountReference(root, { darkMode: true, showDeveloperTools: 'localhost' })

    expect(root.querySelector('.references-shell')?.classList.contains('dark-mode')).toBe(true)
    expect(document.body.className).toBe('light-mode')
  })

  it('switches the mode inside the shadow root and saves it', async () => {
    const root = createShadowRoot()
    await mountReference(root, { darkMode: true })

    root.querySelector<HTMLElement>('[aria-label="Set light mode"]')?.click()
    await flushPromises()

    expect(getInheritedMode(root, '.scalar-api-reference')).toBe('light-mode')
    expect(localStorage.getItem('colorMode')).toBe('light')
  })

  it('prefers the saved mode over the configured one', async () => {
    localStorage.setItem('colorMode', 'light')
    const root = createShadowRoot()
    await mountReference(root, { darkMode: true })

    expect(getInheritedMode(root, '.scalar-api-reference')).toBe('light-mode')
  })

  it('prefers the forced mode over the saved one', async () => {
    localStorage.setItem('colorMode', 'light')
    const root = createShadowRoot()
    await mountReference(root, { forceDarkModeState: 'dark' })

    expect(getInheritedMode(root, '.scalar-api-reference')).toBe('dark-mode')
  })

  it('keeps the class and the popups on the body of a normal page', async () => {
    await mountReference(document, { darkMode: true })

    expect(document.body.className).toBe('dark-mode')
    expect(document.querySelector('.scalar-api-reference')?.closest('.dark-mode')).toBe(document.body)
    expect(document.querySelector('#popup')?.parentElement?.parentElement).toBe(document.body)
  })
})
