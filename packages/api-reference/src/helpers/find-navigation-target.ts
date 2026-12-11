import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'

/** Find a reference-owned destination, skipping IDs supplied by Markdown authors. */
export const findNavigationTarget = (id: string, root: Element | null, selector = '[id]'): HTMLElement | null => {
  const tree = root?.getRootNode()
  const documentRoot = isShadowRoot(tree) ? tree : (root?.ownerDocument ?? document)
  const isNavigationTarget = (element: HTMLElement): boolean =>
    element.matches(selector) && !element.hasAttribute('data-scalar-markdown-anchor')
  const element = documentRoot.getElementById(id)
  if (!element || ((!root || root.contains(element)) && isNavigationTarget(element))) {
    return element
  }

  for (const candidate of (root ?? documentRoot).querySelectorAll<HTMLElement>(selector)) {
    if (candidate.id === id && isNavigationTarget(candidate)) return candidate
  }
  return null
}
