import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { type Ref, ref, watch } from 'vue'

import { getScrollContainers, getStickyHeaderOffset } from '@/helpers/lazy-bus'

const HEADER_SELECTOR = '[data-scalar-scroll-header]'

/** Sticky positioning follows the rendered tree across slots and shadow hosts. */
const getComposedParent = (element: HTMLElement): HTMLElement | null => {
  const { assignedSlot, parentElement, parentNode } = element
  return (
    assignedSlot ??
    parentElement ??
    (isShadowRoot(parentNode) && parentNode.host instanceof HTMLElement ? parentNode.host : null)
  )
}

const hasContainment = (style: CSSStyleDeclaration): boolean =>
  (style.contain || 'none') !== 'none' ||
  (style.containerType || '').includes('size') ||
  (style.contentVisibility || 'visible') !== 'visible'

/** Match the scrollport CSS uses as the origin of the sticky inset. */
const getScrollportTop = (navigation: HTMLElement): number => {
  const [scrollport] = getScrollContainers(navigation, getComposedParent)
  const { body, defaultView, documentElement, scrollingElement } = navigation.ownerDocument
  if (!scrollport || !defaultView || scrollport === scrollingElement) {
    return 0
  }

  if (scrollport === body) {
    // Visible root overflow lets the body supply the viewport's overflow unless contained.
    const rootStyle = defaultView.getComputedStyle(documentElement)
    if (
      rootStyle.overflow === 'visible' &&
      !hasContainment(rootStyle) &&
      !hasContainment(defaultView.getComputedStyle(body))
    ) {
      return 0
    }
  }

  return scrollport.getBoundingClientRect().top + scrollport.clientTop
}

/** Reserve the part of the navigation scrollport covered by headers outside this reference. */
export const useRegisteredHeaderHeight = (
  reference: Readonly<Ref<HTMLElement | null>>,
  layout: Readonly<Ref<HTMLElement | null>>,
): Ref<number> => {
  const height = ref(0)

  watch(
    [reference, layout],
    ([root, card], _, onCleanup) => {
      height.value = 0
      const document = root?.ownerDocument
      const window = document?.defaultView
      if (!root || !card || !document || !window) {
        return
      }

      let headers: HTMLElement[] = []
      let frame: number | undefined
      let observedNavigation: HTMLElement | undefined

      const measure = (): void => {
        if (!headers.length) {
          height.value = 0
          return
        }

        const sidebar = card.querySelector<HTMLElement>(':scope > .t-doc__sidebar')
        const navigation = sidebar?.getClientRects().length
          ? sidebar
          : card.querySelector<HTMLElement>(':scope > .t-doc__header')
        if (!navigation?.getClientRects().length) {
          height.value = 0
          return
        }
        if (resizeObserver && navigation !== observedNavigation) {
          if (observedNavigation) {
            resizeObserver.unobserve(observedNavigation)
          }
          resizeObserver.observe(navigation)
          observedNavigation = navigation
        }

        const scrollportTop = getScrollportTop(navigation)
        const visibleTop = Math.max(0, scrollportTop)
        const manualOffset = Number.parseFloat(window.getComputedStyle(navigation).scrollMarginTop) || 0
        const minimumOffset = Math.max(0, scrollportTop + manualOffset - visibleTop)
        const offset = getStickyHeaderOffset(navigation, visibleTop, { headers, minimumOffset, requireCenter: false })

        // A sticky inset is relative to the scrollport, even when the page clips its top.
        height.value = offset > minimumOffset ? visibleTop + offset - scrollportTop : 0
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
      const headerObserver = new MutationObserver(scheduleMeasure)
      const refreshHeaders = (): void => {
        // The mobile bar, breadcrumbs and shell toolbar have their own layout offsets.
        headers = Array.from(document.querySelectorAll<HTMLElement>(HEADER_SELECTOR)).filter(
          (header) => !root.contains(header),
        )
        resizeObserver?.disconnect()
        observedNavigation = undefined
        headerObserver.disconnect()
        for (const header of headers) {
          resizeObserver?.observe(header, { box: 'border-box' })
          headerObserver.observe(header, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] })
        }
        if (headers.length) {
          resizeObserver?.observe(card)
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
                  node instanceof Element && (node.matches(HEADER_SELECTOR) || node.querySelector(HEADER_SELECTOR)),
              )),
        )
        if (changed) {
          refreshHeaders()
        }
      })
      registryObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-scalar-scroll-header'],
        childList: true,
        subtree: true,
      })

      refreshHeaders()
      window.addEventListener('scroll', scheduleMeasure, { capture: true, passive: true })
      window.addEventListener('resize', scheduleMeasure, { passive: true })
      onCleanup(() => {
        registryObserver.disconnect()
        headerObserver.disconnect()
        resizeObserver?.disconnect()
        window.removeEventListener('scroll', scheduleMeasure, true)
        window.removeEventListener('resize', scheduleMeasure)
        if (frame !== undefined) {
          window.cancelAnimationFrame(frame)
        }
      })
    },
    { flush: 'post' },
  )

  return height
}
