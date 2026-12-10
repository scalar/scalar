import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import App from './App.vue'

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
  localStorage.clear()
})

describe('App', () => {
  it.each(['openapi', 'asyncapi'])(
    'uploads the current %s description after saved consent instead of restoring stale context',
    async (format) => {
      localStorage.setItem('scalar/agent-terms-accepted', 'true')
      localStorage.setItem('scalar-tmp-doc', JSON.stringify({ namespace: 'old', slug: 'old' }))
      const content = JSON.stringify({ [format]: '3.1.0', info: { title: 'Current', version: '1' } })
      const requests: { url: string; body: unknown }[] = []
      vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
        requests.push({ url: String(url), body: init?.body })
        return Promise.resolve(
          new Response(JSON.stringify({ results: [] }), { status: String(url).includes('/upload/') ? 400 : 200 }),
        )
      })
      const wrapper = mount(App, { props: { ...props, getActiveDocumentJson: () => content } })
      await flushPromises()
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
      props: { ...props, mode: 'full', getAgentKey: () => 'test-key', submittedQuestion },
    })
    try {
      await flushPromises()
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
