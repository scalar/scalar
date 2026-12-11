import { REQUEST_BAR_THEME } from '@scalar/blocks/operation/reference'
import { ScalarTeleport } from '@scalar/components/teleport'
import { type DarkLightMode, getInheritedColorMode } from '@scalar/helpers/theme/color-mode'
import type { ApiReferenceConfiguration } from '@scalar/types/api-reference'
import { DOCUMENT_ROOT_SYMBOL } from '@scalar/use-hooks/useDocumentRoot'
import { type VueWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type Ref, defineComponent, h, inject } from 'vue'

import ApiReference from './ApiReference.vue'

enableAutoUnmount(afterEach)

const content = { openapi: '3.1.0', info: { title: 'Test API', version: '1.0.0' }, paths: {} }

/** Mounts a reference with a popup in its footer, the way a web component would when `root` is a shadow root */
const mountReference = async (
  root: Document | ShadowRoot,
  configuration: Partial<ApiReferenceConfiguration> = {},
): Promise<VueWrapper> => {
  const container = document.createElement('div')
  ;(root instanceof Document ? root.body : root).append(container)

  const wrapper = mount(ApiReference, {
    attachTo: container,
    props: { configuration: { content, showDeveloperTools: 'never', ...configuration } },
    slots: { footer: () => h(ScalarTeleport, () => h('div', { id: 'popup' })) },
    global: { provide: { [DOCUMENT_ROOT_SYMBOL]: root } },
  })
  await flushPromises()
  return wrapper
}

const createShadowRoot = (): ShadowRoot => {
  const host = document.createElement('div')
  document.body.append(host)
  return host.attachShadow({ mode: 'open' })
}

/** The color mode an element in the embed renders in */
const getRenderedMode = (root: Document | ShadowRoot, selector: string): DarkLightMode | undefined => {
  const element = root.querySelector(selector)
  return element ? getInheritedColorMode(element) : undefined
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

    expect(getRenderedMode(root, '.scalar-api-reference')).toBe('dark')
    expect(getRenderedMode(root, '#popup')).toBe('dark')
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

    expect(getRenderedMode(root, '.scalar-api-reference')).toBe(preference)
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

    expect(getRenderedMode(root, '.scalar-api-reference')).toBe('light')
    expect(localStorage.getItem('colorMode')).toBe('light')
  })

  it('prefers the saved mode over the configured one', async () => {
    localStorage.setItem('colorMode', 'light')
    const root = createShadowRoot()
    await mountReference(root, { darkMode: true })

    expect(getRenderedMode(root, '.scalar-api-reference')).toBe('light')
  })

  it('prefers the forced mode over the saved one', async () => {
    localStorage.setItem('colorMode', 'light')
    const root = createShadowRoot()
    await mountReference(root, { forceDarkModeState: 'dark' })

    expect(getRenderedMode(root, '.scalar-api-reference')).toBe('dark')
  })

  it('follows a forced mode that is set after mounting', async () => {
    const root = createShadowRoot()
    const wrapper = await mountReference(root, { darkMode: false })
    expect(getRenderedMode(root, '.scalar-api-reference')).toBe('light')

    await wrapper.setProps({ configuration: { content, showDeveloperTools: 'never', forceDarkModeState: 'dark' } })
    await flushPromises()

    expect(getRenderedMode(root, '.scalar-api-reference')).toBe('dark')
    expect(document.body.className).toBe('light-mode')
  })

  it('restores the saved theme when the embed clears its initial forced mode', async () => {
    localStorage.setItem('colorMode', 'light')
    const root = createShadowRoot()
    const wrapper = await mountReference(root, { forceDarkModeState: 'dark' })

    expect(getRenderedMode(root, '.scalar-api-reference')).toBe('dark')

    await wrapper.setProps({ configuration: { content, showDeveloperTools: 'never' } })
    await flushPromises()

    expect(getRenderedMode(root, '.scalar-api-reference')).toBe('light')
    expect(localStorage.getItem('colorMode')).toBe('light')
  })

  it('keeps the class and the popups on the body of a normal page', async () => {
    const reference = await mountReference(document, { darkMode: true })
    const popup = document.getElementById('popup')

    expect(document.body.className).toBe('dark-mode')
    expect(document.querySelector('.scalar-api-reference')?.closest('.dark-mode')).toBe(document.body)
    expect(document.body.contains(popup)).toBe(true)
    expect(reference.element.contains(popup)).toBe(false)
  })

  it('tells the request bars when Docusaurus switches its bundled palette', async ({ onTestFinished }) => {
    const root = document.documentElement
    root.dataset.theme = 'light'
    onTestFinished(() => root.removeAttribute('data-theme'))

    // Stands in for a request bar, which picks its method color again whenever this value changes
    let theme: Readonly<Ref<readonly string[]>> | undefined
    const RequestBar = defineComponent(() => {
      theme = inject(REQUEST_BAR_THEME)
      return () => null
    })
    mount(ApiReference, {
      attachTo: document.body,
      props: { configuration: { content, showDeveloperTools: 'never', _integration: 'docusaurus' } },
      slots: { footer: () => h(RequestBar) },
    })
    await flushPromises()
    const before = theme?.value
    const bodyClass = document.body.className
    expect(before).toBeDefined()

    root.dataset.theme = 'dark'
    await flushPromises()

    expect(theme?.value).not.toEqual(before)
    // Without a registered theme the reference keeps its own mode, and the palette does the switching
    expect(document.body.className).toBe(bodyClass)
  })
})
