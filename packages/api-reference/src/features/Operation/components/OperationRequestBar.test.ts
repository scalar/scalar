import {
  CLIENT_LAUNCHER_SYMBOL,
  type ClientLauncher,
  type ClientLoadingStatus,
  type ClientOpenPayload,
  OperationRequestBar,
} from '@scalar/blocks/operation/reference'
import { enableConsoleError, enableConsoleWarn } from '@scalar/helpers/testing/console-spies'
import type { ApiReferenceLocalization } from '@scalar/types/api-reference'
import { type AnyEvent, createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { type DOMWrapper, type VueWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type MaybeRefOrGetter, defineComponent, h, nextTick, provide, ref } from 'vue'

import { provideLocalization } from '@/features/localization'
import { localeTranslations } from '@/features/localization/translations'
import { createClientLauncher } from '@/features/test-request-button/client-launcher'

// The bar is attached to the page in every test, so it has to leave again
enableAutoUnmount(afterEach)

type BarProps = InstanceType<typeof OperationRequestBar>['$props']

/**
 * The launcher measures the method and the path of a bar through these two classes when the client
 * grows out of it (see `client-launcher.ts`). They are part of what the bar promises, which is why
 * the tests may find the two by them.
 */
const METHOD = '.operation-request-bar-method'
const PATH = '.operation-request-bar-path'

/** How the bar tells its stylesheet to strike the path through */
const DEPRECATED = 'operation-request-bar-path--deprecated'

/** How the bar tells its stylesheet to keep the copy button on show without the pointer or focus */
const COPIED = 'operation-request-bar-copy--copied'

/** What the launcher sets on the page and on the bar while the client grows out of the bar */
const MORPH = 'data-scalar-request-morph'
const MORPH_ORIGIN = 'data-scalar-request-morph-origin'

/**
 * Mounts the bar of `GET /planets/{planetId}` the way the reference holds it: on the page, and
 * inside a root that carries the direction of the language. In a right-to-left language that root
 * reads right to left, like the root of the reference does.
 */
const mountBar = ({
  props = {},
  localization = {},
  launcher,
}: {
  props?: Partial<BarProps>
  localization?: MaybeRefOrGetter<ApiReferenceLocalization>
  /** The launcher of the reference. Without one the Test Request button is on its own. */
  launcher?: ClientLauncher
} = {}): VueWrapper => {
  const eventBus = createWorkspaceEventBus()

  return mount(
    defineComponent({
      setup() {
        const { direction } = provideLocalization(localization)
        if (launcher) {
          provide(CLIENT_LAUNCHER_SYMBOL, launcher)
        }

        return () =>
          h('div', { dir: direction.value }, [
            h(OperationRequestBar, {
              id: 'operation-id',
              method: 'get',
              path: '/planets/{planetId}',
              eventBus,
              ...props,
            }),
          ])
      },
    }),
    { attachTo: document.body },
  )
}

/** The text of an element without the parts that match `hidden` */
const getTextWithout = (element: Element, hidden: string): string => {
  const copy = element.cloneNode(true) as Element
  copy.querySelectorAll(hidden).forEach((part) => part.remove())

  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/**
 * jsdom has no accessibility tree and applies no styles, so these two read a button the way its two
 * audiences do. An `aria-label` names a button in place of its text, and `aria-hidden` keeps text
 * from assistive technology. The `screenreader-only` and `sr-only` classes keep text from the eye.
 */
const getAccessibleName = (button: Element): string =>
  button.getAttribute('aria-label') ?? getTextWithout(button, '[aria-hidden="true"]')
const getVisibleLabel = (button: Element): string => getTextWithout(button, '.screenreader-only, .sr-only')

/** The text of the tooltip, which every tooltip on the page shares */
const getTooltipText = (): string => document.getElementById('scalar-tooltip')?.textContent ?? ''

/** The accessible names of the buttons in the bar, in the order the keyboard reaches them */
const getButtonNames = (wrapper: VueWrapper): string[] =>
  wrapper.findAll('button').map((button) => getAccessibleName(button.element))

/** The one button with this accessible name, as a query by role and name would find it */
const getButton = (wrapper: VueWrapper, name: string | RegExp): DOMWrapper<HTMLButtonElement> => {
  const [button, ...others] = wrapper.findAll('button').filter((candidate) => {
    const candidateName = getAccessibleName(candidate.element)

    return typeof name === 'string' ? candidateName === name : name.test(candidateName)
  })

  if (!button || others.length > 0) {
    throw new Error(`Expected one button named ${name}, and found: ${getButtonNames(wrapper).join(', ')}`)
  }

  return button
}

/**
 * The Test Request button, whichever request it names.
 *
 * It is found by the start of its name, so the tests that press it do not depend on the rest.
 */
const getTestRequestButton = (wrapper: VueWrapper): DOMWrapper<HTMLButtonElement> => getButton(wrapper, /^Test Request/)

/** What the live regions in the bar say at the moment */
const getAnnouncements = (wrapper: VueWrapper): string[] =>
  wrapper
    .findAll('[role="alert"], [role="status"], [aria-live]')
    .map((region) => region.text())
    .filter((text) => text !== '')

describe('OperationRequestBar', () => {
  /** What the page has put on the clipboard, oldest first */
  let copied: string[] = []
  const execCommand = Object.getOwnPropertyDescriptor(document, 'execCommand')

  beforeEach(() => {
    // The bar is expected to work without a single warning from Vue
    enableConsoleWarn()
    enableConsoleError()

    copied = []
    /**
     * jsdom has no clipboard. A copy button without one falls back to the old way: it selects the
     * text in a field of its own and asks the document to copy that, so this records the field.
     */
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: (command: string): boolean => {
        if (command === 'copy') {
          copied.push(document.querySelector<HTMLTextAreaElement>('textarea[readonly]')?.value ?? '')
        }

        return true
      },
    })
  })

  afterEach(() => {
    vi.useRealTimers()

    if (execCommand) {
      Object.defineProperty(document, 'execCommand', execCommand)
    } else {
      Reflect.deleteProperty(document, 'execCommand')
    }

    // Left behind only when the test that opens the client fails halfway
    Reflect.deleteProperty(document, 'startViewTransition')
    document.documentElement.removeAttribute(MORPH)
  })

  it('shows the method and the path', () => {
    const wrapper = mountBar({ props: { method: 'post', path: '/planets' } })

    // Whether the method is set in capitals is up to the stylesheet
    expect(wrapper.get(METHOD).text().toLowerCase()).toBe('post')
    expect(wrapper.get(PATH).text()).toBe('/planets')
  })

  it.each([
    '/planets/{planetId}',
    '/a/b/c',
    '/',
    // The name of a webhook, which has no slashes at all
    'project.created',
    '/organizations/{organizationId}/projects/{projectId}/environments/{environmentId}/deployments/{deploymentId}/logs',
    // Text that shares a segment with its variables
    '/files/{name}.{extension}:download',
    // A hyphenated variable, which the bar draws in pieces so that no line breaks inside it
    '/organizations/{organization-id}/members',
    // Slashes that have nothing between them, or nothing after them
    '//v1/{org}/',
    // Spaces that belong to the name must stay, and no other may join them
    'New planet / moon',
  ])('writes "%s" with nothing added to it', (path) => {
    const wrapper = mountBar({ props: { path } })

    // The slashes are set apart for the eye. A single space in the text would end up in what a
    // visitor copies from the page.
    expect(wrapper.get(PATH).element.textContent).toBe(path)
  })

  it('gives the real path when a visitor selects it on the page', () => {
    const wrapper = mountBar({ props: { path: '/planets/{planetId}/moons/{moonId}' } })
    const selection = window.getSelection()

    selection?.selectAllChildren(wrapper.get(PATH).element)

    // jsdom lays nothing out, so this proves that the text holds nothing but the path. The room
    // around the slashes comes from margins, which a browser does not copy.
    expect(selection?.toString()).toBe('/planets/{planetId}/moons/{moonId}')

    selection?.removeAllRanges()
  })

  it('keeps a path variable in one piece, braces included', () => {
    // Outside of a variable the path is offered a line break at every hyphen and dot. A variable is
    // offered none of its own, so it moves to the next line whole.
    const wrapper = mountBar({ props: { path: '/planets/{planet-id}/moons/{moon.id}' } })

    /**
     * Every element in the path whose whole text is `text`, as the number of `<wbr>` inside it, which
     * ScalarWrappingText adds to literal text
     */
    const getPieces = (text: string): number[] =>
      wrapper
        .get(PATH)
        .findAll('*')
        .filter((piece) => piece.element.textContent === text)
        .map((piece) => piece.findAll('wbr').length)

    // One element draws each variable, without the `<wbr>` literal text gets. Whether a hyphenated
    // variable moves to the next line whole needs layout, which request-bar.e2e.ts checks in the
    // browser.
    expect(getPieces('{planet-id}')).toStrictEqual([0])
    expect(getPieces('{moon.id}')).toStrictEqual([0])
  })

  it('marks the path of a deprecated operation', () => {
    const wrapper = mountBar({ props: { deprecated: true } })

    expect(wrapper.get(PATH).classes(DEPRECATED)).toBe(true)
  })

  it.each([false, undefined])('leaves the path unmarked when deprecated is %s', (deprecated) => {
    const wrapper = mountBar({ props: { deprecated } })

    expect(wrapper.get(PATH).classes(DEPRECATED)).toBe(false)
  })

  it.each(Object.keys(localeTranslations))('reads the method and the path left to right in %s', (locale) => {
    const wrapper = mountBar({ localization: { locale } })

    // The nearest element that sets a direction decides. In Arabic the root around the bar reads
    // right to left, so the bar has to turn its address back.
    const directions = [METHOD, PATH].map((part) => wrapper.get(part).element.closest('[dir]')?.getAttribute('dir'))

    expect(directions).toStrictEqual(['ltr', 'ltr'])
  })

  it('copies the path, without the method, when the copy button is pressed', async () => {
    const wrapper = mountBar({ props: { method: 'delete', path: '/planets/{planetId}' } })

    await getButton(wrapper, 'Copy endpoint URL').trigger('click')
    await flushPromises()

    expect(copied).toStrictEqual(['/planets/{planetId}'])
  })

  it('announces "Copied" once the path is on the clipboard', async () => {
    const wrapper = mountBar()

    expect(getAnnouncements(wrapper)).toStrictEqual([])

    await getButton(wrapper, 'Copy endpoint URL').trigger('click')
    await flushPromises()

    expect(getAnnouncements(wrapper)).toStrictEqual(['Copied'])
  })

  it('keeps the copy button on show for as long as it says "Copied"', async () => {
    vi.useFakeTimers()
    const wrapper = mountBar()
    const copy = getButton(wrapper, 'Copy endpoint URL')

    // The button only shows with the pointer or focus on the bar. That is done in the stylesheet,
    // which jsdom does not apply, so this follows the class the stylesheet goes by.
    expect(copy.classes(COPIED)).toBe(false)

    await copy.trigger('click')
    await flushPromises()
    expect(copy.classes(COPIED)).toBe(true)

    // The confirmation takes itself back after a moment
    await vi.runAllTimersAsync()
    await nextTick()
    expect(copy.classes(COPIED)).toBe(false)
  })

  it('shows the words of the copy button in a tooltip, never over the path', async () => {
    const wrapper = mountBar()
    await flushPromises()
    const copy = getButton(wrapper, 'Copy endpoint URL')

    // The button itself is the icon alone, so nothing it says can cover the end of a long path
    expect(getVisibleLabel(copy.element)).toBe('')

    // Keyboard focus shows the tooltip right away
    copy.element.dispatchEvent(new FocusEvent('focus'))
    await flushPromises()
    expect(getTooltipText()).toBe('Copy endpoint URL')
  })

  it('is not described by its tooltip, which only repeats the name of the copy button', async () => {
    const wrapper = mountBar()
    await flushPromises()
    const copy = getButton(wrapper, 'Copy endpoint URL')

    copy.element.dispatchEvent(new FocusEvent('focus'))
    await flushPromises()

    expect(getTooltipText()).toBe('Copy endpoint URL')
    expect(copy.attributes('aria-describedby')).toBeUndefined()
  })

  it('says "Copied" in the tooltip of the copy button, and keeps its name', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const wrapper = mountBar()
    await flushPromises()
    const copy = getButton(wrapper, 'Copy endpoint URL')

    copy.element.dispatchEvent(new FocusEvent('focus'))
    await flushPromises()
    await copy.trigger('click')
    await flushPromises()

    // A screen reader never finds a button called "Copied" in the bar
    expect(getTooltipText()).toBe('Copied')
    expect(getAccessibleName(copy.element)).toBe('Copy endpoint URL')

    await vi.advanceTimersByTimeAsync(1500)
    await flushPromises()
    expect(getTooltipText()).toBe('Copy endpoint URL')
  })

  it('names its controls in the language of the reference', async () => {
    const wrapper = mountBar({ localization: { locale: 'de' } })
    await flushPromises()

    // The copy button says what it does in its tooltip, Test Request on the button at all times
    const [copyName, testRequest] = wrapper.findAll('button')
    expect(copyName && getAccessibleName(copyName.element)).toBe('Endpoint-URL kopieren')
    expect(testRequest && getVisibleLabel(testRequest.element)).toBe('Testen')

    const copy = getButton(wrapper, 'Endpoint-URL kopieren')
    copy.element.dispatchEvent(new FocusEvent('focus'))
    await flushPromises()
    expect(getTooltipText()).toBe('Endpoint-URL kopieren')

    await copy.trigger('click')
    await flushPromises()

    expect(getAnnouncements(wrapper)).toStrictEqual(['Kopiert'])
    expect(getTooltipText()).toBe('Kopiert')
  })

  it('keeps both buttons within reach of the keyboard, the copy button first', () => {
    const wrapper = mountBar()

    // The copy button is out of sight until the bar has the pointer or the focus. It has to stay a
    // stop for the Tab key all the same, or the keyboard could never make it show.
    expect(
      wrapper.findAll('button').map((button) => ({
        name: getAccessibleName(button.element),
        tabIndex: button.element.tabIndex,
        disabled: button.element.disabled,
      })),
    ).toStrictEqual([
      { name: 'Copy endpoint URL', tabIndex: 0, disabled: false },
      { name: 'Test Request (get /planets/{planetId})', tabIndex: 0, disabled: false },
    ])
  })

  it('has no Test Request button when it is hidden, and keeps the copy button', () => {
    const wrapper = mountBar({ props: { hideTestRequestButton: true } })

    expect(getButtonNames(wrapper)).toStrictEqual(['Copy endpoint URL'])
  })

  it('has one Test Request button, which shows the one word "Test"', () => {
    const wrapper = mountBar()

    expect(
      wrapper
        .findAll('button')
        .filter((button) => getAccessibleName(button.element).startsWith('Test Request'))
        .map((button) => getVisibleLabel(button.element)),
    ).toStrictEqual(['Test'])
  })

  it('tells the Test Request buttons of a page apart by the request in their name', () => {
    const wrapper = mountBar({ props: { method: 'delete', path: '/planets/{planetId}' } })
    const name = getAccessibleName(getTestRequestButton(wrapper).element)

    // Every operation has this button, and they all show the same word. A screen reader lists them
    // by name, so the name has to say which request each of them tests.
    expect(name.slice(name.indexOf('('))).toBe('(delete /planets/{planetId})')
  })

  it('names its two buttons after what they do, and Test Request after the request as well', () => {
    const wrapper = mountBar()

    expect(getButtonNames(wrapper)).toStrictEqual(['Copy endpoint URL', 'Test Request (get /planets/{planetId})'])
  })

  it.each<{
    given: string
    props: Pick<BarProps, 'exampleName' | 'requestBodyCompositionSelection'>
    payload: ClientOpenPayload
  }>([
    {
      given: 'no example and no request body selection',
      props: {},
      payload: { id: 'operation-id' },
    },
    {
      // The modern layout always passes both, and passes them empty until something is picked
      given: 'an empty example name and an empty request body selection',
      props: { exampleName: '', requestBodyCompositionSelection: {} },
      payload: { id: 'operation-id' },
    },
    {
      given: 'an example',
      props: { exampleName: 'marc' },
      payload: { id: 'operation-id', exampleName: 'marc' },
    },
    {
      given: 'a request body selection',
      props: { requestBodyCompositionSelection: { 'requestBody.anyOf': 1 } },
      payload: { id: 'operation-id', requestBodyCompositionSelection: { 'requestBody.anyOf': 1 } },
    },
    {
      given: 'an example and a request body selection',
      props: { exampleName: 'marc', requestBodyCompositionSelection: { 'requestBody.anyOf': 1 } },
      payload: {
        id: 'operation-id',
        exampleName: 'marc',
        requestBodyCompositionSelection: { 'requestBody.anyOf': 1 },
      },
    },
  ])('opens the client on the operation when Test Request is pressed, given $given', async ({ props, payload }) => {
    const eventBus = createWorkspaceEventBus()
    const events: AnyEvent[] = []
    eventBus.onAny((event) => {
      events.push(event)
    })
    const wrapper = mountBar({ props: { ...props, eventBus } })

    await getTestRequestButton(wrapper).trigger('click')

    expect(events).toStrictEqual([{ event: 'ui:open:client-modal', payload }])
  })

  it('holds the method, the path and Test Request inside the element the launcher looks for', () => {
    const wrapper = mountBar()

    // The launcher starts at the button that was pressed and looks for the bar around it
    const bar = getTestRequestButton(wrapper).element.closest('[data-scalar-request-bar]')

    expect(bar?.contains(wrapper.get(METHOD).element)).toBe(true)
    expect(bar?.contains(wrapper.get(PATH).element)).toBe(true)
  })

  it('is the bar the launcher grows the client out of when Test Request is pressed', async () => {
    const eventBus = createWorkspaceEventBus()
    const events: AnyEvent[] = []
    eventBus.onAny((event) => {
      events.push(event)
    })
    // The launcher of a reference that has downloaded its client already
    const { launcher } = createClientLauncher({
      eventBus,
      status: ref<ClientLoadingStatus>('idle'),
      isReady: () => true,
    })

    /**
     * jsdom has no view transitions. This one keeps the update to itself until the test runs it,
     * like a browser that is still taking its picture of the page, and lasts until the test ends it.
     */
    let update: () => void | Promise<void> = () => undefined
    let finish: () => void = () => undefined
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: (callback: typeof update) => {
        update = callback

        return {
          ready: Promise.resolve(),
          finished: new Promise<void>((resolve) => {
            finish = resolve
          }),
        }
      },
    })

    const wrapper = mountBar({ props: { eventBus }, launcher })
    const bar = wrapper.get('[data-scalar-request-bar]')
    // jsdom lays nothing out either: every box is empty, which the launcher takes for off screen
    bar.element.getBoundingClientRect = (): DOMRect => new DOMRect(0, 0, 640, 40)

    await getTestRequestButton(wrapper).trigger('click')

    // The launcher found the bar around the button: it is marked for the picture of the page, and
    // the client waits for that picture
    expect(document.documentElement.getAttribute(MORPH)).toBe('from')
    expect(bar.attributes(MORPH_ORIGIN)).toBe('')
    expect(events).toStrictEqual([])

    await update()

    // The client is open, and the bar still knows that it is the one the client came from
    expect(events).toStrictEqual([{ event: 'ui:open:client-modal', payload: { id: 'operation-id' } }])
    expect(document.documentElement.getAttribute(MORPH)).toBe('to')
    expect(bar.attributes(MORPH_ORIGIN)).toBe('')

    finish()
    await flushPromises()

    // Once the transition is over the bar is an ordinary bar again
    expect(document.documentElement.hasAttribute(MORPH)).toBe(false)
    expect(bar.attributes(MORPH_ORIGIN)).toBeUndefined()
  })
})
