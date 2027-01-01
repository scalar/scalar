import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useAgent } from '@/hooks/use-agent'

import AgentScalarChatInterface from './AgentScalarChatInterface.vue'

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  localStorage.clear()
})

describe('AgentScalarChatInterface', () => {
  it('does not mount chat for a plugin document with misleading built-in fields', async () => {
    const workspaceStore = createWorkspaceStore({
      documentTypes: [{ type: 'custom', detect: (document) => document.format === 'custom', traverse: () => [] }],
    })
    await workspaceStore.addDocument({
      name: 'plugin',
      document: {
        format: 'custom',
        openapi: '3.1.0',
        asyncapi: '3.1.0',
        info: { title: 'Plugin', version: '1' },
        paths: {},
      },
    })
    const wrapper = mount(AgentScalarChatInterface, {
      props: {
        workspaceStore,
        agentScalarConfiguration: { key: 'test-key' },
        externalUrls: {
          apiBaseUrl: 'https://api.example.com',
          registryUrl: 'https://registry.example.com',
          dashboardUrl: 'https://dashboard.example.com',
          proxyUrl: '',
        },
      },
    })
    await flushPromises()
    expect(wrapper.find('textarea').exists()).toBe(false)
    wrapper.unmount()
  })

  it.each(['before', 'after'])('discards a question when the source switches %s the drawer mounts', async (when) => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(new Response(JSON.stringify({ documents: [], results: [] }))),
    )
    const workspaceStore = createWorkspaceStore()
    await workspaceStore.addDocument({
      name: 'http',
      document: { openapi: '3.1.0', info: { title: 'HTTP', version: '1' }, paths: {} },
    })
    await workspaceStore.addDocument({
      name: 'events',
      document: { asyncapi: '3.1.0', info: { title: 'Events', version: '1' }, channels: {} },
    })
    workspaceStore.update('x-scalar-active-document', 'http')
    const { openAgent, submittedQuestion } = useAgent({
      activeSource: () => workspaceStore.workspace['x-scalar-active-document'],
    })
    openAgent('Explain GET /orders')
    if (when === 'before') {
      workspaceStore.update('x-scalar-active-document', 'events')
    }
    const wrapper = mount(AgentScalarChatInterface, {
      attachTo: document.body,
      props: {
        workspaceStore,
        submittedQuestion,
        externalUrls: {
          apiBaseUrl: 'https://api.example.com',
          registryUrl: 'https://registry.example.com',
          dashboardUrl: 'https://dashboard.example.com',
          proxyUrl: '',
        },
      },
    })
    await flushPromises()
    if (when === 'after') {
      expect(wrapper.get('textarea').element.value).toBe('Explain GET /orders')
      openAgent('What does this return?')
      workspaceStore.update('x-scalar-active-document', 'events')
      await flushPromises()
    }
    expect(wrapper.get('textarea').element.value).toBe('')
    openAgent('Explain channel orders')
    await flushPromises()
    expect(wrapper.get('textarea').element.value).toBe('Explain channel orders')
    wrapper.unmount()
  })
  it('sends selection metadata without context messages when both formats share an agent key', async () => {
    const sentSelections: unknown[] = []
    const uploads: string[] = []
    const sentTexts: string[][] = []
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, options) => {
      const endpoint = String(url)
      if (endpoint.includes('/upload/')) {
        uploads.push(endpoint)
      }
      if (endpoint.endsWith('/vector/openapi/chat')) {
        const body = JSON.parse(String(options?.body))
        sentSelections.push(body.selectedDocument)
        sentTexts.push(
          body.messages.flatMap((message: { parts: { type: string; text?: string }[] }) =>
            message.parts.filter((part) => part.type === 'text').map((part) => part.text),
          ),
        )
        return Promise.resolve(
          new Response('data: [DONE]\n\n', {
            headers: { 'content-type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' },
          }),
        )
      }
      return Promise.resolve(new Response(JSON.stringify({ documents: [], results: [] })))
    })
    const workspaceStore = createWorkspaceStore()
    await workspaceStore.addDocument({
      name: 'http',
      document: { openapi: '3.1.0', info: { title: 'HTTP', version: '1' }, paths: {} },
    })
    await workspaceStore.addDocument({
      name: 'events',
      document: { asyncapi: '3.1.0', info: { title: 'Events', version: '1' }, channels: {} },
    })
    workspaceStore.update('x-scalar-active-document', 'http')
    const wrapper = mount(AgentScalarChatInterface, {
      props: {
        workspaceStore,
        agentScalarConfiguration: { key: 'shared-key' },
        externalUrls: {
          apiBaseUrl: 'https://api.example.com',
          registryUrl: 'https://registry.example.com',
          dashboardUrl: 'https://dashboard.example.com',
          proxyUrl: '',
        },
      },
    })
    await flushPromises()
    await wrapper.get('textarea').setValue('Explain this API')
    await wrapper.get('textarea').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    workspaceStore.update('x-scalar-active-document', 'events')
    await flushPromises()
    await wrapper.get('textarea').setValue('Explain this API')
    await wrapper.get('textarea').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(wrapper.text()).not.toContain('Selected API description:')
    expect(wrapper.text()).toContain('Explain this API')
    expect(sentSelections).toStrictEqual([
      { source: 'http', title: 'HTTP', format: 'OpenAPI', version: '1' },
      { source: 'events', title: 'Events', format: 'AsyncAPI', version: '1' },
    ])
    expect(sentTexts).toStrictEqual([['Explain this API'], ['Explain this API']])
    expect(uploads).toStrictEqual([])
    wrapper.unmount()
  })
  it('automatically sends after consent and indexing, with the current preview document on each source', async () => {
    vi.useFakeTimers()
    let finishIndexing: (response: Response) => void = () => undefined
    const firstUploadIndexed = new Promise<Response>((resolve) => {
      finishIndexing = resolve
    })
    const workspaceStore = createWorkspaceStore()
    await workspaceStore.addDocument({
      name: 'local-http',
      document: { openapi: '3.1.0', info: { title: 'HTTP', version: '1' }, paths: {} },
    })
    await workspaceStore.addDocument({
      name: 'local-events',
      document: { asyncapi: '3.1.0', info: { title: 'Events', version: '2' }, channels: {} },
    })
    workspaceStore.update('x-scalar-active-document', 'local-http')
    const { openAgent, submittedQuestion } = useAgent({
      activeSource: () => workspaceStore.workspace['x-scalar-active-document'],
    })
    openAgent('Explain this API')
    const uploads: string[] = []
    const documents = new Map<string, string>()
    const requests: {
      selectedDocument: unknown
      registryDocuments: { namespace: string; slug: string }[]
      messages: { parts: unknown[] }[]
    }[] = []
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, options) => {
      const path = String(url)
      const respond = (body: unknown): Promise<Response> => Promise.resolve(new Response(JSON.stringify(body)))
      if (path.includes('/upload/')) {
        const { document } = JSON.parse(String(options?.body)) as { document: string }
        uploads.push(document)
        const slug = `uploaded-${uploads.length}`
        documents.set(slug, document)
        return respond({ namespace: 'share', slug, url: `https://registry.example.com/share/apis/${slug}` })
      }
      if (path.endsWith('/embeddings/share/uploaded-1')) {
        return firstUploadIndexed
      }
      if (path.includes('/embeddings/')) {
        return respond(null)
      }
      if (path.includes('/registry/document/share/')) {
        const slug = path.split('/').at(-1) ?? ''
        return respond({ id: slug, namespace: 'share', slug, title: 'Uploaded', currentVersion: '1', logoUrl: null })
      }
      if (path.includes('/@share/apis/')) {
        return Promise.resolve(new Response(documents.get(path.split('/').at(-2) ?? '')))
      }
      if (path.endsWith('/vector/openapi/chat')) {
        expect(new Headers(options?.headers).get('x-scalar-agent-key')).toBe(null)
        requests.push(JSON.parse(String(options?.body)))
        return Promise.resolve(
          new Response('data: [DONE]\n\n', {
            headers: { 'content-type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' },
          }),
        )
      }
      return respond({ results: [] })
    })
    const wrapper = mount(AgentScalarChatInterface, {
      attachTo: document.body,
      props: {
        workspaceStore,
        submittedQuestion,
        externalUrls: {
          apiBaseUrl: 'https://api.example.com',
          registryUrl: 'https://registry.example.com',
          dashboardUrl: 'https://dashboard.example.com',
          proxyUrl: '',
        },
      },
    })
    const confirmUpload = async (): Promise<void> => {
      const button = new DOMWrapper(document.body)
        .findAll('button')
        .find((item) => item.text() === 'Upload and continue')
      expect(button?.text()).toBe('Upload and continue')
      await button?.trigger('click')
      await flushPromises()
    }

    try {
      await flushPromises()
      expect(wrapper.get('textarea').element.value).toBe('Explain this API')
      expect(uploads).toStrictEqual([])
      expect(requests).toStrictEqual([])

      await confirmUpload()
      expect(uploads).toStrictEqual([workspaceStore.exportActiveDocument('json')])
      expect(requests).toStrictEqual([])

      finishIndexing(new Response('null'))
      await flushPromises()
      expect(requests).toHaveLength(1)

      workspaceStore.update('x-scalar-active-document', 'local-events')
      await flushPromises()
      expect(uploads).toHaveLength(1)
      openAgent('Explain this API')
      await flushPromises()
      expect(requests).toHaveLength(1)
      await confirmUpload()
      expect(uploads.at(-1)).toBe(workspaceStore.exportActiveDocument('json'))
      expect(requests.map(({ selectedDocument }) => selectedDocument)).toStrictEqual([
        { source: 'local-http', title: 'HTTP', format: 'OpenAPI', version: '1' },
        { source: 'local-events', title: 'Events', format: 'AsyncAPI', version: '2' },
      ])
      expect(
        requests.map(({ registryDocuments }) => registryDocuments.map(({ namespace, slug }) => ({ namespace, slug }))),
      ).toStrictEqual([[{ namespace: 'share', slug: 'uploaded-1' }], [{ namespace: 'share', slug: 'uploaded-2' }]])
      expect(requests.map(({ messages }) => messages.map(({ parts }) => parts))).toStrictEqual([
        [[{ type: 'text', text: 'Explain this API' }]],
        [[{ type: 'text', text: 'Explain this API' }]],
      ])
    } finally {
      wrapper.unmount()
      localStorage.clear()
      vi.clearAllTimers()
      vi.useRealTimers()
    }
  })
})
