import { unescapeJsonPointerSegment } from '@scalar/helpers/json/unescape-json-pointer-segment'
import {
  getPathItemOperation,
  getPathItemOperationKey,
} from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef, mergeSiblingReferences } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { OperationEntriesMap } from '@scalar/workspace-store/navigation'
import type { LinkObject, OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

/** Resolve only pointers to operations that have a navigation entry in this reference. */
const getTargetByRef = (entries: OperationEntriesMap, ref: string): string | undefined => {
  if (!ref.startsWith('#')) {
    return undefined
  }

  // Decode the URI fragment before interpreting JSON Pointer escapes, including
  // percent-encoded separators and path keys that contain a literal percent sign.
  let segments: string[]
  try {
    segments = decodeURIComponent(ref.slice(1)).split('/')
  } catch {
    return undefined
  }

  const [root, collection, nameSegment, key, additionalMethod] = segments
  if (root !== '' || (collection !== 'paths' && collection !== 'webhooks') || nameSegment === undefined || !key) {
    return undefined
  }

  const name = unescapeJsonPointerSegment(nameSegment)
  const method = additionalMethod === undefined ? key : unescapeJsonPointerSegment(additionalMethod)
  if (getPathItemOperationKey(method) !== segments.slice(3).join('/')) {
    return undefined
  }

  return entries
    .get(`${name}|${method}`)
    ?.find((entry) =>
      collection === 'paths'
        ? entry.type === 'operation' && entry.path === name && entry.method === method
        : entry.type === 'webhook' && entry.name === name && entry.method === method,
    )?.id
}

/** Use the actual navigation ID, including any slug overrides, for a documented target. */
export const getResponseLinkTarget = (
  document: OpenApiDocument,
  entries: OperationEntriesMap,
  link: LinkObject,
): string | undefined => {
  if (link.operationRef) {
    return getTargetByRef(entries, link.operationRef)
  }

  if (!link.operationId) {
    return undefined
  }

  // An operation under multiple tags has several entries for the same pointer.
  const matches = new Map<string, string>()
  for (const group of entries.values()) {
    for (const entry of group) {
      if (matches.has(entry.ref)) {
        continue
      }
      const pathItem = entry.type === 'operation' ? document.paths?.[entry.path] : document.webhooks?.[entry.name]
      const operation = getResolvedRef(getPathItemOperation(pathItem, entry.method), mergeSiblingReferences)
      if (operation?.operationId === link.operationId) {
        matches.set(entry.ref, entry.id)
      }
    }
  }

  return matches.size === 1 ? matches.values().next().value : undefined
}
