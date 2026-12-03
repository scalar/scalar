import alternateTheme from './presets/alternate.css?inline'
import bluePlanetTheme from './presets/bluePlanet.css?inline'
import customThemeStarter from './presets/custom-theme-starter.css?inline'
import deepSpaceTheme from './presets/deepSpace.css?inline'
import defaultTheme from './presets/default.css?inline'
import elysiajsTheme from './presets/elysiajs.css?inline'
import fastifyTheme from './presets/fastify.css?inline'
import halloweenTheme from './presets/halloween.css?inline'
import keplerTheme from './presets/kepler.css?inline'
import laserwaveTheme from './presets/laserwave.css?inline'
import marsTheme from './presets/mars.css?inline'
import moonTheme from './presets/moon.css?inline'
import purpleTheme from './presets/purple.css?inline'
import saturnTheme from './presets/saturn.css?inline'
import solarizedTheme from './presets/solarized.css?inline'

export { hasObtrusiveScrollbars } from './utilities/has-obtrusive-scrollbars'

import { nanoid } from 'nanoid'

/**
 * The font definitions Scalar used to load (Inter and JetBrains Mono). Scalar now uses the system font stack, so
 * there is nothing left to load.
 *
 * @deprecated This is an empty string, kept so existing imports keep working. It will be removed in a future version.
 */
const defaultFonts = ''

// Export all presets for easier access
export {
  alternateTheme,
  bluePlanetTheme,
  deepSpaceTheme,
  defaultFonts,
  defaultTheme,
  elysiajsTheme,
  fastifyTheme,
  halloweenTheme,
  keplerTheme,
  laserwaveTheme,
  marsTheme,
  moonTheme,
  purpleTheme,
  saturnTheme,
  solarizedTheme,
}

/** Theme definition for Scalar platform themes. Matches user provided theme definitions. */
export type Theme = {
  uid: string
  /** Display name of the theme */
  name: string
  /** Description of the theme */
  description: string
  /** CSS string for the theme */
  theme: string
  /** Text identifier for the theme. Used for specifying in scalar.config.ts */
  slug: string
  /** Deprecated themes will still be loadable but will be hidden from the UI for future selection */
  deprecated?: boolean
}

/** List of available theme IDs as a type. */
export type ThemeId = (typeof themeIds)[number]

export type IntegrationThemeId = 'elysiajs' | 'fastify'

export const themeIds = [
  'alternate',
  'default',
  'moon',
  'purple',
  'solarized',
  'bluePlanet',
  'deepSpace',
  'saturn',
  'kepler',
  'elysiajs',
  'fastify',
  'mars',
  'laserwave',
  'halloween',
  'none',
] as const

// ---------------------------------------------------------------------------

/**
 * User readable theme names / labels
 */
export const themeLabels = {
  default: 'Default',
  alternate: 'Alternate',
  moon: 'Moon',
  purple: 'Purple',
  solarized: 'Solarized',
  elysiajs: 'Elysia.js',
  fastify: 'Fastify',
  bluePlanet: 'Blue Planet',
  saturn: 'Saturn',
  kepler: 'Kepler-11e',
  mars: 'Mars',
  deepSpace: 'Deep Space',
  laserwave: 'Laserwave',
  halloween: 'Halloween',
  none: 'None',
} as const satisfies Record<ThemeId, string>

/**
 * Formatted list of available theme presets.
 *
 * Used across the Scalar platform as base themes. Extendable by team defined themes
 *
 * Static UIDs must be assigned and never changed when a new theme is created.
 * Slugs should be formatted as kebab-case and cannot change after initial creation.
 */
export const presets = {
  default: {
    uid: 'qTQR9jSM8E-LihpyZzPOi',
    name: 'Default',
    description: 'Default Scalar theme',
    theme: defaultTheme,
    slug: 'default',
  },
  alternate: {
    uid: '2skUDSH4S8HYFF9yXysr-',
    name: 'Alternate',
    description: 'Alternate Scalar theme',
    theme: alternateTheme,
    slug: 'alternate',
  },
  moon: {
    uid: 'DG9ZUNp5lJhDeX_kPX4Bl',
    name: 'Moon',
    description: 'Lunar styles',
    theme: moonTheme,
    slug: 'moon',
  },
  purple: {
    uid: 'pE_1ysxcZ-y2LM1GGNBUv',
    name: 'Purple',
    description: 'Purple Scalar theme',
    theme: purpleTheme,
    slug: 'purple',
  },
  solarized: {
    uid: 'BdGVG1vf-4nYl3wJKyj8l',
    name: 'Solarized',
    description: 'Solarized Scalar theme',
    theme: solarizedTheme,
    slug: 'solarized',
  },
  bluePlanet: {
    uid: 'X12IfAvl7ue-42V2lW40S',
    name: 'Blue Planet',
    description: 'Blue Planet Scalar theme',
    theme: bluePlanetTheme,
    slug: 'blue-planet',
  },
  deepSpace: {
    uid: 'K8b38NWQiicq4-zXGXKdI',
    name: 'Deep Space',
    description: 'Deep Space Scalar theme',
    theme: deepSpaceTheme,
    slug: 'deep-space',
  },
  saturn: {
    uid: '1jyAjmbIZQG-RUU4Ugk9o',
    name: 'Saturn',
    description: 'Saturn Scalar theme',
    theme: saturnTheme,
    slug: 'saturn',
  },
  kepler: {
    uid: 'jZ6dnWbtqQ0Hz3s9jLPH0',
    name: 'Kepler-11e',
    description: 'Kepler-11e Scalar theme',
    theme: keplerTheme,
    slug: 'kepler-11e',
  },
  mars: {
    uid: 'YY4LQgwiXix55-TmMz9qd',
    name: 'Mars',
    description: 'Mars Scalar theme',
    theme: marsTheme,
    slug: 'mars',
  },
  laserwave: {
    uid: 'c5fZEi-K-hP-xXf885dkf',
    name: 'Laserwave',
    description: 'Laserwave Scalar theme',
    theme: laserwaveTheme,
    slug: 'laserwave',
  },
  halloween: {
    uid: 'hW8oKq2Pz-Vb3nTj5LxRm',
    name: 'Halloween',
    description: 'Spooky season Scalar theme with a moonlit sky, bats, and pumpkin accents',
    theme: halloweenTheme,
    slug: 'halloween',
  },
  elysiajs: {
    uid: 'nEVZkRmCylPkT0o9YJa7y',
    name: 'Elysia.js',
    description: 'Elysia.js theme',
    theme: elysiajsTheme,
    slug: 'elysiajs',
  },
  fastify: {
    uid: 'nTZcdcM2_yHFZFxTQe9Kk',
    name: 'Fastify',
    description: 'Fastify theme',
    theme: fastifyTheme,
    slug: 'fastify',
  },
} as const satisfies Record<Exclude<ThemeId, 'none'>, Theme>

/** List of available theme presets */
export const themePresets = Object.values(presets)

/** Starter custom theme styles with all variables and options */
export const getStarterTheme = (name: string): Theme => ({
  name,
  slug: name
    .normalize('NFC')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 255),
  description: '',
  uid: nanoid(),
  theme: customThemeStarter,
})

/** Whether a name selects a built-in theme (including `none`) */
export const isBuiltInThemeId = (name: string): name is ThemeId => (themeIds as readonly string[]).includes(name)

/**
 * Whether a built-in theme already uses this name, so a registered theme cannot take it. Covers the slugs as well
 * as the ids, because the Scalar platform identifies the same themes by slug (`blue-planet` for `bluePlanet`).
 */
export const isReservedThemeSlug = (slug: string): boolean =>
  isBuiltInThemeId(slug) || themePresets.some((preset) => preset.slug === slug)

/**
 * Get the CSS for a theme: a built-in preset first, then a registered theme with that slug, then the default.
 * `none` keeps resolving to the default theme, as it always has.
 */
const resolveThemeCss = (
  themeId: string,
  themes: readonly Pick<Theme, 'slug' | 'theme'>[],
  layer: string | false,
): string => {
  if (Object.hasOwn(presets, themeId)) {
    return presets[themeId as Exclude<ThemeId, 'none'>].theme
  }

  if (isBuiltInThemeId(themeId)) {
    return defaultTheme
  }

  const registeredTheme = themes.find((theme) => theme.slug === themeId)
  if (!registeredTheme) {
    return defaultTheme
  }

  // Integrations can supply an unlayered palette. A toolbar pick needs an
  // unlayered default palette to match its swatches in those integrations.
  return layer ? registeredTheme.theme : `${defaultTheme}\n${registeredTheme.theme}`
}

/** Get the theme and base variables for a given theme */
export const getThemeStyles = (
  /** A built-in theme, or the slug of one of the registered `themes` */
  themeId?: ThemeId | (string & {}),
  opts?: {
    /**
     * Whether or not to include the base variables (e.g. typography)
     *
     * @default true
     */
    variables?: boolean
    /**
     * Scalar uses the system font stack and no longer loads web fonts, so this option has no effect.
     *
     * @deprecated There are no default fonts to include any more. This option will be removed in a future version.
     */
    fonts?: boolean
    /**
     * Cascade layer to assign the theme styles to
     *
     * @default 'scalar-theme'
     */
    layer?: string | false
    /**
     * Themes added at runtime (for example by plugins) that `themeId` can select. Built-in themes always win.
     * The default theme fills in missing values. When layering is disabled, both themes are emitted unlayered.
     *
     * @default []
     */
    themes?: readonly Pick<Theme, 'slug' | 'theme'>[]
  },
) => {
  const { layer = 'scalar-theme', themes = [] } = opts ?? {}

  const styles = resolveThemeCss(themeId || 'default', themes, layer)

  // Wrap the styles in a layer if configured
  if (layer) {
    return `@layer ${layer} {\n${styles}}`
  }
  return styles
}
