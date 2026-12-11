import { NAVIGATION_URLS } from '@scalar/blocks/operation'
import { inject } from 'vue'

/** Use a host URL when available, falling back to the rendered section's anchor. */
export const useNavigationUrl = (): ((id: string) => string) => {
  const navigationUrls = inject(NAVIGATION_URLS, undefined)
  return (id) => navigationUrls?.value.get(id) ?? `#${encodeURIComponent(id)}`
}
