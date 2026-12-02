import { ScalarVirtualText } from '@scalar/components/virtual-text'
import type { HarResponse } from '@scalar/snippetz'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { mount } from '@vue/test-utils'
import { assert, describe, expect, it } from 'vitest'
import { defineComponent, h, markRaw } from 'vue'

import { harToFetchResponse } from '@/v2/blocks/operation-block/helpers/har-to-fetch-response'
import { type ResponseInstance, sendRequest } from '@/v2/blocks/operation-block/helpers/send-request'

import ResponseBodyPreview from './components/ResponseBodyPreview.vue'
import ResponseBodyRaw from './components/ResponseBodyRaw.vue'
import ResponseBlock from './ResponseBlock.vue'

describe('ResponseBlock.media-types', () => {
  const defaultProps = {
    requestPayload: null,
    layout: 'desktop' as const,
    totalPerformedRequests: 0,
    appVersion: '1.0.0',
    plugins: [],
    eventBus: createWorkspaceEventBus(),
  }

  const sendResponse = async (body: BodyInit, contentType: string): Promise<ResponseInstance> => {
    const [error, result] = await sendRequest({
      isUsingProxy: false,
      requestPayload: ['https://example.test/body', { method: 'GET' }],
      customFetch: () => Promise.resolve(new Response(body, { headers: { 'Content-Type': contentType } })),
    })
    expect(error).toBeNull()
    assert(result)
    return result.response
  }

  it.each([
    { contentType: 'text/markdown', layout: 'modal', filename: 'response.md', body: '# café' },
    { contentType: 'text/x-markdown', layout: 'modal', filename: 'response.md', body: '# café' },
    { contentType: 'TEXT/MARKDOWN; charset=utf-8', layout: 'web', filename: 'response.md', body: '# café' },
    { contentType: 'text/markdown; charset=unsupported', layout: 'modal', filename: 'response.md', body: '# café' },
    { contentType: 'text/tab-separated-values', layout: 'desktop', filename: 'response.txt', body: 'city\tBerlin' },
    { contentType: 'text/plain; charset=utf-8', layout: 'modal', filename: 'response.txt', body: 'café' },
    {
      contentType: 'application/vnd.example+xml',
      layout: 'modal',
      filename: 'response.xml',
      body: '<hello>café</hello>',
    },
  ] as const)(
    'shows $contentType as text and offers a $filename download',
    async ({ contentType, layout, filename, body }) => {
      const response = await sendResponse(body, contentType)
      const wrapper = mount(ResponseBlock, { props: { ...defaultProps, layout, response } })
      try {
        expect(wrapper.text()).not.toContain('Binary file')
        expect(wrapper.getComponent(ResponseBodyRaw).props('content')).toBe(body)
        const link = wrapper.get('a[download]')
        expect(link.attributes('download')).toBe(filename)
        const url = link.attributes('href')
        assert(url, 'Expected a URL for the response download')
        expect(await (await fetch(url)).text()).toBe(body)
      } finally {
        wrapper.unmount()
      }
    },
  )

  it.each([
    { charset: 'windows-1252', decoded: '# café', size: 6 },
    { charset: 'unsupported', decoded: '# caf\uFFFD', size: 6 },
    { charset: 'windows-1252', decoded: '# café', size: 200_001 },
  ])('downloads all $size original bytes with charset=$charset', async ({ charset, decoded, size }) => {
    const body = new Uint8Array(size).fill(0x61)
    body.set([35, 32, 99, 97, 102, 233])
    const contentType = `text/markdown; charset=${charset}`
    const response = await sendResponse(body, contentType)
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      const displayed = wrapper.findComponent(ScalarVirtualText).exists()
        ? wrapper.getComponent(ScalarVirtualText).props('text')
        : wrapper.getComponent(ResponseBodyRaw).props('content')
      expect(displayed).toBe(decoded + 'a'.repeat(size - 6))

      const link = wrapper.get('a[download="response.md"]')
      const url = link.attributes('href')
      assert(url, 'Expected a URL for the response download')
      const downloaded = await fetch(url)
      expect(downloaded.headers.get('content-type')).toBe(contentType)
      expect(new Uint8Array(await downloaded.arrayBuffer())).toStrictEqual(body)
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps an octet-stream response available as a binary download', async () => {
    const body = Uint8Array.of(0, 254, 255)
    const response = await sendResponse(body, 'application/octet-stream')
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      expect(wrapper.text()).toContain('Binary file')
      const link = wrapper.get('a[download]')
      expect(link.attributes('download')).toBe('response.bin')
      const url = link.attributes('href')
      assert(url, 'Expected a URL for the response download')
      expect(new Uint8Array(await (await fetch(url)).arrayBuffer())).toStrictEqual(body)
    } finally {
      wrapper.unmount()
    }
  })

  it.each([
    {
      contentType: 'TEXT/MARKDOWN; charset=utf-8',
      body: JSON.stringify({ value: 'm'.repeat(200_000) }),
      filename: 'response.md',
    },
    { contentType: 'text/tab-separated-values', body: 'city\tBerlin\n'.repeat(20_000), filename: 'response.txt' },
    { contentType: 'text/plain', body: 'plain text\n'.repeat(20_000), filename: 'response.txt' },
    {
      contentType: 'application/vnd.example+xml',
      body: '<a>\n' + 'b\n'.repeat(100_000) + '</a>',
      filename: 'response.xml',
    },
  ])('virtualizes a large $contentType response and preserves its text', async ({ contentType, body, filename }) => {
    const response = await sendResponse(body, contentType)
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      expect(wrapper.getComponent(ScalarVirtualText).props('text')).toBe(body)
      expect(wrapper.get('a[download]').attributes('download')).toBe(filename)
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps large integer values exact in virtualized vendor JSON', async () => {
    const padding = 'a'.repeat(200_000)
    const response = await sendResponse(
      `{"id":9007199254740993,"padding":"${padding}"}`,
      'application/vnd.example+json',
    )
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      expect(wrapper.getComponent(ScalarVirtualText).props('text')).toBe(
        `{\n  "id": 9007199254740993,\n  "padding": "${padding}"\n}`,
      )
    } finally {
      wrapper.unmount()
    }
  })

  it('preserves the HTML preview for a large response with a mixed-case content type', async () => {
    const response = await sendResponse('<p>' + 'a'.repeat(200_000) + '</p>', 'Text/HTML; charset=utf-8')
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      expect(wrapper.getComponent(ResponseBodyPreview).props('mode')).toBe('object')
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps a custom Markdown preview available for a large response', async () => {
    const response = await sendResponse('# Heading\n'.repeat(20_000) + 'End', 'text/markdown')
    const wrapper = mount(ResponseBlock, {
      props: {
        ...defaultProps,
        response,
        plugins: [
          {
            responseBody: [
              {
                mimeTypes: ['text/markdown'],
                previewComponent: markRaw(defineComponent(() => () => h('p', 'Custom Markdown preview'))),
              },
            ],
          },
        ],
      },
    })
    try {
      expect(wrapper.text()).toContain('Custom Markdown preview')
    } finally {
      wrapper.unmount()
    }
  })

  it('shows restored Markdown as text with an .md download', () => {
    const body = '# saved Markdown'
    const harResponse: HarResponse = {
      status: 200,
      statusText: 'OK',
      httpVersion: 'HTTP/1.1',
      headers: [{ name: 'Content-Type', value: 'text/markdown' }],
      cookies: [],
      content: { size: body.length, mimeType: 'text/markdown', text: body },
      redirectURL: '',
      headersSize: -1,
      bodySize: body.length,
    }
    const response = harToFetchResponse({ harResponse, method: 'GET', path: '/body' })
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      expect(wrapper.getComponent(ResponseBodyRaw).props('content')).toBe(body)
      expect(wrapper.get('a[download]').attributes('download')).toBe('response.md')
    } finally {
      wrapper.unmount()
    }
  })
})
