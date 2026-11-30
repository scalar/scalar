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

/** Whether the value names a built-in theme. */
export const isThemeId = (value: unknown): value is ThemeId =>
  typeof value === 'string' && (themeIds as readonly string[]).includes(value)

/** Custom theme slugs use lowercase words separated by hyphens. */
export const isCustomThemeSlug = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)

/** Whether the stylesheet has a nonempty URL. Relative URLs are allowed. */
export const isCustomThemeUrl = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0
