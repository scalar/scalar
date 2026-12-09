import type { InjectionKey, Ref } from 'vue'

/** Height available to the request bar below the reference and host headers. */
export const REQUEST_BAR_VIEWPORT_HEIGHT: InjectionKey<Readonly<Ref<number | undefined>>> =
  Symbol('request-bar-viewport-height')

/**
 * Style and mode changes that can replace the request bar's foreground and background colors. The bar
 * measures its colors again only when this changes, so a renderer that can switch palettes must
 * provide it. The API reference, the Operation block and the `Operation` of `@scalar/api-reference`
 * (for a host that provides nothing) all do.
 */
export const REQUEST_BAR_THEME: InjectionKey<Readonly<Ref<readonly string[]>>> = Symbol('request-bar-theme')
