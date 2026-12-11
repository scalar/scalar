import type { InjectionKey, Ref } from 'vue'

/** Host URLs keyed by generated navigation ID, shared by links in the host's component tree. */
export const NAVIGATION_URLS: InjectionKey<Readonly<Ref<ReadonlyMap<string, string>>>> = Symbol('navigation-urls')
