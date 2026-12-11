import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { createNavigation, getOperationEntries } from '@scalar/workspace-store/navigation'
import type { OpenApiDocument, OperationObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'

import { type SchemaExpansionStore, createSchemaExpansionStore } from '../../schema/expansion'
import { NAVIGATION_URLS } from '../navigation-urls'
import { RESPONSE_LINK_NAVIGATE } from '../response-link-navigation'
import OperationResponses from './OperationResponses.vue'

enableAutoUnmount(afterEach)

const createDocument = (): OpenApiDocument => {
  const document: OpenApiDocument = {
    openapi: '3.2.0',
    'x-scalar-original-document-hash': '',
    info: { title: 'Star catalog', version: '1' },
    tags: [{ name: 'Catalog' }, { name: 'Stars' }],
    paths: {
      '/stars/{id}': {
        get: { operationId: 'getStar', tags: ['Catalog', 'Stars'] },
        additionalOperations: { QUERY: {} },
      },
      '/rate%2F~limit': { get: {} },
      '/private': { get: { ...{ 'x-internal': true } } },
    },
    webhooks: { 'star/created': { post: {} } },
  }
  document['x-scalar-navigation'] = createNavigation('catalog', document, {
    generateOperationSlug: ({ method, path }) => `show-${method}-${path}`,
  })
  return document
}

const mountResponses = (
  responses: OperationObject['responses'],
  {
    routing = true,
    collapsableItems = false,
    expandAllSchemaProperties = true,
    document = createDocument(),
    expansion,
  }: {
    routing?: boolean
    collapsableItems?: boolean
    expandAllSchemaProperties?: boolean
    document?: OpenApiDocument
    expansion?: SchemaExpansionStore
  } = {},
) => {
  const eventBus = createWorkspaceEventBus()
  const navigated: string[] = []
  const navigation = document['x-scalar-navigation']
  const entries = navigation ? [...getOperationEntries(navigation).values()].flat() : []
  const navigationUrls = ref(new Map(entries.map(({ id }) => [id, `/reference/${id}`])))

  const wrapper = mount(OperationResponses, {
    global: {
      provide: {
        [NAVIGATION_URLS]: routing ? navigationUrls : undefined,
        [RESPONSE_LINK_NAVIGATE]: ref((id: string): void => {
          navigated.push(id)
        }),
      },
    },
    props: {
      responses,
      breadcrumb: ['op'],
      document,
      eventBus,
      expansion,
      options: {
        expandAllSchemaProperties,
        hideModels: false,
        orderRequiredPropertiesFirst: false,
        orderSchemaPropertiesBy: 'preserve',
        schemaKeyboardNav: false,
      },
      collapsableItems,
    },
  })
  return { wrapper, navigated, navigationUrls }
}

describe('OperationResponses', () => {
  it('reveals contains constraints on a top-level array response', async () => {
    const { wrapper } = mountResponses(
      {
        '200': {
          description: 'OK',
          content: {
            'application/json': {
              schema: {
                type: 'array',
                items: { type: 'string' },
                contains: { type: 'string', const: 'priority' },
                minContains: 0,
                maxContains: 2,
              },
            },
          },
        },
      },
      { collapsableItems: true, expandAllSchemaProperties: false },
    )
    await wrapper.get('button[aria-expanded="false"]').trigger('click')

    const toggle = wrapper.findAll('button[aria-labelledby]').find((button) => {
      const labelId = button.attributes('aria-labelledby')
      return wrapper.find(`[id="${labelId}"]`).text() === 'Matching items: 0–2'
    })!
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.text()).not.toContain('priority')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get(`[id="${toggle.attributes('aria-controls')}"]`).text()).toContain('priority')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.text()).not.toContain('priority')
  })

  it('reveals link details on a response with no body and navigates to the documented operation', async () => {
    const annotatedLink = {
      $ref: '#/components/links/ReadStar',
      description: 'Read the **created star**.',
      '$ref-value': {
        operationId: 'getStar',
        description: 'Default description',
        parameters: { 'path.id': '$response.body#/id', offset: 0, archived: false },
        requestBody: null,
      },
    }
    const { wrapper, navigated } = mountResponses(
      {
        '201': {
          description: 'Created',
          links: {
            ReadStar: {
              $ref: '#/components/links/AnnotatedReadStar',
              '$ref-value': annotatedLink,
            },
          },
        },
      },
      { collapsableItems: true, expandAllSchemaProperties: false },
    )
    const response = wrapper.get('button[aria-expanded]')
    expect(response.text()).toContain('201')
    expect(response.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('a').exists()).toBe(false)

    await response.trigger('click')
    expect(response.attributes('aria-expanded')).toBe('true')
    const linksToggle = wrapper.findAll('button[aria-labelledby]').find((button) => {
      const labelId = button.attributes('aria-labelledby')
      return wrapper.find(`[id="${labelId}"]`).text() === 'Links'
    })!
    expect(linksToggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('a').exists()).toBe(false)
    await linksToggle.trigger('click')
    expect(linksToggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find(`[id="${linksToggle.attributes('aria-controls')}"]`).exists()).toBe(true)
    const list = wrapper.findAll('ul[aria-labelledby]').find((node) => node.text().includes('ReadStar'))!
    expect(wrapper.get(`[id="${list.attributes('aria-labelledby')}"]`).text()).toBe('Links')
    const link = list.get('a')
    expect(link.text()).toBe('ReadStar')
    expect(link.attributes('href')).toBe('/reference/catalog/tag/catalog/show-GET-/stars/{id}')
    expect(list.get('strong').text()).toBe('created star')
    expect(list.findAll('dt').map((field) => field.text())).toStrictEqual([
      'path.id',
      'offset',
      'archived',
      'Request Body',
    ])
    expect(list.findAll('dd').map((field) => field.text())).toStrictEqual(['$response.body#/id', '0', 'false', 'null'])

    let modifiedClickPrevented: boolean | undefined
    link.element.addEventListener(
      'click',
      (event) => {
        modifiedClickPrevented = event.defaultPrevented
        event.preventDefault()
      },
      { once: true },
    )
    await link.trigger('click', { ctrlKey: true })
    expect(modifiedClickPrevented).toBe(false)
    expect(navigated).toStrictEqual([])
    await link.trigger('click')
    expect(navigated).toStrictEqual(['catalog/tag/catalog/show-GET-/stars/{id}'])

    await linksToggle.trigger('click')
    expect(linksToggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('a').exists()).toBe(false)
    expect(response.attributes('aria-expanded')).toBe('true')

    await response.trigger('click')
    expect(response.attributes('aria-expanded')).toBe('false')
  })

  it.each([undefined, ''])('renders a resolved link as text when its host URL is %j', async (href) => {
    const { wrapper, navigated, navigationUrls } = mountResponses({
      '200': {
        links: {
          ReadStar: { operationId: 'getStar', description: 'Read the created star.' },
          Webhook: { operationRef: '#/webhooks/star~1created/post' },
        },
      },
    })
    const webhookId = [...navigationUrls.value.keys()].find((id) => id.includes('/webhook/'))!
    navigationUrls.value = new Map([[webhookId, '/reference/star-created']])
    if (href !== undefined) {
      navigationUrls.value.set('catalog/tag/catalog/show-GET-/stars/{id}', href)
    }
    await nextTick()

    const list = wrapper.get('ul[aria-labelledby]')
    const links = list.findAll('a[href]')
    expect(links.map((link) => link.text())).toStrictEqual(['Webhook'])
    expect(links[0]?.attributes('href')).toBe('/reference/star-created')
    const unlinked = list.get('li')
    expect(unlinked.text()).toContain('ReadStar')
    expect(unlinked.text()).toContain('Read the created star.')
    expect(unlinked.get('code').text()).toBe('getStar')
    await unlinked.trigger('click')
    expect(navigated).toStrictEqual([])
  })

  it('follows URI fragment pointers to documented paths, additional operations, and webhooks', () => {
    const { wrapper } = mountResponses({
      '200': {
        description: 'OK',
        links: {
          Limits: { operationRef: '#%2Fpaths%2F~1rate%252F~0limit%2Fget' },
          Query: { operationRef: '#/paths/~1stars~1%7Bid%7D/additionalOperations/QUERY' },
          Webhook: { operationRef: '#/webhooks/star~1created/post' },
        },
      },
    })
    expect(wrapper.findAll('a').map((link) => link.text())).toStrictEqual(['Limits', 'Query', 'Webhook'])
  })

  it('follows URI references to the retrieval URL and the canonical OpenAPI document URL', () => {
    const document = Object.assign(createDocument(), {
      'x-scalar-original-source-url': 'https://example.test/input/catalog.yaml',
      $self: '../canonical/stars.yaml',
    })
    const pointer = '#/paths/~1stars~1%7Bid%7D/get'
    const { wrapper } = mountResponses(
      {
        '200': {
          links: {
            Retrieval: { operationRef: `https://example.test/input/catalog.yaml${pointer}` },
            Canonical: { operationRef: `https://example.test/canonical/stars.yaml${pointer}` },
            Relative: { operationRef: `./stars.yaml${pointer}` },
            Outside: { operationRef: `other.yaml${pointer}` },
          },
        },
      },
      { document },
    )

    expect(wrapper.findAll('a').map((link) => link.text())).toStrictEqual(['Retrieval', 'Canonical', 'Relative'])
  })

  it('keeps fragments in reusable external links scoped to their source document', () => {
    const document = Object.assign(createDocument(), {
      'x-scalar-original-source-url': 'https://example.test/apis/catalog.yaml',
      'x-ext-urls': { outside: 'outside.yaml' },
    })
    const pointer = '#/paths/~1stars~1%7Bid%7D/get'
    const { wrapper } = mountResponses(
      {
        '200': {
          links: {
            Outside: { $ref: '#/x-ext/outside/components/links/Outside', '$ref-value': { operationRef: pointer } },
            Return: {
              $ref: '#/x-ext/outside/components/links/Return',
              '$ref-value': { operationRef: `./catalog.yaml${pointer}` },
            },
          },
        },
      },
      { document },
    )

    expect(wrapper.findAll('a').map((link) => link.text())).toStrictEqual(['Return'])
    expect(wrapper.get('ul[aria-labelledby]').get('li').text()).toContain(pointer)
  })

  it('follows a component path item only when it backs a unique rendered route', () => {
    const document = createDocument()
    const singleton = { get: { summary: 'A unique route' } }
    const shared = { get: { summary: 'Several routes' } }
    document.components = { pathItems: { Singleton: singleton, Shared: shared } }
    document.paths = {
      '/singleton': { $ref: '#/components/pathItems/Singleton', '$ref-value': singleton },
      '/shared-one': { $ref: '#/components/pathItems/Shared', '$ref-value': shared },
      '/shared-two': { $ref: '#/components/pathItems/Shared', '$ref-value': shared },
    }
    document['x-scalar-navigation'] = createNavigation('catalog', document)

    const { wrapper } = mountResponses(
      {
        '200': {
          links: {
            Singleton: { operationRef: '#/components/pathItems/Singleton/get' },
            Shared: { operationRef: '#/components/pathItems/Shared/get' },
          },
        },
      },
      { document },
    )

    const links = wrapper.findAll('a')
    expect(links.map((link) => link.text())).toStrictEqual(['Singleton'])
    expect(links[0]?.attributes('href')).toBe('/reference/catalog/GET/singleton')
  })

  it('links to an operation whose content has not loaded yet', () => {
    const document = createDocument()
    document.paths = {
      ...document.paths,
      '/stars/{id}': { get: { $ref: 'https://example.test/operations/stars/get#' } },
    }

    const { wrapper } = mountResponses(
      {
        '200': { links: { ReadStar: { operationId: 'getStar' } } },
      },
      { document },
    )

    expect(wrapper.get('ul[aria-labelledby]').get('a').attributes('href')).toBe(
      '/reference/catalog/tag/catalog/show-GET-/stars/{id}',
    )
  })

  it('keeps a deep link to a body property named links independent of the Links disclosure', async () => {
    const expansion = createSchemaExpansionStore()
    const { wrapper } = mountResponses(
      {
        '200': {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { links: { type: 'object', properties: { count: { type: 'number' } } } },
              },
            },
          },
          links: { ReadStar: { operationId: 'getStar' } },
        },
      },
      { expansion, expandAllSchemaProperties: false, collapsableItems: true },
    )
    await wrapper.get('button[aria-expanded]').trigger('click')
    const linksToggle = wrapper.findAll('button[aria-labelledby]').find((button) => {
      const labelId = button.attributes('aria-labelledby')
      return wrapper.find(`[id="${labelId}"]`).text() === 'Links'
    })!
    expansion.commitPath('op.responses.200.links.count')
    await nextTick()
    expect(linksToggle.attributes('aria-expanded')).toBe('false')

    expansion.expandAll('op.responses.200')
    await nextTick()
    expect(linksToggle.attributes('aria-expanded')).toBe('true')
  })

  it('shows unresolved or external targets as text and skips responses without renderable links', () => {
    const { wrapper } = mountResponses({
      '200': {
        description: 'OK',
        links: {
          Private: { operationRef: '#/paths/~1private/get' },
          External: { operationRef: 'other.yaml#/paths/~1stars/get' },
          Malformed: { operationRef: '#/paths/~1%xx/get' },
        },
      },
      '400': { description: 'Error', links: {} },
      '500': {
        description: 'Unexpected error',
        links: { Missing: { $ref: '#/components/links/Missing' } },
      },
    })
    expect(wrapper.findAll('a')).toStrictEqual([])
    expect(wrapper.findAll('ul[aria-labelledby]').length).toBe(1)
    expect(wrapper.findAll('code').map((value) => value.text())).toStrictEqual([
      '#/paths/~1private/get',
      'other.yaml#/paths/~1stars/get',
      '#/paths/~1%xx/get',
    ])
  })

  it('shows the operation ID as text in an embedded block without reference navigation', () => {
    const { wrapper } = mountResponses(
      { '200': { description: 'OK', links: { ReadStar: { operationId: 'getStar' } } } },
      { routing: false },
    )
    expect(wrapper.findAll('a')).toStrictEqual([])
    const list = wrapper.get('ul[aria-labelledby]')
    expect(list.get('li').text()).toContain('ReadStar')
    expect(list.get('code').text()).toBe('getStar')
  })
})
