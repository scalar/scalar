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

  describe('selection contrast', () => {
    const hexToLuminance = (hex: string): number => {
      const normalized = hex.replace('#', '')
      const expanded =
        normalized.length === 3
          ? normalized
              .split('')
              .map((char) => `${char}${char}`)
              .join('')
          : normalized
      const channels = [0, 2, 4].map((offset) => {
        const value = Number.parseInt(expanded.slice(offset, offset + 2), 16) / 255
        return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      })

      return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!
    }

    const contrastRatio = (foreground: string, background: string): number => {
      const l1 = hexToLuminance(foreground)
      const l2 = hexToLuminance(background)
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
    }

    const presetsWithSelection = Object.entries(presets).filter(([, preset]) => preset.theme.includes('::selection'))

    it('covers the refreshed presets that customize ::selection', () => {
      expect(presetsWithSelection.map(([id]) => id)).toContain('kepler')
    })

    it.each(presetsWithSelection)(
      'keeps %s ::selection text readable on inverted surfaces like primary buttons',
      (_id, preset) => {
        for (const mode of ['light-mode', 'dark-mode'] as const) {
          const selectionBlock = preset.theme.match(new RegExp(`\\.${mode}\\s+\\*?::selection\\s*\\{([^}]*)\\}`))?.[1]
          expect(selectionBlock).toBeTypeOf('string')

          const selectionBackground = selectionBlock?.match(/background-color:\s*(#[0-9a-f]{3,6})/i)?.[1]
          expect(selectionBackground).toBeTypeOf('string')

          const selectionColor = selectionBlock?.match(/(?:^|[;\s])color:\s*(#[0-9a-f]{3,6})/i)?.[1]
          const modeBlock = preset.theme.match(new RegExp(`\\.${mode}\\s*\\{([^}]*)\\}`))?.[1]
          const buttonTextColor = modeBlock?.match(/--scalar-button-1-color:\s*(#[0-9a-f]{3,6})/i)?.[1]
          expect(buttonTextColor).toBeTypeOf('string')

          // When ::selection sets background-color without color, browsers keep the element's own color
          // (such as --scalar-button-1-color on the Send button), which produces dark-on-dark in dark mode.
          const effectiveForeground = selectionColor ?? buttonTextColor!
          expect(contrastRatio(effectiveForeground, selectionBackground!)).toBeGreaterThanOrEqual(4.5)
        }
      },
    )
  })
})
