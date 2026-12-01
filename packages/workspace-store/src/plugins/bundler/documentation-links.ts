import { isObject } from '@scalar/helpers/object/is-object'
import type { LifecyclePlugin } from '@scalar/json-magic/bundle'
import { getRaw } from '@scalar/json-magic/magic-proxy'

import { DOCUMENTATION_BASE_URI } from '@/helpers/documentation-url'
import { isOpenApiDocument } from '@/schemas/type-guards'

const rememberBase = (object: unknown, key: string, origin: string): void => {
  if (isObject(object) && typeof object[key] === 'string') {
    getRaw(object)[DOCUMENTATION_BASE_URI] = origin
  }
}

/** Capture the URI base before linking schemas and operations moves them into the workspace. */
export const documentationLinks = (): LifecyclePlugin => ({
  type: 'lifecycle',
  onBeforeNodeProcess: (node, { origin, path, rootNode }) => {
    if (
      !isOpenApiDocument(rootNode) ||
      !/^3\.[12]\./.test(rootNode['x-original-oas-version'] ?? rootNode.openapi) ||
      !/^https?:\/\//i.test(origin)
    ) {
      return
    }

    // The owner supplies the lexical base, including any enclosing Schema Object's $id.
    rememberBase(node.externalDocs, 'url', origin)
    if (path.length === 1 && path[0] === 'info') {
      rememberBase(node, 'termsOfService', origin)
      rememberBase(node.contact, 'url', origin)
      rememberBase(node.license, 'url', origin)
    }
  },
})
