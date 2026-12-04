import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'

/** Get the root an element renders into: its shadow root, or the document it belongs to */
export const getRenderRoot = (element: Element): Document | ShadowRoot => {
  const root = element.getRootNode()
  return isShadowRoot(root) ? root : element.ownerDocument
}
