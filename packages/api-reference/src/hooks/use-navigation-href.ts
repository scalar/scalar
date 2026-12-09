import { NAVIGATION_HREF } from '@scalar/blocks/operation/reference'
import { inject } from 'vue'

export { NAVIGATION_HREF }

/** Standalone content uses its DOM anchors when no reference router is present. */
export const useNavigationHref = (): ((id: string) => string) =>
  inject(NAVIGATION_HREF, (id: string): string => `#${encodeURIComponent(id)}`)
