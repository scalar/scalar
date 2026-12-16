import { DYNAMIC_REF_VALUE } from '@scalar/json-magic/magic-proxy'
import { describe, expect, it } from 'vitest'

import { createWorkspaceStore } from '@/client'
import { getResolvedRef } from '@/helpers/get-resolved-ref'
import { isOpenApiDocument } from '@/schemas/type-guards'

/**
 * Regression test for https://github.com/scalar/scalar/issues/9414.
 *
 * The ingestion pipeline coerces documents against the generated OpenAPI schema. Before the JSON
 * Schema 2020-12 reference keywords were added to the Schema Object, that coercion dropped
 * `$dynamicRef` (and friends) from schemas reachable from an operation, so generic templates such as
 * `PaginatedResponse<T>` lost their dynamic item binding before anything could render it.
 */
describe('dynamic-ref coercion', () => {
  it('keeps $dynamicRef / $dynamicAnchor through ingestion for an operation-reachable schema', async () => {
    const store = createWorkspaceStore()

    await store.addDocument({
      name: 'default',
      document: {
        openapi: '3.2.0',
        info: { title: 'DynamicRef', version: '0.0.0' },
        paths: {
          '/users': {
            get: {
              responses: {
                '200': {
                  description: 'A page of users',
                  content: {
                    'application/json': { schema: { $ref: '#/components/schemas/PaginatedUserResponse' } },
                  },
                },
              },
            },
          },
        },
        components: {
          schemas: {
            User: { type: 'object', properties: { id: { type: 'string' }, email: { type: 'string' } } },
            PaginatedTemplate: {
              $id: 'https://example.com/PaginatedTemplate',
              $defs: { itemType: { $dynamicAnchor: 'itemType', not: {} } },
              type: 'object',
              properties: { items: { type: 'array', items: { $dynamicRef: '#itemType' } } },
            },
            PaginatedUserResponse: {
              $id: 'https://example.com/PaginatedUserResponse',
              $defs: { itemType: { $dynamicAnchor: 'itemType', $ref: '#/components/schemas/User' } },
              $ref: '#/components/schemas/PaginatedTemplate',
            },
          },
        },
      },
    })

    const document = store.workspace.activeDocument
    expect(document && isOpenApiDocument(document)).toBe(true)
    if (!document || !isOpenApiDocument(document)) {
      return
    }

    const schemas = document.components?.schemas ?? {}

    // The template keeps the dynamic reference on its array items.
    const template = schemas.PaginatedTemplate
    const templateItems = template && 'properties' in template ? template.properties?.items : undefined
    const arrayItems = templateItems && 'items' in templateItems ? templateItems.items : undefined
    expect(arrayItems).toMatchObject({ $dynamicRef: '#itemType' })

    // The binding resource keeps its `$dynamicAnchor` so resolution can find the concrete item type.
    const binding = (schemas.PaginatedUserResponse as { $defs?: { itemType?: { $dynamicAnchor?: string } } }).$defs
      ?.itemType
    expect(binding?.$dynamicAnchor).toBe('itemType')
  })

  it('resolves two scopes of the same template through raw add and replacement', async () => {
    const input = {
      openapi: '3.2.0',
      info: { title: 'Scoped templates', version: '1.0.0' },
      components: {
        schemas: {
          Template: {
            $id: 'https://example.test/template',
            $defs: { item: { $dynamicAnchor: 'item', title: 'Fallback' } },
            type: 'object',
            properties: { value: { $dynamicRef: '#item' } },
          },
          First: {
            $id: 'https://example.test/first',
            $ref: 'https://example.test/template',
            $defs: { item: { $dynamicAnchor: 'item', title: 'First binding' } },
          },
          Second: {
            $id: 'https://example.test/second',
            $ref: 'https://example.test/template',
            $defs: { item: { $dynamicAnchor: 'item', title: 'Second binding' } },
          },
        },
      },
    }
    const store = createWorkspaceStore()
    const readBinding = (name: string): unknown => {
      const current = store.workspace.activeDocument
      if (!isOpenApiDocument(current)) {
        throw new Error('Expected to load an OpenAPI document')
      }
      const template = getResolvedRef(current.components?.schemas?.[name])
      const value = template && 'properties' in template ? template.properties?.value : undefined
      if (!value || typeof value !== 'object') {
        throw new Error('Expected the template to retain its value property')
      }
      return Reflect.get(value, DYNAMIC_REF_VALUE)?.title
    }

    expect(await store.addDocument({ name: 'default', document: input })).toBe(true)
    expect([readBinding('First'), readBinding('Second')]).toStrictEqual(['First binding', 'Second binding'])

    await store.replaceDocument('default', {
      ...input,
      components: {
        schemas: {
          ...input.components.schemas,
          First: {
            ...input.components.schemas.First,
            $defs: { item: { $dynamicAnchor: 'item', title: 'Replacement binding' } },
          },
        },
      },
    })
    expect([readBinding('First'), readBinding('Second')]).toStrictEqual(['Replacement binding', 'Second binding'])
  })
})
