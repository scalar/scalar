import { generateHash } from '@scalar/helpers/string/generate-hash'

import { isHidden } from '@/helpers/is-hidden'
import type { TagsMap, TraverseSpecOptions } from '@/navigation/types'
import type { TraversedEntry, TraversedOperation, TraversedWebhook } from '@/schemas/navigation'

type Endpoint = TraversedOperation | TraversedWebhook

/** Give each colliding endpoint a stable anchor before its ID is used to persist sidebar order. */
export const disambiguateEndpointIds = (
  untagged: Endpoint[],
  tags: TagsMap,
  reservedIds: string[],
  generateId: TraverseSpecOptions['generateId'],
): void => {
  const endpointsById = new Map<string, { endpoint: Endpoint; tagName?: string }[]>()
  const collect = (entries: TraversedEntry[], tagName?: string): void => {
    for (const endpoint of entries) {
      if (endpoint.type !== 'operation' && endpoint.type !== 'webhook') {
        continue
      }

      const matches = endpointsById.get(endpoint.id)
      if (matches) {
        matches.push({ endpoint, tagName })
      } else {
        endpointsById.set(endpoint.id, [{ endpoint, tagName }])
      }
    }
  }

  collect(untagged)
  for (const [name, tag] of tags) {
    if (!isHidden(tag.tag)) {
      collect(tag.entries, name)
    }
  }

  // Reserve authored links up front so a fallback cannot take another endpoint's requested slug.
  const reserved = new Set(reservedIds)
  const used = new Set([...reserved, ...endpointsById.keys()])
  for (const [id, matches] of endpointsById) {
    if (matches.length === 1 && !reserved.has(id)) {
      continue
    }

    for (const { endpoint, tagName } of matches) {
      const identity = JSON.stringify([tagName, endpoint.ref])
      const base = `${id.replace(/\/+$/, '')}-${generateHash(identity)}`
      let candidate = base
      for (let suffix = 2; used.has(candidate); suffix++) {
        candidate = `${base}-${suffix}`
      }
      used.add(candidate)
      endpoint.id = candidate

      // Example links derive their anchors from the operation ID used by the reference.
      if (endpoint.type === 'operation') {
        for (const child of endpoint.children ?? []) {
          if (child.type === 'example') {
            child.id = generateId({ type: 'example', name: child.name, parentId: candidate })
          }
        }
      }
    }
  }
}
