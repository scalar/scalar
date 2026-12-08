import { startViewTransition, supportsViewTransitions } from '@scalar/helpers/dom/start-view-transition'
import type { AnyEvent, WorkspaceEventBus } from '@scalar/workspace-store/events'
import { type InjectionKey, type Ref, type ShallowRef, inject, nextTick, shallowRef, watch } from 'vue'

/** What `ui:open:client-modal` carries: the request to show, with its example and body selection */
export type ClientOpenPayload = Extract<AnyEvent, { event: 'ui:open:client-modal' }>['payload']

/** Download state of the API client, which only loads the first time it is asked for */
export type ClientLoadingStatus = 'idle' | 'loading' | 'error'

/** Opens the API client for a request and tells the control that asked how the download is going */
export type ClientLauncher = {
  /** Download state of the API client */
  status: Readonly<Ref<ClientLoadingStatus>>
  /** The control whose press the client is being downloaded for, so only that one shows the wait */
  origin: Readonly<ShallowRef<HTMLElement | null>>
  /**
   * Opens the client on a request. When `origin` sits in a request bar, the client's address bar
   * grows out of that bar.
   */
  open: (payload: ClientOpenPayload, origin?: HTMLElement | null) => void
}

export const CLIENT_LAUNCHER_SYMBOL: InjectionKey<ClientLauncher> = Symbol('scalar-client-launcher')

/** The launcher of the surrounding API reference, or null for a button rendered on its own */
export const useClientLauncher = (): ClientLauncher | null => inject(CLIENT_LAUNCHER_SYMBOL, null)

/**
 * Set on the root element while a request bar grows into the client.
 *
 * It reads `from` while the browser captures the page, where the bar carries the view transition
 * names, and `to` once the client is open, where its address bar carries them (see `AddressBar.vue`
 * and `ModalClientContainer.vue` in @scalar/api-client). A name must be unique at each capture,
 * which is why the two sides never hold them at the same time.
 */
export const REQUEST_MORPH_ATTRIBUTE = 'data-scalar-request-morph'

/** Marks the one request bar the transition starts from */
export const REQUEST_MORPH_ORIGIN_ATTRIBUTE = 'data-scalar-request-morph-origin'

/** Marks a request bar, the only control the client grows out of */
const REQUEST_BAR_SELECTOR = '[data-scalar-request-bar]'

/** The path on a request bar (see OperationRequestBar.vue) */
const BAR_PATH_SELECTOR = '.operation-request-bar-path'

/**
 * Where the two pictures of the path meet. The client shows the path on one line. A path of one
 * line is centered on it, and a path that wraps keeps its first line on it instead, which is the
 * line that reads the same on both sides (see OperationRequestBar.vue).
 */
const PATH_ALIGN_PROPERTY = '--scalar-request-morph-path-align'

/** Counts the transitions started, so an interrupted one does not clean up after its successor */
let transitionCount = 0

/**
 * The request bar a transition can start from: the one around `origin`, as long as the browser can
 * run the transition and the visitor can see the bar.
 */
const getMorphSource = (origin: HTMLElement | null): HTMLElement | null => {
  const bar = origin?.closest<HTMLElement>(REQUEST_BAR_SELECTOR)

  // The names are applied from document styles, which do not reach into a shadow root
  if (!bar?.isConnected || bar.getRootNode() !== document || !supportsViewTransitions()) {
    return null
  }

  const { top, right, bottom, left } = bar.getBoundingClientRect()
  const isOnScreen = bottom > 0 && right > 0 && top < window.innerHeight && left < window.innerWidth

  return isOnScreen ? bar : null
}

/** Marks `bar` as the one the transition starts from */
const claimOrigin = (bar: HTMLElement): void => {
  // The styles for the picture take the copy button and the focus ring out (see
  // OperationRequestBar.vue). Holding the height keeps the page around the bar still whatever they
  // change inside it.
  bar.style.height = getComputedStyle(bar).height
  bar.setAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE, '')
}

/** Hands a bar back once its transition is over, or once another bar starts one */
const releaseOrigin = (bar: HTMLElement): void => {
  bar.style.removeProperty('height')
  bar.removeAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)
}

/** Whether the text of an element runs over more than one line */
const isWrapped = (element: HTMLElement | null): boolean => {
  if (!element) {
    return false
  }

  const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight)

  return Number.isFinite(lineHeight) && element.offsetHeight > lineHeight * 1.5
}

/** Runs `open`, growing the request bar around `origin` into the client when that is possible */
const openFromRequestBar = (open: () => void, origin: HTMLElement | null): void => {
  const bar = getMorphSource(origin)

  if (!bar) {
    open()
    return
  }

  const root = document.documentElement
  const transition = ++transitionCount

  for (const previous of document.querySelectorAll<HTMLElement>(`[${REQUEST_MORPH_ORIGIN_ATTRIBUTE}]`)) {
    releaseOrigin(previous)
  }
  claimOrigin(bar)
  root.setAttribute(REQUEST_MORPH_ATTRIBUTE, 'from')

  // An interrupted transition leaves its alignment to its successor, which starts from a clean slate
  root.style.removeProperty(PATH_ALIGN_PROPERTY)
  // Measured with the attribute set, which is how the browser captures the path
  if (isWrapped(bar.querySelector<HTMLElement>(BAR_PATH_SELECTOR))) {
    root.style.setProperty(PATH_ALIGN_PROPERTY, 'top')
  }

  void startViewTransition(async () => {
    open()
    // The client is its own Vue app on the same scheduler: one tick shows the request and opens it
    await nextTick()
    if (transition === transitionCount) {
      root.setAttribute(REQUEST_MORPH_ATTRIBUTE, 'to')
    }
  }).finally(() => {
    if (transition !== transitionCount) {
      return
    }
    root.removeAttribute(REQUEST_MORPH_ATTRIBUTE)
    root.style.removeProperty(PATH_ALIGN_PROPERTY)
    releaseOrigin(bar)
  })
}

/**
 * Creates the launcher an API reference provides to its Test Request buttons.
 *
 * `present` belongs to the lazy client loader: the first open only starts the download, and the
 * loader hands the delayed opening back so it still grows out of the bar that asked for it.
 */
export const createClientLauncher = ({
  eventBus,
  status,
  isReady,
}: {
  eventBus: WorkspaceEventBus
  status: Ref<ClientLoadingStatus>
  /** Whether the client is downloaded and mounted, so an open event shows it right away */
  isReady: () => boolean
}): {
  launcher: ClientLauncher
  present: (open: () => void, payload: ClientOpenPayload) => void
} => {
  const origin = shallowRef<HTMLElement | null>(null)
  /** The latest open that started or joined a download, to recognize it when the loader hands it back */
  let launched: { payload: ClientOpenPayload; element: HTMLElement | null } | undefined

  // Once a download is over, nobody is waiting for it. A later one that something else asked for,
  // over the event bus, must not show on the control that asked last time.
  watch(
    status,
    (now) => {
      if (now !== 'loading') {
        origin.value = null
      }
    },
    { flush: 'sync' },
  )

  return {
    launcher: {
      status,
      origin,
      open: (payload, element = null): void => {
        const emit = (): void => eventBus.emit('ui:open:client-modal', payload)

        if (isReady()) {
          openFromRequestBar(emit, element)
          return
        }

        // This only starts the download, `present` opens the client once it has arrived
        launched = { payload, element }
        origin.value = element
        emit()
      },
    },
    present: (open, payload): void => {
      // An open from anywhere else has no bar to grow out of
      const element = launched && payload === launched.payload ? launched.element : null

      launched = undefined
      openFromRequestBar(open, element)
    },
  }
}
