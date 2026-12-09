import { consoleErrorSpy, consoleWarnSpy } from '@scalar/helpers/testing/console-spies'
import { ScalarIconCheck } from '@scalar/icons'
import { initializeToasts } from '@scalar/use-toasts'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { type DOMWrapper, type VueWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { type Mock, afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

import OperationRequestBar from './OperationRequestBar.vue'

// The bar is attached to the page in every test, so it has to leave again
enableAutoUnmount(afterEach)

/** The path of the bar in every test, unless a test passes its own */
const PATH = '/planets/{planetId}'

/** Mounts the bar of `GET /planets/{planetId}` on the page, where focus and the hidden field work */
const mountBar = ({ path = PATH }: { path?: string } = {}): VueWrapper =>
  mount(OperationRequestBar, {
    props: { id: 'operation-id', method: 'get', path, eventBus: createWorkspaceEventBus() },
    attachTo: document.body,
  })

/** The copy button, found by its accessible name as a query by role and name would find it */
const getCopyButton = (wrapper: VueWrapper): Omit<DOMWrapper<HTMLButtonElement>, 'exists'> =>
  wrapper.get<HTMLButtonElement>('button[aria-label="Copy endpoint URL"]')

/** What the live regions in the bar say at the moment */
const getAnnouncements = (wrapper: VueWrapper): string[] =>
  wrapper
    .findAll('[aria-live]')
    .map((region) => region.text())
    .filter((text) => text !== '')

/** The text of the tooltip, which every tooltip on the page shares */
const getTooltipText = (): string => document.getElementById('scalar-tooltip')?.textContent ?? ''

/** Puts a clipboard on jsdom's `navigator`, which has none, as an insecure origin has none */
const stubClipboard = (writeText: Mock): Mock => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })

  return writeText
}

/** Presses the copy button and waits for the clipboard and for Vue to settle */
const pressCopy = async (wrapper: VueWrapper): Promise<void> => {
  await getCopyButton(wrapper).trigger('click')
  await flushPromises()
}

describe('OperationRequestBar', () => {
  /** What the page asked the document to copy from a field of its own, oldest first */
  let fieldCopies: string[] = []
  /** How the document answers that request: whether it copied, or an error */
  let answerCopy: () => boolean = () => true
  const execCommand = Object.getOwnPropertyDescriptor(document, 'execCommand')

  beforeEach(() => {
    fieldCopies = []
    answerCopy = () => true

    // jsdom has no clipboard at all. The old way is to select the text in a field and ask the
    // document to copy it, so this records the field and gives the answer the test asks for.
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: (command: string): boolean => {
        if (command === 'copy') {
          fieldCopies.push(document.querySelector('textarea')?.value ?? '')
        }

        return answerCopy()
      },
    })
  })

  afterEach(() => {
    // The bar is expected to work without a single warning, a missing translation included
    expect(consoleWarnSpy).not.toHaveBeenCalled()
    expect(consoleErrorSpy).not.toHaveBeenCalled()

    vi.useRealTimers()
    Reflect.deleteProperty(navigator, 'clipboard')

    if (execCommand) {
      Object.defineProperty(document, 'execCommand', execCommand)
    } else {
      Reflect.deleteProperty(document, 'execCommand')
    }
  })

  it('does not listen for the window to resize', async () => {
    // A long reference keeps every operation it has shown on the page, so a listener for each bar
    // would add up to hundreds. The colors of the bar do not depend on the size of the window.
    const addEventListener = vi.spyOn(window, 'addEventListener')
    onTestFinished(() => addEventListener.mockRestore())

    mountBar()
    await flushPromises()

    expect(addEventListener.mock.calls.map(([type]) => type)).not.toContain('resize')
  })

  it('copies the path with the Clipboard API where there is one', async () => {
    const writeText = stubClipboard(vi.fn().mockResolvedValue(undefined))
    const wrapper = mountBar()

    await pressCopy(wrapper)

    expect(writeText.mock.calls).toStrictEqual([[PATH]])
    expect(fieldCopies).toStrictEqual([])
    expect(getAnnouncements(wrapper)).toStrictEqual(['Copied'])
  })

  it('copies the path from a field of its own where there is no Clipboard API', async () => {
    const wrapper = mountBar()

    await pressCopy(wrapper)

    expect(fieldCopies).toStrictEqual([PATH])
    expect(getAnnouncements(wrapper)).toStrictEqual(['Copied'])
  })

  it('copies the path from a field of its own when the Clipboard API refuses the copy', async () => {
    // A frame without the permission to write to the clipboard, for example
    stubClipboard(vi.fn().mockRejectedValue(new DOMException('Write permission denied.', 'NotAllowedError')))
    const wrapper = mountBar()

    await pressCopy(wrapper)

    expect(fieldCopies).toStrictEqual([PATH])
    expect(getAnnouncements(wrapper)).toStrictEqual(['Copied'])
  })

  it('does not say "Copied" when the browser copies nothing', async () => {
    answerCopy = (): boolean => false
    const wrapper = mountBar()
    await flushPromises()
    const copy = getCopyButton(wrapper)

    // Keyboard focus shows the tooltip, which would say "Copied" after a copy
    copy.element.dispatchEvent(new FocusEvent('focus'))
    await flushPromises()
    await pressCopy(wrapper)

    expect(getAnnouncements(wrapper)).toStrictEqual([])
    expect(getTooltipText()).toBe('Copy endpoint URL')
    expect(wrapper.findComponent(ScalarIconCheck).exists()).toBe(false)
  })

  it('says that the copy failed, as the copy buttons beside the bar do', async () => {
    const toast = vi.fn()
    onTestFinished(initializeToasts(toast))
    answerCopy = (): boolean => false
    const wrapper = mountBar()

    await pressCopy(wrapper)

    expect(toast.mock.calls.map((call) => call.slice(0, 2))).toStrictEqual([
      ['Failed to copy the endpoint URL', 'error'],
    ])
  })

  it('says nothing about a failure when the copy works', async () => {
    const toast = vi.fn()
    onTestFinished(initializeToasts(toast))
    const wrapper = mountBar()

    await pressCopy(wrapper)

    expect(toast).not.toHaveBeenCalled()
  })

  it('leaves no field behind when the browser refuses to copy', async () => {
    answerCopy = (): boolean => {
      throw new DOMException('The document may not copy.', 'SecurityError')
    }
    const wrapper = mountBar()

    await pressCopy(wrapper)

    expect(document.querySelectorAll('textarea')).toHaveLength(0)
    expect(getAnnouncements(wrapper)).toStrictEqual([])
  })

  it('gives the focus back to the copy button after copying from a field of its own', async () => {
    const wrapper = mountBar()
    const copy = getCopyButton(wrapper)

    // The field has to take the focus to copy, and a keyboard user would lose their place
    copy.element.focus()
    await pressCopy(wrapper)

    expect(fieldCopies).toStrictEqual([PATH])
    expect(document.activeElement).toBe(copy.element)
  })

  it('says "Copied" for a moment, then nothing again', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const wrapper = mountBar()

    await pressCopy(wrapper)
    expect(getAnnouncements(wrapper)).toStrictEqual(['Copied'])

    await vi.advanceTimersByTimeAsync(1499)
    expect(getAnnouncements(wrapper)).toStrictEqual(['Copied'])

    await vi.advanceTimersByTimeAsync(1)
    expect(getAnnouncements(wrapper)).toStrictEqual([])
  })

  it('writes a hyphenated path variable whole, with nothing added to it', () => {
    const path = '/organizations/{organization-id}/members'
    const wrapper = mountBar({ path })
    const pathElement = wrapper.get('.operation-request-bar-path')

    // jsdom lays nothing out, so whether the variable moves to the next line whole is checked in
    // the browser (see request-bar.e2e.ts in @scalar/api-reference). This makes sure what keeps it
    // together adds nothing to the text a visitor copies, and leaves one element drawing all of it.
    const holders = pathElement.findAll('*').filter((piece) => piece.element.textContent === '{organization-id}')

    expect(pathElement.element.textContent).toBe(path)
    expect(holders).toHaveLength(1)
  })

  it('hydrates a path the server rendered, hyphenated variables included', async () => {
    const path = '/organizations/{organization-id}/items/{a-b-c}'
    const props = { id: 'operation-id', method: 'get', path, eventBus: createWorkspaceEventBus() }
    const container = document.createElement('div')
    container.innerHTML = await renderToString(createSSRApp(OperationRequestBar, props))
    document.body.append(container)
    const serverPath = container.querySelector('.operation-request-bar-path')

    const app = createSSRApp(OperationRequestBar, props)
    app.mount(container)
    onTestFinished(() => {
      app.unmount()
      container.remove()
    })
    await flushPromises()

    // A mismatch makes Vue warn, which fails the test, and draw the path again
    expect(container.querySelector('.operation-request-bar-path')).toBe(serverPath)
    expect(serverPath?.textContent).toBe(path)
  })
})
