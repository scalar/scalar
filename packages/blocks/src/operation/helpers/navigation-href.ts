import type { InjectionKey } from 'vue'

/** Supplied by hosts that can navigate to other documented operations. */
export const NAVIGATION_HREF: InjectionKey<(id: string) => string> = Symbol('navigation-href')
