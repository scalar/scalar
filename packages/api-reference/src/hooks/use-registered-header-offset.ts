import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { type Ref, ref, watch } from 'vue'

import {
  SCROLL_HEADER_ATTRIBUTE,
  SCROLL_HEADER_SELECTOR,
  getScrollContainers,
  getStickyHeaderOffset,
} from '@/helpers/lazy-bus'

const stylesheetSelector = 'style, link[rel~="stylesheet" i]'
const hostLayoutSelector = `${SCROLL_HEADER_SELECTOR}, ${stylesheetSelector}`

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
): { scrollport: HTMLElement | undefined; scrollportTop: number; visibleTop: number; visibleBottom: number } => {
  const { body, defaultView, documentElement, scrollingElement } = navigation.ownerDocument
  if (!defaultView) {
    return { scrollport: undefined, scrollportTop: 0, visibleTop: 0, visibleBottom: 0 }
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
  let visibleBottom = viewport.clientHeight || defaultView.innerHeight
  for (const ancestor of ancestors) {
    const bounds = ancestor.getBoundingClientRect()
    const scale = ancestor.offsetHeight ? bounds.height / ancestor.offsetHeight : 1
    const top = bounds.top + ancestor.clientTop * scale
    visibleTop = Math.max(visibleTop, top)
    visibleBottom = Math.min(visibleBottom, top + ancestor.clientHeight * scale)
    if (!scrollport && defaultView.getComputedStyle(ancestor).overflowY !== 'clip') {
      scrollport = ancestor
      scrollportTop = top
    }
  }

  return { scrollport, scrollportTop, visibleTop, visibleBottom }
}

type ReservationProbe = { container: HTMLElement; reservation: HTMLElement; sidebarChrome: HTMLElement }

/** Give percentages the same reference height as CSS sticky insets. */
const createReservationProbe = (document: Document): ReservationProbe => {
  const container = document.createElement('span')
  container.setAttribute('aria-hidden', 'true')
  container.style.cssText =
    'position: absolute; bottom: 100%; left: 0; width: 0; visibility: hidden; overflow: clip; contain: strict;'
  const reservation = document.createElement('span')
  reservation.style.cssText = 'display: block; height: var(--refs-manual-header-offset, 0px);'
  const sidebarChrome = document.createElement('span')
  sidebarChrome.style.cssText = 'display: block; height: var(--refs-sidebar-chrome-height, 0px);'
  container.append(reservation, sidebarChrome)
  return { container, reservation, sidebarChrome }
}

/** Measures the manual inset in local CSS pixels and the scale that maps it to the viewport. */
const measureStickyInset = (
  element: HTMLElement,
  { container, reservation, sidebarChrome }: ReservationProbe,
): {
  scrollportTop: number
  visibleTop: number
  visibleBottom: number
  manualInset: number
  sidebarChromeHeight: number
  scale: number
} => {
  const { scrollport, scrollportTop, visibleTop, visibleBottom } = getStickyScrollport(element)
  const { documentElement, scrollingElement } = element.ownerDocument
  const referenceHeight = (scrollport ?? scrollingElement ?? documentElement).clientHeight
  const height = `${referenceHeight}px`
  if (container.style.height !== height) {
    container.style.height = height
  }
  if (container.parentElement !== element) {
    element.append(container)
  }

  const view = element.ownerDocument.defaultView
  const manualInset = Number.parseFloat(view?.getComputedStyle(reservation).height ?? '') || 0
  const scale = referenceHeight > 0 ? container.getBoundingClientRect().height / referenceHeight || 1 : 1
  const sidebarChromeHeight = Number.parseFloat(view?.getComputedStyle(sidebarChrome).height ?? '') || 0
  return { scrollportTop, visibleTop, visibleBottom, manualInset, sidebarChromeHeight, scale }
}

/** Reserve the part of the navigation scrollport covered by headers outside this reference. */
export const useRegisteredHeaderOffset = (
  reference: Readonly<Ref<HTMLElement | null>>,
  layout: Readonly<Ref<HTMLElement | null>>,
  getNavigation: (layout: HTMLElement) => { element: HTMLElement; controls: HTMLElement[]; naturalTop: number } | null,
  getToolbar: (reference: HTMLElement) => HTMLElement | null,
): {
  navigationInset: Ref<number>
  navigationMaxHeight: Ref<number | undefined>
  toolbarInset: Ref<number | undefined>
} => {
  const navigationInset = ref(0)
  const navigationMaxHeight = ref<number>()
  const toolbarInset = ref<number>()

  watch(
    [reference, layout],
    ([root, card], _, onCleanup) => {
      navigationInset.value = 0
      navigationMaxHeight.value = undefined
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

      const clearOffsets = (): void => {
        toolbarProbe.container.remove()
        navigationInset.value = 0
        navigationMaxHeight.value = undefined
        toolbarInset.value = undefined
      }

      const scopes = new Set<Document | ShadowRoot>([document])
      for (const ancestor of getComposedAncestors(card)) {
        const scope = ancestor.getRootNode()
        if (isShadowRoot(scope)) {
          scopes.add(scope)
        }
      }

      const readHeaderRects = (header: HTMLElement): DOMRectReadOnly[] => {
        const bounds = headerRects.get(header) ?? header.getBoundingClientRect()
        const { pointerEvents, position, visibility } = window.getComputedStyle(header)
        if ((position !== 'fixed' && position !== 'sticky') || visibility !== 'visible') {
          return []
        }
        if (pointerEvents !== 'none') {
          return [bounds]
        }
        // A wrapper can make this header transparent without changing its computed opacity.
        if (!getComposedAncestors(header).some((ancestor) => window.getComputedStyle(ancestor).opacity === '0')) {
          return [bounds]
        }
        // Descendants can opt back into pointer events even when the header passes them through.
        return Array.from(header.querySelectorAll('*')).flatMap((child) => {
          const { pointerEvents, visibility } = window.getComputedStyle(child)
          if (pointerEvents === 'none' || visibility !== 'visible') {
            return []
          }
          return Array.from(child.getClientRects()).flatMap((rect) => {
            const left = Math.max(bounds.left, rect.left)
            const right = Math.min(bounds.right, rect.right)
            const top = Math.max(bounds.top, rect.top)
            const bottom = Math.min(bounds.bottom, rect.bottom)
            return left < right && top < bottom ? [new window.DOMRect(left, top, right - left, bottom - top)] : []
          })
        })
      }

      const measure = (): void => {
        const target = headers.length ? getNavigation(card) : null
        if (!target) {
          navigationProbe.container.remove()
          clearOffsets()
          return
        }
        const { element: navigation, controls, naturalTop } = target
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

        const { scrollportTop, visibleTop, visibleBottom, manualInset, sidebarChromeHeight, scale } =
          measureStickyInset(navigation, navigationProbe)
        const minimumBottom = Math.max(visibleTop, scrollportTop + manualInset * scale)
        const navigationBounds = navigation.getBoundingClientRect()
        const navigationTop = navigationBounds.top
        const targetRects = actions.flatMap((action) => Array.from(action.getClientRects()))
        const controlsBottom = targetRects.reduce((bottom, rect) => Math.max(bottom, rect.bottom), navigationTop)
        const chromeHeight = sidebarChromeHeight * scale
        const actionHeight = controlsBottom - navigationTop
        const clearanceHeight = chromeHeight + actionHeight
        const controlHitPoint = targetRects.reduce(
          (top, rect) => Math.min(top, rect.top + rect.height / 2),
          Number.POSITIVE_INFINITY,
        )
        const firstControlOffset = Number.isFinite(controlHitPoint) ? controlHitPoint - navigationTop : 0
        const toolbar = getToolbar(root)
        const toolbarHeight = toolbar?.getBoundingClientRect().height ?? 0
        // Keep the first control reachable in short panes, even when later actions need scrolling.
        const lastUsableInset = visibleBottom - Math.max(chromeHeight + firstControlOffset, toolbarHeight / 2, 1)
        const coverageRects = new Map(headers.map((header) => [header, readHeaderRects(header)]))
        const coveringRects = [...coverageRects]
          .flatMap(([header, rects]) => (header.contains(navigation) ? [] : rects))
          .filter((rect) => rect.right > navigationBounds.left && rect.left < navigationBounds.right)
          .sort((a, b) => a.top - b.top)
        const coversPoint = (rect: DOMRectReadOnly, x: number, y: number): boolean =>
          rect.left <= x && x < rect.right && rect.top <= y && y < rect.bottom
        const isActionReachable = (action: DOMRectReadOnly, bottom: number): boolean => {
          const top = Math.max(naturalTop, bottom + chromeHeight) + action.top - navigationTop
          const x = action.left + action.width / 2
          let cursor = Math.max(visibleTop, top)
          const end = Math.min(visibleBottom, top + action.height)
          if (cursor >= end) {
            return false
          }
          for (const rect of coveringRects) {
            if (rect.left > x || rect.right <= x || rect.bottom <= cursor) {
              continue
            }
            if (rect.top > cursor) {
              return true
            }
            cursor = rect.bottom
            if (cursor >= end) {
              return false
            }
          }
          return true
        }
        const headerOptions = {
          headers,
          requireCenter: false,
          getHeaderRects: (header: HTMLElement): readonly DOMRectReadOnly[] =>
            (coverageRects.get(header) ?? []).filter((rect) => rect.bottom <= lastUsableInset),
        }
        const getNavigationBottom = (bottom: number): number => {
          const options = { ...headerOptions, targetRects: targetRects.length ? targetRects : undefined }
          const offset = getStickyHeaderOffset(navigation, visibleTop, {
            ...options,
            minimumOffset: bottom - visibleTop,
            clearanceHeight,
          })
          const pinnedBottom = offset > bottom - visibleTop ? visibleTop + offset : bottom
          if (naturalTop <= pinnedBottom + chromeHeight) {
            return pinnedBottom
          }
          // A gapped header can overlap the controls while the navigation is still in flow.
          const naturalOffset = naturalTop - visibleTop
          const flowOffset = getStickyHeaderOffset(navigation, visibleTop, {
            ...options,
            minimumOffset: naturalOffset,
            clearanceHeight: actionHeight,
          })
          return flowOffset > naturalOffset ? visibleTop + flowOffset : pinnedBottom
        }
        let linkRects: DOMRectReadOnly[] | undefined
        const keepDisplacedLinksClear = (bottom: number): number => {
          const lowerHeaders = coveringRects.filter((rect) => rect.bottom > bottom && rect.bottom <= lastUsableInset)
          if (!lowerHeaders.length) {
            return bottom
          }
          const originalTop = Math.max(naturalTop, minimumBottom + chromeHeight)
          const movedTop = Math.max(naturalTop, bottom + chromeHeight)
          if (movedTop <= originalTop) {
            return bottom
          }
          linkRects ??= Array.from(navigation.querySelectorAll('a[href]')).flatMap((link) =>
            Array.from(link.getClientRects()),
          )
          let nextBottom = bottom
          for (const rect of linkRects) {
            const x = rect.left + rect.width / 2
            const y = rect.top + rect.height / 2 - navigationTop
            const originalY = originalTop + y
            const movedY = movedTop + y
            if (y < 0 || movedY >= visibleBottom || coveringRects.some((header) => coversPoint(header, x, originalY))) {
              continue
            }
            for (const header of lowerHeaders) {
              // Moving past the bar must leave the displaced link visible.
              if (
                Math.max(naturalTop, header.bottom + chromeHeight) + y < visibleBottom &&
                coversPoint(header, x, movedY)
              ) {
                nextBottom = Math.max(nextBottom, header.bottom)
              }
            }
          }
          return nextBottom
        }
        let bottom = getNavigationBottom(minimumBottom)
        if (bottom <= minimumBottom) {
          clearOffsets()
          return
        }

        const pinned = toolbar && measureStickyInset(toolbar, toolbarProbe)
        const toolbarMinimum = pinned
          ? Math.max(pinned.visibleTop, pinned.scrollportTop + pinned.manualInset * pinned.scale)
          : minimumBottom
        if (pinned) {
          bottom = Math.max(bottom, toolbarMinimum)
        }
        // Moving the toolbar or navigation can expose another registered header along the stack.
        while (true) {
          const previousBottom = bottom
          if (toolbar && pinned) {
            const minimumOffset = bottom - pinned.visibleTop
            const offset = getStickyHeaderOffset(toolbar, pinned.visibleTop, {
              ...headerOptions,
              minimumOffset,
              clearanceHeight: toolbarHeight,
            })
            if (offset > minimumOffset) {
              bottom = pinned.visibleTop + offset
            }
          }
          bottom = keepDisplacedLinksClear(getNavigationBottom(bottom))
          if (bottom <= previousBottom) {
            break
          }
        }

        // Check the whole proposed stack before choosing an inset. Controls can be blocked
        // at an intermediate bar and become reachable again below another registered bar.
        const initialActions = targetRects.map((action) => isActionReachable(action, minimumBottom))
        let reachableCount = initialActions.filter(Boolean).length
        let reachableBottom = minimumBottom
        const candidateBottoms = new Set([
          bottom,
          ...[...coverageRects.values()].flatMap((rects) => rects.map((rect) => rect.bottom)),
        ])
        for (const candidate of candidateBottoms) {
          if (candidate <= minimumBottom || candidate < toolbarMinimum || candidate > bottom) {
            continue
          }
          const actions = targetRects.map((action) => isActionReachable(action, candidate))
          if (initialActions.some((wasReachable, index) => wasReachable && !actions[index])) {
            continue
          }
          const count = actions.filter(Boolean).length
          if (count > reachableCount || (count === reachableCount && candidate > reachableBottom)) {
            reachableCount = count
            reachableBottom = candidate
          }
        }
        bottom = reachableBottom
        if (bottom <= minimumBottom) {
          clearOffsets()
          return
        }
        if (pinned) {
          toolbarInset.value = (bottom - pinned.scrollportTop) / pinned.scale
        } else {
          toolbarProbe.container.remove()
          toolbarInset.value = undefined
        }

        // Convert the visible edge back to the navigation's own sticky coordinate system.
        navigationInset.value = (bottom - scrollportTop) / scale
        const navigationTopAfterOffset = Math.max(naturalTop, bottom + chromeHeight)
        navigationMaxHeight.value = Math.max(0, visibleBottom - navigationTopAfterOffset) / scale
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
        if (target instanceof window.HTMLLinkElement && target.matches(stylesheetSelector)) {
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
          resizeObserver?.observe(navigationProbe.sidebarChrome)
          resizeObserver?.observe(toolbarProbe.reservation)
          observeStyles(card)
          observeHostLayout()
          // Host stylesheet edits can move a header without changing its visible ratio.
          for (const scope of scopes) {
            for (const stylesheet of scope.querySelectorAll(stylesheetSelector)) {
              if (!root.contains(stylesheet)) {
                styleObserver.observe(stylesheet, {
                  attributes: true,
                  characterData: true,
                  childList: true,
                  subtree: true,
                })
              }
            }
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
            ((record.type === 'attributes' &&
              (record.attributeName === SCROLL_HEADER_ATTRIBUTE || record.target instanceof window.HTMLLinkElement)) ||
              layoutParents.has(record.target) ||
              [...record.addedNodes, ...record.removedNodes].some(
                (node) =>
                  node instanceof window.Element &&
                  (node.matches(hostLayoutSelector) || node.querySelector(hostLayoutSelector)),
              )),
        )
        if (changed) {
          refreshHeaders()
        }
      })
      const scrollOptions = { capture: true, passive: true }
      const scheduleForHostHover = (event: Event): void => {
        if (!event.composedPath().includes(root)) {
          scheduleMeasure()
        }
      }
      // Pseudo-classes can reposition a header without changing its size or attributes.
      const layoutStateEvents = [
        'focusin',
        'focusout',
        'pointerdown',
        'pointerup',
        'pointercancel',
        'input',
        'change',
      ] as const
      for (const scope of scopes) {
        registryObserver.observe(scope, {
          attributes: true,
          attributeFilter: [SCROLL_HEADER_ATTRIBUTE, 'rel'],
          childList: true,
          subtree: true,
        })
        if (isShadowRoot(scope)) {
          scope.addEventListener('scroll', scheduleMeasure, scrollOptions)
        }
        scope.addEventListener('load', scheduleForStylesheet, true)
        scope.addEventListener('pointerover', scheduleForHostHover, scrollOptions)
        scope.addEventListener('pointerout', scheduleForHostHover, scrollOptions)
        for (const event of layoutStateEvents) {
          scope.addEventListener(event, scheduleMeasure, scrollOptions)
        }
        for (const event of motionEvents) {
          scope.addEventListener(event, scheduleForMotion, true)
        }
      }

      refreshHeaders()
      root.addEventListener('pointerenter', scheduleMeasure)
      root.addEventListener('pointerleave', scheduleMeasure)
      window.addEventListener('scroll', scheduleMeasure, scrollOptions)
      window.addEventListener('resize', scheduleMeasure, { passive: true })
      onCleanup(() => {
        registryObserver.disconnect()
        styleObserver.disconnect()
        resizeObserver?.disconnect()
        intersectionObserver?.disconnect()
        navigationProbe.container.remove()
        toolbarProbe.container.remove()
        root.removeEventListener('pointerenter', scheduleMeasure)
        root.removeEventListener('pointerleave', scheduleMeasure)
        for (const scope of scopes) {
          if (isShadowRoot(scope)) {
            scope.removeEventListener('scroll', scheduleMeasure, true)
          }
          scope.removeEventListener('load', scheduleForStylesheet, true)
          scope.removeEventListener('pointerover', scheduleForHostHover, true)
          scope.removeEventListener('pointerout', scheduleForHostHover, true)
          for (const event of layoutStateEvents) {
            scope.removeEventListener(event, scheduleMeasure, true)
          }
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

  return { navigationInset, navigationMaxHeight, toolbarInset }
}
