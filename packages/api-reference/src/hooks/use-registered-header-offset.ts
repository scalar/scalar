import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { type Ref, ref, watch } from 'vue'

import {
  SCROLL_HEADER_ATTRIBUTE,
  SCROLL_HEADER_SELECTOR,
  getScrollContainers,
  getStickyHeaderOffset,
} from '@/helpers/lazy-bus'

/** Sticky positioning follows the rendered tree across slots and shadow hosts. */
const getComposedParent = (element: HTMLElement): HTMLElement | null => {
  const { assignedSlot, parentElement, parentNode } = element
  return (
    assignedSlot ??
    parentElement ??
    (isShadowRoot(parentNode) && parentNode.host instanceof HTMLElement ? parentNode.host : null)
  )
}

const getComposedAncestors = (element: HTMLElement): HTMLElement[] => {
  const ancestors: HTMLElement[] = []
  for (let ancestor: HTMLElement | null = element; ancestor; ancestor = getComposedParent(ancestor)) {
    ancestors.push(ancestor)
  }
  return ancestors
}

const hasContainment = (style: CSSStyleDeclaration): boolean =>
  (style.contain || 'none') !== 'none' ||
  (style.containerType || '').includes('size') ||
  (style.contentVisibility || 'visible') !== 'visible'

/** Finds the sticky scrollport and the top edge that remains visible through its ancestors. */
const getStickyScrollport = (
  navigation: HTMLElement,
): { scrollport: HTMLElement | undefined; scrollportTop: number; visibleTop: number } => {
  const { body, defaultView, documentElement, scrollingElement } = navigation.ownerDocument
  if (!defaultView) {
    return { scrollport: undefined, scrollportTop: 0, visibleTop: 0 }
  }

  const viewport = scrollingElement ?? documentElement
  const ancestors = getScrollContainers(navigation, {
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
  for (const ancestor of ancestors) {
    const top = ancestor.getBoundingClientRect().top + ancestor.clientTop
    visibleTop = Math.max(visibleTop, top)
    if (!scrollport && defaultView.getComputedStyle(ancestor).overflowY !== 'clip') {
      scrollport = ancestor
      scrollportTop = top
    }
  }

  return { scrollport, scrollportTop, visibleTop }
}

/** Give percentages the same reference height as CSS sticky insets. */
const createReservationProbe = (document: Document): { container: HTMLElement; reservation: HTMLElement } => {
  const container = document.createElement('span')
  container.setAttribute('aria-hidden', 'true')
  container.style.cssText =
    'position: absolute; bottom: 100%; left: 0; width: 0; visibility: hidden; overflow: clip; contain: strict;'
  const reservation = document.createElement('span')
  reservation.style.cssText = 'display: block; height: var(--scalar-custom-header-height, 0px);'
  container.append(reservation)
  return { container, reservation }
}

/** Reserve the part of the navigation scrollport covered by headers outside this reference. */
export const useRegisteredHeaderOffset = (
  reference: Readonly<Ref<HTMLElement | null>>,
  layout: Readonly<Ref<HTMLElement | null>>,
  getNavigation: (layout: HTMLElement) => HTMLElement | null,
): Ref<number> => {
  const inset = ref(0)

  watch(
    [reference, layout],
    ([root, card], _, onCleanup) => {
      inset.value = 0
      const document = root?.ownerDocument
      const window = document?.defaultView
      if (!root || !card || !document || !window) {
        return
      }

      let headers: HTMLElement[] = []
      let frame: number | undefined
      let observedNavigation: HTMLElement | undefined
      const { container, reservation } = createReservationProbe(document)

      const scopes = new Set<Document | ShadowRoot>([document])
      for (const ancestor of getComposedAncestors(card)) {
        const scope = ancestor.getRootNode()
        if (isShadowRoot(scope)) {
          scopes.add(scope)
        }
      }

      const measure = (): void => {
        if (!headers.length) {
          inset.value = 0
          return
        }

        const navigation = getNavigation(card)
        if (!navigation) {
          container.remove()
          inset.value = 0
          return
        }
        if (resizeObserver && navigation !== observedNavigation) {
          if (observedNavigation) {
            resizeObserver.unobserve(observedNavigation)
          }
          resizeObserver.observe(navigation)
          observedNavigation = navigation
        }

        const { scrollport, scrollportTop, visibleTop } = getStickyScrollport(navigation)
        const viewport = document.scrollingElement ?? document.documentElement
        const referenceHeight = `${(scrollport ?? viewport).clientHeight}px`
        if (container.style.height !== referenceHeight) {
          container.style.height = referenceHeight
        }
        if (container.parentElement !== navigation) {
          navigation.append(container)
        }

        const manualOffset = Number.parseFloat(window.getComputedStyle(reservation).height) || 0
        const minimumOffset = Math.max(0, scrollportTop + manualOffset - visibleTop)
        const offset = getStickyHeaderOffset(navigation, visibleTop, { headers, minimumOffset, requireCenter: false })

        // A sticky inset is relative to the scrollport, even when the page clips its top.
        inset.value = offset > minimumOffset ? visibleTop + offset - scrollportTop : 0
      }

      const scheduleMeasure = (): void => {
        if (frame !== undefined || !headers.length) {
          return
        }
        frame = window.requestAnimationFrame(() => {
          frame = undefined
          measure()
        })
      }

      const resizeObserver = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(scheduleMeasure)
      const styleObserver = new MutationObserver(scheduleMeasure)
      const styleAttributes = { attributes: true, attributeFilter: ['class', 'style', 'hidden'] }
      const styleTargets = new Set<EventTarget>()
      const observeStyles = (element: HTMLElement): void => {
        for (const ancestor of getComposedAncestors(element)) {
          if (!styleTargets.has(ancestor)) {
            styleTargets.add(ancestor)
            styleObserver.observe(ancestor, styleAttributes)
          }
        }
      }

      const motionEvents = ['transitionend', 'transitioncancel', 'animationend', 'animationcancel'] as const
      const scheduleAfterMotion = (event: Event): void => {
        if (event.target && styleTargets.has(event.target)) {
          scheduleMeasure()
        }
      }

      const refreshHeaders = (): void => {
        // The mobile bar, breadcrumbs and shell toolbar have their own layout offsets.
        headers = [...scopes]
          .flatMap((scope) => Array.from(scope.querySelectorAll<HTMLElement>(SCROLL_HEADER_SELECTOR)))
          .filter((header) => !root.contains(header))
        resizeObserver?.disconnect()
        observedNavigation = undefined
        styleObserver.disconnect()
        styleTargets.clear()
        for (const header of headers) {
          resizeObserver?.observe(header, { box: 'border-box' })
          // A wrapper can reveal a registered header without changing its size.
          observeStyles(header)
        }
        if (headers.length) {
          resizeObserver?.observe(card)
          resizeObserver?.observe(reservation)
          observeStyles(card)
        } else {
          container.remove()
        }
        measure()
      }

      const registryObserver = new MutationObserver((records) => {
        // Ignore Scalar's lazy rendering and changes unrelated to header registration.
        const changed = records.some(
          (record) =>
            !root.contains(record.target) &&
            (record.type === 'attributes' ||
              [...record.addedNodes, ...record.removedNodes].some(
                (node) =>
                  node instanceof Element &&
                  (node.matches(SCROLL_HEADER_SELECTOR) || node.querySelector(SCROLL_HEADER_SELECTOR)),
              )),
        )
        if (changed) {
          refreshHeaders()
        }
      })
      const scrollOptions = { capture: true, passive: true }
      for (const scope of scopes) {
        registryObserver.observe(scope, {
          attributes: true,
          attributeFilter: [SCROLL_HEADER_ATTRIBUTE],
          childList: true,
          subtree: true,
        })
        if (isShadowRoot(scope)) {
          scope.addEventListener('scroll', scheduleMeasure, scrollOptions)
        }
        for (const event of motionEvents) {
          scope.addEventListener(event, scheduleAfterMotion, true)
        }
      }

      refreshHeaders()
      window.addEventListener('scroll', scheduleMeasure, scrollOptions)
      window.addEventListener('resize', scheduleMeasure, { passive: true })
      onCleanup(() => {
        registryObserver.disconnect()
        styleObserver.disconnect()
        resizeObserver?.disconnect()
        container.remove()
        for (const scope of scopes) {
          if (isShadowRoot(scope)) {
            scope.removeEventListener('scroll', scheduleMeasure, true)
          }
          for (const event of motionEvents) {
            scope.removeEventListener(event, scheduleAfterMotion, true)
          }
        }
        window.removeEventListener('scroll', scheduleMeasure, true)
        window.removeEventListener('resize', scheduleMeasure)
        if (frame !== undefined) {
          window.cancelAnimationFrame(frame)
        }
      })
    },
    { flush: 'post' },
  )

  return inset
}
