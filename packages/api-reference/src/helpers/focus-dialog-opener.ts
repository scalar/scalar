import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'

/** Give an embedded dialog a focus return target in browsers that leave clicked buttons unfocused. */
export const focusDialogOpener = (element: EventTarget | null): void => {
  if (element instanceof HTMLElement && isShadowRoot(element.getRootNode())) {
    element.focus({ preventScroll: true })
  }
}
