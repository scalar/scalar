import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'

/** Sticky positioning follows the rendered tree across slots and shadow hosts. */
const getComposedParent = (element: HTMLElement): HTMLElement | null => {
  const { assignedSlot, parentElement, parentNode } = element
  const view = element.ownerDocument.defaultView
  return (
    assignedSlot ??
    parentElement ??
    (view && isShadowRoot(parentNode) && parentNode.host instanceof view.HTMLElement ? parentNode.host : null)
  )
}

/** Follow rendered ancestors across slots and shadow hosts. */
export const getComposedAncestors = (element: HTMLElement): HTMLElement[] => {
  const ancestors: HTMLElement[] = []
  for (let ancestor: HTMLElement | null = element; ancestor; ancestor = getComposedParent(ancestor)) {
    ancestors.push(ancestor)
  }
  return ancestors
}

const hasScrollableOverflow = (overflowY: string): boolean =>
  overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'hidden'

const hasPaintContainment = ({ contain, contentVisibility }: CSSStyleDeclaration): boolean =>
  /\b(paint|content|strict)\b/.test(contain) || contentVisibility === 'auto' || contentVisibility === 'hidden'

/** Finds potential scrollports and, on request, ancestors that only clip. */
export const getScrollContainers = (
  element: HTMLElement,
  {
    getParent = (element) => element.parentElement,
    includeClippingAncestors = false,
    boundary,
  }: {
    getParent?: (element: HTMLElement) => HTMLElement | null
    includeClippingAncestors?: boolean
    boundary?: HTMLElement | null
  } = {},
): HTMLElement[] => {
  const view = element.ownerDocument.defaultView
  if (!view) {
    return []
  }

  const containers: HTMLElement[] = []
  const root = boundary ?? element.ownerDocument.scrollingElement ?? element.ownerDocument.documentElement
  for (let parent = getParent(element); parent && parent !== boundary; parent = getParent(parent)) {
    if (parent === root) {
      continue
    }

    const style = view.getComputedStyle(parent)
    const { display, overflowY } = style
    if (display === 'inline' || display === 'contents') {
      continue
    }

    if (
      hasScrollableOverflow(overflowY) ||
      (includeClippingAncestors && (overflowY === 'clip' || hasPaintContainment(style)))
    ) {
      containers.push(parent)
    }
  }
  if (root instanceof view.HTMLElement) {
    containers.push(root)
  }
  return containers
}

const hasContainment = (style: CSSStyleDeclaration): boolean =>
  (style.contain || 'none') !== 'none' ||
  (style.containerType || '').includes('size') ||
  (style.contentVisibility || 'visible') !== 'visible'

/** Finds the sticky scrollport and its visible vertical bounds after ancestor clipping. */
export const getVisibleScrollport = (
  element: HTMLElement,
): { scrollport: HTMLElement | undefined; scrollportTop: number; visibleTop: number; visibleBottom: number } => {
  const { body, defaultView, documentElement, scrollingElement } = element.ownerDocument
  if (!defaultView) {
    return { scrollport: undefined, scrollportTop: 0, visibleTop: 0, visibleBottom: 0 }
  }

  const viewport = scrollingElement ?? documentElement
  const ancestors = getScrollContainers(element, {
    getParent: getComposedParent,
    includeClippingAncestors: true,
  }).filter((ancestor) => ancestor !== viewport)
  if (body && ancestors.at(-1) === body) {
    // Visible root overflow lets the body supply the viewport's overflow unless contained.
    const rootStyle = defaultView.getComputedStyle(documentElement)
    if (
      rootStyle.overflow === 'visible' &&
      !hasContainment(rootStyle) &&
      !hasContainment(defaultView.getComputedStyle(body))
    ) {
      ancestors.pop()
    }
  }

  let scrollport: HTMLElement | undefined
  let scrollportTop = 0
  let visibleTop = 0
  let visibleBottom = viewport.clientHeight || defaultView.innerHeight
  for (const ancestor of ancestors) {
    const bounds = ancestor.getBoundingClientRect()
    const scale = ancestor.offsetHeight ? bounds.height / ancestor.offsetHeight : 1
    const top = bounds.top + ancestor.clientTop * scale
    visibleTop = Math.max(visibleTop, top)
    visibleBottom = Math.min(visibleBottom, top + ancestor.clientHeight * scale)
    if (!scrollport && hasScrollableOverflow(defaultView.getComputedStyle(ancestor).overflowY)) {
      scrollport = ancestor
      scrollportTop = top
    }
  }

  return { scrollport, scrollportTop, visibleTop, visibleBottom }
}
