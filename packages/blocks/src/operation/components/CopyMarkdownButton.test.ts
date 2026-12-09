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

  it.each([
    { source: 'the Markdown made from the document', getMarkdown: undefined },
    { source: 'one host function for every operation', getMarkdown: () => Promise.resolve('# From the host') },
  ])('does not show confirmation on a different operation after navigation, with $source', async ({ getMarkdown }) => {
    const pending: { resolve?: () => void } = {}
    const promise = new Promise<void>((resolve) => {
      pending.resolve = resolve
    })
    const writeText = vi.fn(() => promise)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('ClipboardItem', undefined)
    const wrapper = mount(CopyMarkdownButton, { props: { ...props, getMarkdown } })

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(writeText.mock.calls.length).toBe(1))
    // Only the operation changes, and a host that brings its own Markdown hands the very same function in
    await wrapper.setProps({ method: 'post', getMarkdown })
    pending.resolve?.()
    await flushPromises()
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
