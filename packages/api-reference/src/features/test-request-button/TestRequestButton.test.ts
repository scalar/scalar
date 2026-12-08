import { mockEventBus } from '@scalar/api-client/v2/helpers/test-utils'
import {
  CLIENT_LAUNCHER_SYMBOL,
  type ClientLauncher,
  type ClientLoadingStatus,
  TestRequestButton,
} from '@scalar/blocks/operation/reference'
import { ScalarLoading } from '@scalar/components/loading'
import { enableConsoleError, enableConsoleWarn } from '@scalar/helpers/testing/console-spies'
import { type VueWrapper, mount } from '@vue/test-utils'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { type Ref, defineComponent, h, nextTick, ref, shallowRef } from 'vue'

import { provideLocalization } from '@/features/localization'
import { localeTranslations } from '@/features/localization/translations'

import { createClientLauncher } from './client-launcher'

type ButtonProps = InstanceType<typeof TestRequestButton>['$props']

/**
 * jsdom has no accessibility tree and applies no styles, so the tests read the button the way its
 * two audiences do. `aria-hidden` keeps text from assistive technology, and the `screenreader-only`
 * class keeps text from the eye (see ScreenReader in @scalar/blocks).
 */
const HIDDEN_FROM_ASSISTIVE_TECHNOLOGY = '[aria-hidden="true"]'
const HIDDEN_FROM_THE_EYE = '.screenreader-only'

/** The text of an element without the parts that match `hidden` */
const getTextWithout = (element: Element, hidden: string): string => {
  const copy = element.cloneNode(true) as Element
  copy.querySelectorAll(hidden).forEach((part) => part.remove())

  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim()
}

const getAccessibleName = (button: Element): string => getTextWithout(button, HIDDEN_FROM_ASSISTIVE_TECHNOLOGY)
const getVisibleLabel = (button: Element): string => getTextWithout(button, HIDDEN_FROM_THE_EYE)

/** Mounts the button of `GET /planets`, inside a reference that provides `launcher` when there is one */
const mountButton = (props: Partial<ButtonProps> = {}, launcher?: ClientLauncher): VueWrapper =>
  mount(TestRequestButton, {
    props: { id: 'operation-id', method: 'get', path: '/planets', eventBus: mockEventBus, ...props },
    global: { provide: launcher ? { [CLIENT_LAUNCHER_SYMBOL]: launcher } : {} },
  })

/**
 * The launcher of a reference that has not downloaded its client yet, as ApiReference.vue creates
 * it. There the lazy loader of the client keeps `status` up to date; here the tests set it.
 */
const createLauncher = (): { launcher: ClientLauncher; status: Ref<ClientLoadingStatus> } => {
  const status = ref<ClientLoadingStatus>('idle')
  const { launcher } = createClientLauncher({ eventBus: mockEventBus, status, isReady: () => false })

  return { launcher, status }
}

/** Two operations on one page of a reference: each has its button, and both share `launcher` */
const mountPage = (launcher: ClientLauncher): VueWrapper =>
  mount(
    defineComponent({
      render: () =>
        h('div', [
          h('section', { id: 'planets' }, [
            h(TestRequestButton, { id: 'planets-id', method: 'get', path: '/planets', eventBus: mockEventBus }),
          ]),
          h('section', { id: 'moons' }, [
            h(TestRequestButton, { id: 'moons-id', method: 'get', path: '/moons', eventBus: mockEventBus }),
          ]),
        ]),
    }),
    { global: { provide: { [CLIENT_LAUNCHER_SYMBOL]: launcher } } },
  )

/** What a button tells of the download: to assistive technology, and to the eye */
type Download = { busy: string | undefined; spinner: boolean }

const IDLE: Download = { busy: undefined, spinner: false }
const DOWNLOADING: Download = { busy: 'true', spinner: true }

/** What each button on the page tells of the download, in the order of the page */
const getDownloads = (wrapper: VueWrapper): Download[] => {
  const spinning: (Element | null)[] = wrapper
    .findAllComponents(ScalarLoading)
    .map((spinner) => spinner.element.closest('button'))

  return wrapper.findAll('button').map((button) => ({
    busy: button.attributes('aria-busy'),
    spinner: spinning.includes(button.element),
  }))
}

describe('TestRequestButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    // The button is expected to work without a single warning from Vue, with a launcher or without
    enableConsoleWarn()
    enableConsoleError()
  })

  afterAll(() => {
    vi.resetAllMocks()
  })

  it('renders button with correct text and icon when operation is provided', () => {
    const wrapper = mount(TestRequestButton, {
      props: {
        id: 'test-operation-1',
        method: 'get',
        path: '/test',
        eventBus: mockEventBus,
      },
    })

    expect(wrapper.find('button').exists()).toBe(true)
    expect(wrapper.find('svg').exists()).toBe(true)
    expect(wrapper.text()).toContain('Test Request')
    expect(wrapper.text()).toContain('(get /test)')
  })

  it('has correct button attributes', () => {
    const wrapper = mount(TestRequestButton, {
      props: {
        id: 'test-operation-2',
        method: 'post',
        path: '/users',
        eventBus: mockEventBus,
      },
    })

    const button = wrapper.find('button')
    expect(button.attributes('type')).toBe('button')
    // Some use this to style the button (e.g. nuxt-theme.css)
    expect(button.classes()).toContain('show-api-client-button')
  })

  it('emits ui:open:client-modal event with correct params when clicked', async () => {
    const wrapper = mount(TestRequestButton, {
      props: {
        id: 'test-operation-3',
        method: 'delete',
        path: '/users/1',
        eventBus: mockEventBus,
      },
    })

    await wrapper.find('button').trigger('click')

    expect(mockEventBus.emit).toHaveBeenCalledWith('ui:open:client-modal', {
      id: 'test-operation-3',
    })
  })

  it('emits ui:open:client-modal event with exampleName when provided', async () => {
    const wrapper = mount(TestRequestButton, {
      props: {
        id: 'test-operation-4',
        method: 'post',
        path: '/users',
        eventBus: mockEventBus,
        exampleName: 'create-user-example',
      },
    })

    await wrapper.find('button').trigger('click')

    expect(mockEventBus.emit).toHaveBeenCalledWith('ui:open:client-modal', {
      id: 'test-operation-4',
      exampleName: 'create-user-example',
    })
  })

  it('emits ui:open:client-modal event with request body composition selection when provided', async () => {
    const wrapper = mount(TestRequestButton, {
      props: {
        id: 'test-operation-5',
        method: 'post',
        path: '/users',
        eventBus: mockEventBus,
        requestBodyCompositionSelection: {
          anyOf: 1,
          'payload.transform.oneOf': 0,
        },
      },
    })

    await wrapper.find('button').trigger('click')

    expect(mockEventBus.emit).toHaveBeenCalledWith('ui:open:client-modal', {
      id: 'test-operation-5',
      requestBodyCompositionSelection: {
        anyOf: 1,
        'payload.transform.oneOf': 0,
      },
    })
  })

  it('shows "Test Request" on the button, and reads that label out', () => {
    const button = mountButton().get('button').element

    expect(getVisibleLabel(button)).toBe('Test Request')
    // Here the label that shows is also the start of the name, so it is not kept from a screen reader
    expect(getTextWithout(button, `${HIDDEN_FROM_THE_EYE}, ${HIDDEN_FROM_ASSISTIVE_TECHNOLOGY}`)).toBe('Test Request')
  })

  it('shows the one word "Test" when it is short, and keeps that word for the eye', () => {
    const button = mountButton({ short: true }).get('button').element

    expect(getVisibleLabel(button)).toBe('Test')
    // Nothing that shows is read out as well: the name starts with the same word, and a screen
    // reader would say it twice
    expect(getTextWithout(button, `${HIDDEN_FROM_THE_EYE}, ${HIDDEN_FROM_ASSISTIVE_TECHNOLOGY}`)).toBe('')
  })

  it('keeps the request in its accessible name when it is short', () => {
    const button = mountButton({ method: 'delete', path: '/planets/{planetId}', short: true }).get('button').element
    const name = getAccessibleName(button)

    // The short buttons of a page all show the same word, so the name is what tells them apart
    expect(name.slice(name.indexOf('('))).toBe('(delete /planets/{planetId})')
  })

  // The short button shows one word, so the space between the full label and the request exists in
  // its name alone. Vue drops whitespace at the end of a template, which lost it once.
  it('keeps the full accessible name when it is short', () => {
    const button = mountButton({ short: true }).get('button').element

    expect(getAccessibleName(button)).toBe('Test Request (get /planets)')
  })

  it.each(Object.keys(localeTranslations) as (keyof typeof localeTranslations)[])(
    'keeps the short label inside the accessible name in %s',
    (locale) => {
      const wrapper = mount(
        defineComponent({
          setup() {
            provideLocalization({ locale })

            return () =>
              h(TestRequestButton, {
                id: 'operation-id',
                method: 'get',
                path: '/planets',
                eventBus: mockEventBus,
                short: true,
              })
          },
        }),
      )
      const button = wrapper.get('button').element
      const label = localeTranslations[locale].operation.test

      expect(getVisibleLabel(button)).toBe(label)
      // A visitor who speaks to the browser says what the button shows, so the name has to hold it.
      // Speech does not tell capitals apart.
      expect(getAccessibleName(button).toLowerCase()).toContain(label.toLowerCase())
    },
  )

  it.each([
    {
      // The example in documentation/localization.md, written before the one word existed
      given: 'a translation of the full label alone',
      translations: { operation: { testRequest: 'Enviar solicitud de prueba' } },
      label: 'Enviar solicitud de prueba',
    },
    {
      given: 'two labels that do not match',
      translations: { operation: { test: 'Probar', testRequest: 'Enviar solicitud' } },
      label: 'Enviar solicitud',
    },
    {
      given: 'two labels that match',
      translations: { operation: { test: 'Probar', testRequest: 'Probar solicitud' } },
      label: 'Probar',
    },
  ])('keeps what it shows inside its accessible name, given $given', ({ translations, label }) => {
    const wrapper = mount(
      defineComponent({
        setup() {
          provideLocalization({ locale: 'es', translations })

          return () =>
            h(TestRequestButton, {
              id: 'operation-id',
              method: 'get',
              path: '/planets',
              eventBus: mockEventBus,
              short: true,
            })
        },
      }),
    )
    const button = wrapper.get('button').element

    expect(getVisibleLabel(button)).toBe(label)
    expect(getAccessibleName(button)).toBe(`${translations.operation.testRequest} (get /planets)`)
  })

  it.each([
    { given: 'no example and no request body selection', props: {} },
    {
      // What the modern layout passes until the visitor picks something
      given: 'an empty example name and an empty request body selection',
      props: { exampleName: '', requestBodyCompositionSelection: {} },
    },
  ])('asks for the operation alone, and asks once, given $given', async ({ props }) => {
    const wrapper = mountButton(props)

    await wrapper.get('button').trigger('click')

    // Compared strictly, which tells a key that is undefined from a key that is not there
    expect(vi.mocked(mockEventBus.emit).mock.calls).toStrictEqual([['ui:open:client-modal', { id: 'operation-id' }]])
  })

  it('hands the request to the launcher of the reference, along with the button that was pressed', async () => {
    const open = vi.fn<ClientLauncher['open']>()
    const launcher: ClientLauncher = {
      status: ref<ClientLoadingStatus>('idle'),
      origin: shallowRef<HTMLElement | null>(null),
      open,
    }
    const wrapper = mountButton(
      { exampleName: 'marc', requestBodyCompositionSelection: { 'requestBody.anyOf': 1 } },
      launcher,
    )

    await wrapper.get('button').trigger('click')

    expect(open.mock.calls.map(([payload]) => payload)).toStrictEqual([
      { id: 'operation-id', exampleName: 'marc', requestBodyCompositionSelection: { 'requestBody.anyOf': 1 } },
    ])
    // The very element, not one that looks like it: the launcher finds the request bar from it
    expect(open.mock.calls[0]?.[1]).toBe(wrapper.get('button').element)
    // The launcher opens the client. An event from the button as well would open it a second time.
    expect(mockEventBus.emit).not.toHaveBeenCalled()
  })

  it('opens the client once through the launcher of the reference', async () => {
    const { launcher } = createLauncher()
    const wrapper = mountButton({}, launcher)

    await wrapper.get('button').trigger('click')

    expect(mockEventBus.emit).toHaveBeenCalledExactlyOnceWith('ui:open:client-modal', { id: 'operation-id' })
  })

  it('shows the download on the button that asked for the client, and on no other', async () => {
    const { launcher, status } = createLauncher()
    const wrapper = mountPage(launcher)

    expect(getDownloads(wrapper)).toStrictEqual([IDLE, IDLE])

    await wrapper.get('#planets button').trigger('click')
    status.value = 'loading'
    await nextTick()

    expect(getDownloads(wrapper)).toStrictEqual([DOWNLOADING, IDLE])
  })

  it('moves the download to the button that asked last', async () => {
    const { launcher, status } = createLauncher()
    const wrapper = mountPage(launcher)

    await wrapper.get('#planets button').trigger('click')
    status.value = 'loading'
    await nextTick()
    // The client is still on its way when the visitor asks for another request
    await wrapper.get('#moons button').trigger('click')

    expect(getDownloads(wrapper)).toStrictEqual([IDLE, DOWNLOADING])
  })

  it('shows no download on any button when none of them asked for the client', async () => {
    const { launcher, status } = createLauncher()
    const wrapper = mountPage(launcher)

    // The client can be asked for on the event bus alone, which starts the same download
    status.value = 'loading'
    await nextTick()

    expect(getDownloads(wrapper)).toStrictEqual([IDLE, IDLE])
  })

  it.each([
    { outcome: 'has arrived', settled: 'idle' },
    { outcome: 'could not be downloaded', settled: 'error' },
  ] as const)('shows no download any more once the client $outcome', async ({ settled }) => {
    const { launcher, status } = createLauncher()
    const wrapper = mountPage(launcher)

    await wrapper.get('#planets button').trigger('click')
    status.value = 'loading'
    await nextTick()
    expect(getDownloads(wrapper)).toStrictEqual([DOWNLOADING, IDLE])

    status.value = settled
    await nextTick()

    // `busy` is undefined here: the attribute is gone, which is not the same as aria-busy="false"
    expect(getDownloads(wrapper)).toStrictEqual([IDLE, IDLE])
  })

  it('keeps its label and its name while it shows the download', async () => {
    const { launcher, status } = createLauncher()
    const button = mountButton({ short: true }, launcher).get('button')
    const name = getAccessibleName(button.element)

    await button.trigger('click')
    status.value = 'loading'
    await nextTick()

    // The spinner only stands in for the icon. A label or a name that changed under the visitor
    // who just pressed the button would read as another button.
    expect(button.attributes('aria-busy')).toBe('true')
    expect(getVisibleLabel(button.element)).toBe('Test')
    expect(getAccessibleName(button.element)).toBe(name)
  })

  it.each(['idle', 'loading', 'error'] as const)('is not disabled while the download is "%s"', async (state) => {
    const { launcher, status } = createLauncher()
    const button = mountButton({}, launcher).get('button')

    await button.trigger('click')
    status.value = state
    await nextTick()

    // A disabled button would drop the focus of the visitor who just pressed it
    expect(button.element.disabled).toBe(false)
    expect(button.attributes('aria-disabled')).toBeUndefined()
  })
})
