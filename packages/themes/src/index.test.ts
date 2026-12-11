import { describe, expect, it } from 'vitest'

import { getThemeStyles, isReservedThemeSlug, presets } from './index'
import halloween from './plugins/halloween'
import hotDogDay from './plugins/hot-dog-day'
import piDay from './plugins/pi-day'
import programmersDay from './plugins/programmers-day'
import valentinesDay from './plugins/valentines-day'
import winterHolidays from './plugins/winter-holidays'

const acme = { slug: 'acme', theme: '.light-mode { --scalar-color-accent: #0f766e; }' }

describe('index', () => {
  describe('getThemeStyles', () => {
    it('returns a registered theme by its slug', () => {
      expect(getThemeStyles('acme', { themes: [acme] })).toBe(`@layer scalar-theme {\n${acme.theme}}`)
    })

    it('returns the registered CSS directly when layering is disabled', () => {
      expect(getThemeStyles('acme', { layer: false, themes: [acme] })).toBe(acme.theme)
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

  it.each([
    ['halloween', halloween],
    ['hot-dog-day', hotDogDay],
    ['pi-day', piDay],
    ['programmers-day', programmersDay],
    ['valentines-day', valentinesDay],
    ['winter-holidays', winterHolidays],
  ] as const)('loads the %s palette only when registered', (slug, plugin) => {
    const { themes } = plugin()

    expect(themes.map((theme) => theme.slug)).toStrictEqual([slug])
    expect(isReservedThemeSlug(slug)).toBe(false)
    expect(getThemeStyles(slug, { layer: false })).toBe(presets.default.theme)

    const css = getThemeStyles(slug, { layer: false, themes })
    expect(css).toContain('.light-mode {')
    expect(css).toContain('.dark-mode {')
    expect(css).not.toBe(presets.default.theme)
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
