import { isHttpMethod } from '@scalar/helpers/http/is-http-method'
import { isObject } from '@scalar/helpers/object/is-object'
import { makeUrlAbsolute } from '@scalar/helpers/url/make-url-absolute'
import { type LifecyclePlugin, visitDocumentNodes } from '@scalar/json-magic/bundle'
import { getRaw } from '@scalar/json-magic/magic-proxy'

import { DOCUMENTATION_BASE_URI, getDocumentationBaseUri } from '@/helpers/documentation-url'
import { getTagEntries } from '@/navigation/helpers/get-tag-entries'
import { resolveOpenApiDocument } from '@/plugins/bundler/openapi-document'
import type { TraversedDocument } from '@/schemas/navigation'
import { isAsyncApiDocument, isOpenApiDocument } from '@/schemas/type-guards'
import type { OpenApiDocument } from '@/schemas/v3.2/strict/openapi-document'

const usesDocumentationBases = (document: unknown): document is OpenApiDocument =>
  isOpenApiDocument(document) &&
  !isAsyncApiDocument(document) &&
  /^3\.[012]\./.test(document['x-original-oas-version'] ?? document.openapi)

const isOpenApi30 = (document: OpenApiDocument): boolean =>
  (document['x-original-oas-version'] ?? document.openapi).startsWith('3.0.')

const isWebOrigin = (origin: string): boolean => /^https?:\/\//i.test(origin)

type LinkVisitor = (
  owner: Record<string, unknown>,
  field: string,
  replace?: (owner: Record<string, unknown>) => void,
) => void

const visitLinkObject = (parent: Record<string, unknown>, field: string, visit: LinkVisitor): void => {
  const owner = parent[field]
  if (isObject(owner)) {
    visit(getRaw(owner), 'url', (value) => {
      getRaw(parent)[field] = value
    })
  }
}

const visitLinks = (node: Record<string, unknown>, path: readonly string[], visit: LinkVisitor): void => {
  visitLinkObject(node, 'externalDocs', visit)
  if (path.length === 1 && path[0] === 'info') {
    visit(getRaw(node), 'termsOfService')
    visitLinkObject(node, 'contact', visit)
    visitLinkObject(node, 'license', visit)
  }
}

const rememberBase =
  (origin: string, preserveExisting = true): LinkVisitor =>
  (owner, field, replace) => {
    const existing = owner[DOCUMENTATION_BASE_URI]
    if (typeof owner[field] !== 'string' || existing === origin || (preserveExisting && typeof existing === 'string')) {
      return
    }
    // An inline description can reuse one link object in schemas with different bases.
    if (replace) {
      replace({ ...owner, [DOCUMENTATION_BASE_URI]: origin })
    } else {
      owner[DOCUMENTATION_BASE_URI] = origin
    }
  }

/** Capture the URI base before bundling moves the node to a different resource. */
export const documentationLinks = (): LifecyclePlugin => {
  const chunkBases = new WeakMap<object, string>()
  return {
    type: 'lifecycle',
    onBeforeNodeProcess: (node, { origin, path, rootNode, inChunk, parentNode, referenceContext }) => {
      if (!usesDocumentationBases(rootNode)) {
        return
      }

      // Older chunks may lack annotations and arrive through a different host.
      const snapshotBase = inChunk ? getDocumentationBaseUri(rootNode) : undefined
      const parentBase =
        snapshotBase && parentNode ? (chunkBases.get(getRaw(parentNode)) ?? snapshotBase) : snapshotBase
      const id = referenceContext === 'schema' && typeof node.$id === 'string' ? node.$id : undefined
      const base = parentBase && id ? makeUrlAbsolute(id, { baseUrl: parentBase }) : (parentBase ?? origin)
      if (parentBase) {
        chunkBases.set(getRaw(node), base)
      }
      if (!isWebOrigin(base)) {
        return
      }

      const visit = rememberBase(base, inChunk === true)
      if (!isOpenApi30(rootNode)) {
        visitLinks(node, path, visit)
        return
      }

      if (referenceContext === 'path-item') {
        for (const [method, operation] of Object.entries(node)) {
          if (isHttpMethod(method) && isObject(operation)) {
            visitLinkObject(operation, 'externalDocs', visit)
          }
        }
      }
    },
  }
}

/** Restore bases for authored links and older workspace snapshots without relocating schemas. */
export const prepareDocumentationLinks = (document: unknown, source?: string): void => {
  if (!usesDocumentationBases(document) || isOpenApi30(document)) {
    return
  }
  const snapshotBase = getDocumentationBaseUri(document)
  visitDocumentNodes(
    document,
    snapshotBase ?? source ?? '/',
    (node, origin, path) => {
      if (isWebOrigin(origin)) {
        visitLinks(node, path, rememberBase(origin))
      }
    },
    snapshotBase ? undefined : resolveOpenApiDocument,
  )

  const origin = snapshotBase ?? resolveOpenApiDocument(document, source ?? '/')?.baseUri ?? source
  const navigation = document['x-scalar-navigation']
  if (navigation && origin && isWebOrigin(origin)) {
    if (source !== document['x-scalar-original-source-url']) {
      Reflect.set(getRaw(document), DOCUMENTATION_BASE_URI, origin)
    }
    prepareNavigationDocumentationLinks(navigation, origin)
  }
}

const visitNavigationLinks = (navigation: TraversedDocument, visit: (owner: Record<string, unknown>) => void): void => {
  for (const entries of getTagEntries(navigation).values()) {
    for (const entry of entries) {
      if (isObject(entry.externalDocs)) {
        visit(getRaw(entry.externalDocs))
      }
    }
  }
}

/** Older navigation snapshots store a display copy of each tag's documentation. */
export const prepareNavigationDocumentationLinks = (navigation: TraversedDocument, origin: string): void =>
  visitNavigationLinks(navigation, (owner) => rememberBase(origin)(owner, 'url'))

/** Remove link metadata from authored exports while preserving literal example data. */
export const removeDocumentationBases = (document: unknown): void => {
  if (!usesDocumentationBases(document)) {
    return
  }
  const clearBase = (owner: Record<string, unknown>): void => {
    delete owner[DOCUMENTATION_BASE_URI]
  }
  Reflect.deleteProperty(getRaw(document), DOCUMENTATION_BASE_URI)
  visitDocumentNodes(document, '/', (node, _origin, path) => visitLinks(node, path, clearBase))
  const navigation = document['x-scalar-navigation']
  if (navigation) {
    visitNavigationLinks(navigation, clearBase)
  }
}
