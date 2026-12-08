import { enableConsoleError, enableConsoleWarn } from '@scalar/helpers/testing/console-spies'
import { initializeToasts } from '@scalar/use-toasts'
import { type VueWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { type Mock, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import CopyMcpUrlButton from './CopyMcpUrlButton.vue'

enableAutoUnmount(afterEach)

const MCP_URL = 'https://mcp.scalar.com/galaxy'

/** How long the button says "Copied" for, in milliseconds */
const COPIED_DURATION = 1000

/** Puts a clipboard on jsdom's `navigator`, which has none, as an insecure origin has none */
const stubClipboard = (writeText: Mock): void => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
}

const mountButton = (): VueWrapper => mount(CopyMcpUrlButton, { props: { url: MCP_URL }, attachTo: document.body })

let stopListening: (() => void) | undefined

/** Stands in for the toaster of the reference, and records what it is asked to show */
const listenForToasts = (): Mock => {
  const toast = vi.fn()
  stopListening = initializeToasts(toast)

  return toast
}

/** Clicks the button and waits for the clipboard and for Vue to settle */
const clickButton = async (wrapper: VueWrapper): Promise<void> => {
  await wrapper.get('button').trigger('click')
  await flushPromises()
}

/** What a screen reader is told when something changes, without the button being touched */
const getAnnouncement = (wrapper: VueWrapper): string => wrapper.get('[aria-live="polite"]').text()

/** The text of the tooltip, which every tooltip on the page shares */
const getTooltipText = (): string => document.getElementById('scalar-tooltip')?.textContent ?? ''

describe('CopyMcpUrlButton', () => {
  beforeEach(() => {
    // `flushPromises` waits with `setImmediate`, which has to stay real for it to resolve
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    // The button is expected to work without a single warning from Vue
    enableConsoleWarn()
    enableConsoleError()
  })

  afterEach(() => {
    vi.useRealTimers()
    Reflect.deleteProperty(navigator, 'clipboard')
    stopListening?.()
    stopListening = undefined
  })

  it('is a button named "Copy MCP URL"', () => {
    const button = mountButton().get('button')

    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('aria-label')).toBe('Copy MCP URL')
    // The icon is decorative, so it adds nothing to the name
    expect(button.find('svg').attributes('aria-hidden')).toBe('true')
  })

  it('is not described by its tooltip, which only repeats its name', async () => {
    const wrapper = mountButton()
    await flushPromises()
    const button = wrapper.get('button')

    expect(button.attributes('aria-describedby')).toBeUndefined()

    // The tooltip still opens, for the pointer and for the keyboard
    await button.trigger('focus')
    await flushPromises()
    expect(getTooltipText()).toBe('Copy MCP URL')
    expect(button.attributes('aria-describedby')).toBeUndefined()
  })

  it('says nothing to a screen reader before it is used', () => {
    expect(getAnnouncement(mountButton())).toBe('')
  })

  it('writes the URL of the MCP server to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    stubClipboard(writeText)
    const wrapper = mountButton()

    await clickButton(wrapper)

    expect(writeText).toHaveBeenCalledTimes(1)
    expect(writeText).toHaveBeenCalledWith(MCP_URL)
  })

  it('copies the URL it has at the moment of the click', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    stubClipboard(writeText)
    const wrapper = mountButton()

    await wrapper.setProps({ url: 'https://mcp.scalar.com/mars' })
    await clickButton(wrapper)

    expect(writeText).toHaveBeenCalledWith('https://mcp.scalar.com/mars')
  })

  it('announces "Copied" after a copy, and stops a second later', async () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined))
    const wrapper = mountButton()

    await clickButton(wrapper)
    expect(getAnnouncement(wrapper)).toBe('Copied')

    await vi.advanceTimersByTimeAsync(COPIED_DURATION - 1)
    expect(getAnnouncement(wrapper)).toBe('Copied')

    await vi.advanceTimersByTimeAsync(1)
    expect(getAnnouncement(wrapper)).toBe('')
  })

  it('keeps its name while it says "Copied", so the row never holds a button called "Copied"', async () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined))
    const wrapper = mountButton()

    await clickButton(wrapper)

    expect(getAnnouncement(wrapper)).toBe('Copied')
    expect(wrapper.get('button').attributes('aria-label')).toBe('Copy MCP URL')
  })

  it('says "Copied" in its tooltip while it is copied', async () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined))
    const wrapper = mountButton()
    await flushPromises()

    // Keyboard focus shows the tooltip right away
    wrapper.get('button').element.dispatchEvent(new FocusEvent('focus'))
    await flushPromises()
    expect(getTooltipText()).toBe('Copy MCP URL')

    await clickButton(wrapper)
    expect(getTooltipText()).toBe('Copied')

    await vi.advanceTimersByTimeAsync(COPIED_DURATION)
    await flushPromises()
    expect(getTooltipText()).toBe('Copy MCP URL')
  })

  it('says "Copied" for a full second after the last of two quick copies', async () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined))
    const wrapper = mountButton()

    await clickButton(wrapper)
    await vi.advanceTimersByTimeAsync(COPIED_DURATION - 100)
    await clickButton(wrapper)

    await vi.advanceTimersByTimeAsync(COPIED_DURATION - 1)
    expect(getAnnouncement(wrapper)).toBe('Copied')

    await vi.advanceTimersByTimeAsync(1)
    expect(getAnnouncement(wrapper)).toBe('')
  })

  it('does not announce "Copied" when the browser refuses the copy', async () => {
    const writeText = vi.fn().mockRejectedValue(new DOMException('Write permission denied.', 'NotAllowedError'))
    stubClipboard(writeText)
    const wrapper = mountButton()

    await clickButton(wrapper)

    expect(writeText).toHaveBeenCalledTimes(1)
    expect(getAnnouncement(wrapper)).toBe('')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('says that the copy failed when the browser refuses it', async () => {
    const toast = listenForToasts()
    stubClipboard(vi.fn().mockRejectedValue(new DOMException('Write permission denied.', 'NotAllowedError')))

    await clickButton(mountButton())

    expect(toast).toHaveBeenCalledTimes(1)
    expect(toast.mock.calls[0]?.slice(0, 2)).toStrictEqual(['Failed to copy the MCP URL', 'error'])
  })

  it('does not throw or announce "Copied" where there is no clipboard, as on an insecure origin', async () => {
    const toast = listenForToasts()
    const wrapper = mountButton()
    expect(navigator.clipboard).toBeUndefined()

    await expect(clickButton(wrapper)).resolves.toBeUndefined()

    expect(getAnnouncement(wrapper)).toBe('')
    expect(toast.mock.calls.map((call) => call.slice(0, 2))).toStrictEqual([['Failed to copy the MCP URL', 'error']])
  })

  it('says nothing about a copy that fails after the button left the page', async () => {
    const toast = listenForToasts()
    let failWrite: (reason: Error) => void = () => undefined
    stubClipboard(
      vi.fn().mockReturnValue(
        new Promise<void>((_resolve, reject) => {
          failWrite = reject
        }),
      ),
    )
    const wrapper = mountButton()

    await clickButton(wrapper)
    wrapper.unmount()
    failWrite(new DOMException('Write permission denied.', 'NotAllowedError'))
    await flushPromises()

    expect(toast).not.toHaveBeenCalled()
  })

  it('stops its timer when it leaves the page', async () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined))
    const wrapper = mountButton()

    await clickButton(wrapper)
    expect(vi.getTimerCount()).toBe(1)

    wrapper.unmount()

    expect(vi.getTimerCount()).toBe(0)
  })

  it('starts no timer when it leaves the page before the clipboard answers', async () => {
    let finishWrite: () => void = () => undefined
    stubClipboard(vi.fn(() => new Promise<void>((resolve) => (finishWrite = resolve))))
    const wrapper = mountButton()

    await wrapper.get('button').trigger('click')
    wrapper.unmount()
    finishWrite()
    await flushPromises()

    expect(vi.getTimerCount()).toBe(0)
  })

  it('puts a class from its parent on its own element', () => {
    const wrapper = mount(CopyMcpUrlButton, { props: { url: MCP_URL }, attrs: { class: 'from-the-row' } })

    expect(wrapper.classes()).toContain('from-the-row')
  })
})
