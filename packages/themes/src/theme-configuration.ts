/** Built-in themes in picker order. */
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

/** The identifier of a built-in theme. */
export type ThemeId = (typeof themeIds)[number]

/**
 * A theme loaded from a stylesheet URL, which `theme` in the configuration can select by its slug.
 *
 * The stylesheet is imported into the same cascade layer as the built-in themes, on top of the
 * theme it extends, so it only needs the variables it changes and `customCss` still overrides it.
 */
export type CustomTheme = {
  /** Name to select the theme with, for example `theme: 'my-brand'`. Built-in theme names always win. */
  slug: string
  /** Display name, for example in the developer tools */
  name: string
  /** URL of the stylesheet, absolute or relative to the page */
  url: string
  /**
   * Built-in theme the stylesheet builds on
   *
   * @default 'default'
   */
  extends?: Exclude<ThemeId, 'none'>
  /** Description of the theme */
  description?: string
}

/** Whether the value names a built-in theme. */
export const isThemeId = (value: unknown): value is ThemeId =>
  typeof value === 'string' && (themeIds as readonly string[]).includes(value)

/** Custom theme slugs use lowercase words separated by hyphens. */
export const isCustomThemeSlug = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)

/** Whether the stylesheet has a nonempty URL. Relative URLs are allowed. */
export const isCustomThemeUrl = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0
