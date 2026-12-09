import { unescapeJsonPointerSegment } from '@scalar/helpers/json/unescape-json-pointer-segment'
import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { resolveReferencePath } from '@scalar/json-magic/bundle'
import { getRaw } from '@scalar/json-magic/magic-proxy'
import {
  getPathItemOperation,
  getPathItemOperationKey,
} from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import {
  type NodeInput,
  followReferenceChain,
  getResolvedRef,
  mergeSiblingReferences,
} from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { OperationEntriesMap } from '@scalar/workspace-store/navigation'
import { resolveOpenApiDocument } from '@scalar/workspace-store/plugins/bundler'
import type { TraversedOperation, TraversedWebhook } from '@scalar/workspace-store/schemas/navigation'
import type { OpenApiDocument, OperationObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import type { ResolvedResponseLink } from './get-resolved-response-links'

/** Determine whether the reference names the current document, without loading another document. */
const getLocalFragment = (
  document: OpenApiDocument,
  reference: string,
  externalSource?: string | null,
): string | undefined => {
  const [resource, fragment] = reference.split('#', 2)
  if (!fragment) {
    return undefined
  }
  if (!resource && externalSource === undefined) {
    return fragment
  }

  const retrieval = document['x-scalar-original-source-url']?.split('#', 1)[0]
  try {
    const canonical = resolveOpenApiDocument(document, retrieval ?? '/')?.baseUri
    const base = canonical ?? retrieval
    if (!base) {
      return undefined
    }

    const source =
      typeof externalSource === 'string' ? resolveReferencePath(base, externalSource).split('#', 1)[0] : base
    // An absolute reference is independent of the source; a relative reference needs a known source.
    if (!source || (externalSource === null && !/^[a-z][a-z0-9+.-]*:/i.test(resource ?? ''))) {
      return undefined
    }
    const target = resource ? resolveReferencePath(source, resource) : source
    return target === canonical || target === retrieval ? fragment : undefined
  } catch {
    return undefined
  }
}

type NavigationOperation = TraversedOperation | TraversedWebhook
const getEntryOperation = (
  document: OpenApiDocument,
  entry: NavigationOperation,
): NodeInput<OperationObject> | undefined =>
  getPathItemOperation(
    entry.type === 'operation' ? getOwnEntry(document.paths, entry.path) : getOwnEntry(document.webhooks, entry.name),
    entry.method,
  )

/** Pick the first tag entry for a unique operation; several tags can expose the same operation. */
const getUniqueTarget = (
  entries: OperationEntriesMap,
  matches: (entry: NavigationOperation) => boolean,
): string | undefined => {
  let target: NavigationOperation | undefined
  for (const group of entries.values()) {
    for (const entry of group) {
      if (entry.ref === target?.ref || !matches(entry)) {
        continue
      }
      if (target) {
        return undefined
      }
      target = entry
    }
  }

  return target?.id
}

const getTargetByRef = (
  document: OpenApiDocument,
  entries: OperationEntriesMap,
  fragment: string,
): string | undefined => {
  let segments: string[]
  try {
    segments = decodeURIComponent(fragment).split('/')
  } catch {
    return undefined
  }

  const [root, collection] = segments
  const isComponent = collection === 'components' && segments[2] === 'pathItems'
  if (root !== '' || (collection !== 'paths' && collection !== 'webhooks' && !isComponent)) {
    return undefined
  }

  const [nameSegment, key, additionalMethod] = segments.slice(isComponent ? 3 : 2)
  if (nameSegment === undefined || !key) {
    return undefined
  }
  const name = unescapeJsonPointerSegment(nameSegment)
  const method = additionalMethod === undefined ? key : unescapeJsonPointerSegment(additionalMethod)
  if (getPathItemOperationKey(method) !== segments.slice(isComponent ? 4 : 3).join('/')) {
    return undefined
  }

  if (isComponent) {
    const pathItem = getOwnEntry(getResolvedRef(document.components)?.pathItems, name)
    const target = getRaw(followReferenceChain(getPathItemOperation(pathItem, method)).value)
    // An unused component has no route. A path item reused at several routes is ambiguous.
    return target
      ? getUniqueTarget(
          entries,
          (entry) =>
            entry.method === method &&
            getRaw(followReferenceChain(getEntryOperation(document, entry)).value) === target,
        )
      : undefined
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
  { link, externalSource }: ResolvedResponseLink,
): string | undefined => {
  if (link.operationRef) {
    const fragment = getLocalFragment(document, link.operationRef, externalSource)
    return fragment ? getTargetByRef(document, entries, fragment) : undefined
  }

  if (!link.operationId) {
    return undefined
  }

  return getUniqueTarget(entries, (entry) => {
    // Older serialized references lack this metadata, so read the loaded operation when available.
    const operationId =
      entry.operationId ?? getResolvedRef(getEntryOperation(document, entry), mergeSiblingReferences)?.operationId
    return operationId === link.operationId
  })
}
