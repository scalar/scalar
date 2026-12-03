import { getColorModesFromSelectors } from '@scalar/helpers/theme/load-css-variables'
import { type ComputedRef, type MaybeRefOrGetter, computed, toValue } from 'vue'

/** Theme CSS variables */
export const THEME_CSS_VARS = [
  '--scalar-color-1',
  '--scalar-color-2',
  '--scalar-color-3',
  '--scalar-background-1',
  '--scalar-background-2',
  '--scalar-background-3',
  '--scalar-color-accent',
] as const

type ThemeCssVar = (typeof THEME_CSS_VARS)[number]

type ThemePalettes = Record<'light' | 'dark', Record<string, string>>

type ThemeColors = Record<keyof ThemePalettes, Partial<Record<ThemeCssVar, string>>>

/**
 * Keep the full set of variables so swatches can use references to colors outside the displayed set.
 */
function parseVariables(css: string): Record<string, string> {
  const variables: Record<string, string> = {}
  for (const [, name, value] of css.matchAll(/(?:^|;)\s*(--[\w-]+)\s*:\s*([^;]+)/g)) {
    if (name && value) {
      variables[name] = value.trim()
    }
  }
  return variables
}

/**
 * Parses the light and dark colors from a given css string
 */
function parsePalettes(css: string): ThemePalettes {
  const palettes: ThemePalettes = { light: {}, dark: {} }
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*)\{|([^{}]*)\}/gy)
  let depth = 0
  let modes: (keyof ThemePalettes)[] = []

  // Swatches represent the top-level palette. Conditional and descendant rules
  // depend on the page context, which is not available during server rendering.
  for (const [, selectorList, declarations] of rules) {
    if (selectorList !== undefined) {
      if (depth === 0) {
        modes = getColorModesFromSelectors(selectorList)
      }
      depth++
      continue
    }

    depth--
    if (depth === 0 && declarations && modes.length > 0) {
      const variables = parseVariables(declarations)
      for (const mode of modes) {
        Object.assign(palettes[mode], variables)
      }
    }
  }
  return palettes
}

/** Merge each mode's variables separately so its swatches can resolve references in the browser. */
export const useThemePalettes = (
  css: MaybeRefOrGetter<string>,
  baseCss: MaybeRefOrGetter<string> = '',
): ComputedRef<ThemePalettes> =>
  computed(() => {
    const base = parsePalettes(toValue(baseCss))
    const theme = parsePalettes(toValue(css))
    return {
      light: { ...base.light, ...theme.light },
      dark: { ...base.dark, ...theme.dark },
    }
  })

const getSwatchColors = (palette: Record<string, string>): ThemeColors['light'] => {
  const colors: ThemeColors['light'] = {}
  for (const name of THEME_CSS_VARS) {
    if (palette[name] !== undefined) {
      colors[name] = palette[name]
    }
  }
  return colors
}

/**
 * Returns the light and dark colors for a given css string
 *
 * Colors the css leaves out come from the base css, the way a partial theme renders on top of another one
 */
export function useThemeSwatches(
  css: MaybeRefOrGetter<string>,
  baseCss: MaybeRefOrGetter<string> = '',
): { colors: ComputedRef<ThemeColors> } {
  const palettes = useThemePalettes(css, baseCss)
  return {
    colors: computed(() => ({
      light: getSwatchColors(palettes.value.light),
      dark: getSwatchColors(palettes.value.dark),
    })),
  }
}
