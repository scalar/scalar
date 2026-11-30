import { afterEach, describe, expect, it, vi } from 'vitest'

import { type CustomTheme, getThemeStyles, getThemeStylesheets } from './index'

const brand: CustomTheme = {
  slug: 'brand',
  name: 'Brand',
  url: 'https://example.com/brand.css',
}

describe('index', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('getThemeStylesheets', () => {
    it('returns the layered preset for a built-in theme', () => {
      expect(getThemeStylesheets('moon')).toStrictEqual([getThemeStyles('moon')])
    })

    it('returns the default preset when no theme is given', () => {
      expect(getThemeStylesheets(undefined)).toStrictEqual([getThemeStyles('default')])
    })

    it('imports a custom theme into the scalar-theme layer after its base preset', () => {
      expect(getThemeStylesheets('brand', { customThemes: [brand] })).toStrictEqual([
        getThemeStyles('default'),
        '@import url("https://example.com/brand.css") layer(scalar-theme);',
      ])
    })

    it('builds a custom theme on the preset it extends', () => {
      const stylesheets = getThemeStylesheets('brand', { customThemes: [{ ...brand, extends: 'moon' }] })

      expect(stylesheets[0]).toBe(getThemeStyles('moon'))
    })

    it('imports a custom theme into the configured layer', () => {
      expect(getThemeStylesheets('brand', { customThemes: [brand], layer: 'my-layer' })).toStrictEqual([
        getThemeStyles('default', { layer: 'my-layer' }),
        '@import url("https://example.com/brand.css") layer(my-layer);',
      ])
    })

    it('imports a custom theme without a layer when layers are turned off', () => {
      expect(getThemeStylesheets('brand', { customThemes: [brand], layer: false })[1]).toBe(
        '@import url("https://example.com/brand.css");',
      )
    })

    it('keeps a relative stylesheet URL relative to the page', () => {
      const stylesheets = getThemeStylesheets('brand', { customThemes: [{ ...brand, url: '/themes/brand.css' }] })

      expect(stylesheets[1]).toBe('@import url("/themes/brand.css") layer(scalar-theme);')
    })

    it('escapes the stylesheet URL so it cannot end the import rule', () => {
      const stylesheets = getThemeStylesheets('brand', {
        customThemes: [{ ...brand, url: 'https://example.com/a.css"); body { display: none } @import url("x' }],
      })

      expect(stylesheets[1]).toBe(
        '@import url("https://example.com/a.css\\"); body { display: none } @import url(\\"x") layer(scalar-theme);',
      )
    })

    it('escapes backslashes and line breaks in the stylesheet URL', () => {
      const stylesheets = getThemeStylesheets('brand', {
        customThemes: [{ ...brand, url: 'https://example.com/a\\b\nc.css' }],
      })

      expect(stylesheets[1]).toBe('@import url("https://example.com/a\\\\b\\a c.css") layer(scalar-theme);')
    })

    it('keeps the built-in theme when a custom theme reuses its name', () => {
      const stylesheets = getThemeStylesheets('moon', { customThemes: [{ ...brand, slug: 'moon' }] })

      expect(stylesheets).toStrictEqual([getThemeStyles('moon')])
    })

    it('falls back to the default preset for a matching registration with a malformed slug', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const slug = 'Brand Theme'

      expect(getThemeStylesheets(slug, { customThemes: [{ ...brand, slug }] })).toStrictEqual([
        getThemeStyles('default'),
      ])
      expect(warn).toHaveBeenCalledWith(expect.stringContaining(slug))
    })

    it('falls back to the default preset when a registered theme has a blank URL', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      expect(getThemeStylesheets('brand', { customThemes: [{ ...brand, url: '  ' }] })).toStrictEqual([
        getThemeStyles('default'),
      ])
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('brand'))
    })

    it('loads the first usable stylesheet when multiple themes share a slug', () => {
      const customThemes = [
        { ...brand, url: '' },
        { ...brand, url: '/brand.css' },
        { ...brand, url: '/other.css' },
      ]

      expect(getThemeStylesheets('brand', { customThemes })[1]).toBe('@import url("/brand.css") layer(scalar-theme);')
    })

    it('falls back to the default preset for an unknown theme and warns', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      expect(getThemeStylesheets('missing', { customThemes: [brand] })).toStrictEqual([getThemeStyles('default')])
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('missing'))
    })
  })
})
