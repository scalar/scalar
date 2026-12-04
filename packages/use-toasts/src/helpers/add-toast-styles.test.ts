/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from 'vitest'

import { addToastStyles } from './add-toast-styles'

const SELECTOR = 'style[data-scalar-toasts]'

/** Add an element to the page, or to the given parent */
const createElement = (parent: ParentNode = document.body): HTMLElement => {
  const element = document.createElement('div')
  parent.append(element)
  return element
}

describe('add-toast-styles', () => {
  afterEach(() => {
    document.head.innerHTML = ''
    document.body.innerHTML = ''
  })

  it('adds the styles to the document head once for all toasters on the page', () => {
    addToastStyles(createElement())
    addToastStyles(createElement())

    expect(document.head.querySelectorAll(SELECTOR)).toHaveLength(1)
  })

  it('adds the styles to each shadow root and leaves the host page alone', () => {
    const first = createElement().attachShadow({ mode: 'open' })
    const second = createElement().attachShadow({ mode: 'closed' })

    addToastStyles(createElement(first))
    addToastStyles(createElement(first))
    addToastStyles(createElement(second))

    expect(first.querySelectorAll(SELECTOR)).toHaveLength(1)
    expect(second.querySelectorAll(SELECTOR)).toHaveLength(1)
    expect(document.querySelector(SELECTOR)).toBeNull()
  })

  it('shares one stylesheet when the shadow host is detached during mounting', () => {
    const host = document.createElement('div')
    const root = host.attachShadow({ mode: 'open' })

    addToastStyles(createElement(root))
    addToastStyles(createElement(root))
    document.body.append(host)

    expect(root.querySelectorAll(SELECTOR).length).toBe(1)
  })

  it('puts the styles before existing ones so custom styles win', () => {
    const custom = document.createElement('style')
    document.head.append(custom)

    addToastStyles(createElement())

    expect(custom.previousElementSibling?.matches(SELECTOR)).toBe(true)
  })

  it('adds the styles again after the host page removed them', () => {
    addToastStyles(createElement())
    document.head.innerHTML = ''
    addToastStyles(createElement())

    expect(document.head.querySelectorAll(SELECTOR)).toHaveLength(1)
  })

  it('uses the CSP nonce emitted by the standalone renderer', () => {
    const meta = document.createElement('meta')
    meta.setAttribute('property', 'csp-nonce')
    meta.content = 'r4nd0m'
    document.head.append(meta)

    addToastStyles(createElement())

    expect(document.head.querySelector<HTMLStyleElement>(SELECTOR)?.nonce).toBe('r4nd0m')
  })

  it('uses the nonce attribute emitted by Vite under a strict CSP', () => {
    const meta = document.createElement('meta')
    meta.setAttribute('property', 'csp-nonce')
    meta.nonce = 'vite-nonce'
    document.head.append(meta)

    const root = createElement().attachShadow({ mode: 'open' })
    addToastStyles(createElement(root))

    expect(root.querySelector<HTMLStyleElement>(SELECTOR)?.nonce).toBe('vite-nonce')
  })
})
