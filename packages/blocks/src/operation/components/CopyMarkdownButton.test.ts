import { initializeToasts } from '@scalar/use-toasts'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import { OpenAPIDocumentSchema } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import CopyMarkdownButton from './CopyMarkdownButton.vue'

const document = coerceValue(OpenAPIDocumentSchema, {
  openapi: '3.1.1',
  info: { title: 'Example API', version: '1' },
  paths: {
    '/pets': {
      get: { summary: 'List pets', responses: { '200': { description: 'OK' } } },
      post: { summary: 'Create pet', responses: { '201': { description: 'Created' } } },
    },
  },
})
const props = { document, path: '/pets', method: 'get', isWebhook: false } as const

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  initializeToasts(() => null)
})

beforeAll(async () => {
  await import('@scalar/openapi-to-markdown/browser')
})

describe('CopyMarkdownButton', () => {
  it('copies the selected operation and resets the confirmation', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, { props })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(writeText.mock.calls.length).toBe(1))
    await flushPromises()
    expect(writeText.mock.calls[0]?.[0]).toContain('# List pets')
    expect(writeText.mock.calls[0]?.[0]).not.toContain('Create pet')
    expect(wrapper.text()).toBe('Copied')
    await vi.waitFor(() => expect(wrapper.text()).toBe('Copy as Markdown'), { timeout: 2000 })
    wrapper.unmount()
  })

  it('copies the Markdown of the host in place of the Markdown made from the document', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const getMarkdown = vi.fn(() => Promise.resolve('# From the host'))
    const wrapper = mount(CopyMarkdownButton, { props: { ...props, getMarkdown } })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(writeText.mock.calls.length).toBe(1))
    expect(writeText.mock.calls[0]?.[0]).toBe('# From the host')
    expect(getMarkdown.mock.calls.length).toBe(1)
    await vi.waitFor(() => expect(wrapper.text()).toBe('Copied'))
    wrapper.unmount()
  })

  it('starts over when the host hands the function of another page', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, {
      props: { ...props, getMarkdown: () => Promise.resolve('# First page') },
    })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(wrapper.text()).toBe('Copied'))

    // The confirmation belongs to the page that was copied, not to the next one
    await wrapper.setProps({ getMarkdown: () => Promise.resolve('# Second page') })
    expect(wrapper.text()).toBe('Copy as Markdown')

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(writeText.mock.calls.length).toBe(2))
    expect(writeText.mock.calls[1]?.[0]).toBe('# Second page')
    wrapper.unmount()
  })

  it('reports a host that fails to hand its Markdown, without copying anything', async () => {
    const toast = vi.fn()
    const writeText = vi.fn()
    initializeToasts(toast)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, {
      props: { ...props, getMarkdown: () => Promise.reject(new Error('Not found')) },
    })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(toast.mock.calls[0]?.slice(0, 2)).toEqual(['Failed to copy Markdown', 'error']))
    expect(writeText.mock.calls.length).toBe(0)
    expect(wrapper.text()).toBe('Copy as Markdown')
    wrapper.unmount()
  })

  it('keeps its name and reports the copy beside the icon when it is compact', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, { props: { ...props, compact: true } })
    const button = wrapper.get('button')
    const status = wrapper.get('[aria-live="polite"]')

    // The words are the name of the button, not text in the row
    expect(button.attributes('aria-label')).toBe('Copy as Markdown')
    expect(wrapper.text()).toBe('')

    await button.trigger('click')
    await vi.waitFor(() => expect(status.text()).toBe('Copied'))
    expect(writeText.mock.calls[0]?.[0]).toContain('# List pets')
    // A screen reader hears "Copied" once and still finds the button by what it does
    expect(button.attributes('aria-label')).toBe('Copy as Markdown')
    await vi.waitFor(() => expect(status.text()).toBe(''), { timeout: 2000 })
    wrapper.unmount()
  })

  it('says that it is preparing the Markdown while a slow copy is pending, and keeps its name', async () => {
    const pending: { resolve?: () => void } = {}
    const writeText = vi.fn(
      (_text: string) =>
        new Promise<void>((resolve) => {
          pending.resolve = resolve
        }),
    )
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, { props: { ...props, compact: true } })
    const button = wrapper.get('button')
    const status = wrapper.get('[aria-live="polite"]')

    // The wait covers the whole copy, so a clipboard that takes its time shows it too
    await button.trigger('click')
    await vi.waitFor(() => expect(status.text()).toBe('Preparing Markdown…'))
    expect(writeText.mock.calls[0]?.[0]).toContain('# List pets')
    expect(button.attributes('aria-label')).toBe('Copy as Markdown')

    pending.resolve?.()
    await vi.waitFor(() => expect(status.text()).toBe('Copied'))
    expect(button.attributes('aria-label')).toBe('Copy as Markdown')
    wrapper.unmount()
  })

  it('is not described by its tooltip when it is compact, as the tooltip only repeats its name', async () => {
    const wrapper = mount(CopyMarkdownButton, { props: { ...props, compact: true }, attachTo: window.document.body })
    await flushPromises()
    const button = wrapper.get('button')

    expect(button.attributes('aria-describedby')).toBeUndefined()

    // The tooltip still opens, for the pointer and for the keyboard
    await button.trigger('focus')
    await flushPromises()
    expect(window.document.getElementById('scalar-tooltip')?.textContent).toBe('Copy as Markdown')
    expect(button.attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('starts an asynchronous clipboard write during the click', async () => {
    const items: Record<string, Promise<Blob>>[] = []
    class TestClipboardItem {
      constructor(data: Record<string, Promise<Blob>>) {
        items.push(data)
      }
    }
    const write = vi.fn(async (): Promise<void> => {
      await items[0]?.['text/plain']
    })
    vi.stubGlobal('navigator', { clipboard: { write } })
    vi.stubGlobal('ClipboardItem', TestClipboardItem)
    const wrapper = mount(CopyMarkdownButton, { props })

    wrapper.get('button').element.click()
    expect(write.mock.calls.length).toBe(1)
    await flushPromises()
    await vi.waitFor(() => expect(wrapper.text()).toBe('Copied'))
    wrapper.unmount()
  })

  it('reports denied clipboard access without showing success', async () => {
    const toast = vi.fn()
    initializeToasts(toast)
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, { props })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(toast.mock.calls.length).toBe(1))
    expect(toast.mock.calls[0]?.slice(0, 2)).toEqual(['Failed to copy Markdown', 'error'])
    expect(wrapper.text()).toBe('Copy as Markdown')
    expect(wrapper.get('button').attributes('aria-disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('does not show confirmation on a different operation after navigation', async () => {
    const pending: { resolve?: () => void } = {}
    const promise = new Promise<void>((resolve) => {
      pending.resolve = resolve
    })
    const writeText = vi.fn(() => promise)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, { props })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(writeText.mock.calls.length).toBe(1))
    await wrapper.setProps({ method: 'post' })
    pending.resolve?.()
    await flushPromises()
    expect(wrapper.text()).toBe('Copy as Markdown')
    wrapper.unmount()
  })

  it('does not show confirmation on a different operation when the host keeps one function for all of them', async () => {
    const pending: { resolve?: () => void } = {}
    const promise = new Promise<void>((resolve) => {
      pending.resolve = resolve
    })
    const writeText = vi.fn(() => promise)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const getMarkdown = (): Promise<string> => Promise.resolve('# From the host')
    const wrapper = mount(CopyMarkdownButton, { props: { ...props, getMarkdown } })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(writeText.mock.calls.length).toBe(1))
    // Only the operation changes, and the host hands the very same function in
    await wrapper.setProps({ method: 'post', getMarkdown })
    pending.resolve?.()
    await flushPromises()
    expect(wrapper.text()).toBe('Copy as Markdown')
    wrapper.unmount()
  })

  it('takes the confirmation away when the operation changes and the host keeps one function for all of them', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const getMarkdown = (): Promise<string> => Promise.resolve('# From the host')
    const wrapper = mount(CopyMarkdownButton, { props: { ...props, getMarkdown } })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(wrapper.text()).toBe('Copied'))

    // The confirmation belongs to the operation that was copied, not to the next one
    await wrapper.setProps({ method: 'post', getMarkdown })
    expect(wrapper.text()).toBe('Copy as Markdown')
    wrapper.unmount()
  })

  it('reports conversion failures without copying an empty value', async () => {
    const toast = vi.fn()
    const writeText = vi.fn()
    initializeToasts(toast)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, { props: { ...props, path: '/missing' } })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(toast.mock.calls.length).toBe(1))
    expect(writeText.mock.calls.length).toBe(0)
    expect(wrapper.text()).toBe('Copy as Markdown')
    wrapper.unmount()
  })

  it('reports an unavailable clipboard', async () => {
    const toast = vi.fn()
    initializeToasts(toast)
    vi.stubGlobal('navigator', {})
    const wrapper = mount(CopyMarkdownButton, { props })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(toast.mock.calls[0]?.slice(0, 2)).toEqual(['Failed to copy Markdown', 'error']))
    expect(wrapper.text()).toBe('Copy as Markdown')
    wrapper.unmount()
  })

  it('shows a standalone error when the clipboard write is rejected', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, { props: { ...props, inlineError: true } })
    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(wrapper.get('[role="status"]').text()).toBe('Failed to copy Markdown'))
    expect(wrapper.get('button').text()).toBe('Copy as Markdown')
    wrapper.unmount()
  })

  it('ignores repeated clicks while a write is pending', async () => {
    const pending: { resolve?: () => void } = {}
    const promise = new Promise<void>((resolve) => {
      pending.resolve = resolve
    })
    const writeText = vi.fn(() => promise)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, { props })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(writeText.mock.calls.length).toBe(1))
    await wrapper.get('button').trigger('click')
    expect(writeText.mock.calls.length).toBe(1)
    wrapper.unmount()
    pending.resolve?.()
    await flushPromises()
  })
})
