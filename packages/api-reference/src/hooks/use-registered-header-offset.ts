import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { type Ref, ref, watch } from 'vue'

import { SCROLL_HEADER_ATTRIBUTE, SCROLL_HEADER_SELECTOR, getStickyHeaderOffset } from '@/helpers/lazy-bus'
import { getComposedAncestors, getVisibleScrollport } from '@/helpers/scroll-containers'
import { selectRegisteredHeaderInset } from '@/helpers/select-registered-header-inset'

const stylesheetSelector = 'style, link[rel~="stylesheet" i]'
const hostLayoutSelector = `${SCROLL_HEADER_SELECTOR}, ${stylesheetSelector}`

const getActions = (element: HTMLElement): HTMLElement[] =>
  Array.from(element.querySelectorAll<HTMLElement>('button, a[href]')).filter((action) => !action.closest('dialog'))

type ReservationProbe = {
  container: HTMLElement
  reservation: HTMLElement
  configuredReservation: HTMLElement
  contentReservation: HTMLElement
  sidebarChrome: HTMLElement
}

/** Give percentages the same reference height as CSS sticky insets. */
const createReservationProbe = (document: Document): ReservationProbe => {
  const container = document.createElement('span')
  container.setAttribute('aria-hidden', 'true')
  container.style.cssText =
    'position: absolute; bottom: 100%; left: 0; width: 0; visibility: hidden; overflow: clip; contain: strict;'
  const reservation = document.createElement('span')
  reservation.style.cssText = 'display: block; height: var(--refs-manual-header-offset, 0px);'
  const configuredReservation = document.createElement('span')
  configuredReservation.style.cssText = 'display: block; height: var(--refs-configured-header-offset, 0px);'
  const contentReservation = document.createElement('span')
  contentReservation.style.cssText = 'display: block; height: var(--refs-content-reservation, 0px);'
  const sidebarChrome = document.createElement('span')
  sidebarChrome.style.cssText = 'display: block; height: var(--refs-sidebar-chrome-height, 0px);'
  container.append(reservation, configuredReservation, contentReservation, sidebarChrome)
  return { container, reservation, configuredReservation, contentReservation, sidebarChrome }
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
  const { scrollport, scrollportTop, visibleTop, visibleBottom } = getVisibleScrollport(element)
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
  content: Readonly<Ref<HTMLElement | null>>,
  getNavigation: (
    layout: HTMLElement,
  ) => { element: HTMLElement; controls: HTMLElement[]; naturalTop: number; isDesktop: boolean } | null,
  getToolbar: (reference: HTMLElement) => HTMLElement | null,
): {
  navigationInset: Ref<number>
  navigationMaxHeight: Ref<number | undefined>
  toolbarInset: Ref<number | undefined>
  contentInset: Ref<number | undefined>
  contentReservation: Ref<number>
} => {
  const navigationInset = ref(0)
  const navigationMaxHeight = ref<number>()
  const toolbarInset = ref<number>()
  const contentInset = ref<number>()
  const contentReservation = ref(0)

  watch(
    [reference, layout, content],
    ([root, card, renderedContent], _, onCleanup) => {
      navigationInset.value = 0
      navigationMaxHeight.value = undefined
      toolbarInset.value = undefined
      contentInset.value = undefined
      contentReservation.value = 0
      const document = root?.ownerDocument
      const window = document?.defaultView
      if (!root || !card || !document || !window) {
        return
      }

      let headers: HTMLElement[] = []
      let scrollTargets = new Set<EventTarget>()
      let frame: number | undefined
      let observedNavigation: HTMLElement | undefined
      let observedControls: HTMLElement[] = []
      const navigationProbe = createReservationProbe(document)
      const toolbarProbe = createReservationProbe(document)
      const contentProbe = createReservationProbe(document)
      const desktop = window.matchMedia?.('(width >= 1000px)')
      const headerRects = new Map<HTMLElement, DOMRectReadOnly>()

      const clearOffsets = (): void => {
        toolbarProbe.container.remove()
        navigationInset.value = 0
        navigationMaxHeight.value = undefined
        toolbarInset.value = undefined
        contentReservation.value = 0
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
        const toolbar = headers.length ? getToolbar(root) : null
        const coverageRects = new Map(headers.map((header) => [header, readHeaderRects(header)]))
        if (headers.length && renderedContent && desktop?.matches && !toolbar) {
          // A header can cover the content and the sidebar independently.
          const { scrollportTop, visibleTop, visibleBottom, sidebarChromeHeight, scale } = measureStickyInset(
            renderedContent,
            contentProbe,
          )
          const manualHeight = Number.parseFloat(window.getComputedStyle(contentProbe.contentReservation).height) || 0
          const manualBottom = scrollportTop + (manualHeight - sidebarChromeHeight) * scale
          const minimumOffset = Math.max(0, manualBottom - visibleTop)
          const offset = getStickyHeaderOffset(renderedContent, visibleTop, {
            headers,
            requireCenter: false,
            minimumOffset,
            getHeaderRects: (header) =>
              (coverageRects.get(header) ?? []).filter(
                (rect) => rect.bottom + sidebarChromeHeight * scale < visibleBottom,
              ),
          })
          contentInset.value =
            offset > minimumOffset ? (visibleTop + offset - scrollportTop) / scale + sidebarChromeHeight : undefined
        } else {
          contentProbe.container.remove()
          contentInset.value = undefined
        }
        if (!target) {
          navigationProbe.container.remove()
          clearOffsets()
          return
        }
        const { element: navigation, controls, naturalTop, isDesktop } = target
        const actions = controls.flatMap(getActions)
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
        const firstControlTop = targetRects.reduce((top, rect) => Math.min(top, rect.top), Number.POSITIVE_INFINITY)
        const firstControlOffset = Number.isFinite(firstControlTop) ? firstControlTop - navigationTop + 1 : 0
        const toolbarBounds = toolbar?.getBoundingClientRect()
        const toolbarHeight = toolbarBounds?.height ?? 0
        // Keep the first control reachable in short panes, even when later actions need scrolling.
        const lastUsableInset = visibleBottom - Math.max(chromeHeight + firstControlOffset, toolbarHeight / 2, 1)
        const coveringRects = [...coverageRects]
          .flatMap(([header, rects]) => (header.contains(navigation) ? [] : rects))
          .filter((rect) => rect.right > navigationBounds.left && rect.left < navigationBounds.right)
        const coversPoint = (rect: DOMRectReadOnly, x: number, y: number): boolean =>
          rect.left <= x && x < rect.right && rect.top <= y && y < rect.bottom
        const headerOptions = {
          headers,
          requireCenter: false,
          getHeaderRects: (header: HTMLElement): readonly DOMRectReadOnly[] =>
            (coverageRects.get(header) ?? []).filter((rect) => rect.bottom <= lastUsableInset),
        }
        const getNavigationBottom = (bottom: number): number => {
          const options = { ...headerOptions, targetRects: targetRects.length ? targetRects : undefined }
          // The layout inset is the floor here. Scroll margins apply to content jumps.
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

        // Apply the configured reservation when a registered header needs automatic clearance.
        const configuredInset =
          Number.parseFloat(window.getComputedStyle(navigationProbe.configuredReservation).height) || 0
        const configuredBottom = scrollportTop + configuredInset * scale
        if (configuredBottom <= lastUsableInset) {
          bottom = Math.max(bottom, configuredBottom)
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

        const hostRects = [...coverageRects].flatMap(([header, rects]) => (header.contains(root) ? [] : rects))
        const candidateBottoms = new Set([
          bottom,
          ...hostRects.map((rect) => rect.bottom).filter((candidate) => candidate <= bottom),
        ])
        const reachable = selectRegisteredHeaderInset(
          candidateBottoms,
          {
            actions: targetRects,
            headers: coveringRects,
            measuredTop: navigationTop,
            naturalTop,
            chromeHeight,
            visibleTop,
            visibleBottom,
            minimum: minimumBottom,
          },
          toolbar && pinned && toolbarBounds
            ? {
                actions: getActions(toolbar).flatMap((action) => Array.from(action.getClientRects())),
                headers: hostRects,
                bounds: toolbarBounds,
                measuredTop: toolbarBounds.top,
                naturalTop: root.getBoundingClientRect().top,
                chromeHeight: 0,
                visibleTop: pinned.visibleTop,
                visibleBottom: pinned.visibleBottom,
                minimum: toolbarMinimum,
              }
            : undefined,
        )
        bottom = reachable.navigationBottom
        if (bottom <= minimumBottom) {
          clearOffsets()
          return
        }
        if (pinned && reachable.toolbarBottom !== undefined) {
          toolbarInset.value = (reachable.toolbarBottom - pinned.scrollportTop) / pinned.scale
        } else {
          toolbarProbe.container.remove()
          toolbarInset.value = undefined
        }

        // A CSS size resolves the authored content reservation, including unitless zero.
        contentReservation.value =
          !isDesktop || toolbarInset.value !== undefined
            ? Number.parseFloat(window.getComputedStyle(navigationProbe.contentReservation).height) || 0
            : 0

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
        scrollTargets = new Set([card, ...headers].flatMap(getComposedAncestors))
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
          resizeObserver?.observe(navigationProbe.configuredReservation)
          resizeObserver?.observe(navigationProbe.contentReservation)
          resizeObserver?.observe(navigationProbe.sidebarChrome)
          resizeObserver?.observe(toolbarProbe.reservation)
          if (renderedContent) {
            resizeObserver?.observe(contentProbe.contentReservation)
            resizeObserver?.observe(contentProbe.sidebarChrome)
            observeStyles(renderedContent)
          }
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
      const refreshForSlotChange = ({ target }: Event): void => {
        // A slot can move the embed to another scrollport without moving it in the light DOM.
        if (target && scrollTargets.has(target)) {
          refreshHeaders()
        }
      }
      const scrollOptions = { capture: true, passive: true }
      const scheduleForScroll = ({ target }: Event): void => {
        if (target === document || target === window || (target && scrollTargets.has(target))) {
          scheduleMeasure()
          return
        }
        // Scrolling inside a registered header can move its pointer-enabled controls.
        if (
          target instanceof window.Node &&
          !root.contains(target) &&
          headers.some((header) => header.contains(target))
        ) {
          scheduleMeasure()
        }
      }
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
          scope.addEventListener('scroll', scheduleForScroll, scrollOptions)
          scope.addEventListener('slotchange', refreshForSlotChange)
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
      window.addEventListener('scroll', scheduleForScroll, scrollOptions)
      window.addEventListener('resize', scheduleMeasure, { passive: true })
      onCleanup(() => {
        registryObserver.disconnect()
        styleObserver.disconnect()
        resizeObserver?.disconnect()
        intersectionObserver?.disconnect()
        navigationProbe.container.remove()
        toolbarProbe.container.remove()
        contentProbe.container.remove()
        root.removeEventListener('pointerenter', scheduleMeasure)
        root.removeEventListener('pointerleave', scheduleMeasure)
        for (const scope of scopes) {
          if (isShadowRoot(scope)) {
            scope.removeEventListener('scroll', scheduleForScroll, true)
            scope.removeEventListener('slotchange', refreshForSlotChange)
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
        window.removeEventListener('scroll', scheduleForScroll, true)
        window.removeEventListener('resize', scheduleMeasure)
        if (frame !== undefined) {
          window.cancelAnimationFrame(frame)
        }
      })
    },
    { flush: 'post' },
  )

  return { navigationInset, navigationMaxHeight, toolbarInset, contentInset, contentReservation }
}
