import type { Plugin } from 'vite'

/** Matches the browser check Tailwind puts around its fallback defaults, up to the opening brace. */
const FALLBACK_CONDITION = /(@layer properties\s*\{\s*)@supports[^{]+\{/g

/** Matches the names of the variables Tailwind registers as a length. */
const LENGTH_VARIABLE = /@property (--tw-[\w-]+)\s*\{\s*syntax:\s*"<length>"/g

/**
 * Makes Tailwind's utilities work inside a shadow root.
 *
 * Tailwind sets the defaults for its internal variables (`--tw-border-style: solid`) with `@property`,
 * which browsers ignore inside a shadow root. It also emits the same defaults as ordinary declarations,
 * but only lets old browsers use them, so this removes that check.
 *
 * We could set these defaults in our own reset (`@scalar/themes`) instead, but we would have to keep a copy
 * of every variable Tailwind uses, and a missing one would only show up in the embed. Reconsider that if
 * `style.css` ever needs to work in shadow roots other than our own element's.
 *
 * The fallback selects every element, so only use this for styles that stay inside a shadow root.
 * Add it after `tailwindcss()`.
 */
export const tailwindShadowRootDefaults = (): Plugin => ({
  name: 'scalar:tailwind-shadow-root-defaults',
  transform: {
    filter: { id: /\.css(?:$|\?)/ },
    handler(code): { code: string; map: null } | undefined {
      if (!code.includes('@property --tw-')) {
        return undefined
      }

      // Swap in a condition that is always true, so the closing brace still has a block to close
      const enabled = code.replace(FALLBACK_CONDITION, '$1@media all{')

      // Without the fallback, most borders would silently go missing again
      if (enabled === code) {
        this.error('Could not find the fallback for the Tailwind variable defaults. Has its output changed?')
      }

      // Tailwind shortens `0px` to `0`, which is only a length once registered. Unregistered, it makes
      // `calc(1px + var(--tw-ring-offset-width))` invalid and the ring disappears.
      const result = [...code.matchAll(LENGTH_VARIABLE)].reduce(
        (css, [, name]) => css.replace(new RegExp(`(?<=${name}:\\s*)0(?=\\s*[;}])`, 'g'), '0px'),
        enabled,
      )

      return { code: result, map: null }
    },
  },
})
