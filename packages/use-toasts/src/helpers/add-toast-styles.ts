import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'

import styles from '../components/toasts.css?inline'

/** The stylesheet added to each root, so several toasters in one root share it */
const stylesheets = new WeakMap<Document | ShadowRoot, HTMLStyleElement>()

/**
 * Add the toast styles to the root an element renders into: its shadow root, or the document head
 *
 * Styles in the document do not reach into a shadow root, so a toaster embedded in a web component
 * needs its own copy. They stay when a toaster unmounts, as another one may still use them.
 */
export const addToastStyles = (element: Element): void => {
  const node = element.getRootNode()
  const root = isShadowRoot(node) ? node : element.ownerDocument

  // The host page can drop the element, for example when it swaps the head on navigation
  if (stylesheets.get(root)?.isConnected) {
    return
  }

  const stylesheet = element.ownerDocument.createElement('style')
  stylesheet.dataset.scalarToasts = ''
  stylesheet.textContent = styles

  // Same tag the standalone build reads, so the styles also apply under a strict CSP
  const nonce = element.ownerDocument.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.content
  if (nonce) {
    stylesheet.nonce = nonce
  }

  // First in the root, so custom styles with the same specificity win
  const target = isShadowRoot(root) ? root : root.head
  target.prepend(stylesheet)
  stylesheets.set(root, stylesheet)
}
