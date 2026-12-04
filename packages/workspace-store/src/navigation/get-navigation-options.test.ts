import { describe, expect, it, vi } from 'vitest'

import { type NavigationOptions, getNavigationOptions } from './get-navigation-options'

describe('get-navigation-options', () => {
  it('returns correct options structure with default values', () => {
    const options = getNavigationOptions('My API')

    expect(options).toHaveProperty('hideModels')
    expect(options).toHaveProperty('operationsSorter')
    expect(options).toHaveProperty('tagsSorter')
    expect(options).toHaveProperty('generateId')
    expect(typeof options.generateId).toBe('function')
  })

  it('sets hideModels to false when config is undefined', () => {
    const options = getNavigationOptions('My API')
    expect(options.hideModels).toBe(false)
  })

  it('sets hideModels to false when showModels is true', () => {
    const config: NavigationOptions = {
      hideModels: false,
    }
    const options = getNavigationOptions('My API', config)
    expect(options.hideModels).toBe(false)
  })

  it('sets hideModels to true when showModels is false', () => {
    const config: NavigationOptions = {
      hideModels: true,
    }
    const options = getNavigationOptions('My API', config)
    expect(options.hideModels).toBe(true)
  })

  it('uses operationsSorter from config', () => {
    const customSorter = vi.fn()
    const config: NavigationOptions = {
      operationsSorter: customSorter,
    }
    const options = getNavigationOptions('My API', config)
    expect(options.operationsSorter).toBe(customSorter)
  })

  it('uses tagsSorter from config', () => {
    const config: NavigationOptions = {
      tagsSorter: 'alpha',
    }
    const options = getNavigationOptions('My API', config)
    expect(options.tagsSorter).toBe('alpha')
  })

  it('generates document ID as slugified document name', () => {
    const options = getNavigationOptions('My Awesome API')
    const id = options.generateId({
      type: 'document',
      name: 'My Awesome API',
      info: { title: 'My Awesome API', version: '1.0.0' },
    })
    expect(id).toBe('my-awesome-api')
  })

  it('generates text ID with description prefix and slug', () => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'text',
      slug: 'introduction',
      parentId: 'pet-store',
      info: { title: 'Pet Store', version: '1.0.0' },
      depth: 1,
      value: 'Introduction',
    })
    expect(id).toBe('pet-store/description/introduction')
  })

  it('generates text ID with trailing slash when slug is empty', () => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'text',
      slug: '',
      parentId: 'pet-store',
      info: { title: 'Pet Store', version: '1.0.0' },
      depth: 1,
      value: '',
    })
    expect(id).toBe('pet-store/')
  })

  it('uses custom generateHeadingSlug when provided', () => {
    const config: NavigationOptions = {
      generateHeadingSlug: ({ slug }) => `custom-heading-${slug}`,
    }
    const options = getNavigationOptions('API', config)
    const id = options.generateId({
      type: 'text',
      slug: 'intro',
      parentId: 'api',
      info: { title: 'API', version: '1.0.0' },
      depth: 1,
      value: 'Introduction',
    })
    expect(id).toBe('custom-heading-intro')
  })

  it('generates tag ID with default slug', () => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'tag',
      parentId: 'pet-store',
      tag: { name: 'Users Management' },
    })
    expect(id).toBe('pet-store/tag/users-management')
  })

  it('uses custom generateTagSlug when provided', () => {
    const config: NavigationOptions = {
      generateTagSlug: (tag) => `custom-${tag.name?.toLowerCase()}`,
    }
    const options = getNavigationOptions('API', config)
    const id = options.generateId({
      type: 'tag',
      parentId: 'api',
      tag: { name: 'Pets' },
    })
    expect(id).toBe('api/tag/custom-pets')
  })

  it.each([undefined, { generateTagSlug: () => '' }])(
    'gives punctuation-only tag names distinct anchors (%j)',
    (config) => {
      const { generateId } = getNavigationOptions('API', config)
      const first = generateId({ type: 'tag', parentId: 'api', tag: { name: '!' } })
      const second = generateId({ type: 'tag', parentId: 'api', tag: { name: '?' } })

      expect(first).toMatch(/^api\/tag\/~[0-9a-f]+$/)
      expect(second).toMatch(/^api\/tag\/~[0-9a-f]+$/)
      expect(first).not.toBe(second)
    },
  )

  it('generates operation ID without parent tag', () => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'operation',
      parentId: 'pet-store',
      path: '/pets/{id}/edit',
      method: 'get',
      operation: { summary: 'Get a pet' },
    })
    expect(id).toBe('pet-store/GET/pets/{id}/edit')
  })

  it('keeps fixed and authored method variants distinct in operation and webhook links', () => {
    const { generateId } = getNavigationOptions('API')
    const methods = ['get', 'GET', 'Get']
    expect(
      methods.map((method) => generateId({ type: 'operation', parentId: 'api', path: '/pets', method, operation: {} })),
    ).toStrictEqual(['api/GET/pets', 'api/additionalOperations/GET/pets', 'api/additionalOperations/Get/pets'])
    expect(
      methods.map((method) => generateId({ type: 'webhook', parentId: 'api', name: 'pet.created', method })),
    ).toStrictEqual([
      'api/webhook/GET/pet.created',
      'api/webhook/additionalOperations/GET/pet.created',
      'api/webhook/additionalOperations/Get/pet.created',
    ])
  })

  it.each([
    ['COPY', 'COPY'],
    ['copy', 'copy'],
    ['query', 'QUERY'],
    ['QUERY', 'additionalOperations/QUERY'],
    ['Query', 'additionalOperations/Query'],
  ])('keeps the deliberate anchor spelling for %s', (method, segment) => {
    const { generateId } = getNavigationOptions('API')
    expect(generateId({ type: 'operation', parentId: 'api', path: '/pets', method, operation: {} })).toBe(
      `api/${segment}/pets`,
    )
    expect(generateId({ type: 'webhook', parentId: 'api', name: 'pet.created', method })).toBe(
      `api/webhook/${segment}/pet.created`,
    )
  })

  it('generates operation ID with parent tag prefix', () => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'operation',
      parentId: 'pet-store',
      path: '/pets/{id}',
      method: 'get',
      operation: { summary: 'Get a pet' },
      parentTag: {
        id: 'pet-store/tag/pets',
        tag: { name: 'Pets' },
      },
    })
    expect(id).toBe('pet-store/tag/pets/GET/pets/{id}')
  })

  it('uses custom generateOperationSlug when provided', () => {
    const config: NavigationOptions = {
      generateOperationSlug: ({ method, path }) => `${method.toUpperCase()}-${path.replace(/\//g, '-')}`,
    }
    const options = getNavigationOptions('API', config)
    const id = options.generateId({
      type: 'operation',
      parentId: 'api',
      path: '/users/create',
      method: 'post',
      operation: { operationId: 'createUser' },
    })
    expect(id).toBe('api/POST--users-create')
  })

  it('generates webhook ID without parent tag', () => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'webhook',
      parentId: 'pet-store',
      name: 'newPetCreated',
      method: 'post',
    })
    expect(id).toBe('pet-store/webhook/POST/newpetcreated')
  })

  it('generates webhook ID with parent tag prefix', () => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'webhook',
      parentId: 'pet-store',
      name: 'petUpdated',
      method: 'put',
      parentTag: {
        id: 'pet-store/tag/webhooks',
        tag: { name: 'Webhooks' },
      },
    })
    expect(id).toBe('pet-store/tag/webhooks/webhook/PUT/petupdated')
  })

  it('uses custom generateWebhookSlug when provided', () => {
    const config: NavigationOptions = {
      generateWebhookSlug: ({ name, method }) => `${method}-${name}`,
    }
    const options = getNavigationOptions('API', config)
    const id = options.generateId({
      type: 'webhook',
      parentId: 'api',
      name: 'orderCreated',
      method: 'post',
    })
    expect(id).toBe('api/webhook/POST-orderCreated')
  })

  // Event-style webhook names commonly mix underscores and dots. Dots are kept
  // so the deep link stays close to the event name, instead of being dropped
  // and joining adjacent words (e.g. "account_holder.created" -> "account-holdercreated").
  it.each([
    ['account_holder.created', 'pet-store/webhook/POST/account-holder.created'],
    ['card_transaction.updated', 'pet-store/webhook/POST/card-transaction.updated'],
    [
      'tokenization.two_factor_authentication_code',
      'pet-store/webhook/POST/tokenization.two-factor-authentication-code',
    ],
  ])('keeps dots in webhook name %s while turning underscores into separators', (name, expected) => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'webhook',
      parentId: 'pet-store',
      name,
      method: 'post',
    })
    expect(id).toBe(expected)
  })

  it('generates model ID for models root when name is empty', () => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'model',
      parentId: 'pet-store',
    })
    expect(id).toBe('pet-store/models')
  })

  it('generates schemas section slug when modelsSectionLabel is Schemas', () => {
    const options = getNavigationOptions('Pet Store', { modelsSectionLabel: 'Schemas' })
    const sectionId = options.generateId({
      type: 'model',
      parentId: 'pet-store',
    })
    const schemaId = options.generateId({
      type: 'model',
      parentId: 'pet-store',
      name: 'User',
    })

    expect(sectionId).toBe('pet-store/schemas')
    expect(schemaId).toBe('pet-store/schemas/User')
  })

  it('generates model ID with name (preserves case)', () => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'model',
      parentId: 'pet-store',
      name: 'Pet Schema',
    })
    expect(id).toBe('pet-store/models/Pet-Schema')
  })

  it('generates model ID with parent tag prefix (preserves case)', () => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'model',
      parentId: 'pet-store',
      name: 'User',
      parentTag: {
        id: 'pet-store/tag/models',
        tag: { name: 'Models' },
      },
    })
    expect(id).toBe('pet-store/tag/models/models/User')
  })

  it('generates unique model IDs when schema names differ only by casing', () => {
    const options = getNavigationOptions('API')
    const idString = options.generateId({
      type: 'model',
      parentId: 'api',
      name: 'String',
    })
    const idLower = options.generateId({
      type: 'model',
      parentId: 'api',
      name: 'string',
    })
    expect(idString).toBe('api/models/String')
    expect(idLower).toBe('api/models/string')
    expect(idString).not.toBe(idLower)
  })

  it('uses custom generateModelSlug when provided', () => {
    const config: NavigationOptions = {
      generateModelSlug: ({ name }) => `schema-${name?.toLowerCase()}`,
    }
    const options = getNavigationOptions('API', config)
    const id = options.generateId({
      type: 'model',
      parentId: 'api',
      name: 'Order',
    })
    expect(id).toBe('api/models/schema-order')
  })

  it('generates example ID with parent prefix', () => {
    const options = getNavigationOptions('Pet Store')
    const id = options.generateId({
      type: 'example',
      parentId: 'pet-store/get/pets',
      name: 'Success Response',
    })
    expect(id).toBe('pet-store/get/pets/example/success-response')
  })

  it('handles document names with special characters', () => {
    const options = getNavigationOptions('My API (v2.0) - Production')
    const id = options.generateId({
      type: 'document',
      name: 'My API (v2.0) - Production',
      info: { title: 'My API (v2.0) - Production', version: '2.0.0' },
    })
    expect(id).toBe('my-api-v20-production')
  })

  it('handles tag with empty name', () => {
    const options = getNavigationOptions('API')
    const id = options.generateId({
      type: 'tag',
      parentId: 'api',
      tag: { name: '' },
    })
    expect(id).toBe('api/tag/')
  })

  it('handles tag with undefined name', () => {
    const options = getNavigationOptions('API')
    const id = options.generateId({
      type: 'tag',
      parentId: 'api',
      tag: {} as { name: string },
    })
    expect(id).toBe('api/tag/')
  })

  it('handles paths with query parameters in operations', () => {
    const options = getNavigationOptions('API')
    const id = options.generateId({
      type: 'operation',
      parentId: 'api',
      path: '/search?query={term}',
      method: 'get',
      operation: {},
    })
    expect(id).toBe('api/GET/search?query={term}')
  })

  it('preserves nested tag generation for operations under tags', () => {
    const options = getNavigationOptions('Store API')
    const id = options.generateId({
      type: 'operation',
      parentId: 'store-api',
      path: '/orders',
      method: 'post',
      operation: { summary: 'Create order' },
      parentTag: {
        id: 'store-api/tag/orders',
        tag: { name: 'Orders' },
      },
    })
    // The tag ID is regenerated, not used from parentTag.id
    expect(id).toBe('store-api/tag/orders/POST/orders')
  })

  it('handles webhook with undefined method', () => {
    const options = getNavigationOptions('API')
    const id = options.generateId({
      type: 'webhook',
      parentId: 'api',
      name: 'event',
      method: undefined,
    })
    expect(id).toBe('api/webhook/undefined/event')
  })

  it('generates the untagged webhooks section id without a method or name', () => {
    const options = getNavigationOptions('API')
    const id = options.generateId({
      type: 'webhook',
      parentId: 'api',
      name: '',
    })
    expect(id).toBe('api/webhooks')
  })

  it('does not pass the untagged webhooks section to a custom webhook slug generator', () => {
    const generateWebhookSlug = vi.fn(() => 'custom')
    const options = getNavigationOptions('API', { generateWebhookSlug })
    const id = options.generateId({
      type: 'webhook',
      parentId: 'api',
      name: '',
    })
    expect(id).toBe('api/webhooks')
    expect(generateWebhookSlug).not.toHaveBeenCalled()
  })

  it('keeps empty-name webhook operations distinct from their section and each other', () => {
    const { generateId } = getNavigationOptions('API')
    expect(
      [undefined, 'get', 'post'].map((method) => generateId({ type: 'webhook', parentId: 'api', name: '', method })),
    ).toStrictEqual(['api/webhooks', 'api/webhook/GET/', 'api/webhook/POST/'])
  })

  it('passes empty-name webhook operations to a custom webhook slug generator', () => {
    const generateWebhookSlug = vi.fn(({ name, method }) => `${method}-${name}`)
    const { generateId } = getNavigationOptions('API', { generateWebhookSlug })
    expect(generateId({ type: 'webhook', parentId: 'api', name: '', method: 'post' })).toBe('api/webhook/POST-')
    expect(generateWebhookSlug).toHaveBeenCalledExactlyOnceWith({ name: '', method: 'POST' })
  })

  it('returns undefined for operationsSorter when not configured', () => {
    const options = getNavigationOptions('API')
    expect(options.operationsSorter).toBeUndefined()
  })

  it('returns undefined for tagsSorter when not configured', () => {
    const options = getNavigationOptions('API')
    expect(options.tagsSorter).toBeUndefined()
  })

  it('handles empty document name', () => {
    const options = getNavigationOptions('')
    const id = options.generateId({
      type: 'document',
      name: '',
      info: { title: '', version: '1.0.0' },
    })
    expect(id).toBe('')
  })

  it('handles text type without slug returning trailing slash', () => {
    const options = getNavigationOptions('API')
    const id = options.generateId({
      type: 'text',
      parentId: 'api',
      info: { title: 'API', version: '1.0.0' },
      depth: 1,
      value: 'Some heading',
    })
    expect(id).toBe('api/')
  })
})
