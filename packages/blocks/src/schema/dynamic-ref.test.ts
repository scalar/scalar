import { createMagicProxy } from '@scalar/json-magic/magic-proxy'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import Schema from './Schema.vue'
import type { SchemaOptions } from './types'

/** Read a proxied document by path, so the magic proxy resolves each step. */
const readPath = (node: unknown, ...path: string[]): unknown =>
  path.reduce((value, key) => (value as Record<string, unknown>)[key], node)

/**
 * Builds a `PaginatedResponse<T>`-style resource as the workspace store hands it to rendering: a named
 * schema that extends a shared template through a root `$ref`, binding the template's `$dynamicRef` item
 * type via a sibling `$defs.itemType`. The whole document is wrapped in a real magic proxy so `$ref` and
 * `$dynamicRef` resolve exactly as they do in production — the component never assembles a scope itself.
 */
const buildPaginatedResource = (item: Record<string, unknown>) => {
  const root = {
    components: {
      schemas: {
        Item: item,
        PaginatedTemplate: {
          $id: 'https://example.com/schemas/PaginatedTemplate',
          $defs: { itemType: { $dynamicAnchor: 'itemType', not: {} } },
          type: 'object',
          required: ['items', 'total'],
          properties: {
            items: { type: 'array', items: { $dynamicRef: '#itemType' } },
            total: { type: 'integer' },
          },
        },
        PaginatedResponse: {
          $id: 'https://example.com/schemas/PaginatedResponse',
          $defs: { itemType: { $dynamicAnchor: 'itemType', $ref: '#/components/schemas/Item' } },
          $ref: '#/components/schemas/PaginatedTemplate',
        },
      },
    },
  }

  return readPath(createMagicProxy(root), 'components', 'schemas', 'PaginatedResponse')
}

const mountSchema = (schema: unknown, document?: SchemaOptions['document']) =>
  mount(Schema, {
    props: {
      // Expanding everything lets us assert on nested item properties without driving disclosures.
      options: { expandAllSchemaProperties: true, document },
      eventBus: null,
      schema: schema as never,
      level: 1,
      noncollapsible: true,
    } as never,
  })

describe('Schema $dynamicRef rendering', () => {
  it('renders a template resource by showing its inherited properties', () => {
    const text = mountSchema(buildPaginatedResource({ type: 'object', properties: { id: { type: 'string' } } })).text()
    expect(text).toContain('items')
    expect(text).toContain('total')
  })

  it('binds the dynamic array item type to the concrete bound schema', () => {
    const user = {
      type: 'object',
      required: ['id', 'email'],
      properties: { id: { type: 'string' }, email: { type: 'string', format: 'email' } },
    }
    const text = mountSchema(buildPaginatedResource(user)).text()

    // The shared `items: { $dynamicRef: '#itemType' }` slot now renders the bound `User` shape.
    expect(text).toContain('email')
    expect(text).toContain('id')
  })

  it('resolves the same template to different item types per binding', () => {
    const groupText = mountSchema(
      buildPaginatedResource({ type: 'object', properties: { groupName: { type: 'string' } } }),
    ).text()

    expect(groupText).toContain('groupName')
    expect(groupText).not.toContain('email')
  })

  it('leaves an unresolved $dynamicRef array empty without crashing', () => {
    // Rendering the bare template keeps prior behavior: the item type binds to the template's own anchor.
    const root = {
      components: {
        schemas: {
          PaginatedTemplate: {
            $id: 'https://example.com/schemas/PaginatedTemplate',
            $defs: { itemType: { $dynamicAnchor: 'itemType', not: {} } },
            type: 'object',
            properties: { items: { type: 'array', items: { $dynamicRef: '#itemType' } } },
          },
        },
      },
    }
    const template = readPath(createMagicProxy(root), 'components', 'schemas', 'PaginatedTemplate')
    const text = mountSchema(template).text()
    expect(text).toContain('items')
  })

  // Full-store reproduction of https://github.com/scalar/scalar/issues/9883: the binding schema is a
  // *named* component and the response references it by `$ref`, so Schema receives a bare `$ref` whose
  // `$id`/`$defs` binding lives behind the ref. The dynamic scope must follow the ref to bind the item.
  it('binds the array item type when the binding schema is referenced by name (#9883)', async () => {
    const store = createWorkspaceStore()
    await store.addDocument({
      name: 'default',
      document: {
        openapi: '3.1.0',
        info: { title: 'DynamicRef', version: '0.1.0' },
        paths: {
          '/users': {
            get: {
              responses: {
                '200': {
                  description: 'User page',
                  content: { 'application/json': { schema: { $ref: '#/components/schemas/PaginatedUserResponse' } } },
                },
              },
            },
          },
        },
        components: {
          schemas: {
            User: {
              type: 'object',
              required: ['id', 'email'],
              properties: { id: { type: 'string' }, email: { type: 'string', format: 'email' } },
            },
            PaginatedTemplate: {
              $id: 'https://example.com/schemas/PaginatedTemplate',
              $defs: { itemType: { $dynamicAnchor: 'itemType', not: true } },
              type: 'object',
              required: ['items'],
              properties: { items: { type: 'array', items: { $dynamicRef: '#itemType' } } },
            },
            PaginatedUserResponse: {
              $id: 'https://example.com/schemas/PaginatedUserResponse',
              $defs: { itemTypeAAA: { $dynamicAnchor: 'itemType', $ref: '#/components/schemas/User' } },
              $ref: '#/components/schemas/PaginatedTemplate',
            },
          },
        },
      } as never,
    })

    const doc = store.workspace.documents['default']
    if (!isOpenApiDocument(doc)) throw new Error('Expected an OpenAPI document')
    const schema = readPath(doc, 'paths', '/users', 'get', 'responses', '200', 'content', 'application/json', 'schema')

    const text = mountSchema(schema, doc).text()

    // The `items: { $dynamicRef: '#itemType' }` slot renders the bound `User` shape (its properties).
    expect(text).toContain('email')
    expect(text).toContain('id')
  })
  it('binds a $dynamicRef object property (not just array items) through a $ref resource', () => {
    // Regression: an object property that is itself a `$dynamicRef` must bind to its concrete type. The
    // property flows through `resolve.schema`, which coerces the value into a plain object and would drop
    // the proxy's `$dynamicRef-value` accessor unless the binding happens first. See PR #9625 review.
    const root = {
      components: {
        schemas: {
          Item: { type: 'object', properties: { boundPropertyMarker: { type: 'string' } } },
          Template: {
            $id: 'https://example.com/schemas/Template',
            $defs: { itemType: { $dynamicAnchor: 'itemType', not: {} } },
            type: 'object',
            properties: { single: { $dynamicRef: '#itemType' } },
          },
          Response: {
            $id: 'https://example.com/schemas/Response',
            $defs: { itemType: { $dynamicAnchor: 'itemType', $ref: '#/components/schemas/Item' } },
            $ref: '#/components/schemas/Template',
          },
        },
      },
    }
    const schema = readPath(createMagicProxy(root), 'components', 'schemas', 'Response')
    expect(mountSchema(schema).text()).toContain('boundPropertyMarker')
  })

  it('force-expands a recursive $dynamicRef without infinite recursion', () => {
    // A recursive tree: `children.items` binds to `#node`, whose own `children` bind to `#node` again.
    // Cycle detection relies on stable schema identity; the magic proxy must return the same proxy for
    // the same node on the same path (scope-keyed cache), or force-expansion recurses until it overflows.
    const root = {
      components: {
        schemas: {
          CategoryTree: {
            $id: 'https://example.com/CategoryTree',
            type: 'object',
            properties: {
              root: {
                $dynamicAnchor: 'node',
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  children: { type: 'array', items: { $dynamicRef: '#node' } },
                },
              },
            },
          },
        },
      },
    }
    const tree = readPath(createMagicProxy(root), 'components', 'schemas', 'CategoryTree')
    expect(() => mountSchema(tree)).not.toThrow()
  })
})
