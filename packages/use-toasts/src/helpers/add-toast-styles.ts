import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'

import styles from '../components/toasts.css?inline'
import { getRenderRoot } from './get-render-root'

/** The stylesheet added to each root, so several toasters in one root share it */
const stylesheets = new WeakMap<Document | ShadowRoot, HTMLStyleElement>()

/**
 * Add the toast styles to the root an element renders into: its shadow root, or the document head
 *
 * Styles in the document do not reach into a shadow root, so a toaster embedded in a web component
 * needs its own copy. They stay when a toaster unmounts, as another one may still use them.
 */
export const addToastStyles = (element: Element): void => {
  const root = getRenderRoot(element)
  const target = isShadowRoot(root) ? root : root.head

  // A shadow host can be detached while its root still contains the stylesheet
  if (stylesheets.get(root)?.parentNode === target) {
    return
  }

  const stylesheet = element.ownerDocument.createElement('style')
  stylesheet.dataset.scalarToasts = ''
  stylesheet.textContent = styles

  // Vite puts the nonce on the meta element itself. The standalone build uses its content.
  const nonceMeta = element.ownerDocument.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')
  const nonce = nonceMeta?.nonce || nonceMeta?.content
  if (nonce) {
    stylesheet.nonce = nonce
  }

  // First in the root, so custom styles with the same specificity win
  target.prepend(stylesheet)
  stylesheets.set(root, stylesheet)
}
