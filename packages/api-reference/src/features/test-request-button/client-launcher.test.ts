import type { ApiClientModal } from '@scalar/api-client/modal'
import { useLazyApiClient } from '@scalar/api-client/modal/use-lazy-api-client'
import { enableConsoleError, enableConsoleWarn } from '@scalar/helpers/testing/console-spies'
import { type WorkspaceEventBus, createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { type Mock, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type Ref, defineComponent, h, provide, ref, shallowRef } from 'vue'

import OperationRequestBar from '@/features/Operation/components/OperationRequestBar.vue'

import {
  CLIENT_LAUNCHER_SYMBOL,
  type ClientLauncher,
  type ClientLoadingStatus,
  type ClientOpenPayload,
  REQUEST_MORPH_ATTRIBUTE,
  REQUEST_MORPH_ORIGIN_ATTRIBUTE,
  createClientLauncher,
  useClientLauncher,
} from './client-launcher'

/**
 * The custom property the style sheet of the request bar reads (see OperationRequestBar.vue). It is spelled out here
 * on purpose: a rename on the script side alone has to fail a test, or it would quietly stop the animation.
 */
const PATH_ALIGN_PROPERTY = '--scalar-request-morph-path-align'

/** The height the style sheet of these tests gives every request bar */
const BAR_HEIGHT = '52px'

/** The line height of a path in these tests: a path of this height takes one line */
const LINE_HEIGHT = 20

/** A box inside the window of jsdom (1024 by 768), where a visitor sees the bar */
const ON_SCREEN = new DOMRect(24, 120, 640, 52)

/** The root element, where a transition keeps its state for the style sheets */
const root = document.documentElement

/** What a transition leaves on the page for the style sheets to read */
type MorphState = {
  /** The root attribute: "from" while the browser captures the page, "to" once the client is open */
  phase: string | null
  /** How many elements are marked as the bar a transition starts from */
  origins: number
  /** The custom property that places the path, empty when it is not set */
  pathAlign: string
}

const readMorph = (): MorphState => ({
  phase: root.getAttribute(REQUEST_MORPH_ATTRIBUTE),
  origins: document.querySelectorAll(`[${REQUEST_MORPH_ORIGIN_ATTRIBUTE}]`).length,
  pathAlign: root.style.getPropertyValue(PATH_ALIGN_PROPERTY),
})

/** A page without a transition: none has started, or the last one has tidied up after itself */
const NO_MORPH: MorphState = { phase: null, origins: 0, pathAlign: '' }

type Setup = ReturnType<typeof createClientLauncher> & {
  eventBus: WorkspaceEventBus
  /** Listens where the API client listens, so it sees every open the launcher lets through */
  opened: Mock<(payload?: ClientOpenPayload) => void>
  status: Ref<ClientLoadingStatus>
}

/** A launcher on an event bus of its own. The client counts as downloaded unless a test says otherwise. */
const setup = ({ ready = true }: { ready?: boolean } = {}): Setup => {
  const eventBus = createWorkspaceEventBus()
  const opened = vi.fn<(payload?: ClientOpenPayload) => void>()
  eventBus.on('ui:open:client-modal', opened)

  const status = ref<ClientLoadingStatus>('idle')

  return { ...createClientLauncher({ eventBus, status, isReady: () => ready }), eventBus, opened, status }
}

/** A control that asks for the client from outside a request bar, like Test Request in the classic layout */
const addControl = (): HTMLButtonElement => {
  const button = document.createElement('button')
  button.type = 'button'
  document.body.append(button)

  return button
}

type RequestBar = {
  bar: HTMLElement
  path: HTMLElement
  /** The Test Request button of the bar */
  button: HTMLButtonElement
}

/**
 * Builds a request bar as far as the launcher looks at one (see OperationRequestBar.vue) and puts it on the page.
 *
 * jsdom lays nothing out, so the measurements a browser would make are handed in: the box of the bar and the height
 * of the path, whose lines are `LINE_HEIGHT` tall.
 */
const addRequestBar = ({
  parent = document.body,
  rect = ON_SCREEN,
  pathHeight = LINE_HEIGHT,
}: {
  parent?: ParentNode
  rect?: DOMRect
  pathHeight?: number
} = {}): RequestBar => {
  const bar = document.createElement('div')
  bar.setAttribute('data-scalar-request-bar', '')
  bar.getBoundingClientRect = (): DOMRect => rect

  const method = document.createElement('span')
  method.className = 'operation-request-bar-method'
  method.textContent = 'GET'

  const path = document.createElement('span')
  path.className = 'operation-request-bar-path'
  path.style.lineHeight = `${LINE_HEIGHT}px`
  path.textContent = '/pets/{petId}'
  Object.defineProperty(path, 'offsetHeight', { configurable: true, value: pathHeight })

  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = 'Test'

  bar.append(method, path, button)
  parent.append(bar)

  return { bar, path, button }
}

/** A view transition the browser was asked for, held still until a test moves it on */
type HeldTransition = {
  update: () => Promise<void>
  end: () => void
}

type ViewTransitions = {
  /** How many transitions the page has asked the browser for */
  started: () => number
  /**
   * Runs the update callback of a transition and waits for it, as the browser does once it has its picture of the
   * page. Without an index this is the latest transition.
   */
  update: (index?: number) => Promise<void>
  /**
   * Ends a transition, as the browser does when the animation is over or another transition has cut it short. The
   * update callback runs first if it has not yet: a browser never leaves it out.
   */
  finish: (index?: number) => Promise<void>
}

/**
 * Gives jsdom a `document.startViewTransition` that holds every transition still. A browser takes a picture of the
 * page, runs the update callback and animates, over several frames. Here a test takes each of those steps itself and
 * looks at the page in between.
 *
 * `onAsk` runs at the moment the page asks for a transition, for a test that needs to see the page right then.
 */
const holdViewTransitions = (onAsk: () => void = () => undefined): ViewTransitions => {
  const held: HeldTransition[] = []

  const pick = (index = held.length - 1): HeldTransition => {
    const transition = held[index]

    if (!transition) {
      throw new Error(`The page has not started a view transition number ${index}`)
    }

    return transition
  }

  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    writable: true,
    value: (callback: () => void | Promise<void>) => {
      onAsk()

      let updated: Promise<void> | undefined
      let end: () => void = () => undefined
      const finished = new Promise<void>((resolve) => {
        end = resolve
      })

      held.push({
        update: () => {
          updated ??= Promise.resolve(callback())

          return updated
        },
        end,
      })

      return { finished, ready: finished, updateCallbackDone: finished, skipTransition: () => undefined }
    },
  })

  return {
    started: () => held.length,
    update: (index) => pick(index).update(),
    finish: async (index) => {
      const transition = pick(index)

      await transition.update()
      transition.end()
      // The launcher tidies up a few promise turns after the transition has ended
      await flushPromises()
    },
  }
}

/** Tells the page that the visitor has asked their system for less motion */
const preferReducedMotion = (): void => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
  }))
}

/**
 * jsdom lays nothing out, so this style sheet gives every bar the height a browser would work out for it. The launcher
 * holds a bar at its computed height during a transition.
 */
const layout = document.createElement('style')
layout.textContent = `[data-scalar-request-bar] { height: ${BAR_HEIGHT} }`

beforeEach(() => {
  // The launcher is expected to work without a single warning from Vue, around the real request bar as well
  enableConsoleWarn()
  enableConsoleError()

  document.head.append(layout)
})

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document, 'startViewTransition')

  // The launcher counts its transitions across tests, so a test that stops halfway must not leave one on the page
  root.removeAttribute(REQUEST_MORPH_ATTRIBUTE)
  root.removeAttribute('style')
  document.body.replaceChildren()
  layout.remove()
})

enableAutoUnmount(afterEach)

describe('client-launcher', () => {
  it('keeps the attribute names the style sheets are written against', () => {
    // OperationRequestBar.vue selects on both, and so do AddressBar.vue and ModalClientContainer.vue in
    // @scalar/api-client
    expect(REQUEST_MORPH_ATTRIBUTE).toBe('data-scalar-request-morph')
    expect(REQUEST_MORPH_ORIGIN_ATTRIBUTE).toBe('data-scalar-request-morph-origin')
  })

  describe('createClientLauncher', () => {
    describe('open', () => {
      it('emits the open event once for every call, with the payload of that call', () => {
        const { launcher, opened } = setup()
        const first: ClientOpenPayload = { id: 'listPets' }
        const second: ClientOpenPayload = {
          id: 'showPet',
          exampleName: 'Marc',
          requestBodyCompositionSelection: { anyOf: 1 },
        }

        launcher.open(first)
        expect(opened).toHaveBeenCalledExactlyOnceWith(first)

        launcher.open(second, addControl())
        expect(opened).toHaveBeenCalledTimes(2)
        expect(opened).toHaveBeenLastCalledWith(second)
      })

      it('records the control that is waiting for the client to download', () => {
        const { launcher } = setup({ ready: false })
        const first = addControl()
        // A control the client grows out of is recorded like any other
        const second = addRequestBar().button

        expect(launcher.origin.value).toBeNull()

        launcher.open({ id: 'listPets' }, first)
        expect(launcher.origin.value).toBe(first)

        launcher.open({ id: 'showPet' }, second)
        expect(launcher.origin.value).toBe(second)

        // An open that no control asked for must not leave the last control showing a download it did not start
        launcher.open({ id: 'listPets' })
        expect(launcher.origin.value).toBeNull()
      })

      it('records no control once the client is ready, when there is no download to wait for', () => {
        const { launcher } = setup()
        holdViewTransitions()

        launcher.open({ id: 'listPets' }, addControl())
        expect(launcher.origin.value).toBeNull()

        launcher.open({ id: 'showPet' }, addRequestBar().button)
        expect(launcher.origin.value).toBeNull()
      })

      it.each<[string, ClientLoadingStatus]>([
        ['has arrived or was called off', 'idle'],
        ['has failed', 'error'],
      ])('forgets the control once the download %s', (_, outcome) => {
        const { launcher, status } = setup({ ready: false })
        const button = addControl()

        launcher.open({ id: 'showPet' }, button)
        status.value = 'loading'
        expect(launcher.origin.value).toBe(button)

        status.value = outcome
        expect(launcher.origin.value).toBeNull()
      })

      it('keeps a download that something else asked for off the control that asked last time', () => {
        const { launcher, status, eventBus } = setup({ ready: false })
        const button = addControl()
        launcher.open({ id: 'showPet' }, button)
        status.value = 'loading'
        status.value = 'error'

        // A page that embeds the reference asks for the client over the event bus, and the loader downloads again
        eventBus.emit('ui:open:client-modal', { id: 'listPets' })
        status.value = 'loading'

        expect(launcher.origin.value).toBeNull()
      })

      it('reports the download through the status it was given', () => {
        const { launcher, status } = setup()

        status.value = 'loading'

        expect(launcher.status.value).toBe('loading')
      })

      it('only starts the download while the client is not ready', async () => {
        const { launcher, opened } = setup({ ready: false })
        const { bar, button } = addRequestBar()
        const viewTransitions = holdViewTransitions()
        const payload: ClientOpenPayload = { id: 'showPet' }

        launcher.open(payload, button)

        // The loader picks the event up and downloads the client. There is no client to grow into yet.
        expect(opened).toHaveBeenCalledExactlyOnceWith(payload)
        expect(launcher.origin.value).toBe(button)

        await flushPromises()

        expect(viewTransitions.started()).toBe(0)
        expect(readMorph()).toEqual(NO_MORPH)
        expect(bar.style.height).toBe('')
      })
    })

    describe('opening without a transition', () => {
      it('opens directly when no control asked', () => {
        const { launcher, opened } = setup()
        const { bar } = addRequestBar()
        const viewTransitions = holdViewTransitions()
        const payload: ClientOpenPayload = { id: 'showPet' }

        launcher.open(payload)

        expect(opened).toHaveBeenCalledExactlyOnceWith(payload)
        expect(viewTransitions.started()).toBe(0)
        expect(readMorph()).toEqual(NO_MORPH)
        expect(bar.style.height).toBe('')
      })

      it('opens directly from a control outside a request bar', () => {
        const { launcher, opened } = setup()
        const { bar } = addRequestBar()
        const viewTransitions = holdViewTransitions()
        const payload: ClientOpenPayload = { id: 'showPet' }

        launcher.open(payload, addControl())

        expect(opened).toHaveBeenCalledExactlyOnceWith(payload)
        expect(viewTransitions.started()).toBe(0)
        expect(readMorph()).toEqual(NO_MORPH)
        expect(bar.style.height).toBe('')
      })

      it('opens directly from a request bar inside a shadow root', () => {
        const { launcher, opened } = setup()
        const host = document.createElement('div')
        document.body.append(host)
        const { bar, button } = addRequestBar({ parent: host.attachShadow({ mode: 'open' }) })
        const viewTransitions = holdViewTransitions()
        const payload: ClientOpenPayload = { id: 'showPet' }

        launcher.open(payload, button)

        expect(opened).toHaveBeenCalledExactlyOnceWith(payload)
        expect(viewTransitions.started()).toBe(0)
        expect(readMorph()).toEqual(NO_MORPH)
        // The page cannot see into a shadow root, so the bar is looked at by itself
        expect(bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(false)
        expect(bar.style.height).toBe('')
      })

      it.each([
        ['above the window', new DOMRect(24, -200, 640, 52)],
        ['below the window', new DOMRect(24, window.innerHeight + 40, 640, 52)],
        ['to the left of the window', new DOMRect(-800, 120, 640, 52)],
        ['to the right of the window', new DOMRect(window.innerWidth + 40, 120, 640, 52)],
        ['not rendered, without a box', new DOMRect()],
      ])('opens directly from a request bar that is %s', (_, rect) => {
        const { launcher, opened } = setup()
        const { bar, button } = addRequestBar({ rect })
        const viewTransitions = holdViewTransitions()
        const payload: ClientOpenPayload = { id: 'showPet' }

        launcher.open(payload, button)

        expect(opened).toHaveBeenCalledExactlyOnceWith(payload)
        expect(viewTransitions.started()).toBe(0)
        expect(readMorph()).toEqual(NO_MORPH)
        expect(bar.style.height).toBe('')
      })

      it('opens directly in a browser without view transitions', async () => {
        const { launcher, opened } = setup()
        const { bar, button } = addRequestBar()
        const payload: ClientOpenPayload = { id: 'showPet' }
        // jsdom is such a browser until a test gives it the API
        expect(document.startViewTransition).toBeUndefined()

        launcher.open(payload, button)

        expect(opened).toHaveBeenCalledExactlyOnceWith(payload)
        expect(readMorph()).toEqual(NO_MORPH)
        expect(bar.style.height).toBe('')

        await flushPromises()

        expect(opened).toHaveBeenCalledOnce()
        expect(readMorph()).toEqual(NO_MORPH)
      })

      it('opens directly for a visitor who prefers reduced motion', () => {
        const { launcher, opened } = setup()
        const { bar, button } = addRequestBar()
        const viewTransitions = holdViewTransitions()
        preferReducedMotion()
        const payload: ClientOpenPayload = { id: 'showPet' }

        launcher.open(payload, button)

        expect(opened).toHaveBeenCalledExactlyOnceWith(payload)
        expect(viewTransitions.started()).toBe(0)
        expect(readMorph()).toEqual(NO_MORPH)
        expect(bar.style.height).toBe('')
      })
    })

    describe('growing out of a request bar', () => {
      it('has the root and the bar marked by the time it asks the browser for the transition', () => {
        const { launcher, opened } = setup()
        const { bar, button } = addRequestBar()
        // The page as the browser finds it at the moment it is asked
        const asked: { morph: MorphState; marked: boolean; height: string }[] = []
        const viewTransitions = holdViewTransitions(() => {
          asked.push({
            morph: readMorph(),
            marked: bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE),
            height: bar.style.height,
          })
        })

        launcher.open({ id: 'showPet' }, button)

        expect(asked).toEqual([
          {
            morph: { ...NO_MORPH, phase: 'from', origins: 1 },
            marked: true,
            // The path closes up for the picture, and the bar must not change its height over that
            height: BAR_HEIGHT,
          },
        ])

        // The browser has not taken its picture of the page yet, and all of it has to stay in place until then
        expect(viewTransitions.started()).toBe(1)
        expect(readMorph()).toEqual({ ...NO_MORPH, phase: 'from', origins: 1 })
        expect(bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(true)
        expect(bar.style.height).toBe(BAR_HEIGHT)
        // The picture is of the page without the client, so the client must not have been asked to open yet
        expect(opened).not.toHaveBeenCalled()
      })

      it.each([
        ['the top', new DOMRect(24, -20, 640, 52)],
        ['the bottom', new DOMRect(24, window.innerHeight - 20, 640, 52)],
        ['the left side', new DOMRect(-600, 120, 640, 52)],
        ['the right side', new DOMRect(window.innerWidth - 40, 120, 640, 52)],
      ])('grows out of a request bar that %s of the window cuts off in part', (_, rect) => {
        const { launcher } = setup()
        const { bar, button } = addRequestBar({ rect })
        const viewTransitions = holdViewTransitions()

        launcher.open({ id: 'showPet' }, button)

        // The visitor still sees part of the bar, and with it where the client comes from
        expect(viewTransitions.started()).toBe(1)
        expect(bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(true)
      })

      it('opens the client inside the transition and hands the names over to it', async () => {
        const { launcher, opened, eventBus } = setup()
        const { bar, button } = addRequestBar()
        const viewTransitions = holdViewTransitions()
        const payload: ClientOpenPayload = { id: 'showPet', exampleName: 'Marc' }
        // What the root reads at the moment the client is asked to open
        const phases: (string | null)[] = []
        eventBus.on('ui:open:client-modal', () => {
          phases.push(readMorph().phase)
        })

        launcher.open(payload, button)
        await viewTransitions.update()

        expect(opened).toHaveBeenCalledExactlyOnceWith(payload)
        // The bar still holds the names when the client is asked to open. The client has them by the time the
        // browser takes its picture of the page with the client on it.
        expect(phases).toEqual(['from'])
        expect(readMorph()).toEqual({ ...NO_MORPH, phase: 'to', origins: 1 })
        // The bar keeps its mark and its height. The style sheet hides it while the address bar of the client takes
        // over.
        expect(bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(true)
        expect(bar.style.height).toBe(BAR_HEIGHT)
      })

      it('leaves nothing behind once the transition has finished', async () => {
        const { launcher, opened } = setup()
        const { bar, button } = addRequestBar({ pathHeight: 2 * LINE_HEIGHT })
        const viewTransitions = holdViewTransitions()

        launcher.open({ id: 'showPet' }, button)
        await viewTransitions.update()

        // Everything a transition can leave is on the page now
        expect(readMorph()).toEqual({ phase: 'to', origins: 1, pathAlign: 'top' })

        await viewTransitions.finish()

        expect(readMorph()).toEqual(NO_MORPH)
        expect(bar.style.height).toBe('')
        expect(opened).toHaveBeenCalledOnce()
      })

      it.each([
        ['two lines', 2 * LINE_HEIGHT],
        ['a little over one and a half lines', 1.5 * LINE_HEIGHT + 1],
      ])('meets the client on the first line of a path that takes %s', async (_, pathHeight) => {
        const { launcher } = setup()
        const { button } = addRequestBar({ pathHeight })
        const viewTransitions = holdViewTransitions()

        launcher.open({ id: 'showPet' }, button)
        await viewTransitions.update()

        expect(readMorph().pathAlign).toBe('top')
      })

      it.each([
        ['one line', LINE_HEIGHT],
        ['no more than one and a half lines', 1.5 * LINE_HEIGHT],
      ])('leaves a path centered that takes %s', async (_, pathHeight) => {
        const { launcher } = setup()
        const { button } = addRequestBar({ pathHeight })
        const viewTransitions = holdViewTransitions()

        launcher.open({ id: 'showPet' }, button)
        await viewTransitions.update()

        expect(readMorph().pathAlign).toBe('')
      })

      it('judges the path as the browser captures it, closed up', async () => {
        const { launcher } = setup()
        const { bar, path, button } = addRequestBar()
        // The style sheet takes the room around the slashes away for the picture of the bar the transition starts
        // from. Here that brings a path of two lines back onto one.
        Object.defineProperty(path, 'offsetHeight', {
          configurable: true,
          get: () =>
            root.getAttribute(REQUEST_MORPH_ATTRIBUTE) === 'from' && bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)
              ? LINE_HEIGHT
              : 2 * LINE_HEIGHT,
        })
        const viewTransitions = holdViewTransitions()

        launcher.open({ id: 'showPet' }, button)
        await viewTransitions.update()

        expect(readMorph().pathAlign).toBe('')
      })

      it('leaves the page to the transition that interrupted it', async () => {
        const { launcher, opened } = setup()
        const first = addRequestBar()
        const second = addRequestBar()
        const viewTransitions = holdViewTransitions()

        launcher.open({ id: 'listPets' }, first.button)
        launcher.open({ id: 'showPet' }, second.button)

        // The second bar takes over from the first
        expect(first.bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(false)
        expect(first.bar.style.height).toBe('')
        expect(second.bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(true)
        expect(second.bar.style.height).toBe(BAR_HEIGHT)

        // The browser skips the first transition: it still runs its update, and then it is over
        await viewTransitions.finish(0)

        // The second transition is still waiting for its picture of the page, which must show the bar as it left it
        expect(readMorph()).toEqual({ ...NO_MORPH, phase: 'from', origins: 1 })
        expect(second.bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(true)
        expect(second.bar.style.height).toBe(BAR_HEIGHT)

        await viewTransitions.update(1)
        expect(readMorph()).toEqual({ ...NO_MORPH, phase: 'to', origins: 1 })

        await viewTransitions.finish(1)

        expect(readMorph()).toEqual(NO_MORPH)
        expect(second.bar.style.height).toBe('')
        // Both requests reached the client, and the later one last
        expect(opened.mock.calls).toEqual([[{ id: 'listPets' }], [{ id: 'showPet' }]])
      })

      it('starts from a clean slate when it interrupts a transition that had reached the client', async () => {
        const { launcher } = setup()
        const first = addRequestBar({ pathHeight: 2 * LINE_HEIGHT })
        const second = addRequestBar()
        const viewTransitions = holdViewTransitions()

        launcher.open({ id: 'listPets' }, first.button)
        await viewTransitions.update()
        expect(readMorph()).toEqual({ phase: 'to', origins: 1, pathAlign: 'top' })

        launcher.open({ id: 'showPet' }, second.button)

        // Nothing the first bar measured may carry over: the path of the second bar takes one line
        expect(readMorph()).toEqual({ ...NO_MORPH, phase: 'from', origins: 1 })
        expect(second.bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(true)

        await viewTransitions.finish(0)

        expect(readMorph()).toEqual({ ...NO_MORPH, phase: 'from', origins: 1 })
        expect(second.bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(true)
      })
    })

    describe('present', () => {
      it('grows the delayed opening out of the bar that asked for the client', async () => {
        const { launcher, present, opened } = setup({ ready: false })
        const { bar, button } = addRequestBar()
        const viewTransitions = holdViewTransitions()
        const payload: ClientOpenPayload = { id: 'showPet' }
        launcher.open(payload, button)

        // The loader replays what the event bus delivered to it. The launcher only recognizes the very object the
        // control sent, so the bus has to hand that on.
        const [replayed] = opened.mock.lastCall ?? []
        expect(replayed).toBe(payload)
        const open = vi.fn()
        present(open, replayed)

        expect(viewTransitions.started()).toBe(1)
        expect(readMorph()).toEqual({ ...NO_MORPH, phase: 'from', origins: 1 })
        expect(bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(true)
        expect(open).not.toHaveBeenCalled()

        await viewTransitions.update()

        expect(open).toHaveBeenCalledOnce()
        expect(readMorph()).toEqual({ ...NO_MORPH, phase: 'to', origins: 1 })

        await viewTransitions.finish()

        expect(open).toHaveBeenCalledOnce()
        expect(readMorph()).toEqual(NO_MORPH)
      })

      it.each<[string, ClientOpenPayload]>([
        ['no request', undefined],
        ['the same request in an object of its own', { id: 'showPet' }],
        ['a request by method and path', { method: 'get', path: '/pets/{petId}' }],
      ])('opens directly for an open with %s that did not come from the control', (_, other) => {
        const { launcher, present } = setup({ ready: false })
        const { button } = addRequestBar()
        const viewTransitions = holdViewTransitions()
        launcher.open({ id: 'showPet' }, button)

        // Something else asks for the client while it downloads, and that is what the loader replays
        const open = vi.fn()
        present(open, other)

        expect(open).toHaveBeenCalledOnce()
        expect(viewTransitions.started()).toBe(0)
        expect(readMorph()).toEqual(NO_MORPH)
      })

      it('opens directly when no control has asked for the client', () => {
        const { present } = setup({ ready: false })
        addRequestBar()
        const viewTransitions = holdViewTransitions()

        const open = vi.fn()
        present(open, undefined)

        expect(open).toHaveBeenCalledOnce()
        expect(viewTransitions.started()).toBe(0)
        expect(readMorph()).toEqual(NO_MORPH)
      })

      it('opens directly when the control that asked sits outside a request bar', () => {
        const { launcher, present } = setup({ ready: false })
        addRequestBar()
        const viewTransitions = holdViewTransitions()
        const payload: ClientOpenPayload = { id: 'showPet' }
        launcher.open(payload, addControl())

        const open = vi.fn()
        present(open, payload)

        expect(open).toHaveBeenCalledOnce()
        expect(viewTransitions.started()).toBe(0)
        expect(readMorph()).toEqual(NO_MORPH)
      })

      it('opens directly when the bar has left the page during the download', () => {
        const { launcher, present } = setup({ ready: false })
        const { bar, button } = addRequestBar()
        const viewTransitions = holdViewTransitions()
        const payload: ClientOpenPayload = { id: 'showPet' }
        launcher.open(payload, button)
        bar.remove()

        const open = vi.fn()
        present(open, payload)

        expect(open).toHaveBeenCalledOnce()
        expect(viewTransitions.started()).toBe(0)
        expect(readMorph()).toEqual(NO_MORPH)
        expect(bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(false)
      })

      it('grows out of the bar that asked last when two controls asked during the download', () => {
        const { launcher, present } = setup({ ready: false })
        const first = addRequestBar()
        const second = addRequestBar()
        const viewTransitions = holdViewTransitions()
        const later: ClientOpenPayload = { id: 'showPet' }
        launcher.open({ id: 'listPets' }, first.button)
        launcher.open(later, second.button)

        present(vi.fn(), later)

        expect(viewTransitions.started()).toBe(1)
        expect(first.bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(false)
        expect(second.bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(true)
      })

      it('grows the first opening out of the bar once the lazy loader has downloaded the client', async () => {
        const eventBus = createWorkspaceEventBus()
        const status = shallowRef<ClientLoadingStatus>('idle')
        // Stands for the client, which only listens once the loader has mounted it
        const opened = vi.fn()
        const modal = { app: { unmount: () => undefined } } as unknown as ApiClientModal
        // Wired up the way ApiReference.vue does it
        const { launcher, present } = createClientLauncher({ eventBus, status, isReady: () => client.value !== null })
        const client = useLazyApiClient({
          eventBus,
          status,
          present,
          load: () =>
            Promise.resolve(() => {
              eventBus.on('ui:open:client-modal', opened)

              return modal
            }),
        })
        const { bar, button } = addRequestBar()
        const viewTransitions = holdViewTransitions()

        launcher.open({ id: 'showPet' }, button)

        // The click only starts the download
        expect(viewTransitions.started()).toBe(0)
        expect(readMorph()).toEqual(NO_MORPH)

        await flushPromises()

        // The client has arrived, and the opening that waited for it grows out of the bar
        expect(viewTransitions.started()).toBe(1)
        expect(readMorph()).toEqual({ ...NO_MORPH, phase: 'from', origins: 1 })
        expect(bar.hasAttribute(REQUEST_MORPH_ORIGIN_ATTRIBUTE)).toBe(true)
        expect(opened).not.toHaveBeenCalled()

        await viewTransitions.update()

        expect(opened).toHaveBeenCalledExactlyOnceWith({ id: 'showPet' })

        await viewTransitions.finish()

        expect(readMorph()).toEqual(NO_MORPH)
      })
    })

    describe('with the request bar of an operation', () => {
      it('grows the client out of the bar around the Test Request button', async () => {
        const { launcher, eventBus, opened } = setup()
        const viewTransitions = holdViewTransitions()
        const wrapper = mount(
          defineComponent({
            setup() {
              provide(CLIENT_LAUNCHER_SYMBOL, launcher)

              return () =>
                h('div', [h(OperationRequestBar, { id: 'showPet', method: 'get', path: '/pets/{petId}', eventBus })])
            },
          }),
          { attachTo: document.body },
        )
        // jsdom lays nothing out, so every element of the bar gets what a browser would measure on a bar that is on
        // screen and whose path takes two lines
        for (const { element } of wrapper.findAll<HTMLElement>('*')) {
          element.getBoundingClientRect = (): DOMRect => ON_SCREEN
          element.style.lineHeight = `${LINE_HEIGHT}px`
          Object.defineProperty(element, 'offsetHeight', { configurable: true, value: 2 * LINE_HEIGHT })
        }
        // The class is the hook themes style Test Request by
        const button = wrapper.get('button.show-api-client-button')

        await button.trigger('click')
        await viewTransitions.update()

        // The launcher finds the bar and its path by the names OperationRequestBar.vue gives them
        const origins = document.querySelectorAll(`[${REQUEST_MORPH_ORIGIN_ATTRIBUTE}]`)
        expect(origins).toHaveLength(1)
        expect(origins[0]?.contains(button.element)).toBe(true)
        expect(readMorph()).toEqual({ phase: 'to', origins: 1, pathAlign: 'top' })
        expect(opened).toHaveBeenCalledExactlyOnceWith({ id: 'showPet' })
      })
    })
  })

  describe('useClientLauncher', () => {
    it('returns null for a button rendered on its own', () => {
      const found: { launcher?: ClientLauncher | null } = {}

      mount(
        defineComponent({
          setup() {
            found.launcher = useClientLauncher()

            return () => null
          },
        }),
      )

      expect(found.launcher).toBeNull()
    })

    it('returns the launcher the surrounding reference provides', () => {
      const { launcher } = setup()
      const found: { launcher?: ClientLauncher | null } = {}
      const Button = defineComponent({
        setup() {
          found.launcher = useClientLauncher()

          return () => null
        },
      })

      mount(
        defineComponent({
          setup() {
            provide(CLIENT_LAUNCHER_SYMBOL, launcher)

            return () => h(Button)
          },
        }),
      )

      expect(found.launcher).toBe(launcher)
    })
  })
})
