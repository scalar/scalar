import { flushPromises, mount } from '@vue/test-utils'
import { type Mock, describe, expect, it, onTestFinished, vi } from 'vitest'

import ResponseBodyRaw from './ResponseBodyRaw.vue'

const mockClipboard = (): Mock<(text: string | undefined) => void> => {
  class TestClipboardItem {
    constructor(readonly data: Record<string, string>) {}
  }

  const writeText = vi.fn<(text: string | undefined) => void>()
  const browserApis = {
    clipboard: {
      write: ([item]: [TestClipboardItem]) => {
        writeText(item.data['text/plain'])
        return Promise.resolve()
      },
    },
    permissions: { query: () => Promise.resolve(Object.assign(new EventTarget(), { state: 'granted' })) },
  }
  vi.stubGlobal('ClipboardItem', TestClipboardItem)
  onTestFinished(() => {
    vi.unstubAllGlobals()
  })
  for (const [name, value] of Object.entries(browserApis)) {
    const descriptor = Object.getOwnPropertyDescriptor(navigator, name)
    Object.defineProperty(navigator, name, { configurable: true, value })
    onTestFinished(() => {
      if (descriptor) {
        Object.defineProperty(navigator, name, descriptor)
      } else {
        Reflect.deleteProperty(navigator, name)
      }
    })
  }
  return writeText
}

describe('ResponseBodyRaw', () => {
  it('toggles wrapping without losing keyboard focus or changing the response text', async () => {
    const wrapper = mount(ResponseBodyRaw, {
      attachTo: document.body,
      props: { content: 'long response body' },
    })
    try {
      const button = wrapper.get<HTMLButtonElement>('button[aria-label="Wrap lines"]')
      button.element.focus()

      await button.trigger('click')
      expect(document.activeElement).toBe(button.element)
      expect(button.attributes('aria-pressed')).toBe('true')
      expect(wrapper.get('[role="group"]').text()).toBe('long response body')

      await button.trigger('click')
      expect(document.activeElement).toBe(button.element)
      expect(button.attributes('aria-pressed')).toBe('false')
    } finally {
      wrapper.unmount()
    }
  })

  it('copies the original whitespace and large integer literals', async () => {
    const content = '{ "id":9007199254740993, "items":[] }\r\n'
    const writeText = mockClipboard()
    const wrapper = mount(ResponseBodyRaw, { props: { content, language: 'json' } })
    try {
      expect(wrapper.get('code').text()).toBe(content.trim())
      await flushPromises()
      await wrapper.get('button[aria-label="Copy response body"]').trigger('click')
      expect(writeText).toHaveBeenCalledExactlyOnceWith(content)
    } finally {
      wrapper.unmount()
    }
  })

  it('formats JSON Preview without changing integer literals', () => {
    const wrapper = mount(ResponseBodyRaw, {
      props: { content: '{"id":9007199254740993}', language: 'json', prettyPrintJson: true },
    })
    try {
      expect(wrapper.get('code').text()).toContain('9007199254740993')
      expect(wrapper.get('button[aria-label="Toggle code fold at line 1"]').attributes('aria-expanded')).toBe('true')
    } finally {
      wrapper.unmount()
    }
  })

  it('renders CR-delimited wire text on separate lines and copies the original bytes', async () => {
    const content = '{\r  "a": 1\r}'
    const writeText = mockClipboard()
    const wrapper = mount(ResponseBodyRaw, { props: { content, language: 'json' } })
    try {
      expect(wrapper.get('button[aria-label="Toggle code fold at line 1"]').attributes('aria-expanded')).toBe('true')
      const buttons = wrapper.findAll('button')
      expect(buttons[0]?.attributes('aria-label')).toBe('Wrap lines')
      expect(buttons[1]?.attributes('aria-label')).toBe('Copy response body')
      await flushPromises()
      await wrapper.get('button[aria-label="Copy response body"]').trigger('click')
      expect(writeText).toHaveBeenCalledExactlyOnceWith(content)
    } finally {
      wrapper.unmount()
    }
  })
})
