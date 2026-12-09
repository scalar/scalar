import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { createNavigation } from '@scalar/workspace-store/navigation'
import type { OpenApiDocument, OperationObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

import { NAVIGATION_HREF } from '../helpers/navigation-href'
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
  { routing = true, collapsableItems = false, expandAllSchemaProperties = true } = {},
) => {
  const eventBus = createWorkspaceEventBus()
  const navigated: string[] = []
  eventBus.on('scroll-to:nav-item', ({ id }) => navigated.push(id))

  const wrapper = mount(OperationResponses, {
    props: {
      responses,
      document: createDocument(),
      eventBus,
      options: {
        expandAllSchemaProperties,
        hideModels: false,
        orderRequiredPropertiesFirst: false,
        orderSchemaPropertiesBy: 'preserve',
        schemaKeyboardNav: false,
      },
      collapsableItems,
    },
    global: {
      provide: routing ? { [NAVIGATION_HREF]: (id: string): string => `/reference/${id}` } : {},
    },
  })
  return { wrapper, navigated }
}

describe('OperationResponses', () => {
  it('reveals link details on a response with no body and navigates to the documented operation', async () => {
    const { wrapper, navigated } = mountResponses(
      {
        '201': {
          description: 'Created',
          links: {
            ReadStar: {
              $ref: '#/components/links/ReadStar',
              description: 'Read the **created star**.',
              '$ref-value': {
                operationId: 'getStar',
                description: 'Default description',
                parameters: { 'path.id': '$response.body#/id', offset: 0, archived: false },
                requestBody: null,
              },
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
