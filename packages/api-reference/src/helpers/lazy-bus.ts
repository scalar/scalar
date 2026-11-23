import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { watchDebounced } from '@vueuse/core'
import { nanoid } from 'nanoid'
import { type ShallowRef, computed, nextTick, onBeforeUnmount, reactive, ref } from 'vue'

import { getReferenceScrollPane, getScrollportTop } from '../hooks/use-reference-scroll-pane'
import { type ResponsePropertyLink, getSchemaParamsFromId } from './id-routing'
import { getScrollContainers, getVisibleScrollport } from './scroll-containers'

/**
 * List of items that are in the priority queue and will be rendered first (e.g. scroll target).
 */
const priorityQueue = reactive<Set<string>>(new Set())
/** List of items that are pending to be loaded (in viewport overscan). */
const pendingQueue = reactive<Set<string>>(new Set())
/** List of items that are already loaded and stay mounted (no eviction). */
const readyQueue = reactive<Set<string>>(new Set())
/**
 * Flag to indicate if the lazy bus is currently running
 * Blocks ID changes while running
 */
const isRunning = ref(false)

/** How long tryScroll keeps retrying to find the element (ms). */
const SCROLL_RETRY_MS = 3000

/** Allow delayed layout work to finish after the lazy queue has drained. */
const SCROLL_SETTLE_MS = 150

/** Tracks when the initial load is complete. */
export const firstLazyLoadComplete = ref(false)

/**
 * The id of the element we are currently scrolling to (the anchor target).
 *
 * Custom layouts should observe this ref without assigning to it. Use
 * scrollToLazy to navigate so the lazy bus can manage the scroll lifecycle.
 *
 * Schema properties live inside collapsible disclosures that are not part of the
 * navigation tree, so the lazy bus cannot expand them the way it expands sidebar
 * parents. Instead we publish the active target here and let each collapsible
 * schema disclosure open itself when its breadcrumb is on the path to the target.
 * This is what makes deep links to hidden (collapsed) schema properties work.
 */
export const scrollTargetId = ref<string>('')

/**
 * Whether the live scroll target is `path` itself or something inside it.
 *
 * Shared rather than re-spelled per surface, because every caller has to agree
 * on the same rule: a literal `.` separates segments, and the prefix must end
 * on a segment boundary or `user` would claim a deep link to `username`.
 * Returns false for an empty path, so a node with no breadcrumb never matches.
 */
export const isOnScrollTargetPath = (path: string | undefined): boolean => {
  const target = scrollTargetId.value

  if (!path || !target) {
    return false
  }

  return target === path || target.startsWith(`${path}.`)
}

/**
 * Clears the scroll target once we are done with it, so a stale target cannot
 * re-open a disclosure the user later collapsed (or that remounts). Guarded by
 * the id so a newer navigation that started during the scroll retry is kept.
 */
const clearScrollTarget = (id: string): void => {
  if (scrollTargetId.value === id) {
    scrollTargetId.value = ''
  }
}

/** List of unique identifiers that are blocking intersection */
const intersectionBlockers = reactive<Set<string>>(new Set())

const onRenderComplete = new Set<() => void>()

/**
 * Cancels the navigation that currently holds the page on its target.
 * Only one navigation can own the scroll position, so a newer one ends the older freeze.
 */
let cancelActiveScroll: (() => void) | undefined

/** Cached content heights so placeholders can match when not rendered. */
const lazyPlaceholderHeights = reactive<Map<string, number>>(new Map())

export const getLazyPlaceholderHeight = (id: string): number | undefined => lazyPlaceholderHeights.get(id)

export const setLazyPlaceholderHeight = (id: string, height: number): void => {
  if (!Number.isFinite(height) || height <= 0) {
    return
  }
  lazyPlaceholderHeights.set(id, Math.round(height))
}

/** Adds a one time callback to be executed when the lazy bus has finished loading */
const addLazyCompleteCallback = (callback: (() => void) | undefined) => {
  if (callback) {
    onRenderComplete.add(callback)
  }
}

type UnblockFn = (immediate?: boolean) => void

/**
 * Blocks intersection until the returned unblock callback is run.
 * Prevents scroll jump while we render new lazy content.
 */
export const blockIntersection = (): UnblockFn => {
  const blockId = nanoid()
  intersectionBlockers.add(blockId)

  const unblock = (): void => {
    intersectionBlockers.delete(blockId)
  }
  return (immediate) => {
    if (immediate) {
      unblock()
    } else {
      // Let navigation finish scrolling before enabling intersection again.
      setTimeout(unblock, 100)
    }
  }
}

/** If there are any pending blocking operations we disable intersection */
export const intersectionEnabled = computed(() => intersectionBlockers.size === 0)

/**
 * Processes the full queue: priority first, then pending. Blocks intersection while
 * rendering so the viewport does not jump. No eviction — items stay in readyQueue.
 */
const runLazyBus = () => {
  // We always render the lazy bus when the window is undefined (see useLazyBus)
  if (typeof window === 'undefined') {
    return
  }

  if (isRunning.value) {
    return
  }

  isRunning.value = true

  /**
   * Sets all the pending elements into the ready queue
   * After waiting for Vue to update the DOM we execute the callbacks and unblock intersection
   */
  const processQueue = async () => {
    const priorityIds = [...priorityQueue]
    const pendingIds = [...pendingQueue]

    if (priorityIds.length === 0 && pendingIds.length === 0) {
      onRenderComplete.forEach((fn) => fn())
      onRenderComplete.clear()
      isRunning.value = false
      firstLazyLoadComplete.value = true
      return
    }

    for (const id of priorityIds) {
      readyQueue.add(id)
      priorityQueue.delete(id)
    }
    for (const id of pendingIds) {
      readyQueue.add(id)
      pendingQueue.delete(id)
    }

    await nextTick()

    onRenderComplete.forEach((fn) => fn())
    onRenderComplete.clear()
    isRunning.value = false
    firstLazyLoadComplete.value = true
  }

  if (window.requestIdleCallback) {
    window.requestIdleCallback(processQueue, { timeout: 1500 })
  } else {
    void nextTick(processQueue)
  }
}

/**
 * Run the lazy bus when the queue changes and is not currently running
 * Debounce so that multiple changes to the queue are batched together
 *
 * We must run when the priority queue changes because we rely on finish callbacks
 * anytime we request potentially lazy elements. If we don't run when the priority queue changes
 * we may not have a finish callback even though the element is set to load.
 */
watchDebounced(
  [() => pendingQueue.size, () => priorityQueue.size, () => isRunning.value],
  () => {
    if ((pendingQueue.size > 0 || priorityQueue.size > 0) && !isRunning.value) {
      runLazyBus()
    }
  },
  { debounce: 300, maxWait: 1500 },
)

/**
 * We only make elements pending if they are not already in the priority or ready queue
 */
const addToPendingQueue = (id: string | undefined) => {
  if (id && !readyQueue.has(id) && !priorityQueue.has(id)) {
    pendingQueue.add(id)
  }
}

/**
 * Add elements to the priority queue for immediate rendering.
 * We allow adding items already in readyQueue so that callbacks are still triggered,
 * but processQueue will skip actual re-rendering for items already ready.
 */
export const addToPriorityQueue = (id: string | undefined) => {
  if (id && !priorityQueue.has(id)) {
    priorityQueue.add(id)
  }
}

/**
 * Request an item to be rendered (e.g. when it re-enters the overscan zone).
 */
export const requestLazyRender = (id: string | undefined, priority = false): void => {
  if (!id || readyQueue.has(id)) {
    return
  }
  if (priority) {
    addToPriorityQueue(id)
  } else {
    addToPendingQueue(id)
  }
  if (!isRunning.value) {
    runLazyBus()
  }
}

/**
 * Schedules a single run of the lazy bus so that documents with no Lazy components
 * (e.g. no operations, tags, or models) still get firstLazyLoadComplete set and the
 * full-viewport placeholder can be hidden. Call from content root on mount.
 */
export const scheduleInitialLoadComplete = (): void => {
  if (typeof window === 'undefined') {
    return
  }
  const delay = 400
  window.setTimeout(() => runLazyBus(), delay)
}

/** When an element is unmounted we remove it from all queues */
const resetLazyElement = (id: string) => {
  priorityQueue.delete(id)
  pendingQueue.delete(id)
  readyQueue.delete(id)
  lazyPlaceholderHeights.delete(id)
}

// ---------------------------------------------------------------------------

/**
 * Tracks the lazy loading state of an element.
 * Use isReady (or expanded) to decide whether to render the slot or show a placeholder.
 * The element is only added to the queue when it enters the viewport overscan (see Lazy.vue).
 */
export function useLazyBus(id: string) {
  onBeforeUnmount(() => {
    resetLazyElement(id)
  })

  return {
    isReady: computed(() => typeof window === 'undefined' || priorityQueue.has(id) || readyQueue.has(id)),
  }
}

/** Options for navigating to an element and restoring its view state. */
type ScrollToLazyOptions = {
  focusTarget?: boolean
  pane?: HTMLElement | null
  response?: {
    link: ResponsePropertyLink
    target: ShallowRef<ResponsePropertyLink | undefined>
    root: HTMLElement | null
  }
}

/** Find an anchor inside its owner when another mounted section has the same ID. */
const findScopedElement = (id: string, root: HTMLElement | null, selector = '[id]'): HTMLElement | null => {
  const tree = root?.getRootNode()
  const documentRoot = tree instanceof ShadowRoot ? tree : document
  const element = documentRoot.getElementById(id)
  if (!element || ((!root || root.contains(element)) && element.matches(selector))) {
    return element
  }

  return (
    Array.from((root ?? documentRoot).querySelectorAll<HTMLElement>(selector)).find(
      (candidate) => candidate.id === id,
    ) ?? null
  )
}

/**
 * Scroll to a possibly lazy-loaded element. Expands parents and adds target (and
 * parents) to the priority queue, then scrolls after Vue has flushed.
 *
 * Keep the anchor as supplied so existing property IDs resolve exactly.
 */
export const scrollToLazy = (
  id: string,
  setExpanded: (id: string, value: boolean) => void,
  getEntryById: (id: string) => { id: string; parent?: { id: string }; children?: { id: string }[] } | undefined,
  { focusTarget = true, pane = null, response }: ScrollToLazyOptions = {},
): void => {
  // Even a rendered destination can move while sections above it finish rendering.
  cancelActiveScroll?.()
  const owningOperation = response?.link.operationId
  const responseTarget =
    owningOperation && id.startsWith(`${owningOperation}.`) && getEntryById(owningOperation) ? response.link : undefined
  const rawId = responseTarget?.operationId ?? resolveNavigationId(id, getEntryById).rawId
  const item = getEntryById(responseTarget?.operationId ?? id)

  const getOperation = (): HTMLElement | null =>
    findScopedElement(rawId, response?.root ?? null, '[data-scalar-operation]')
  const getTarget = (): HTMLElement | null => {
    if (!responseTarget) {
      return document.getElementById(id)
    }

    const operation = getOperation()
    return operation && findScopedElement(id, operation)
  }
  const clearTarget = (): void => {
    clearScrollTarget(id)
    if (response && response.target.value === responseTarget) {
      response.target.value = undefined
    }
  }
  const stopTime = Date.now() + SCROLL_RETRY_MS
  const hold = freeze(getTarget, clearTarget, blockIntersection(), pane)
  addLazyCompleteCallback(hold.renderComplete)

  // Publish the target so collapsible schema disclosures on the path can open
  // themselves. Schema properties are not in the navigation tree, so this is the
  // only way the scroll target inside a collapsed schema becomes reachable.
  if (response) {
    response.target.value = responseTarget
  }
  scrollTargetId.value = id

  if (!responseTarget) {
    addToPriorityQueue(id)
  }
  addToPriorityQueue(rawId)

  // When there are children we ensure the first 2 are loaded
  if (item?.children) {
    item.children.slice(0, 2).forEach((child) => addToPriorityQueue(child.id))
  }

  // When there are sibling items we attempt to load the next 2 to better fill the viewport
  if (item?.parent) {
    const parent = getEntryById(item.parent.id)
    const elementIdx = parent?.children?.findIndex((child) => child.id === item.id)
    if (elementIdx !== undefined && elementIdx >= 0) {
      parent?.children?.slice(elementIdx, elementIdx + 2).forEach((child) => addToPriorityQueue(child.id))
    }
  }

  setExpanded(rawId, true)
  /**
   * Recursively expand the parents and set them as a loading priority
   * This ensures all parents will be immediately loaded and open
   */
  const addParents = (currentId: string) => {
    const parent = getEntryById(currentId)?.parent
    if (parent) {
      addToPriorityQueue(parent.id)
      setExpanded(parent.id, true)
      addParents(parent.id)
    }
  }
  /** Must use the rawId as schema params are not in the navigation tree */
  addParents(rawId)

  void nextTick(() => {
    const getFallback = responseTarget ? getOperation : () => (rawId === id ? null : document.getElementById(rawId))
    tryScroll(id, stopTime, hold, getFallback, focusTarget)
  })
}

/**
 * Find the navigation entry a schema-property anchor belongs to.
 *
 * `getSchemaParamsFromId` splits on operation markers (`.body.`, `.responses.`),
 * so it lands on the operation for a plain property anchor. Three shapes need
 * more than that split, and all three are handled by trimming dot segments from
 * the right until the navigation tree recognises one:
 *
 * - model and AsyncAPI message anchors (`…/models/Planet.name`) carry no marker
 *   at all, so the split returns the whole id
 * - a callback anchor continues past the marker
 *   (`…/post.callbacks.<name>.<url>.<method>.responses.200.id`), so the split
 *   stops at a segment that is not a navigation entry
 * - a callback url expression can hold a marker of its own
 *   (`{$request.query.q}`), so the split can stop mid-expression
 *
 * Trying the full id first keeps a model whose own name contains a dot
 * resolving, and the untrimmed `rawId` stays the fallback when nothing matches.
 */
const resolveNavigationId = (id: string, getEntryById: (id: string) => unknown): { rawId: string } => {
  const { rawId } = getSchemaParamsFromId(id)

  if (getEntryById(rawId)) {
    return { rawId }
  }

  let candidate = rawId

  while (true) {
    const lastDot = candidate.lastIndexOf('.')

    if (lastDot === -1) {
      return { rawId }
    }

    candidate = candidate.slice(0, lastDot)

    if (getEntryById(candidate)) {
      return { rawId: candidate }
    }
  }
}

/** Fixed and sticky headers register for offset calculations with this attribute. */
export const SCROLL_HEADER_ATTRIBUTE = 'data-scalar-scroll-header'
export const SCROLL_HEADER_SELECTOR = `[${SCROLL_HEADER_ATTRIBUTE}]`

/** Reads the scroll margin resolved by the browser. */
const getScrollMarginTop = (element: HTMLElement): number =>
  Number.parseFloat(element.ownerDocument.defaultView?.getComputedStyle(element).scrollMarginTop ?? '') || 0

const withScrollStyles = <T>(element: HTMLElement, styles: Record<string, string>, run: () => T): T => {
  const { style } = element
  const hadStyle = element.hasAttribute('style')
  const previous = Object.entries(styles).map(([name, value]) => {
    const saved = { name, value: style.getPropertyValue(name), priority: style.getPropertyPriority(name) }
    style.setProperty(name, value, 'important')
    return saved
  })
  try {
    return run()
  } finally {
    for (const { name, value, priority } of previous) {
      if (value) {
        style.setProperty(name, value, priority)
      } else {
        style.removeProperty(name)
      }
    }
    if (!hadStyle && !style.length) {
      element.removeAttribute('style')
    }
  }
}

type HeaderCoverage = {
  headers?: Iterable<HTMLElement>
  requireCenter?: boolean
  targetRects?: readonly DOMRectReadOnly[]
  getHeaderRects?: (header: HTMLElement) => readonly DOMRectReadOnly[]
}

type CoveringHeader = { element: HTMLElement; rect: DOMRectReadOnly }

const getCoveringHeaders = (
  element: HTMLElement,
  scrollportTop: number,
  {
    headers = element.ownerDocument.querySelectorAll<HTMLElement>(SCROLL_HEADER_SELECTOR),
    requireCenter = true,
    targetRects = [element.getBoundingClientRect()],
    getHeaderRects = (header) => [header.getBoundingClientRect()],
  }: HeaderCoverage = {},
): CoveringHeader[] => {
  const view = element.ownerDocument.defaultView
  if (!view) {
    return []
  }

  return Array.from(headers)
    .flatMap((candidate) => {
      if (candidate === element || candidate.contains(element) || element.contains(candidate)) {
        return []
      }
      // Ignore registered headers outside this target's horizontal scroll region.
      const rects = getHeaderRects(candidate).filter((rect) => {
        return (
          rect.height > 0 &&
          rect.bottom > scrollportTop &&
          targetRects.some((target) => {
            if (requireCenter) {
              const center = target.left + target.width / 2
              return rect.left <= center && rect.right > center
            }
            return Math.max(rect.left, target.left) < Math.min(rect.right, target.right)
          })
        )
      })
      if (!rects.length) {
        return []
      }
      const { position, visibility } = view.getComputedStyle(candidate)
      return (position === 'sticky' || position === 'fixed') && visibility === 'visible'
        ? rects.map((rect) => ({ element: candidate, rect }))
        : []
    })
    .sort((a, b) => a.rect.top - b.rect.top)
}

/**
 * Measures registered headers covering the target at its scrollport's top.
 * Headers opt in with `data-scalar-scroll-header`; unrelated fixed elements are never measured.
 * Content jumps match the target's horizontal center. Sticky chrome can also fit its visible box.
 */
export const getStickyHeaderOffset = (
  element: HTMLElement,
  scrollportTop = 0,
  {
    minimumOffset,
    clearanceHeight = 0,
    ...coverage
  }: HeaderCoverage & {
    minimumOffset?: number
    clearanceHeight?: number
  } = {},
): number => {
  const coveringHeaders = getCoveringHeaders(element, scrollportTop, coverage)

  if (coveringHeaders.length === 0) {
    return 0
  }

  // An existing CSS offset can reserve space for a header below the scrollport's top.
  const reservedOffset = minimumOffset ?? getScrollMarginTop(element)
  let bottom = scrollportTop + Math.max(0, reservedOffset)
  for (const { rect: header } of coveringHeaders) {
    if (header.top > bottom + 1 && header.top >= bottom + clearanceHeight) {
      break
    }
    bottom = Math.max(bottom, header.bottom)
  }
  return bottom - scrollportTop
}

/** Scroll to an anchor and compensate for overlapping headers. */
export const scrollToElement = (element: HTMLElement): void => {
  const pane = getReferenceScrollPane(element)
  scrollInContainers(element, getScrollContainers(element, { boundary: pane }), pane)
}

const headingSelector = 'h1, h2, h3, h4, h5, h6, [role="heading"]'

const hitsHeader = (header: HTMLElement, x: number, y: number): boolean => {
  const root = header.getRootNode()
  const hit = header.ownerDocument.elementFromPoint?.(x, y)
  if (isShadowRoot(root) && hit === root.host) {
    return header.contains(root.elementFromPoint?.(x, y) ?? null)
  }
  return header.contains(hit ?? null)
}

/** Keep the destination heading visible if the automatic margin lands under a separate bar or outside a short pane. */
const getVisibleHeadingMargin = (
  element: HTMLElement,
  container: HTMLElement | undefined,
  appliedMargin: number,
  minimumOffset: number,
): number => {
  const document = element.ownerDocument
  const view = document.defaultView
  const heading = element.matches(headingSelector) ? element : element.querySelector<HTMLElement>(headingSelector)
  if (!view || !heading) {
    return appliedMargin
  }
  const rect = heading.getBoundingClientRect()
  if (rect.height <= 0) {
    return appliedMargin
  }

  const bounds = container?.getBoundingClientRect()
  const scale = bounds && container?.offsetHeight ? bounds.height / container.offsetHeight || 1 : 1
  const { visibleTop, visibleBottom } = getVisibleScrollport(heading)
  const root = heading.getRootNode()
  const headers = [document, ...(isShadowRoot(root) ? [root] : [])].flatMap((scope) =>
    Array.from(scope.querySelectorAll<HTMLElement>(SCROLL_HEADER_SELECTOR)),
  )
  const coveringHeaders = getCoveringHeaders(heading, visibleTop, { headers, targetRects: [rect] }).flatMap(
    (header) => {
      const { pointerEvents, opacity } = view.getComputedStyle(header.element)
      const pointerTransparent = pointerEvents === 'none'
      if (
        pointerTransparent &&
        (opacity === '0' || header.element.checkVisibility?.({ opacityProperty: true }) === false)
      ) {
        return []
      }
      return [{ ...header, pointerTransparent }]
    },
  )
  const x = rect.left + rect.width / 2
  const isCovered = coveringHeaders.some(({ element: header, rect: bounds, pointerTransparent }) => {
    // Sample the overlap, so a thin bar over the top of a title cannot pass a center-only check.
    const top = Math.max(rect.top, bounds.top)
    const bottom = Math.min(rect.bottom, bounds.bottom)
    if (top >= bottom) {
      return false
    }
    const y = (top + bottom) / 2
    return pointerTransparent
      ? withScrollStyles(header, { 'pointer-events': 'auto' }, () => hitsHeader(header, x, y))
      : hitsHeader(header, x, y)
  })
  if (rect.top >= visibleTop && rect.bottom <= visibleBottom && !isCovered) {
    return appliedMargin
  }

  const earliest = rect.top + (minimumOffset - appliedMargin) * scale
  // A pixel of clearance keeps a native scroll rounding at the pane edge from clipping the title.
  const headingHeight = rect.height + scale
  let gapTop = Math.max(visibleTop, earliest)
  let precedingTop: number | undefined
  for (const { rect: header } of coveringHeaders) {
    const gapEnd = Math.min(visibleBottom, header.top) - headingHeight
    if (gapTop <= gapEnd) {
      if (rect.top <= gapEnd) {
        return appliedMargin + (Math.max(gapTop, rect.top) - rect.top) / scale
      }
      precedingTop = gapEnd
    }
    gapTop = Math.max(gapTop, header.bottom)
  }
  const finalGapEnd = visibleBottom - headingHeight
  const targetTop = gapTop <= finalGapEnd ? Math.min(Math.max(rect.top, gapTop), finalGapEnd) : precedingTop
  return targetTop === undefined ? appliedMargin : appliedMargin + (targetTop - rect.top) / scale
}

/** Keep every scroll inside the host pane, including corrections for overlapping headers. */
const scrollWithinPane = (element: HTMLElement, containers: HTMLElement[], margin: number): void => {
  const view = element.ownerDocument.defaultView
  for (const container of containers) {
    const padding = view?.getComputedStyle(container).scrollPaddingTop ?? ''
    const paddingValue = Number.parseFloat(padding) || 0
    const paddingTop = padding.endsWith('%') ? (paddingValue / 100) * container.clientHeight : paddingValue
    container.scrollBy({
      top: element.getBoundingClientRect().top - getScrollportTop(container) - margin - paddingTop,
      behavior: 'instant',
    })
  }
}

const scrollInContainers = (element: HTMLElement, containers: HTMLElement[], pane: HTMLElement | null): void => {
  if (pane) {
    scrollWithinPane(element, containers, getScrollMarginTop(element))
  } else {
    element.scrollIntoView({ block: 'start', behavior: 'instant' })
  }

  // Measure after scrolling, when sticky elements have reached their pinned positions.
  const container = containers.find(
    (parent) => parent !== element.ownerDocument.scrollingElement && parent.scrollHeight > parent.clientHeight,
  ) ?? pane ?? undefined
  const scrollportTop = container ? Math.max(0, getScrollportTop(container)) : 0
  const computed = element.ownerDocument.defaultView?.getComputedStyle(element)
  const margin = Number.parseFloat(computed?.scrollMarginTop ?? '') || 0
  const automaticInset = Number.parseFloat(computed?.getPropertyValue('--refs-registered-scroll-offset') ?? '')
  // The actual margin lands below Scalar's moved chrome. Use the manual margin to find
  // contiguous host bars, so an automatically created gap cannot connect unrelated bars.
  const minimumOffset = Number.isFinite(automaticInset)
    ? withScrollStyles(
        element,
        {
          '--refs-content-header-height': 'initial',
          '--refs-viewport-offset': 'var(--refs-manual-viewport-offset)',
        },
        () => getScrollMarginTop(element),
      )
    : margin
  const offset = getStickyHeaderOffset(element, scrollportTop, { minimumOffset })
  const scrollWithMargin = (scrollMargin: number): void => {
    if (pane) {
      scrollWithinPane(element, containers, scrollMargin)
      return
    }
    withScrollStyles(element, { 'scroll-margin-top': `${scrollMargin}px` }, () => {
      element.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
  }
  const appliedMargin = Math.max(offset, margin)
  if (appliedMargin > margin) {
    scrollWithMargin(appliedMargin)
  }
  if (Number.isFinite(automaticInset)) {
    const headingMargin = getVisibleHeadingMargin(element, container, appliedMargin, Math.max(0, minimumOffset))
    if (headingMargin !== appliedMargin) {
      scrollWithMargin(headingMargin)
    }
  }
}

/**
 * Tiny wrapper around the scrollIntoView API
 * Retries up to the stopTime in case the element is not yet rendered
 *
 * @param id - The id of the element to scroll to
 * @param stopTime - The time to stop retrying in unix milliseconds
 * @param focusTarget - Whether navigation should move focus to the scrolled element
 */
const tryScroll = (
  id: string,
  stopTime: number,
  hold: ReturnType<typeof freeze>,
  getFallback: () => HTMLElement | null,
  focusTarget: boolean,
): void => {
  if (!hold.isActive()) {
    return
  }
  const element = hold.getTarget()
  if (element) {
    hold.scroll(element)
    if (focusTarget && element instanceof HTMLElement && scrollTargetId.value === id) {
      element.focus({ preventScroll: true })
    }
    hold.clearTarget()
  } else if (Date.now() < stopTime) {
    requestAnimationFrame(() => tryScroll(id, stopTime, hold, getFallback, focusTarget))
  } else {
    if (scrollTargetId.value === id) {
      const fallback = getFallback()
      if (fallback) {
        scrollToElement(fallback)
      }
    }
    hold.cancel()
  }
}

const freeze = (
  getTarget: () => HTMLElement | null,
  clearTarget: () => void,
  unblock: UnblockFn,
  initialPane: HTMLElement | null,
): {
  getTarget: () => HTMLElement | null
  clearTarget: () => void
  renderComplete: () => void
  cancel: () => void
  isActive: () => boolean
  scroll: (element: HTMLElement) => void
} => {
  let stopped = false
  let rendered = false
  let lastLayoutChange = Date.now()
  let previousTop: number | undefined
  let frame = 0
  let heldElement: HTMLElement | undefined
  let heldParent: HTMLElement | null | undefined
  let pane = initialPane
  let containers = [pane ?? document.scrollingElement ?? document.documentElement].filter(
    (element): element is HTMLElement => element instanceof HTMLElement,
  )
  let expectedScrollTops = containers.map((element) => element.scrollTop)

  const updateContainers = (element: HTMLElement): void => {
    if (heldElement !== element || heldParent !== element.parentElement) {
      heldElement = element
      heldParent = element.parentElement
      pane = getReferenceScrollPane(element)
      containers = getScrollContainers(element, { boundary: pane })
      expectedScrollTops = containers.map((container) => container.scrollTop)
    }
  }

  const getLayoutTop = (element: HTMLElement): number =>
    containers.reduce((top, container) => top + container.scrollTop, element.getBoundingClientRect().top) -
    (pane ? getScrollportTop(pane) : 0)

  const scroll = (element: HTMLElement): void => {
    updateContainers(element)
    scrollInContainers(element, containers, pane)
    expectedScrollTops = containers.map((container) => container.scrollTop)
  }

  const renderComplete = (): void => {
    rendered = true
    lastLayoutChange = Date.now()
  }

  const cancel = (resumeIntersection = false): void => {
    if (stopped) {
      return
    }
    stopped = true
    cancelAnimationFrame(frame)
    clearTimeout(timeout)
    onRenderComplete.delete(renderComplete)
    for (const event of ['wheel', 'touchstart', 'pointerdown']) {
      window.removeEventListener(event, onUserInput, true)
    }
    window.removeEventListener('keydown', onKeydown, true)
    window.removeEventListener('scroll', onScroll, true)
    if (cancelActiveScroll === cancel) {
      cancelActiveScroll = undefined
    }
    clearTarget()
    unblock(resumeIntersection)
  }

  const onUserInput = (event: Event): void => {
    if (pane && !(event.target instanceof Node && pane.contains(event.target))) {
      // The host page can move independently while the reference is still settling.
      return
    }
    // A reader can cross the pane's center band in a single wheel or keyboard scroll.
    // Resume intersection before that movement so the observer's new entry reaches the sidebar.
    cancel(!!pane)
  }

  const onKeydown = (event: KeyboardEvent): void => {
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)
    ) {
      onUserInput(event)
    }
  }

  const onScroll = (event: Event): void => {
    if (
      event.target !== document &&
      event.target !== window &&
      !containers.some((container) => container === event.target)
    ) {
      return
    }
    if (containers.every((container, index) => container.scrollTop === expectedScrollTops[index])) {
      return
    }
    const element = getTarget()
    if (element) {
      // Replacing a lazy placeholder or native anchoring during a layout change
      // must not be mistaken for a scrollbar drag, which has no pointer event.
      if (element !== heldElement || previousTop === undefined || Math.abs(getLayoutTop(element) - previousTop) > 0.5) {
        return
      }
    }
    onUserInput(event)
  }

  cancelActiveScroll = cancel
  // A hidden tab or continuously changing content must not hold navigation indefinitely.
  const timeout = setTimeout(cancel, SCROLL_RETRY_MS + SCROLL_SETTLE_MS)
  for (const event of ['wheel', 'touchstart', 'pointerdown']) {
    window.addEventListener(event, onUserInput, { capture: true, passive: true })
  }
  window.addEventListener('keydown', onKeydown, true)
  window.addEventListener('scroll', onScroll, { capture: true, passive: true })

  const runFrame = (): void => {
    if (stopped) {
      return
    }
    const element = getTarget()
    if (element) {
      updateContainers(element)
      // Include every scrollport so browser anchoring does not hide layout changes,
      // including when Scalar is embedded in a nested scrolling container.
      const top = getLayoutTop(element)
      if (previousTop === undefined || Math.abs(top - previousTop) > 0.5) {
        lastLayoutChange = Date.now()
      }
      previousTop = top
      scroll(element)
    }
    if (
      element &&
      rendered &&
      !isRunning.value &&
      pendingQueue.size === 0 &&
      priorityQueue.size === 0 &&
      Date.now() - lastLayoutChange >= SCROLL_SETTLE_MS
    ) {
      cancel()
      return
    }
    frame = requestAnimationFrame(runFrame)
  }

  runFrame()

  return { getTarget, clearTarget, renderComplete, cancel, isActive: () => !stopped, scroll }
}
