import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'

import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'

const script = new Script(readFileSync(new URL('./cookie-preferences.js', import.meta.url), 'utf8'))

/** Runs the script on a fresh page, optionally after CookieYes has already loaded. */
const withPage = (
  run: (page: { isActive: () => boolean; fireBannerLoad: (activeLaw: string) => void }) => void,
  consentBeforeScript?: { activeLaw: string },
): void => {
  const dom = new JSDOM('', { url: 'https://scalar.com/legal/privacy-policy', runScripts: 'outside-only' })
  const { window } = dom

  try {
    if (consentBeforeScript) {
      Object.defineProperty(window, 'getCkyConsent', { value: () => consentBeforeScript })
    }

    script.runInContext(dom.getInternalVMContext())

    run({
      isActive: (): boolean => window.document.documentElement.classList.contains('cookie-banner-active'),
      fireBannerLoad: (activeLaw: string): void => {
        window.document.dispatchEvent(new window.CustomEvent('cookieyes_banner_load', { detail: { activeLaw } }))
      },
    })
  } finally {
    window.close()
  }
}

describe('cookie-preferences', () => {
  it('stays inactive until CookieYes reports in', () => {
    withPage(({ isActive }) => {
      expect(isActive()).toBe(false)
    })
  })

  it.each(['gdpr', 'ccpa'])('activates when the %s banner loads', (activeLaw) => {
    withPage(({ isActive, fireBannerLoad }) => {
      fireBannerLoad(activeLaw)
      expect(isActive()).toBe(true)
    })
  })

  it('stays inactive where no consent law applies', () => {
    withPage(({ isActive, fireBannerLoad }) => {
      fireBannerLoad('')
      expect(isActive()).toBe(false)
    })
  })

  it('activates when the banner loaded before the script ran', () => {
    withPage(({ isActive }) => expect(isActive()).toBe(true), { activeLaw: 'gdpr' })
  })

  it('stays inactive when CookieYes loaded early without a banner', () => {
    withPage(({ isActive }) => expect(isActive()).toBe(false), { activeLaw: '' })
  })
})
