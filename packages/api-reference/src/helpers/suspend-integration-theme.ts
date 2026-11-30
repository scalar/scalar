/** The same page can have several references which share the integration stylesheet. */
const suspendedThemes = new WeakMap<HTMLStyleElement, { media: string | null; references: number }>()

/** Suspend an integration stylesheet until the last active linked theme releases it. */
export const suspendIntegrationTheme = (style: HTMLStyleElement): (() => void) => {
  const state = suspendedThemes.get(style) ?? { media: style.getAttribute('media'), references: 0 }
  suspendedThemes.set(style, state)
  state.references += 1
  style.media = 'not all'

  return () => {
    state.references -= 1
    if (state.references > 0) {
      return
    }

    if (state.media === null) {
      style.removeAttribute('media')
    } else {
      style.media = state.media
    }
    suspendedThemes.delete(style)
  }
}
