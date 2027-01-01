import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import App from './App.vue'

enableAutoUnmount(afterEach)

const clickConfirmation = async (label: string): Promise<void> => {
  const button = new DOMWrapper(document.body)
    .get('dialog[open]')
    .findAll('button')
    .find((item) => item.text() === label)
  expect(button?.text()).toBe(label)
  await button?.trigger('click')
  await flushPromises()
}

const props = {
  baseUrl: 'https://api.example.com',
  registryUrl: 'https://registry.example.com',
  dashboardUrl: 'https://dashboard.example.com',
  platformProxyUrl: '',
  registryDocuments: [],
  mode: 'preview' as const,
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  localStorage.clear()
})

describe('App', () => {
  it.each(['preview', 'full'] as const)(
    'retries the selected description in %s mode and allows questions as soon as it is ready',
    async (mode) => {
      vi.useFakeTimers()
      localStorage.setItem('scalar/agent-terms-accepted', 'true')
      const previousDocument = JSON.stringify({ namespace: 'previous', slug: 'preview' })
      localStorage.setItem('scalar-tmp-doc', previousDocument)
      const content = JSON.stringify({ openapi: '3.1.0', info: { title: 'Selected', version: '1' }, paths: {} })
      let resolveEmbedding: (response: Response) => void = () => {
        throw new Error('Embedding response is not initialized')
      }
      const embedding = new Promise<Response>((resolve) => {
        resolveEmbedding = resolve
      })
      const uploads: string[] = []
      const chats: unknown[] = []
      const metadata = {
        id: 'selected',
        namespace: 'share',
        slug: 'selected',
        title: 'Selected',
        currentVersion: '1',
        logoUrl: null,
      }
      vi.spyOn(globalThis, 'fetch').mockImplementation((url, options) => {
        const path = String(url)
        const respond = (body: unknown): Promise<Response> => Promise.resolve(new Response(JSON.stringify(body)))
        if (path.includes('/upload/')) {
          uploads.push(String(options?.body))
          return uploads.length === 1
            ? Promise.resolve(new Response('{}', { status: 500 }))
            : respond({ namespace: 'share', slug: 'selected', url: 'https://registry.example.com/share/apis/selected' })
        }
        if (path.includes('/embeddings/')) {
          return embedding
        }
        if (path.includes('/registry/document/share/')) {
          return respond(metadata)
        }
        if (path.includes('/@share/apis/')) {
          return Promise.resolve(new Response(content))
        }
        if (path.endsWith('/chat')) {
          chats.push(JSON.parse(String(options?.body)))
          return Promise.resolve(
            new Response('data: [DONE]\n\n', {
              headers: { 'content-type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' },
            }),
          )
        }
        return respond({ results: [] })
      })
      const wrapper = mount(App, {
        props: {
          ...props,
          mode,
          getActiveDocumentJson: () => content,
          getAgentKey: mode === 'full' ? () => 'key' : undefined,
        },
        attachTo: document.body,
      })
      try {
        await flushPromises()
        expect(uploads).toStrictEqual([])
        await clickConfirmation('Upload and continue')
        await wrapper.get('textarea').setValue('Explain this API')
        await wrapper.get('textarea').trigger('keydown', { key: 'Enter' })
        expect(chats).toStrictEqual([])
        const retry = wrapper.findAll('button').find((button) => button.text() === 'Try upload again')
        expect(retry?.text()).toBe('Try upload again')
        await retry?.trigger('click')
        await flushPromises()
        expect(uploads).toStrictEqual([JSON.stringify({ document: content })])
        await clickConfirmation('Upload and continue')
        expect(uploads).toStrictEqual([JSON.stringify({ document: content }), JSON.stringify({ document: content })])
        expect(wrapper.text()).toContain('Processing API description')
        await wrapper.get('textarea').trigger('keydown', { key: 'Enter' })
        expect(chats).toStrictEqual([])

        resolveEmbedding(new Response('null'))
        await flushPromises()
        expect(wrapper.text()).toContain('Your API description has been processed successfully.')
        expect(localStorage.getItem('scalar-tmp-doc')).toBe(
          mode === 'preview' ? JSON.stringify({ namespace: 'share', slug: 'selected' }) : previousDocument,
        )
        // The success message stays visible, but it must not delay the user's question.
        await wrapper.get('textarea').trigger('keydown', { key: 'Enter' })
        await flushPromises()
        expect(chats.length).toBe(1)
      } finally {
        wrapper.unmount()
      }
    },
  )

  it.each([
    ['openapi', 'preview', true],
    ['asyncapi', 'preview', true],
    ['openapi', 'full', false],
    ['asyncapi', 'full', false],
    ['openapi', 'full', true],
    ['asyncapi', 'full', true],
  ] as const)(
    'confirms the current %s description in %s mode with saved terms %s instead of restoring stale context',
    async (format, mode, savedConsent) => {
      if (savedConsent) {
        localStorage.setItem('scalar/agent-terms-accepted', 'true')
      }
      localStorage.setItem('scalar-tmp-doc', JSON.stringify({ namespace: 'old', slug: 'old' }))
      const content = JSON.stringify({ [format]: '3.1.0', info: { title: 'Current', version: '1' } })
      const requests: { url: string; body: unknown }[] = []
      vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
        requests.push({ url: String(url), body: init?.body })
        return Promise.resolve(
          new Response(JSON.stringify({ results: [] }), { status: String(url).includes('/upload/') ? 400 : 200 }),
        )
      })
      const wrapper = mount(App, {
        props: {
          ...props,
          mode,
          getAgentKey: mode === 'full' ? () => 'key' : undefined,
          getActiveDocumentJson: () => content,
        },
        attachTo: document.body,
      })
      await flushPromises()
      expect(requests.filter(({ url }) => url.includes('/upload/'))).toStrictEqual([])
      expect(document.querySelector('dialog[open]')).not.toBeNull()
      expect(wrapper.find('textarea').exists()).toBe(true)
      expect(document.body.textContent).toContain('Current')
      expect(document.body.textContent).toContain('Anyone with the link can access it.')
      await clickConfirmation('Upload and continue')
      expect(requests.filter(({ url }) => url.includes('/upload/'))).toStrictEqual([
        {
          url: 'https://api.example.com/core/share/upload/apis?source=agent',
          body: JSON.stringify({ document: content }),
        },
      ])
      expect(requests.some(({ url }) => url.includes('/old'))).toBe(false)
      expect(wrapper.text()).toContain('Failed to upload your API description.')
      wrapper.unmount()
    },
  )

  it('sends each operation submission once after the keyed documents load', async () => {
    let finishLoading: (response: Response) => void = () => undefined
    const keyDocuments = new Promise<Response>((resolve) => {
      finishLoading = resolve
    })
    const sentQuestions: string[] = []
    const submittedQuestion = ref({ text: 'Explain this operation' })
    const prefilledMessage = ref('Initial draft')
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, options) => {
      const endpoint = String(url)
      if (endpoint.endsWith('/registry/documents')) {
        return keyDocuments
      }
      if (endpoint.endsWith('/chat')) {
        const { messages } = JSON.parse(String(options?.body))
        sentQuestions.push(messages.at(-1).parts[0].text)
        return Promise.resolve(
          new Response('data: [DONE]\n\n', {
            headers: { 'content-type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' },
          }),
        )
      }
      return Promise.resolve(new Response(JSON.stringify({ results: [] })))
    })
    const wrapper = mount(App, {
      props: { ...props, mode: 'full', getAgentKey: () => 'test-key', prefilledMessage, submittedQuestion },
    })
    try {
      await flushPromises()
      const composer = wrapper.get('textarea')
      expect(composer.element.value).toBe('Explain this operation')
      prefilledMessage.value = 'Updated draft'
      await flushPromises()
      expect(composer.element.value).toBe('Explain this operation')
      expect(sentQuestions).toStrictEqual([])
      finishLoading(Response.json({ documents: [] }))
      await flushPromises()
      expect(sentQuestions).toStrictEqual(['Explain this operation'])

      submittedQuestion.value = { text: 'Explain this operation' }
      await flushPromises()
      expect(sentQuestions).toStrictEqual(['Explain this operation', 'Explain this operation'])
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps the submitted question editable when keyed API context fails to load', async () => {
    const paths: string[] = []
    const document = {
      id: 'api-1',
      title: 'Account API',
      namespace: 'test',
      slug: 'account',
      currentVersion: '1',
      logoUrl: null,
    }
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const path = new URL(String(url)).pathname
      paths.push(path)
      if (path.endsWith('/registry/documents')) {
        return Promise.resolve(Response.json({ documents: [document] }))
      }
      if (path.endsWith('/registry/document/test/account')) {
        return Promise.resolve(Response.json({ message: 'Unavailable', code: 'UNAVAILABLE' }, { status: 503 }))
      }
      return Promise.resolve(Response.json({ results: [] }))
    })
    const wrapper = mount(App, {
      props: {
        ...props,
        mode: 'full',
        getAgentKey: () => 'test-key',
        submittedQuestion: ref({ text: 'Explain this operation' }),
      },
    })
    try {
      await flushPromises()
      expect(paths).toContain('/vector/registry/document/test/account')
      expect(paths).not.toContain('/vector/openapi/chat')
      const composer = wrapper.get('textarea')
      expect(composer.element.value).toBe('Explain this operation')
      expect(composer.element.disabled).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })

  it.each(['manual', 'operation'])(
    'sends the %s preview question once its API description is ready',
    async (source) => {
      const text = 'Explain this operation'
      const apiDescription = { openapi: '3.1.0', info: { title: 'Account API', version: '1' }, paths: {} }
      const metadata = {
        id: 'api-1',
        title: 'Account API',
        namespace: 'test',
        slug: 'account',
        currentVersion: '1',
        logoUrl: null,
      }
      let finishUpload: (response: Response) => void = () => undefined
      const upload = new Promise<Response>((resolve) => {
        finishUpload = resolve
      })
      const sentQuestions: string[] = []
      const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation((url, options) => {
        switch (new URL(String(url)).pathname) {
          case '/core/share/upload/apis':
            return upload
          case '/vector/registry/document/test/account':
            return Promise.resolve(Response.json(metadata))
          case '/@test/apis/account/latest':
            return Promise.resolve(Response.json(apiDescription))
          case '/vector/openapi/chat': {
            const { messages } = JSON.parse(String(options?.body))
            sentQuestions.push(messages.at(-1).parts[0].text)
            return Promise.resolve(
              new Response('data: [DONE]\n\n', {
                headers: { 'content-type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' },
              }),
            )
          }
          default:
            return Promise.resolve(Response.json({ results: [] }))
        }
      })
      const wrapper = mount(App, {
        attachTo: document.body,
        props: {
          ...props,
          getActiveDocumentJson: () => JSON.stringify(apiDescription),
          ...(source === 'manual' ? { prefilledMessage: ref(text) } : { submittedQuestion: ref({ text }) }),
        },
      })
      const sendButton = () => wrapper.get<HTMLButtonElement>('button[type="submit"]').element

      try {
        await flushPromises()
        expect(sendButton().getAttribute('aria-disabled')).toBe('true')
        expect(sentQuestions).toStrictEqual([])
        expect(fetch.mock.calls.some(([url]) => String(url).includes('/core/share/upload/apis'))).toBe(false)

        await clickConfirmation('Upload and continue')
        expect(wrapper.text()).toContain('Uploading API description…')
        expect(sendButton().getAttribute('aria-disabled')).toBe('true')
        expect(sentQuestions).toStrictEqual([])

        finishUpload(
          Response.json({
            url: 'https://registry.example.com/@test/apis/account/latest',
            namespace: 'test',
            slug: 'account',
          }),
        )
        await flushPromises()
        expect(wrapper.text()).toContain('Your API description has been processed successfully.')

        if (source === 'manual') {
          expect(sentQuestions).toStrictEqual([])
          expect(sendButton().getAttribute('aria-disabled')).toBe('false')
          sendButton().click()
          await flushPromises()
        }

        expect(sentQuestions).toStrictEqual([text])
      } finally {
        wrapper.unmount()
      }
    },
  )
  it('asks again after the drawer closes while consent is pending', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => Promise.resolve(Response.json({ results: [] })))
    const wrapper = mount(App, {
      props: {
        ...props,
        getActiveDocumentJson: () => '{}',
        prefilledMessage: ref('Explain this API'),
      },
      attachTo: document.body,
    })
    await flushPromises()
    const dialog = () => document.querySelector('dialog[open]')
    const composer = wrapper.get('textarea').element

    expect(dialog()?.textContent).toContain('Upload API description?')
    await wrapper.setProps({ visible: false })
    await flushPromises()
    expect(dialog()).toBeNull()

    await wrapper.setProps({ visible: true })
    await flushPromises()
    expect(dialog()?.textContent).toContain('Upload API description?')
    expect(wrapper.get('textarea').element).toBe(composer)
    expect(composer.value).toBe('Explain this API')

    await clickConfirmation('Cancel')
    await wrapper.setProps({ visible: false })
    await wrapper.setProps({ visible: true })
    await flushPromises()
    expect(dialog()).toBeNull()
    await wrapper.get('textarea').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(dialog()?.textContent).toContain('Upload API description?')
    expect(fetchMock.mock.calls.filter(([url]) => /\/upload\/|\/chat$/.test(String(url)))).toStrictEqual([])
  })

  it('does not upload or send a question after upload confirmation is cancelled', async () => {
    localStorage.setItem('scalar/agent-terms-accepted', 'true')
    const urls: string[] = []
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      urls.push(String(url))
      return Promise.resolve(new Response(JSON.stringify({ results: [] })))
    })
    const wrapper = mount(App, {
      props: { ...props, getActiveDocumentJson: () => '{}' },
      attachTo: document.body,
    })
    await flushPromises()
    await clickConfirmation('Cancel')
    expect(wrapper.find('textarea').exists()).toBe(true)
    await flushPromises()
    expect(urls.some((url) => url.includes('/upload/') || url.endsWith('/chat'))).toBe(false)
    expect(document.querySelector('dialog[open]')).toBeNull()
    expect(wrapper.find('[role=alert]').exists()).toBe(false)
    await wrapper.get('textarea').setValue('Explain this API')
    await wrapper.get('textarea').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(new DOMWrapper(document.body).get('dialog[open]').text()).toContain('Upload API description?')
    expect(urls.some((url) => url.includes('/upload/'))).toBe(false)
  })

  it('lets an agent-key user send a question after declining to upload the local description', async () => {
    const keyDocument = { openapi: '3.1.0', info: { title: 'Key API', version: '1' }, paths: {} }
    const metadata = {
      id: 'key-api',
      namespace: 'key',
      slug: 'api',
      title: 'Key API',
      currentVersion: '1',
      logoUrl: null,
    }
    const uploads: string[] = []
    const chatRequests: unknown[] = []
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, options) => {
      const endpoint = new URL(String(url))
      switch (endpoint.pathname) {
        case '/core/share/upload/apis':
          uploads.push(String(options?.body))
          return Promise.resolve(new Response(null, { status: 400 }))
        case '/vector/registry/documents':
          return Promise.resolve(Response.json({ documents: [metadata] }))
        case '/vector/registry/document/key/api':
          return Promise.resolve(Response.json(metadata))
        case '/@key/apis/api/latest':
          return Promise.resolve(Response.json(keyDocument))
        case '/vector/openapi/chat': {
          const { registryDocuments, messages } = JSON.parse(String(options?.body))
          chatRequests.push({
            documents: registryDocuments.map(({ namespace, slug }: { namespace: string; slug: string }) => ({
              namespace,
              slug,
            })),
            parts: messages.at(-1).parts,
          })
          return Promise.resolve(
            new Response('data: [DONE]\n\n', {
              headers: { 'content-type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' },
            }),
          )
        }
        default:
          return Promise.resolve(Response.json({ results: [] }))
      }
    })
    const wrapper = mount(App, {
      props: {
        ...props,
        mode: 'full',
        getAgentKey: () => 'test-key',
        getActiveDocumentJson: () =>
          JSON.stringify({
            openapi: '3.1.0',
            info: { title: 'Local API', version: '2' },
            paths: {},
          }),
        submittedQuestion: ref({ text: 'Explain this API' }),
      },
      attachTo: document.body,
    })
    await flushPromises()
    expect(wrapper.text()).toContain('Key API')

    await clickConfirmation('Cancel')
    expect(chatRequests).toStrictEqual([])

    await wrapper.get('textarea').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(chatRequests).toStrictEqual([
      { documents: [{ namespace: 'key', slug: 'api' }], parts: [{ type: 'text', text: 'Explain this API' }] },
    ])
    expect(uploads).toStrictEqual([])
    expect(document.querySelector('dialog[open]')).toBeNull()
  })

  it('requires only upload confirmation for a first-time visitor', async () => {
    const requests: string[] = []
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      requests.push(String(url))
      return Promise.resolve(new Response(JSON.stringify({ results: [] }), { status: 400 }))
    })
    const wrapper = mount(App, {
      props: { ...props, getActiveDocumentJson: () => '{}' },
      attachTo: document.body,
    })
    await flushPromises()
    expect(wrapper.find('textarea').exists()).toBe(true)
    expect(new DOMWrapper(document.body).find('dialog[open] input[type=checkbox]').exists()).toBe(false)
    expect(localStorage.getItem('scalar/agent-terms-accepted')).toBeNull()
    await clickConfirmation('Upload and continue')
    expect(localStorage.getItem('scalar/agent-terms-accepted')).toBe('true')
    expect(requests.filter((url) => url.includes('/upload/'))).toStrictEqual([
      'https://api.example.com/core/share/upload/apis?source=agent',
    ])
    expect(wrapper.find('textarea').exists()).toBe(true)
  })

  it('does not send a prefilled question before the user submits it', async () => {
    localStorage.setItem('scalar/agent-terms-accepted', 'true')
    const urls: string[] = []
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      urls.push(String(url))
      return Promise.resolve(new Response(JSON.stringify({ results: [] })))
    })
    const prefilledMessage = ref('')
    const wrapper = mount(App, { props: { ...props, prefilledMessage } })
    await flushPromises()
    prefilledMessage.value = 'Explain this channel'
    await flushPromises()
    expect(wrapper.get('textarea').element.value).toBe('Explain this channel')
    expect(urls.some((url) => url.endsWith('/chat'))).toBe(false)
    wrapper.unmount()
  })
})
