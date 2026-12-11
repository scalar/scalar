import type { TraversedEntry } from '@scalar/workspace-store/schemas/navigation'

import { makeHrefFromId } from './id-routing'

/** Build the host's URLs once for every loaded navigation entry. */
export const buildNavigationUrls = (
  entries: TraversedEntry[],
  basePath: string | undefined,
  isMultiDocument: boolean,
): ReadonlyMap<string, string> => {
  const urls = new Map<string, string>()
  const collect = (items: TraversedEntry[]): void => {
    for (const entry of items) {
      urls.set(entry.id, makeHrefFromId(entry.id, basePath, isMultiDocument))
      if ('children' in entry && entry.children) {
        collect(entry.children)
      }
    }
  }
  collect(entries)
  return urls
}
