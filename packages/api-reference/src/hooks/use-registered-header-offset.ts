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
  const view = element.ownerDocument.defaultView
  return (
    assignedSlot ??
    parentElement ??
    (view && isShadowRoot(parentNode) && parentNode.host instanceof view.HTMLElement ? parentNode.host : null)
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
    const bounds = ancestor.getBoundingClientRect()
    const scale = ancestor.offsetHeight ? bounds.height / ancestor.offsetHeight : 1
    const top = bounds.top + ancestor.clientTop * scale
    visibleTop = Math.max(visibleTop, top)
    if (!scrollport && defaultView.getComputedStyle(ancestor).overflowY !== 'clip') {
      scrollport = ancestor
      scrollportTop = top
    }
  }

  return { scrollport, scrollportTop, visibleTop }
}

type ReservationProbe = { container: HTMLElement; reservation: HTMLElement }

/** Give percentages the same reference height as CSS sticky insets. */
const createReservationProbe = (document: Document): ReservationProbe => {
  const container = document.createElement('span')
  container.setAttribute('aria-hidden', 'true')
  container.style.cssText =
    'position: absolute; bottom: 100%; left: 0; width: 0; visibility: hidden; overflow: clip; contain: strict;'
  const reservation = document.createElement('span')
  reservation.style.cssText = 'display: block; height: var(--refs-manual-header-offset, 0px);'
  container.append(reservation)
  return { container, reservation }
}

/** Measures the manual inset in local CSS pixels and the scale that maps it to the viewport. */
const measureStickyInset = (
  element: HTMLElement,
  { container, reservation }: ReservationProbe,
): { scrollportTop: number; visibleTop: number; manualInset: number; scale: number } => {
  const { scrollport, scrollportTop, visibleTop } = getStickyScrollport(element)
  const { documentElement, scrollingElement } = element.ownerDocument
  const referenceHeight = (scrollport ?? scrollingElement ?? documentElement).clientHeight
  const height = `${referenceHeight}px`
  if (container.style.height !== height) {
    container.style.height = height
  }
  if (container.parentElement !== element) {
    element.append(container)
  }

  const manualInset =
    Number.parseFloat(element.ownerDocument.defaultView?.getComputedStyle(reservation).height ?? '') || 0
  const scale = referenceHeight > 0 ? container.getBoundingClientRect().height / referenceHeight || 1 : 1
  return { scrollportTop, visibleTop, manualInset, scale }
}

/** Reserve the part of the navigation scrollport covered by headers outside this reference. */
export const useRegisteredHeaderOffset = (
  reference: Readonly<Ref<HTMLElement | null>>,
  layout: Readonly<Ref<HTMLElement | null>>,
  getNavigation: (layout: HTMLElement) => { element: HTMLElement; controls: HTMLElement[] } | null,
  getToolbar: (reference: HTMLElement) => HTMLElement | null,
): { navigationInset: Ref<number>; toolbarInset: Ref<number | undefined> } => {
  const navigationInset = ref(0)
  const toolbarInset = ref<number>()

  watch(
    [reference, layout],
    ([root, card], _, onCleanup) => {
      navigationInset.value = 0
      toolbarInset.value = undefined
      const document = root?.ownerDocument
      const window = document?.defaultView
      if (!root || !card || !document || !window) {
        return
      }

      let headers: HTMLElement[] = []
      let frame: number | undefined
      let observedNavigation: HTMLElement | undefined
      let observedControls: HTMLElement[] = []
      const navigationProbe = createReservationProbe(document)
      const toolbarProbe = createReservationProbe(document)
      const headerRects = new Map<HTMLElement, DOMRectReadOnly>()
      const getHeaderRect = (header: HTMLElement): DOMRectReadOnly =>
        headerRects.get(header) ?? header.getBoundingClientRect()

      const clearOffsets = (): void => {
        toolbarProbe.container.remove()
        navigationInset.value = 0
        toolbarInset.value = undefined
      }

      const scopes = new Set<Document | ShadowRoot>([document])
      for (const ancestor of getComposedAncestors(card)) {
        const scope = ancestor.getRootNode()
        if (isShadowRoot(scope)) {
          scopes.add(scope)
        }
      }

      const canCoverNavigation = (header: HTMLElement): boolean => {
        if (window.getComputedStyle(header).pointerEvents !== 'none') {
          return true
        }
        // A wrapper can make this header transparent without changing its computed opacity.
        if (!getComposedAncestors(header).some((ancestor) => window.getComputedStyle(ancestor).opacity === '0')) {
          return true
        }
        // Descendants can opt back into pointer events even when the header passes them through.
        return Array.from(header.querySelectorAll('*')).some((child) => {
          const { pointerEvents, visibility } = window.getComputedStyle(child)
          return pointerEvents !== 'none' && visibility === 'visible' && child.getClientRects().length > 0
        })
      }

      const measure = (): void => {
        const target = headers.length ? getNavigation(card) : null
        if (!target) {
          navigationProbe.container.remove()
          clearOffsets()
          return
        }
        const { element: navigation, controls } = target
        const actions = controls.flatMap((control) =>
          Array.from(control.querySelectorAll<HTMLElement>('button, a[href]')).filter(
            (action) => !action.closest('dialog'),
          ),
        )
        const currentControls = [...controls, ...actions]
        if (resizeObserver && navigation !== observedNavigation) {
          if (observedNavigation) {
            resizeObserver.unobserve(observedNavigation)
          }
          resizeObserver.observe(navigation)
          observedNavigation = navigation
        }
        if (resizeObserver) {
          for (const control of observedControls) {
            if (!currentControls.includes(control)) {
              resizeObserver.unobserve(control)
            }
          }
          for (const control of currentControls) {
            if (!observedControls.includes(control)) {
              resizeObserver.observe(control)
            }
          }
          observedControls = currentControls
        }

        const { scrollportTop, visibleTop, manualInset, scale } = measureStickyInset(navigation, navigationProbe)
        const minimumOffset = Math.max(0, scrollportTop + manualInset * scale - visibleTop)
        const navigationTop = navigation.getBoundingClientRect().top
        const targetRects = actions.flatMap((action) => Array.from(action.getClientRects()))
        const controlsBottom = targetRects.reduce((bottom, rect) => Math.max(bottom, rect.bottom), navigationTop)
        const toolbar = getToolbar(root)
        const toolbarHeight = toolbar?.getBoundingClientRect().height ?? 0
        const visibleHeaders = headers.filter(canCoverNavigation)
        const offset = getStickyHeaderOffset(navigation, visibleTop, {
          headers: visibleHeaders,
          minimumOffset,
          requireCenter: false,
          clearanceHeight: toolbarHeight + Math.max(0, controlsBottom - navigationTop),
          targetRects: targetRects.length ? targetRects : undefined,
          getHeaderRect,
        })
        if (offset <= minimumOffset) {
          clearOffsets()
          return
        }

        let bottom = visibleTop + offset
        if (toolbar) {
          // A displaced toolbar can meet headers farther across the page than the sidebar.
          const pinned = measureStickyInset(toolbar, toolbarProbe)
          const minimum = Math.max(bottom, pinned.scrollportTop + pinned.manualInset * pinned.scale) - pinned.visibleTop
          const coverage = getStickyHeaderOffset(toolbar, pinned.visibleTop, {
            headers: visibleHeaders,
            minimumOffset: minimum,
            requireCenter: false,
            clearanceHeight: toolbarHeight,
            getHeaderRect,
          })
          bottom = pinned.visibleTop + Math.max(minimum, coverage)
          toolbarInset.value = (bottom - pinned.scrollportTop) / pinned.scale
        } else {
          toolbarProbe.container.remove()
          toolbarInset.value = undefined
        }

        // Convert the visible edge back to the navigation's own sticky coordinate system.
        navigationInset.value = (bottom - scrollportTop) / scale
      }

      const movingElements = new Set<Element>()
      const scheduleMeasure = (): void => {
        if (frame !== undefined || !headers.length) {
          return
        }
        frame = window.requestAnimationFrame(() => {
          frame = undefined
          if (intersectionObserver) {
            // Ask the browser for fresh clipping rectangles even when the visible ratio stays steady.
            for (const header of headers) {
              intersectionObserver.unobserve(header)
              intersectionObserver.observe(header)
            }
          } else {
            measure()
          }
          for (const element of movingElements) {
            const isMoving = element
              .getAnimations()
              .some(
                (animation) =>
                  (animation.pending || animation.playState === 'running') &&
                  animation.effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY,
              )
            if (!styleTargets.has(element) || !isMoving) {
              movingElements.delete(element)
            }
          }
          if (movingElements.size) {
            scheduleMeasure()
          }
        })
      }

      const intersectionObserver = window.IntersectionObserver
        ? new window.IntersectionObserver((entries) => {
            for (const entry of entries) {
              if (entry.target instanceof window.HTMLElement && headers.includes(entry.target)) {
                headerRects.set(entry.target, entry.intersectionRect)
              }
            }
            measure()
          })
        : undefined
      const resizeObserver = window.ResizeObserver ? new window.ResizeObserver(scheduleMeasure) : undefined
      const styleObserver = new window.MutationObserver(scheduleMeasure)
      const styleTargets = new Set<EventTarget>()
      const layoutParents = new Set<Node>()
      const observeStyles = (element: HTMLElement): void => {
        for (const ancestor of getComposedAncestors(element)) {
          if (!styleTargets.has(ancestor)) {
            styleTargets.add(ancestor)
            // Host CSS can use any attribute to control visibility or positioning.
            styleObserver.observe(ancestor, { attributes: true })
          }
        }
      }

      const observeHostLayout = (): void => {
        for (const ancestor of getComposedAncestors(root)) {
          const parent = ancestor.parentNode
          if (parent) {
            layoutParents.add(parent)
          }
          if (ancestor !== root) {
            resizeObserver?.observe(ancestor)
          }
          const siblings =
            ancestor.assignedSlot?.assignedElements({ flatten: true }) ??
            (parent instanceof window.Element || isShadowRoot(parent) ? Array.from(parent.children) : [])
          for (const sibling of siblings) {
            if (sibling !== ancestor && sibling instanceof window.HTMLElement) {
              resizeObserver?.observe(sibling)
              observeStyles(sibling)
            }
          }
        }
      }

      const motionEvents = [
        'transitionrun',
        'transitionend',
        'transitioncancel',
        'animationstart',
        'animationend',
        'animationcancel',
      ] as const
      const scheduleForMotion = (event: Event): void => {
        const { target, type } = event
        if (target instanceof window.Element && styleTargets.has(target)) {
          if (typeof target.getAnimations === 'function' && (type === 'transitionrun' || type === 'animationstart')) {
            movingElements.add(target)
          }
          scheduleMeasure()
        }
      }

      const scheduleForStylesheet = ({ target }: Event): void => {
        if (target instanceof window.HTMLLinkElement && target.relList.contains('stylesheet')) {
          scheduleMeasure()
        }
      }

      const refreshHeaders = (): void => {
        // The mobile bar, breadcrumbs and shell toolbar have their own layout offsets.
        headers = [...scopes]
          .flatMap((scope) => Array.from(scope.querySelectorAll<HTMLElement>(SCROLL_HEADER_SELECTOR)))
          .filter((header) => !root.contains(header))
        resizeObserver?.disconnect()
        intersectionObserver?.disconnect()
        headerRects.clear()
        observedNavigation = undefined
        observedControls = []
        styleObserver.disconnect()
        styleTargets.clear()
        layoutParents.clear()
        for (const header of headers) {
          resizeObserver?.observe(header, { box: 'border-box' })
          intersectionObserver?.observe(header)
          // A wrapper can reveal a registered header without changing its size.
          observeStyles(header)
          styleObserver.observe(header, { attributes: true, childList: true, subtree: true })
        }
        if (headers.length) {
          resizeObserver?.observe(card)
          resizeObserver?.observe(navigationProbe.reservation)
          resizeObserver?.observe(toolbarProbe.reservation)
          observeStyles(card)
          observeHostLayout()
          // A late host stylesheet can move a header without changing its size or visible ratio.
          if (document.head) {
            styleObserver.observe(document.head, {
              attributes: true,
              characterData: true,
              childList: true,
              subtree: true,
            })
          }
        }
        if (!intersectionObserver || !headers.length) {
          measure()
        }
      }

      const registryObserver = new window.MutationObserver((records) => {
        // Ignore Scalar's lazy rendering and changes unrelated to header registration.
        const changed = records.some(
          (record) =>
            !root.contains(record.target) &&
            (record.type === 'attributes' ||
              layoutParents.has(record.target) ||
              [...record.addedNodes, ...record.removedNodes].some(
                (node) =>
                  node instanceof window.Element &&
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
        scope.addEventListener('load', scheduleForStylesheet, true)
        for (const event of motionEvents) {
          scope.addEventListener(event, scheduleForMotion, true)
        }
      }

      refreshHeaders()
      window.addEventListener('scroll', scheduleMeasure, scrollOptions)
      window.addEventListener('resize', scheduleMeasure, { passive: true })
      onCleanup(() => {
        registryObserver.disconnect()
        styleObserver.disconnect()
        resizeObserver?.disconnect()
        intersectionObserver?.disconnect()
        navigationProbe.container.remove()
        toolbarProbe.container.remove()
        for (const scope of scopes) {
          if (isShadowRoot(scope)) {
            scope.removeEventListener('scroll', scheduleMeasure, true)
          }
          scope.removeEventListener('load', scheduleForStylesheet, true)
          for (const event of motionEvents) {
            scope.removeEventListener(event, scheduleForMotion, true)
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

  return { navigationInset, toolbarInset }
}
