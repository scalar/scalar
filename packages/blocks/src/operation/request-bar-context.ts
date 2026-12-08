import type { InjectionKey, Ref } from 'vue'

/** Height available to the request bar below the reference and host headers. */
export const REQUEST_BAR_VIEWPORT_HEIGHT: InjectionKey<Readonly<Ref<number | undefined>>> =
  Symbol('request-bar-viewport-height')

/** Style and mode changes that can replace the request bar's foreground and background colors. */
export const REQUEST_BAR_THEME: InjectionKey<Readonly<Ref<readonly string[]>>> = Symbol('request-bar-theme')
