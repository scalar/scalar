import { OperationRequestBar } from '@scalar/blocks/operation/reference'
import { enableConsoleError, enableConsoleWarn } from '@scalar/helpers/testing/console-spies'
import type { ApiReferenceLocalization } from '@scalar/types/api-reference'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { type DOMWrapper, type VueWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type MaybeRefOrGetter, defineComponent, h } from 'vue'

import { loadLocale, provideLocalization } from '@/features/localization'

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

/** How the bar tells its stylesheet to keep the copy button on show without the pointer or focus */
const COPIED = 'operation-request-bar-copy--copied'

/**
 * Mounts the bar of `GET /planets/{planetId}` the way the reference holds it: on the page, and
 * inside a root that carries the direction of the language. In a right-to-left language that root
 * reads right to left, like the root of the reference does.
 */
const mountBar = ({
  props = {},
  localization = {},
}: {
  props?: Partial<BarProps>
  localization?: MaybeRefOrGetter<ApiReferenceLocalization>
} = {}): VueWrapper => {
  const eventBus = createWorkspaceEventBus()

  return mount(
    defineComponent({
      setup() {
        const { direction } = provideLocalization(localization)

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
const getButton = (wrapper: VueWrapper, name: string): DOMWrapper<HTMLButtonElement> => {
  const [button, ...others] = wrapper
    .findAll('button')
    .filter((candidate) => getAccessibleName(candidate.element) === name)

  if (!button || others.length > 0) {
    throw new Error(`Expected one button named ${name}, and found: ${getButtonNames(wrapper).join(', ')}`)
  }

  return button
}

/** What the live regions in the bar say at the moment */
const getAnnouncements = (wrapper: VueWrapper): string[] =>
  wrapper
    .findAll('[role="alert"], [role="status"], [aria-live]')
    .map((region) => region.text())
    .filter((text) => text !== '')

describe('OperationRequestBar', () => {
  const execCommand = Object.getOwnPropertyDescriptor(document, 'execCommand')

  beforeEach(() => {
    // The bar is expected to work without a single warning from Vue
    enableConsoleWarn()
    enableConsoleError()

    /**
     * jsdom has no clipboard. A copy button without one falls back to the old way: it selects the
     * text in a field of its own and asks the document to copy that, which this lets succeed. What
     * it copies is checked with the bar itself, in @scalar/blocks.
     */
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: (): boolean => true,
    })
  })

  afterEach(() => {
    vi.useRealTimers()

    if (execCommand) {
      Object.defineProperty(document, 'execCommand', execCommand)
    } else {
      Reflect.deleteProperty(document, 'execCommand')
    }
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
    // A hyphenated variable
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

  it('highlights each path variable whole, braces included', () => {
    const wrapper = mountBar({ props: { path: '/planets/{planet-id}/moons/{moon.id}' } })

    expect(wrapper.findAll(`${PATH} .operation-request-bar-variable`).map((variable) => variable.text())).toStrictEqual(
      ['{planet-id}', '{moon.id}'],
    )
  })

  it('reads the method and the path left to right in Arabic', () => {
    const wrapper = mountBar({ localization: { locale: 'ar' } })

    // The nearest element that sets a direction decides. In Arabic the root around the bar reads
    // right to left, so the bar has to turn its address back.
    const directions = [METHOD, PATH].map((part) => wrapper.get(part).element.closest('[dir]')?.getAttribute('dir'))

    expect(directions).toStrictEqual(['ltr', 'ltr'])
  })

  it('shows the words of the copy button in a tooltip, never over the path and not as a description', async () => {
    const wrapper = mountBar()
    await flushPromises()
    const copy = getButton(wrapper, 'Copy endpoint URL')

    // The button itself is the icon alone, so nothing it says can cover the end of a long path
    expect(getVisibleLabel(copy.element)).toBe('')

    // Keyboard focus shows the tooltip right away
    copy.element.dispatchEvent(new FocusEvent('focus'))
    await flushPromises()
    expect(getTooltipText()).toBe('Copy endpoint URL')
    // The tooltip only repeats the name, which a screen reader would otherwise read out twice
    expect(copy.attributes('aria-describedby')).toBeUndefined()
  })

  it('says "Copied" in the tooltip for a moment, and keeps the copy button on show and its name', async () => {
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
    // The button only shows with the pointer or focus on the bar, but stays for as long as it says
    // "Copied". jsdom applies no stylesheet, so this follows the class the stylesheet goes by.
    expect(copy.classes(COPIED)).toBe(true)

    await vi.advanceTimersByTimeAsync(1500)
    await flushPromises()
    expect(getTooltipText()).toBe('Copy endpoint URL')
    expect(copy.classes(COPIED)).toBe(false)
  })

  it('names its controls in the language of the reference', async () => {
    await loadLocale('de')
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
})
