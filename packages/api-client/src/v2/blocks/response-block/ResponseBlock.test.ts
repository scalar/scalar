import type { HarResponse } from '@scalar/snippetz'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import type { RequestPayload } from '@scalar/workspace-store/request-example'
import { flushPromises, mount } from '@vue/test-utils'
import { assert, describe, expect, it, vi } from 'vitest'
import { type DefineComponent, defineComponent, markRaw } from 'vue'

import { harToFetchResponse } from '@/v2/blocks/operation-block/helpers/har-to-fetch-response'
import { type ResponseInstance, sendRequest } from '@/v2/blocks/operation-block/helpers/send-request'
import type { ClientLayout } from '@/v2/types/layout'

import ResponseEmpty from './components/ResponseEmpty.vue'
import ResponseMetaInformation from './components/ResponseMetaInformation.vue'
import ResponseBlock from './ResponseBlock.vue'

const getDefaultResponse = (overrides: Partial<ResponseInstance> = {}): ResponseInstance => {
  return {
    ...new Response(),
    status: 200,
    headers: {},
    cookieHeaderKeys: [],
    duration: 0,
    method: 'get' as const,
    path: '/',
    reader: new ReadableStreamDefaultReader(new ReadableStream()),
    ...overrides,
  } as ResponseInstance
}

describe('ResponseBlock', () => {
  const defaultLayout: ClientLayout = 'desktop'
  const defaultProps = {
    response: null,
    requestPayload: null,
    layout: defaultLayout,
    totalPerformedRequests: 0,
    appVersion: '1.0.0',
    plugins: [],
    eventBus: createWorkspaceEventBus(),
  }
  const csvHeaders = {
    'Content-Type': 'text/csv',
    'Content-Disposition': 'attachment; filename="export.csv"',
  }
  const downloadLink = 'a[aria-label="Download Response Body"]'
  const expectZeroByteDownload = async (link: Element, filename: string): Promise<void> => {
    const url = link.getAttribute('href')
    assert(url, 'Expected a URL for the response download')
    expect(link.getAttribute('download')).toBe(filename)
    const response = await fetch(url)
    expect((await response.arrayBuffer()).byteLength).toBe(0)
  }

  const loadResponse = async (body: string, contentType: string): Promise<ResponseInstance> => {
    const [error, result] = await sendRequest({
      isUsingProxy: false,
      requestPayload: ['https://example.test/response', { method: 'GET' }],
      customFetch: () => Promise.resolve(new Response(body, { headers: { 'Content-Type': contentType } })),
    })
    expect(error).toBeNull()
    assert(result)
    return result.response
  }

  it.each<ClientLayout>(['modal', 'web', 'desktop'])(
    'shows a focusable description from the returned status and media type in the %s Preview only',
    async (layout) => {
      const [error, result] = await sendRequest({
        isUsingProxy: false,
        requestPayload: ['https://example.test/response', { method: 'GET' }],
        customFetch: () =>
          Promise.resolve(
            new Response('{"state":"created","undocumented":true}', {
              status: 201,
              headers: { 'Content-Type': 'application/vnd.scalar+json; charset=UTF-8' },
            }),
          ),
      })
      expect(error).toBeNull()
      assert(result)
      const wrapper = mount(ResponseBlock, {
        attachTo: document.body,
        props: {
          ...defaultProps,
          layout,
          response: result.response,
          documentedResponses: {
            '200': {
              content: {
                'application/vnd.scalar+json': {
                  schema: {
                    type: 'object',
                    properties: {
                      state: { type: 'string', description: 'The existing resource state.' },
                    },
                  },
                },
              },
            },
            '201': {
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { state: { type: 'string', description: 'Generic JSON state.' } },
                  },
                },
                'application/vnd.scalar+json': {
                  schema: {
                    type: 'object',
                    properties: { state: { type: 'string', description: 'The newly created resource state.' } },
                  },
                },
              },
            },
          },
        },
      })
      try {
        await flushPromises()
        const preview = wrapper.get('[role="group"][aria-label="Response body"]')
        const fields = preview.findAll<HTMLButtonElement>('button[aria-describedby]')
        expect(
          fields.map((field) => field.text()),
          preview.html(),
        ).toStrictEqual(['"state"'])
        const field = fields[0]!.element
        field.focus()
        expect(document.activeElement).toBe(field)
        await flushPromises()
        const description = document.getElementById(field.getAttribute('aria-describedby') ?? '')
        expect(description?.textContent).toBe('The newly created resource state.')
        const tooltip = document.querySelector<HTMLElement>('[role="tooltip"]')
        expect(tooltip?.textContent).toBe('The newly created resource state.')
        field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        await flushPromises()
        expect(tooltip?.style.display).toBe('none')
        expect(description?.textContent).toBe('The newly created resource state.')
        expect(document.activeElement).toBe(field)

        await fields[0]!.trigger('click')
        expect(tooltip?.textContent).toBe('The newly created resource state.')

        const raw = wrapper.findAll('button').find((button) => button.text() === 'Raw')
        assert(raw)
        await raw.trigger('click')
        expect(
          wrapper.get('[role="group"][aria-label="Response body"]').find('button[aria-describedby]').exists(),
        ).toBe(false)
      } finally {
        wrapper.unmount()
      }
    },
  )

  it.each([199_999, 200_000, 200_001])('preserves %i bytes of JSON-shaped plain text verbatim', async (size) => {
    // The UTF-8 byte count determines the viewer, even though the decoded string is much shorter.
    const body = JSON.stringify({ x: 'é'.repeat(99_995) + 'x'.repeat(size - 199_998) })
    const response = await loadResponse(body, 'text/plain; charset=utf-8')
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      await flushPromises()
      if (size > 200_000) {
        const viewer = wrapper.get('[role="group"][aria-label="Body"]')
        expect(viewer.get('.scalar-virtual-text-line').element.textContent).toBe(body)
        const url = wrapper.get(downloadLink).attributes('href')
        assert(url)
        expect(await (await fetch(url)).text()).toBe(body)
      } else {
        const viewer = wrapper.get('[role="group"][aria-label="Response body"]')
        expect(viewer.get('.scalar-code-fold-text').element.textContent).toBe(body)
      }
    } finally {
      wrapper.unmount()
    }
  })

  it.each(['text/yaml', 'application/javascript'])('preserves a large array literal served as %s', async (type) => {
    const body = `[1,"${'x'.repeat(200_000)}"]`
    const response = await loadResponse(body, type)
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      expect(wrapper.get('.scalar-virtual-text-line').element.textContent).toBe(body)
    } finally {
      wrapper.unmount()
    }
  })

  it('preserves a large plain-text body restored from history', () => {
    const text = JSON.stringify({ x: 'x'.repeat(200_000) })
    const mimeType = 'text/plain'
    const harResponse: HarResponse = {
      status: 200,
      statusText: 'OK',
      httpVersion: 'HTTP/1.1',
      headers: [{ name: 'Content-Type', value: mimeType }],
      cookies: [],
      content: { size: text.length, mimeType, text },
      redirectURL: '',
      headersSize: -1,
      bodySize: text.length,
    }
    const response = harToFetchResponse({ harResponse, method: 'GET', path: '/response' })
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      expect(wrapper.get('.scalar-virtual-text-line').element.textContent).toBe(text)
    } finally {
      wrapper.unmount()
    }
  })

  it('preserves JSON tokens in the large preview and displays the original body in Raw', async () => {
    const message = 'x'.repeat(200_000)
    const body = `{"id":9007199254740993,"flag":false,"flag":true,"message":"${message}"}`
    const response = await loadResponse(body, 'application/problem+json; charset=utf-8')
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      const buttons = wrapper.findAll('button')
      const preview = buttons.find((button) => button.text() === 'Preview')
      const raw = buttons.find((button) => button.text() === 'Raw')
      assert(preview)
      assert(raw)
      expect(preview.attributes('aria-pressed')).toBe('true')
      expect(raw.attributes('aria-pressed')).toBe('false')
      expect(wrapper.findAll('.scalar-virtual-text-line').map(({ element }) => element.textContent)).toStrictEqual([
        '{',
        '  "id": 9007199254740993,',
        '  "flag": false,',
        '  "flag": true,',
        `  "message": "${message}"`,
        '}',
      ])

      await raw.trigger('click')

      expect(preview.attributes('aria-pressed')).toBe('false')
      expect(raw.attributes('aria-pressed')).toBe('true')
      expect(wrapper.get('.scalar-virtual-text-line').element.textContent).toBe(body)
      const url = wrapper.get(downloadLink).attributes('href')
      assert(url)
      expect(await (await fetch(url)).text()).toBe(body)
    } finally {
      wrapper.unmount()
    }
  })

  it('defaults very large JSON to Raw and offers Preview on demand', async () => {
    const body = `{"message":"${'x'.repeat(5_000_000)}"}`
    const response = await loadResponse(body, 'application/json')
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      const preview = wrapper.get('button[aria-pressed="false"]')
      const raw = wrapper.get('button[aria-pressed="true"]')
      expect(raw.text()).toBe('Raw')
      expect(preview.text()).toBe('Preview')
      expect(wrapper.get('.scalar-virtual-text-line').element.textContent).toBe(body.slice(0, 250_000))

      await preview.trigger('click')

      expect(preview.attributes('aria-pressed')).toBe('true')
      expect(raw.attributes('aria-pressed')).toBe('false')
      expect(wrapper.get('.scalar-virtual-text-line').element.textContent).toBe('{')
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps the original download bytes and releases obsolete download URLs', async () => {
    const body = '\uFEFF' + 'x'.repeat(200_001)
    const response = await loadResponse(body, 'text/plain; charset=utf-8')
    const replacement = await loadResponse('y'.repeat(200_001), 'text/plain')
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    const firstUrl = wrapper.get(downloadLink).attributes('href')
    assert(firstUrl)
    let nextUrl: string | undefined
    try {
      expect(wrapper.get('.scalar-virtual-text-line').element.textContent).toBe(body.slice(1))
      const download = await fetch(firstUrl)
      expect(Buffer.from(await download.arrayBuffer()).equals(Buffer.from(body, 'utf8'))).toBe(true)

      await wrapper.setProps({ response: replacement })

      nextUrl = wrapper.get(downloadLink).attributes('href')
      assert(nextUrl)
      await expect(fetch(firstUrl)).rejects.toThrow()
      expect(await (await fetch(nextUrl)).text()).toBe('y'.repeat(200_001))
    } finally {
      wrapper.unmount()
    }
    await expect(fetch(nextUrl)).rejects.toThrow()
  })

  it.each([
    ['attachment; filename="export.csv"', 'export.csv'],
    ['Attachment', 'response.csv'],
  ])('offers a zero-byte download for an empty CSV with %s', async (disposition, filename) => {
    const [, result] = await sendRequest({
      isUsingProxy: false,
      requestPayload: ['https://example.test/download', { method: 'GET' }],
      customFetch: () =>
        Promise.resolve(new Response('', { headers: { ...csvHeaders, 'Content-Disposition': disposition } })),
    })
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response: result?.response ?? null } })
    try {
      await expectZeroByteDownload(wrapper.get(downloadLink).element, filename)
    } finally {
      wrapper.unmount()
    }
  })

  it.each([
    ['GET', 204, '204 No Content'],
    ['GET', 205, '205 Reset Content'],
    ['GET', 304, '304 Not Modified'],
    ['HEAD', 200, '200 OK'],
    ['GET', 200, '200 OK'],
  ])('hides the download when a %s response with status %i has no stream', async (method, status, statusLabel) => {
    const [, result] = await sendRequest({
      isUsingProxy: false,
      requestPayload: ['https://example.test/download', { method }],
      customFetch: () =>
        Promise.resolve(
          new Response(null, { status, headers: { ...csvHeaders, 'Content-Type': 'application/octet-stream' } }),
        ),
    })
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response: result?.response ?? null } })
    try {
      expect(wrapper.text()).toContain(statusLabel)
      expect(wrapper.find(downloadLink).exists()).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })

  it.each([
    { name: 'a recorded empty attachment', size: 0, text: '', filename: 'export.csv' },
    { name: 'an omitted body', size: -1, text: '', filename: undefined },
    { name: 'a history entry without body text', size: 0, text: undefined, filename: undefined },
  ])('restores the expected Download action for $name', async ({ size, text, filename }) => {
    const harResponse: HarResponse = {
      status: 200,
      statusText: 'OK',
      httpVersion: 'HTTP/1.1',
      headers: Object.entries(csvHeaders).map(([name, value]) => ({ name, value })),
      cookies: [],
      content: { size, mimeType: 'text/csv', text },
      redirectURL: '',
      headersSize: -1,
      bodySize: size,
    }
    const response = harToFetchResponse({ harResponse, method: 'GET', path: '/download' })
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      if (filename === undefined) {
        expect(wrapper.find(downloadLink).exists()).toBe(false)
        return
      }
      await expectZeroByteDownload(wrapper.get(downloadLink).element, filename)
    } finally {
      wrapper.unmount()
    }
  })

  it.each(['Content-Type', 'content-type'])('formats live records using the %s header', async (header) => {
    const stream = new ReadableStream<Uint8Array>({
      start: (controller) => {
        controller.enqueue(new TextEncoder().encode('{"ok":true}\n'))
        controller.close()
      },
    })
    const wrapper = mount(ResponseBlock, {
      props: {
        ...defaultProps,
        response: getDefaultResponse({ headers: { [header]: 'application/jsonl' }, reader: stream.getReader() }),
      },
    })
    await flushPromises()
    expect(wrapper.text()).toContain('{\n  "ok": true\n}')
    wrapper.unmount()
  })

  it.each(['Failed to fetch', 'Load failed', 'NetworkError when attempting to fetch resource.'])(
    'keeps browser failure feedback visible for %s',
    async (message) => {
      vi.useFakeTimers()
      const wrapper = mount(ResponseBlock, {
        props: { ...defaultProps, requestError: new TypeError(message) },
      })
      try {
        await vi.advanceTimersByTimeAsync(4000)
        expect(wrapper.get('[role="alert"]').text()).toContain(message)
        expect(wrapper.text()).toContain('Possible causes include CORS restrictions or a network connection problem.')
        expect(wrapper.findComponent(ResponseEmpty).exists()).toBe(false)
        await wrapper.setProps({ requestError: null })
        expect(wrapper.find('[role="alert"]').exists()).toBe(false)
        expect(wrapper.findComponent(ResponseEmpty).exists()).toBe(true)
      } finally {
        wrapper.unmount()
        vi.useRealTimers()
      }
    },
  )

  it('preserves other errors without suggesting CORS', () => {
    const wrapper = mount(ResponseBlock, {
      props: { ...defaultProps, requestError: new TypeError('Cannot decode response') },
    })
    expect(wrapper.get('[role="alert"]').text()).toContain('Cannot decode response')
    expect(wrapper.text()).not.toContain('CORS')
    wrapper.unmount()
  })

  describe('empty state', () => {
    it('renders ResponseEmpty when no response provided', () => {
      const wrapper = mount(ResponseBlock, {
        props: defaultProps,
      })

      const emptyComponent = wrapper.findComponent(ResponseEmpty)
      expect(emptyComponent.exists()).toBe(true)
    })

    it('passes correct props to ResponseEmpty', () => {
      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          totalPerformedRequests: 5,
          appVersion: '2.0.0',
        },
      })

      const emptyComponent = wrapper.findComponent(ResponseEmpty)
      expect(emptyComponent.props('totalPerformedRequests')).toBe(5)
      expect(emptyComponent.props('appVersion')).toBe('2.0.0')
      expect(emptyComponent.props('layout')).toBe('desktop')
    })

    it('emits addRequest when ResponseEmpty emits it', () => {
      const eventBus = createWorkspaceEventBus()
      const fn = vi.fn()
      eventBus.on('ui:open:command-palette', fn)
      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          eventBus,
        },
      })

      const emptyComponent = wrapper.findComponent(ResponseEmpty)
      emptyComponent.vm.$emit('addRequest')

      expect(fn).toHaveBeenCalledTimes(1)
      expect(fn).toHaveBeenCalledWith({ action: 'create-request', payload: undefined })
    })

    it('emits sendRequest when ResponseEmpty emits it', () => {
      const eventBus = createWorkspaceEventBus()
      const fn = vi.fn()
      eventBus.on('operation:send:request:hotkey', fn)
      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          eventBus,
        },
      })

      const emptyComponent = wrapper.findComponent(ResponseEmpty)
      emptyComponent.vm.$emit('sendRequest')

      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('emits openCommandPalette when ResponseEmpty emits it', () => {
      const eventBus = createWorkspaceEventBus()
      const fn = vi.fn()
      eventBus.on('ui:open:command-palette', fn)
      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          eventBus,
        },
      })

      const emptyComponent = wrapper.findComponent(ResponseEmpty)
      emptyComponent.vm.$emit('openCommandPalette')

      expect(fn).toHaveBeenCalledTimes(1)
    })
  })

  describe('with response', () => {
    it('renders ResponseMetaInformation when response exists', () => {
      const mockResponse = getDefaultResponse()

      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          response: mockResponse,
        },
      })

      const metaInfo = wrapper.findComponent(ResponseMetaInformation)
      expect(metaInfo.exists()).toBe(true)
    })

    it('does not render ResponseEmpty when response exists', () => {
      const mockResponse = getDefaultResponse()

      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          response: mockResponse,
        },
      })

      const emptyComponent = wrapper.findComponent(ResponseEmpty)
      expect(emptyComponent.exists()).toBe(false)
    })

    it('passes response to ResponseMetaInformation', () => {
      const mockResponse = getDefaultResponse({
        statusText: 'OK',
      })

      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          response: mockResponse,
        },
      })

      const metaInfo = wrapper.findComponent(ResponseMetaInformation)
      expect(metaInfo.props('response')).toEqual(mockResponse)
    })
  })

  describe('title display', () => {
    it('shows "Response" text', () => {
      const wrapper = mount(ResponseBlock, {
        props: defaultProps,
      })

      expect(wrapper.text()).toContain('Response')
    })

    it('applies animation classes when response exists', () => {
      const mockResponse = getDefaultResponse()

      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          response: mockResponse,
        },
      })

      const heading = wrapper.find('.animate-response-heading')
      expect(heading.exists()).toBe(true)
    })

    it('has correct CSS class for response children animation', () => {
      const mockResponse = getDefaultResponse()

      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          response: mockResponse,
        },
      })

      const children = wrapper.find('.animate-response-children')
      expect(children.exists()).toBe(true)
    })
  })

  describe('accessibility', () => {
    it('has aria-label on section', () => {
      const wrapper = mount(ResponseBlock, {
        props: defaultProps,
      })

      const section = wrapper.find('[aria-label="Response"]')
      expect(section.exists()).toBe(true)
    })

    it('has aria-live on response heading', () => {
      const mockResponse = getDefaultResponse()

      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          response: mockResponse,
        },
      })

      const liveRegion = wrapper.find('[aria-live="polite"]')
      expect(liveRegion.exists()).toBe(true)
    })

    it('renders the filter tabs without aria-controls', () => {
      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          response: getDefaultResponse(),
        },
      })

      const tabs = wrapper.findAll('[role="tab"]')
      expect(tabs.length).toBeGreaterThan(0)
      expect(tabs.every((tab) => tab.attributes('aria-controls') === undefined)).toBe(true)
    })
  })

  describe('layout prop', () => {
    it('accepts desktop layout', () => {
      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          layout: 'desktop',
        },
      })

      expect(wrapper.props('layout')).toBe('desktop')
    })

    it('accepts modal layout', () => {
      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          layout: 'modal',
        },
      })

      expect(wrapper.props('layout')).toBe('modal')
    })

    it('accepts web layout', () => {
      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          layout: 'web',
        },
      })

      expect(wrapper.props('layout')).toBe('web')
    })
  })

  describe('filters', () => {
    it('initializes with "All" filter', () => {
      const wrapper = mount(ResponseBlock, {
        props: defaultProps,
      })

      const vm = wrapper.vm
      expect(vm.activeFilter).toBe('All')
    })

    it('generates filters array', () => {
      const wrapper = mount(ResponseBlock, {
        props: defaultProps,
      })

      const vm = wrapper.vm
      expect(vm.filters).toEqual(['All', 'Cookies', 'Headers', 'Body'])
    })
  })

  describe('computed properties', () => {
    it('responseHeaders returns empty array when no response', () => {
      const wrapper = mount(ResponseBlock, {
        props: defaultProps,
      })

      const vm = wrapper.vm
      expect(vm.responseHeaders).toEqual([])
    })

    it('responseHeaders transforms headers object to array', () => {
      const mockResponse = getDefaultResponse({
        headers: {
          'Content-Type': 'application/json',
          'X-Custom': 'value',
        },
      })

      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          response: mockResponse,
        },
      })

      const vm = wrapper.vm
      expect(vm.responseHeaders).toEqual([
        { name: 'Content-Type', value: 'application/json' },
        { name: 'X-Custom', value: 'value' },
      ])
    })

    it('responseCookies returns empty array when no cookieHeaderKeys', () => {
      const mockResponse = getDefaultResponse()

      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          response: mockResponse,
        },
      })

      const vm = wrapper.vm
      expect(vm.responseCookies).toEqual([])
    })

    it('responseCookies parses Set-Cookie header values correctly', () => {
      const mockResponse = {
        ...getDefaultResponse(),
        cookieHeaderKeys: [
          'sessionId=abc123; Path=/; HttpOnly',
          'userId=xyz789; Path=/; Secure',
          'theme=dark; Path=/; SameSite=Strict',
        ],
      }

      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          response: mockResponse,
        },
      })

      const vm = wrapper.vm
      expect(vm.responseCookies).toEqual([
        { name: 'sessionId', value: 'abc123; Path=/; HttpOnly' },
        { name: 'userId', value: 'xyz789; Path=/; Secure' },
        { name: 'theme', value: 'dark; Path=/; SameSite=Strict' },
      ])
    })

    it('responseCookies filters out invalid cookie values', () => {
      const mockResponse = {
        ...getDefaultResponse(),
        cookieHeaderKeys: [
          'validCookie=value; Path=/',
          'invalidcookie', // No equals sign
          '=noname', // No name
          'anotherValid=test; HttpOnly',
        ],
      }

      const wrapper = mount(ResponseBlock, {
        props: {
          ...defaultProps,
          response: mockResponse,
        },
      })

      const vm = wrapper.vm
      expect(vm.responseCookies).toEqual([
        { name: 'validCookie', value: 'value; Path=/' },
        { name: 'anotherValid', value: 'test; HttpOnly' },
      ])
    })

    it('requestHeaders returns empty array when no request', () => {
      const wrapper = mount(ResponseBlock, {
        props: defaultProps,
      })

      const vm = wrapper.vm
      expect(vm.requestHeaders).toEqual([])
    })
  })

  const largeJsonBody = JSON.stringify(Array.from({ length: 400 }, () => ({ message: 'x'.repeat(500) })))

  const loadJsonResponse = async (contentType: string, body: string): Promise<ResponseInstance> => {
    const [error, result] = await sendRequest({
      isUsingProxy: false,
      requestPayload: ['https://example.test/large-response', {}],
      customFetch: () => Promise.resolve(new Response(body, { headers: { 'Content-Type': contentType } })),
    })
    assert(result, error?.message)
    return result.response
  }

  it.each([
    'application/json',
    'Application/JSON',
    'application/vnd.example+json',
    'Application/Vnd.Example+JSON; charset=UTF-8',
  ])('uses the large response viewer for %s', async (contentType) => {
    const response = await loadJsonResponse(contentType, largeJsonBody)
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      expect(wrapper.text()).toContain("This response body is massive! Syntax highlighting won't work here.")
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps the regular JSON preview at the large response threshold', async () => {
    const body = JSON.stringify('x'.repeat(199_998))
    const response = await loadJsonResponse('Application/JSON', body)
    const wrapper = mount(ResponseBlock, { props: { ...defaultProps, response } })
    try {
      expect(wrapper.text()).toContain('Preview')
      expect(wrapper.text()).not.toContain('This response body is massive!')
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps a custom preview for large vendor JSON responses', async () => {
    const response = await loadJsonResponse('application/vnd.example+json', largeJsonBody)
    const previewComponent = markRaw(defineComponent({ template: '<div>Custom JSON preview</div>' }))
    const wrapper = mount(ResponseBlock, {
      props: {
        ...defaultProps,
        response,
        plugins: [{ responseBody: [{ mimeTypes: ['application/vnd.*+json'], previewComponent }] }],
      },
    })
    try {
      expect(wrapper.text()).toContain('Custom JSON preview')
    } finally {
      wrapper.unmount()
    }
  })

  describe('virtualization threshold', () => {
    it('VIRTUALIZATION_THRESHOLD constant is defined', () => {
      const wrapper = mount(ResponseBlock, {
        props: defaultProps,
      })

      const vm = wrapper.vm
      // The threshold should be accessible
      expect(vm.shouldVirtualize).toBeDefined()
    })

    it('shouldVirtualize returns false when no response', () => {
      const wrapper = mount(ResponseBlock, {
        props: defaultProps,
      })

      const vm = wrapper.vm
      expect(vm.shouldVirtualize).toBe(false)
    })
  })

  it('renders plugin component when provided', () => {
    const PluginResponseComponent = markRaw(
      defineComponent({
        template: '<div>Plugin Response Component</div>',
      }) as DefineComponent<{}, {}, {}, {}, {}, {}, {}, Record<string, never>>,
    )

    const wrapper = mount(ResponseBlock, {
      props: {
        ...defaultProps,
        requestPayload: ['https://example.com', { headers: new Headers() }] as RequestPayload,
        response: getDefaultResponse(),
        plugins: [
          {
            components: {
              response: { component: PluginResponseComponent, additionalProps: {} },
            },
          },
        ],
      },
    })

    expect(wrapper.text()).toContain('Plugin Response Component')
  })
})
