import type { ModalDismissHook, ModalRequest } from '@scalar/api-client/modal'
import type { ClientLauncher, ClientLoadingStatus, ClientOpenPayload } from '@scalar/blocks/operation/reference'
import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { startViewTransition, supportsViewTransitions } from '@scalar/helpers/dom/start-view-transition'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { type Ref, nextTick, shallowRef, watch } from 'vue'

/*
 * The Test Request buttons and the request bar they sit in belong to the operation renderer in
 * @scalar/blocks, which defines what a launcher is (see `client-launcher.ts` there). This file is the
 * launcher the API reference provides to them.
 */

/**
 * Set on the root element while a request bar grows into the client, and while the client goes
 * back into it.
 *
 * It reads `from` while the browser captures the page, where the bar carries the view transition
 * names, and `to` while it captures the open client, where the address bar carries them (see
 * `AddressBar.vue` and `ModalClientContainer.vue` in @scalar/api-client). A name must be unique at
 * each capture, which is why the two sides never hold them at the same time. Opening goes from
 * `from` to `to`, and closing the other way.
 */
export const REQUEST_MORPH_ATTRIBUTE = 'data-scalar-request-morph'

/**
 * Set on the root element next to the attribute above while the client goes back into the bar, so
 * the style sheet of the bar can tell the two directions apart (see OperationRequestBar.vue in
 * @scalar/blocks).
 */
export const REQUEST_MORPH_CLOSING_ATTRIBUTE = 'data-scalar-request-morph-closing'

/** Marks the one request bar the transition starts from, or ends at */
export const REQUEST_MORPH_ORIGIN_ATTRIBUTE = 'data-scalar-request-morph-origin'

/**
 * Marks the request bar the open client grew out of. The bar became the client's address bar, so it
 * stays see-through for as long as the client is open (see OperationRequestBar.vue in
 * @scalar/blocks).
 */
export const REQUEST_MORPH_AWAY_ATTRIBUTE = 'data-scalar-request-morph-away'

/** Marks a request bar, the only control the client grows out of */
const REQUEST_BAR_SELECTOR = '[data-scalar-request-bar]'

/** The method on a request bar (see OperationRequestBar.vue in @scalar/blocks) */
const BAR_METHOD_SELECTOR = '.operation-request-bar-method'

/** The path on a request bar (see OperationRequestBar.vue in @scalar/blocks) */
const BAR_PATH_SELECTOR = '.operation-request-bar-path'

/** Counts the transitions started, so an interrupted one does not clean up after its successor */
let transitionCount = 0

/**
 * The size of the part of the window the page is drawn in. The window's own scrollbars take room on
 * Windows, on Linux and on macOS set to always show them, and the browser finds nothing under a
 * point over them. The root's client box leaves them out, where `innerWidth` and `innerHeight`
 * count them.
 */
const getViewportSize = (): { width: number; height: number } => {
  const { clientWidth, clientHeight } = document.documentElement

  // A page that lays nothing out (a test runner, for one) measures 0, and in quirks mode the root
  // can run past the window
  return {
    width: Math.min(clientWidth || window.innerWidth, window.innerWidth),
    height: Math.min(clientHeight || window.innerHeight, window.innerHeight),
  }
}

/**
 * The request bar a transition can start from or end at: `origin` itself or the bar around it, as
 * long as the browser can run the transition and the bar is inside the window.
 */
const getMorphSource = (origin: HTMLElement | null): HTMLElement | null => {
  const bar = origin?.closest<HTMLElement>(REQUEST_BAR_SELECTOR)

  // The names are applied from document styles, which do not reach into a shadow root
  if (!bar?.isConnected || bar.getRootNode() !== document || !supportsViewTransitions()) {
    return null
  }

  const { top, right, bottom, left } = bar.getBoundingClientRect()
  const viewport = getViewportSize()
  const isOnScreen = bottom > 0 && right > 0 && top < viewport.height && left < viewport.width

  return isOnScreen ? bar : null
}

/**
 * Whether the request bar around `control` can grow into the client and the visitor sees it, not
 * something drawn over it.
 *
 * The first download of the client can take a while, and the visitor may scroll on meanwhile. The
 * bar can then sit under a sticky header, the reference's own or the page's, while its box is still
 * inside the window. A view transition draws the bar above everything else, so it would show on top
 * of that header as it grows. The topmost elements at the top and the bottom edge of the bar, in
 * line with the control, tell whether the visitor sees it, so a bar that a header covers only in
 * part does not pass either. Only the part of the bar inside the window counts, so a bar that the
 * edge of the window cuts off still grows, as it does on a click.
 *
 * The page is only asked about a bar `getMorphSource` accepts, so a browser without view
 * transitions never has to answer. A page that cannot answer (a test runner, for one) opens the
 * client directly rather than failing to open it.
 */
const isBarInSight = (control: HTMLElement | null): boolean => {
  const bar = getMorphSource(control)

  if (!control || !bar) {
    return false
  }

  const { top, bottom } = bar.getBoundingClientRect()
  const { left, right } = control.getBoundingClientRect()
  const viewport = getViewportSize()
  const x = Math.min(Math.max((left + right) / 2, 0), viewport.width - 1)
  const edges = [Math.max(top, 0) + 1, Math.min(bottom, viewport.height) - 1]

  return edges.every((y) => bar.contains(document.elementFromPoint?.(x, y) ?? null))
}

/** Marks `bar` as the one the transition starts from, or ends at */
const claimOrigin = (bar: HTMLElement): void => {
  // The styles for the picture take the copy button and the focus ring out (see
  // OperationRequestBar.vue in @scalar/blocks). Holding the height keeps the page around the bar
  // still whatever they change inside it.
  bar.style.height = getComputedStyle(bar).height
  bar.setAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE, '')
}

/** Hands a bar back once its transition is over, or once another bar starts one */
const releaseOrigin = (bar: HTMLElement): void => {
  bar.style.removeProperty('height')
  bar.removeAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)
}

/** Whether a request bar shows `request`, so the client's address bar and the bar read the same */
const showsRequest = (bar: HTMLElement, { method, path }: ModalRequest): boolean => {
  if (!method || !path) {
    return false
  }

  // The bar spells a method in lower case and only draws it in capitals
  const barMethod = bar.querySelector(BAR_METHOD_SELECTOR)?.textContent?.trim().toLowerCase()
  const barPath = bar.querySelector(BAR_PATH_SELECTOR)?.textContent?.trim()

  return barMethod === method.trim().toLowerCase() && barPath === path.trim()
}

/**
 * Hands the page to a new transition between `bar` and the client: the bar is the only one marked,
 * and whatever an interrupted transition left for the style sheets is gone.
 */
const prepareMorph = (bar: HTMLElement, phase: 'from' | 'to', closing: boolean): void => {
  const root = document.documentElement

  for (const previous of document.querySelectorAll<HTMLElement>(`[${REQUEST_MORPH_ORIGIN_ATTRIBUTE}]`)) {
    releaseOrigin(previous)
  }
  claimOrigin(bar)
  root.setAttribute(REQUEST_MORPH_ATTRIBUTE, phase)
  root.toggleAttribute(REQUEST_MORPH_CLOSING_ATTRIBUTE, closing)

  // The client shows a long path from its start. A path the visitor scrolled along on the bar goes
  // back to its start, so the letters on both sides line up as one picture fades into the other.
  const path = bar.querySelector<HTMLElement>(BAR_PATH_SELECTOR)
  if (path) {
    path.scrollLeft = 0
  }
}

/**
 * Takes everything a transition set for the style sheets off the page again, except the mark that
 * keeps the bar away while the client is open
 */
const finishMorph = (bar: HTMLElement): void => {
  const root = document.documentElement

  root.removeAttribute(REQUEST_MORPH_ATTRIBUTE)
  root.removeAttribute(REQUEST_MORPH_CLOSING_ATTRIBUTE)
  releaseOrigin(bar)
}

/** Shows the bar a client grew out of on the page again */
const returnRequestBar = (): void => {
  for (const bar of document.querySelectorAll(`[${REQUEST_MORPH_AWAY_ATTRIBUTE}]`)) {
    bar.removeAttribute(REQUEST_MORPH_AWAY_ATTRIBUTE)
  }
}

/**
 * Runs `open`, growing the request bar around `origin` into the client when that is possible.
 * Returns the bar the client grew out of, which is where it can go back to when it closes.
 *
 * `isOpen` says whether `open` has shown the client: the loader's delayed opening does nothing once
 * a close has overtaken it.
 */
const openFromRequestBar = (
  open: () => void,
  origin: HTMLElement | null,
  isOpen: () => boolean,
): HTMLElement | null => {
  const bar = getMorphSource(origin)

  if (!bar) {
    open()
    return null
  }

  const root = document.documentElement
  const transition = ++transitionCount
  /** Whether the transition is over, so an update that comes late leaves the page alone */
  let isOver = false
  let isOpened = false
  // The client opens whatever becomes of the transition, even one that fails before its update
  const openOnce = (): void => {
    if (!isOpened) {
      isOpened = true
      open()
    }
  }

  prepareMorph(bar, 'from', false)

  void startViewTransition(async () => {
    openOnce()
    // The client is its own Vue app on the same scheduler: one tick shows the request and opens it
    await nextTick()
    if (!isOver && transition === transitionCount) {
      root.setAttribute(REQUEST_MORPH_ATTRIBUTE, 'to')
      // The bar is the client's address bar now. Without the mark it would be back on the page,
      // behind the client, the moment the transition is over. A client that did not open never
      // says that it closed, so its bar must not wait for that.
      if (isOpen()) {
        bar.setAttribute(REQUEST_MORPH_AWAY_ATTRIBUTE, '')
      }
    }
  })
    .catch(() => undefined)
    .finally(() => {
      isOver = true
      openOnce()
      if (transition === transitionCount) {
        finishMorph(bar)
      }
    })

  return bar
}

/**
 * How long a close waits for the browser to capture the open client. A browser runs the update of
 * every transition, a skipped one included, so this only matters if one never comes.
 */
const CLOSE_PATIENCE = 1000

/**
 * Runs `close`, taking the client's address bar back into `origin`, the request bar it grew out
 * of, when that is possible. It is the opening the other way round: the open client is captured
 * first, then the page with the bar.
 */
const closeIntoRequestBar = (close: () => void, origin: HTMLElement | null): void => {
  const bar = getMorphSource(origin)

  if (!bar) {
    close()
    return
  }

  const root = document.documentElement
  const transition = ++transitionCount
  /** Whether the transition is over, so an update that comes late leaves the page alone */
  let isOver = false
  let isClosed = false
  const closeOnce = (): void => {
    if (!isClosed) {
      isClosed = true
      close()
    }
  }
  const finish = (): void => {
    isOver = true
    if (transition === transitionCount) {
      finishMorph(bar)
    }
  }

  // The open client carries the names for the first picture, and the bar it left is see-through
  prepareMorph(bar, 'to', true)

  /*
   * The client holds the page until it closes, so it closes whatever becomes of the transition.
   * Without an update in time the marks go first, and the client leaves with its own fade.
   */
  const patience = setTimeout(() => {
    finish()
    closeOnce()
  }, CLOSE_PATIENCE)

  void startViewTransition(async () => {
    clearTimeout(patience)
    if (isOver) {
      return
    }
    closeOnce()
    // One tick closes the dialog, and a closed client carries no names
    await nextTick()
    if (!isOver && transition === transitionCount) {
      root.setAttribute(REQUEST_MORPH_ATTRIBUTE, 'from')
    }
  })
    .catch(() => undefined)
    .finally(() => {
      clearTimeout(patience)
      closeOnce()
      finish()
    })
}

/**
 * Creates the launcher an API reference provides to its Test Request buttons.
 *
 * `present` belongs to the lazy client loader: the first open only starts the download, and the
 * loader hands the delayed opening back so it still grows out of the bar that asked for it, as long
 * as the visitor still sees that bar.
 *
 * `dismiss` belongs to the client itself (see `createApiClientModal` in @scalar/api-client): it
 * hands every close back, so the client can go back into the bar it grew out of.
 *
 * `closed` is for whoever watches the client: the bar the client grew out of stays off the page
 * until the client has closed. A client can close without `dismiss` (`modalState.hide()`), so the
 * bar comes back on what the client itself says, not on what the launcher asked of it.
 */
export const createClientLauncher = ({
  eventBus,
  status,
  isReady,
  isOpen,
}: {
  eventBus: WorkspaceEventBus
  status: Ref<ClientLoadingStatus>
  /** Whether the client is downloaded and mounted, so an open event shows it right away */
  isReady: () => boolean
  /** Whether the client is open */
  isOpen: () => boolean
}): {
  launcher: ClientLauncher
  present: (open: () => void, payload: ClientOpenPayload) => void
  dismiss: ModalDismissHook
  closed: () => void
} => {
  const origin = shallowRef<HTMLElement | null>(null)
  /** The operation of `origin`, so a layout can keep that control on the page while the client downloads */
  const originId = shallowRef<string | null>(null)
  /** The latest open that started or joined a download, to recognize it when the loader hands it back */
  let launched: { payload: ClientOpenPayload; element: HTMLElement | null } | undefined
  /** The request bar the open client grew out of, which is where it goes back to */
  let grownFrom: HTMLElement | null = null

  /** Opens the client out of the bar around `element` and remembers that bar for the way back */
  const openFrom = (open: () => void, element: HTMLElement | null): void => {
    grownFrom = openFromRequestBar(open, element, isOpen)
  }

  // Once a download is over, nobody is waiting for it. A later one that something else asked for,
  // over the event bus, must not show on the control that asked last time.
  watch(
    status,
    (now) => {
      if (now !== 'loading') {
        origin.value = null
        originId.value = null
      }
    },
    { flush: 'sync' },
  )

  return {
    launcher: {
      status,
      origin,
      originId,
      open: (payload, element = null): void => {
        // Give the native dialog an opener in browsers that do not focus buttons on click.
        if (element && isShadowRoot(element.getRootNode())) {
          element.focus({ preventScroll: true })
        }

        const emit = (): void => eventBus.emit('ui:open:client-modal', payload)

        if (isReady()) {
          openFrom(emit, element)
          return
        }

        // This only starts the download, `present` opens the client once it has arrived
        launched = { payload, element }
        origin.value = element
        // Only a control waits for the client, so an open without one leaves no operation waiting
        originId.value = element && payload && 'id' in payload ? payload.id : null
        emit()
      },
    },
    present: (open, payload): void => {
      // An open from anywhere else has no bar to grow out of
      const element = launched && payload === launched.payload ? launched.element : null

      launched = undefined
      // A click opens at once, on a control the visitor has just pressed, so only the delayed
      // opening asks what is drawn over the bar
      openFrom(open, isBarInSight(element) ? element : null)
    },
    // The client asks once for each close, however often the visitor presses Escape meanwhile
    dismiss: (close, request): void => {
      // A client that was sent on to another request has no bar to go back into
      const bar = grownFrom && showsRequest(grownFrom, request) ? grownFrom : null

      grownFrom = null
      closeIntoRequestBar(close, bar)
    },
    closed: returnRequestBar,
  }
}
