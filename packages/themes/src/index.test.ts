import { describe, expect, it } from 'vitest'

import { getThemeStyles, isReservedThemeSlug, presets } from './index'

const acme = { slug: 'acme', theme: '.light-mode { --scalar-color-accent: #0f766e; }' }

describe('index', () => {
  describe('getThemeStyles', () => {
    it('returns a registered theme by its slug', () => {
      expect(getThemeStyles('acme', { themes: [acme] })).toBe(`@layer scalar-theme {\n${acme.theme}}`)
    })

    it('fills out an unlayered registered theme with the default palette', () => {
      expect(getThemeStyles('acme', { layer: false, themes: [acme] })).toBe(`${presets.default.theme}\n${acme.theme}`)
    })

    it('prefers a built-in theme over a registered one with the same name', () => {
      // An empty preset would make every comparison here pass
      expect(presets.moon.theme).toContain('--scalar-')
      expect(getThemeStyles('moon', { layer: false, themes: [{ ...acme, slug: 'moon' }] })).toBe(presets.moon.theme)
    })

    it.each([undefined, '', 'none', 'unknown', 'toString', '__proto__'])('returns the default theme for %s', (id) => {
      expect(presets.default.theme).not.toBe(presets.moon.theme)
      expect(getThemeStyles(id, { layer: false, themes: [acme] })).toBe(presets.default.theme)
    })
  })

  describe('isReservedThemeSlug', () => {
    it.each(['moon', 'bluePlanet', 'blue-planet', 'kepler-11e', 'none'])('reserves %s', (slug) => {
      expect(isReservedThemeSlug(slug)).toBe(true)
    })

    it('leaves other slugs to plugins', () => {
      expect(isReservedThemeSlug('acme')).toBe(false)
    })
  })
})
