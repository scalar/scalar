import { type Theme, themePresets } from '@scalar/themes'
import halloween from '@scalar/themes/plugins/halloween'

// Preserve the Halloween palette for workspaces that already saved its slug.
const themeStylesBySlug = new Map<string, string>(
  [...themePresets, ...halloween().themes].map(({ slug, theme }) => [slug, theme]),
)

/** Resolves built-in, previously saved, and custom theme styles by slug. */
export const resolveThemeStyles = (themeSlug: string, customThemes: Theme[]): string | undefined =>
  themeStylesBySlug.get(themeSlug) ?? customThemes.find((theme) => theme.slug === themeSlug)?.theme
