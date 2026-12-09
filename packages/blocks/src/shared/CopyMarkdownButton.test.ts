import { consoleWarnSpy } from '@scalar/helpers/testing/console-spies'
import { ScalarIconCheck, ScalarIconCircleNotch, ScalarIconCopy } from '@scalar/icons'
import { initializeToasts } from '@scalar/use-toasts'
import { type VueWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { type Mock, afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'

import CopyMarkdownButton from './CopyMarkdownButton.vue'

enableAutoUnmount(afterEach)

/** How long a copy runs before the button says that it is preparing the Markdown, in milliseconds */
const PREPARING_DELAY = 150

/** How long the button says "Copied" for, in milliseconds */
const COPIED_DURATION = 1000

type Deferred<T> = {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (reason: unknown) => void
}

/** Markdown or a clipboard write that takes exactly as long as the test needs, and settles when the test says so */
const createDeferred = <T>(): Deferred<T> => {
  let resolve: (value: T) => void = () => undefined
  let reject: (reason: unknown) => void = () => undefined
  const promise = new Promise<T>((settle, fail) => {
    resolve = settle
    reject = fail
  })

  return { promise, resolve, reject }
}

/** A clipboard that takes the text at once, so only the Markdown decides how long a copy takes */
const stubClipboard = (): Mock => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  vi.stubGlobal('ClipboardItem', undefined)

  return writeText
}

/** What the page puts on the clipboard, through `ClipboardItem` */
class FakeClipboardItem {
  data: Record<string, Promise<Blob>>

  constructor(data: Record<string, Promise<Blob>>) {
    this.data = data
  }
}

/**
 * A clipboard with `ClipboardItem`, as in Safari and Chrome. It takes the item during the click and
 * reads its text once the promise inside it settles, which is when the text lands on the clipboard.
 */
const stubClipboardItem = (): Mock => {
  const written = vi.fn()
  vi.stubGlobal('ClipboardItem', FakeClipboardItem)
  vi.stubGlobal('navigator', {
    clipboard: {
      write: async (items: FakeClipboardItem[]): Promise<void> => {
        for (const item of items) {
          const blob = await item.data['text/plain']
          written(await blob?.text())
        }
      },
    },
  })

  return written
}

/** Whether the button shows the spinner of a copy that is taking a moment */
const showsSpinner = (wrapper: VueWrapper): boolean => wrapper.findComponent(ScalarIconCircleNotch).exists()

/** The text of the tooltip, which every tooltip on the page shares */
const getTooltipText = (): string => document.getElementById('scalar-tooltip')?.textContent ?? ''

describe('CopyMarkdownButton', () => {
  beforeEach(() => {
    // `flushPromises` waits with `setImmediate`, which has to stay real for it to resolve
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    // Every state has its words, so not one of them falls back to the key of a missing translation
    expect(consoleWarnSpy).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('says that it is preparing the Markdown once a copy takes a moment, then that it copied', async () => {
    const writeText = stubClipboard()
    const markdown = createDeferred<string>()
    const wrapper = mount(CopyMarkdownButton, { props: { getMarkdown: () => markdown.promise } })
    const button = wrapper.get('button')

    await button.trigger('click')

    // Most copies are over by now, so the button still looks as it did
    await vi.advanceTimersByTimeAsync(PREPARING_DELAY - 1)
    expect(button.text()).toBe('Copy as Markdown')
    expect(wrapper.findComponent(ScalarIconCopy).exists()).toBe(true)
    expect(showsSpinner(wrapper)).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    expect(button.text()).toBe('Preparing Markdown…')
    expect(showsSpinner(wrapper)).toBe(true)
    expect(wrapper.findComponent(ScalarIconCopy).exists()).toBe(false)
    expect(button.attributes('aria-disabled')).toBe('true')

    markdown.resolve('# List pets')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('# List pets')
    expect(button.text()).toBe('Copied')
    expect(wrapper.findComponent(ScalarIconCheck).exists()).toBe(true)
    expect(showsSpinner(wrapper)).toBe(false)
    expect(button.attributes('aria-disabled')).toBeUndefined()

    await vi.advanceTimersByTimeAsync(COPIED_DURATION)
    expect(button.text()).toBe('Copy as Markdown')
    expect(wrapper.findComponent(ScalarIconCopy).exists()).toBe(true)
  })

  it('says that it is preparing the Markdown while a slow clipboard takes it, then that it copied', async () => {
    const write = createDeferred<void>()
    const writeText = vi.fn(() => write.promise)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, { props: { getMarkdown: () => Promise.resolve('# List pets') } })
    const button = wrapper.get('button')

    // The wait covers the whole copy, so a clipboard that takes its time shows it too
    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(PREPARING_DELAY)
    expect(writeText.mock.calls).toStrictEqual([['# List pets']])
    expect(button.text()).toBe('Preparing Markdown…')

    write.resolve()
    await flushPromises()
    expect(button.text()).toBe('Copied')
  })

  it('goes straight from the copy icon to the check when the copy is quick', async () => {
    stubClipboard()
    const wrapper = mount(CopyMarkdownButton, {
      props: {
        // Quick, though not instant: done before the wait would show
        getMarkdown: () => new Promise<string>((resolve) => setTimeout(() => resolve('# List pets'), 100)),
      },
    })
    const button = wrapper.get('button')

    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(100)
    expect(button.text()).toBe('Copied')
    expect(wrapper.findComponent(ScalarIconCheck).exists()).toBe(true)

    // The moment the wait would have shown passes without it, and so does the confirmation
    await vi.advanceTimersByTimeAsync(PREPARING_DELAY)
    expect(button.text()).toBe('Copied')
    expect(showsSpinner(wrapper)).toBe(false)

    await vi.advanceTimersByTimeAsync(COPIED_DURATION)
    expect(button.text()).toBe('Copy as Markdown')
    expect(showsSpinner(wrapper)).toBe(false)
  })

  it('keeps its name when it is compact, and says that it is preparing in its tooltip and its status', async () => {
    stubClipboard()
    const markdown = createDeferred<string>()
    const wrapper = mount(CopyMarkdownButton, {
      props: { getMarkdown: () => markdown.promise, compact: true },
      attachTo: document.body,
    })
    await flushPromises()
    const button = wrapper.get('button')
    const status = wrapper.get('[aria-live="polite"]')

    // Keyboard focus shows the tooltip right away, so it is open while the label changes
    await button.trigger('focus')
    expect(getTooltipText()).toBe('Copy as Markdown')

    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(PREPARING_DELAY)
    expect(getTooltipText()).toBe('Preparing Markdown…')
    expect(status.text()).toBe('Preparing Markdown…')
    expect(showsSpinner(wrapper)).toBe(true)
    // A screen reader still finds the button by what it does, and nothing else describes it
    expect(button.attributes('aria-label')).toBe('Copy as Markdown')
    expect(button.attributes('aria-describedby')).toBeUndefined()
    expect(button.text()).toBe('')

    markdown.resolve('# List pets')
    await flushPromises()
    expect(getTooltipText()).toBe('Copied')
    expect(status.text()).toBe('Copied')
    expect(wrapper.findComponent(ScalarIconCheck).exists()).toBe(true)
    expect(button.attributes('aria-label')).toBe('Copy as Markdown')

    await vi.advanceTimersByTimeAsync(COPIED_DURATION)
    expect(getTooltipText()).toBe('Copy as Markdown')
    expect(status.text()).toBe('')
    expect(button.attributes('aria-label')).toBe('Copy as Markdown')
  })

  it('shows the copy icon again when a slow copy fails', async () => {
    stubClipboard()
    const toast = vi.fn()
    onTestFinished(initializeToasts(toast))
    const markdown = createDeferred<string>()
    const wrapper = mount(CopyMarkdownButton, { props: { getMarkdown: () => markdown.promise } })
    const button = wrapper.get('button')

    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(PREPARING_DELAY)
    expect(button.text()).toBe('Preparing Markdown…')

    markdown.reject(new Error('The document could not be converted'))
    await flushPromises()
    expect(toast.mock.calls.map((call) => call.slice(0, 2))).toStrictEqual([['Failed to copy Markdown', 'error']])
    expect(button.text()).toBe('Copy as Markdown')
    expect(wrapper.findComponent(ScalarIconCopy).exists()).toBe(true)
    expect(showsSpinner(wrapper)).toBe(false)
    expect(button.attributes('aria-disabled')).toBeUndefined()
  })

  it.each([
    { moment: 'before the wait shows', elapsed: PREPARING_DELAY - 50 },
    { moment: 'while the wait shows', elapsed: PREPARING_DELAY },
  ])('stops waiting when it is handed another page $moment', async ({ elapsed }) => {
    const writeText = stubClipboard()
    const toast = vi.fn()
    onTestFinished(initializeToasts(toast))
    const markdown = createDeferred<string>()
    const wrapper = mount(CopyMarkdownButton, { props: { getMarkdown: () => markdown.promise } })
    const button = wrapper.get('button')

    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(elapsed)
    await wrapper.setProps({ getMarkdown: () => Promise.resolve('# Create pet') })
    expect(button.text()).toBe('Copy as Markdown')
    // The page it shows now can be copied at once, whatever the page it left is still doing
    expect(button.attributes('aria-disabled')).toBeUndefined()

    // Long past the delay, it still shows no wait
    await vi.advanceTimersByTimeAsync(PREPARING_DELAY * 2)
    expect(button.text()).toBe('Copy as Markdown')
    expect(showsSpinner(wrapper)).toBe(false)

    // The copy of the page it left arrives, and it neither writes nor says anything
    markdown.resolve('# List pets')
    await flushPromises()
    expect(writeText).not.toHaveBeenCalled()
    expect(toast).not.toHaveBeenCalled()
    expect(button.text()).toBe('Copy as Markdown')
    expect(wrapper.findComponent(ScalarIconCopy).exists()).toBe(true)
  })

  it.each([
    { clipboard: 'writeText', stub: stubClipboard },
    { clipboard: 'ClipboardItem', stub: stubClipboardItem },
  ])(
    'copies the page it was handed while the copy of the page it left is on its way, with $clipboard',
    async ({ stub }) => {
      const written = stub()
      const toast = vi.fn()
      onTestFinished(initializeToasts(toast))
      const listPets = createDeferred<string>()
      const wrapper = mount(CopyMarkdownButton, { props: { getMarkdown: () => listPets.promise } })
      const button = wrapper.get('button')
      await button.trigger('click')

      const createPet = vi.fn(() => Promise.resolve('# Create pet'))
      await wrapper.setProps({ getMarkdown: createPet })
      await button.trigger('click')
      await flushPromises()

      expect(createPet).toHaveBeenCalledOnce()
      expect(written.mock.calls).toStrictEqual([['# Create pet']])
      expect(button.text()).toBe('Copied')

      // The page it left arrives late, and does not replace what was copied since
      listPets.resolve('# List pets')
      await flushPromises()
      expect(written.mock.calls).toStrictEqual([['# Create pet']])
      expect(toast).not.toHaveBeenCalled()
      expect(button.text()).toBe('Copied')
    },
  )

  it('keeps the wait of the copy on the new page when the copy of the page it left settles', async () => {
    const writeText = stubClipboard()
    const listPets = createDeferred<string>()
    const createPet = createDeferred<string>()
    const wrapper = mount(CopyMarkdownButton, { props: { getMarkdown: () => listPets.promise } })
    const button = wrapper.get('button')
    await button.trigger('click')

    await wrapper.setProps({ getMarkdown: () => createPet.promise })
    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(PREPARING_DELAY)
    expect(button.text()).toBe('Preparing Markdown…')

    listPets.resolve('# List pets')
    await flushPromises()
    // Still the wait of the copy on the new page, which is the one the reader asked for last
    expect(button.text()).toBe('Preparing Markdown…')
    expect(showsSpinner(wrapper)).toBe(true)
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(writeText).not.toHaveBeenCalled()

    createPet.resolve('# Create pet')
    await flushPromises()
    expect(writeText.mock.calls).toStrictEqual([['# Create pet']])
    expect(button.text()).toBe('Copied')
  })

  it('drops a copy when it is handed another page and then the page it left again', async () => {
    const writeText = stubClipboard()
    const listPets = createDeferred<string>()
    const getListPets = (): Promise<string> => listPets.promise
    const wrapper = mount(CopyMarkdownButton, { props: { getMarkdown: getListPets } })
    const button = wrapper.get('button')
    await button.trigger('click')

    // The reader moves on and comes back before the copy is over, and the host hands the same function in again
    await wrapper.setProps({ getMarkdown: () => Promise.resolve('# Create pet') })
    await wrapper.setProps({ getMarkdown: getListPets })

    listPets.resolve('# List pets')
    await flushPromises()
    expect(writeText).not.toHaveBeenCalled()
    expect(button.text()).toBe('Copy as Markdown')
    expect(button.attributes('aria-disabled')).toBeUndefined()
  })
})
