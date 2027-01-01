import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createMockServer } from './create-mock-server'
import { store } from './libs/store'

describe('x-handler', () => {
  beforeEach(() => {
    // Clear store before each test to ensure clean state
    store.clear()
  })

  it('handler with store.list() returns array', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items': {
          get: {
            'x-handler': "return store.list('items');",
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/items')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([])
  })

  it('handler with store.create() creates and returns item', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items': {
          post: {
            'x-handler': "return store.create('items', req.body);",
            responses: {
              '201': {
                description: 'Created',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Test Item' }),
    })

    expect(response.status).toBe(201)
    const data = await response.json()
    expect(data).toHaveProperty('id')
    expect(data.name).toBe('Test Item')
  })

  it('handler with store.get() retrieves item', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items': {
          post: {
            'x-handler': "return store.create('items', req.body);",
            responses: {
              '201': {
                description: 'Created',
              },
            },
          },
          get: {
            'x-handler': "return store.get('items', req.params.id);",
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
        '/items/{id}': {
          get: {
            'x-handler': "return store.get('items', req.params.id);",
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Create an item
    const createResponse = await server.request('/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Test Item' }),
    })

    const created = await createResponse.json()
    const itemId = created.id

    // Get the item
    const getResponse = await server.request(`/items/${itemId}`)

    expect(getResponse.status).toBe(200)
    const data = await getResponse.json()
    expect(data.id).toBe(itemId)
    expect(data.name).toBe('Test Item')
  })

  it('handler with store.update() updates item', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items': {
          post: {
            'x-handler': "return store.create('items', req.body);",
            responses: {
              '201': {
                description: 'Created',
              },
            },
          },
        },
        '/items/{id}': {
          put: {
            'x-handler': "return store.update('items', req.params.id, req.body);",
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Create an item
    const createResponse = await server.request('/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Original Name' }),
    })

    const created = await createResponse.json()
    const itemId = created.id

    // Update the item
    const updateResponse = await server.request(`/items/${itemId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Updated Name' }),
    })

    expect(updateResponse.status).toBe(200)
    const data = await updateResponse.json()
    expect(data.id).toBe(itemId)
    expect(data.name).toBe('Updated Name')
  })

  it('handler with store.delete() deletes item', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items': {
          post: {
            'x-handler': "return store.create('items', req.body);",
            responses: {
              '201': {
                description: 'Created',
              },
            },
          },
          get: {
            'x-handler': "return store.list('items');",
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
        '/items/{id}': {
          delete: {
            'x-handler': "return store.delete('items', req.params.id);",
            responses: {
              '204': {
                description: 'No Content',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Create an item
    const createResponse = await server.request('/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Test Item' }),
    })

    const created = await createResponse.json()
    const itemId = created.id

    // Delete the item
    const deleteResponse = await server.request(`/items/${itemId}`, {
      method: 'DELETE',
    })

    expect(deleteResponse.status).toBe(204)
    const deleteData = await deleteResponse.text()
    expect(deleteData).toBe('')

    // Verify item is deleted
    const listResponse = await server.request('/items')
    const items = await listResponse.json()
    expect(items).toHaveLength(0)
  })

  it('handler with faker generates data', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/users': {
          post: {
            'x-handler': `
              const uuid = faker.string.uuid();
              const name = faker.person.fullName();
              return store.create('users', { id: uuid, name });
            `,
            responses: {
              '201': {
                description: 'Created',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    })

    expect(response.status).toBe(201)
    const data = await response.json()
    expect(data).toHaveProperty('id')
    expect(data).toHaveProperty('name')
    expect(typeof data.id).toBe('string')
    expect(typeof data.name).toBe('string')
  })

  it('handler with req.body accesses request body', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items': {
          post: {
            'x-handler': `
              const uuid = faker.string.uuid();
              return store.create('items', { id: uuid, ...req.body });
            `,
            responses: {
              '201': {
                description: 'Created',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title: 'My Item', content: 'Item content' }),
    })

    expect(response.status).toBe(201)
    const data = await response.json()
    expect(data).toHaveProperty('id')
    expect(data.title).toBe('My Item')
    expect(data.content).toBe('Item content')
  })

  it('handler with req.params accesses path parameters', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items/{id}': {
          get: {
            'x-handler': "return { id: req.params.id, message: 'Found item' };",
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/items/123')

    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.id).toBe('123')
    expect(data.message).toBe('Found item')
  })

  it('handler with req.query accesses query parameters', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/search': {
          get: {
            'x-handler': 'return { query: req.query.q, limit: req.query.limit };',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/search?q=test&limit=10')

    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.query).toBe('test')
    expect(data.limit).toBe('10')
  })

  it('handler error returns 500 and logs to console', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/error': {
          get: {
            'x-handler': 'throw new Error("Test error");',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/error')

    expect(response.status).toBe(500)
    const data = await response.json()
    expect(data).toHaveProperty('error')
    expect(data).toHaveProperty('message')
    expect(data.message).toContain('Test error')

    expect(consoleErrorSpy).toHaveBeenCalled()

    consoleErrorSpy.mockRestore()
  })

  it('handler return value replaces OpenAPI response', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/custom': {
          get: {
            'x-handler': "return { custom: 'response', value: 42 };",
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      should: 'not appear',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/custom')

    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.custom).toBe('response')
    expect(data.value).toBe(42)
    expect(data).not.toHaveProperty('should')
  })

  it('multiple operations can use different handlers', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/articles': {
          get: {
            'x-handler': "return store.list('articles');",
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
          post: {
            'x-handler': `
              const uuid = faker.string.uuid();
              return store.create('articles', { id: uuid, ...req.body });
            `,
            responses: {
              '201': {
                description: 'Created',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Create an article
    const createResponse = await server.request('/articles', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title: 'Article 1', content: 'Content 1' }),
    })

    expect(createResponse.status).toBe(201)
    const created = await createResponse.json()

    // List articles
    const listResponse = await server.request('/articles')
    expect(listResponse.status).toBe(200)
    const articles = await listResponse.json()
    expect(articles).toHaveLength(1)
    expect(articles[0].id).toBe(created.id)
  })

  it('store persists data across requests', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items': {
          post: {
            'x-handler': "return store.create('items', req.body);",
            responses: {
              '201': {
                description: 'Created',
              },
            },
          },
          get: {
            'x-handler': "return store.list('items');",
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Create first item
    const createResponse1 = await server.request('/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Item 1' }),
    })

    expect(createResponse1.status).toBe(201)

    // Create second item
    const createResponse2 = await server.request('/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Item 2' }),
    })

    expect(createResponse2.status).toBe(201)

    // List items - should have both
    const listResponse = await server.request('/items')
    expect(listResponse.status).toBe(200)
    const items = await listResponse.json()
    expect(items).toHaveLength(2)
    expect(items.map((item: any) => item.name)).toContain('Item 1')
    expect(items.map((item: any) => item.name)).toContain('Item 2')
  })

  it('handler with store.get() returns 404 when item not found', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items/{id}': {
          get: {
            'x-handler': "return store.get('items', req.params.id);",
            responses: {
              '200': {
                description: 'OK',
              },
              '404': {
                description: 'Not Found',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Try to get non-existent item
    const getResponse = await server.request('/items/non-existent-id')

    expect(getResponse.status).toBe(404)
    const data = await getResponse.json()
    // When handler returns undefined, JSON response is null
    expect(data).toBeNull()
  })

  it('handler with store.get() returns 404 when item is null', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items/{id}': {
          get: {
            'x-handler': `
              const item = store.get('items', req.params.id);
              return item === null ? null : item;
            `,
            responses: {
              '200': {
                description: 'OK',
              },
              '404': {
                description: 'Not Found',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Try to get non-existent item
    const getResponse = await server.request('/items/non-existent-id')

    expect(getResponse.status).toBe(404)
  })

  it('handler with store.update() returns 404 when item not found', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items/{id}': {
          put: {
            'x-handler': "return store.update('items', req.params.id, req.body);",
            responses: {
              '200': {
                description: 'OK',
              },
              '404': {
                description: 'Not Found',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Try to update non-existent item
    const updateResponse = await server.request('/items/non-existent-id', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Updated Name' }),
    })

    expect(updateResponse.status).toBe(404)
    const data = await updateResponse.json()
    expect(data).toBeNull()
  })

  it('handler with store.delete() returns 404 when item not found', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items/{id}': {
          delete: {
            'x-handler': "return store.delete('items', req.params.id);",
            responses: {
              '204': {
                description: 'No Content',
              },
              '404': {
                description: 'Not Found',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Try to delete non-existent item
    const deleteResponse = await server.request('/items/non-existent-id', {
      method: 'DELETE',
    })

    expect(deleteResponse.status).toBe(404)
    const data = await deleteResponse.json()
    expect(data).toBeNull()
  })

  it('handler with store.delete() returns 204 with no body', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items': {
          post: {
            'x-handler': "return store.create('items', req.body);",
            responses: {
              '201': {
                description: 'Created',
              },
            },
          },
        },
        '/items/{id}': {
          delete: {
            'x-handler': "return store.delete('items', req.params.id);",
            responses: {
              '204': {
                description: 'No Content',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Create an item
    const createResponse = await server.request('/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Test Item' }),
    })

    const created = await createResponse.json()
    const itemId = created.id

    // Delete the item
    const deleteResponse = await server.request(`/items/${itemId}`, {
      method: 'DELETE',
    })

    expect(deleteResponse.status).toBe(204)
    const contentType = deleteResponse.headers.get('Content-Type')
    expect(contentType).toBeNull()
    const body = await deleteResponse.text()
    expect(body).toBe('')
  })

  it('handler returns 404 with example response when item not found', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items/{id}': {
          get: {
            'x-handler': "return store.get('items', req.params.id);",
            responses: {
              '200': {
                description: 'OK',
              },
              '404': {
                description: 'Not Found',
                content: {
                  'application/json': {
                    example: {
                      error: 'Item not found',
                      message: 'The requested item does not exist',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Try to get non-existent item
    const getResponse = await server.request('/items/non-existent-id')

    expect(getResponse.status).toBe(404)
    const data = await getResponse.json()
    expect(data).toEqual({
      error: 'Item not found',
      message: 'The requested item does not exist',
    })
  })

  it('handler returns 404 with example from schema when item not found', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items/{id}': {
          get: {
            'x-handler': "return store.get('items', req.params.id);",
            responses: {
              '200': {
                description: 'OK',
              },
              '404': {
                description: 'Not Found',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        error: {
                          type: 'string',
                          example: 'Not Found',
                        },
                        code: {
                          type: 'number',
                          example: 404,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    // Try to get non-existent item
    const getResponse = await server.request('/items/non-existent-id')

    expect(getResponse.status).toBe(404)
    const data = await getResponse.json()
    expect(data).toHaveProperty('error')
    expect(data).toHaveProperty('code')
    expect(data.error).toBe('Not Found')
    expect(data.code).toBe(404)
  })

  it('handler returns 201 with example response when handler explicitly returns null after create', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items': {
          post: {
            'x-handler': `
              store.create('items', req.body);
              return null;
            `,
            responses: {
              '201': {
                description: 'Created',
                content: {
                  'application/json': {
                    example: {
                      id: '123e4567-e89b-12d3-a456-426614174000',
                      name: 'Example Item',
                      createdAt: '2024-01-01T00:00:00Z',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Test Item' }),
    })

    expect(response.status).toBe(201)
    const data = await response.json()
    // Handler returns null but status is 201, so should use example
    expect(data).toEqual({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Example Item',
      createdAt: '2024-01-01T00:00:00Z',
    })
  })

  it('handler returns 201 with example from schema when handler explicitly returns null after create', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items': {
          post: {
            'x-handler': `
              store.create('items', req.body);
              return null;
            `,
            responses: {
              '201': {
                description: 'Created',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        id: {
                          type: 'string',
                          format: 'uuid',
                        },
                        name: {
                          type: 'string',
                          example: 'Created Item',
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Test Item' }),
    })

    expect(response.status).toBe(201)
    const data = await response.json()
    // Since handler returns null but status is 201, should use example from schema
    expect(data).toHaveProperty('id')
    expect(data).toHaveProperty('name')
    expect(data.name).toBe('Created Item')
  })

  it('handler result takes precedence over example response', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items/{id}': {
          get: {
            'x-handler': "return { id: req.params.id, custom: 'handler-value' };",
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    example: {
                      id: 'example-id',
                      custom: 'example-value',
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/items/actual-id')

    expect(response.status).toBe(200)
    const data = await response.json()
    // Handler returns a value, so it should be used instead of example
    expect(data).toEqual({
      id: 'actual-id',
      custom: 'handler-value',
    })
    expect(data.custom).not.toBe('example-value')
  })

  // `deprecated` marks a field as discouraged, not as absent, so the two places an `x-handler`
  // response is generated from a schema have to keep it — otherwise a declared body came back empty.
  describe('deprecated response schemas', () => {
    it('falls back to a generated body when the response schema is deprecated', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/legacy': {
            get: {
              // Returning nothing sends the mock to the declared response for the body.
              'x-handler': 'return undefined;',
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: {
                        deprecated: true,
                        type: 'object',
                        required: ['id'],
                        properties: { id: { type: 'string' } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/legacy')

      expect(response.status).toBe(200)
      // Asserted as text: the bug under test is a zero-byte body, which `.json()` would throw on.
      expect(await response.text()).toBe('{"id":"string"}')
    })

    it('exposes a generated body for a deprecated schema through res[statusCode]', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/legacy': {
            get: {
              // Wrapped in an object on purpose. Returning `res['200']` bare would send an
              // unpopulated value down the `result === undefined` path in `mockHandlerResponse`,
              // which generates the body again from the same response — so the assertion would pass
              // even with this call site unfixed. Wrapping keeps the failure visible as `{}`.
              'x-handler': "return { fromRes: res['200'] };",
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: {
                        deprecated: true,
                        type: 'object',
                        required: ['id'],
                        properties: { id: { type: 'string' } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/legacy')

      expect(response.status).toBe(200)
      expect(await response.text()).toBe('{"fromRes":{"id":"string"}}')
    })
  })

  // `generateResponseExample` takes the `x-variable` values as an ordinary optional argument, so
  // dropping it at a call site is not a type error. These pin the substitution at the two sites an
  // `x-handler` reaches, which the deprecated cases above cannot see.
  describe('x-variable substitution in generated responses', () => {
    /** A document whose response schema reads the path parameter through `x-variable`. */
    const documentWithVariableResponse = (handler: string) => ({
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/items/{id}': {
          get: {
            'x-handler': handler,
            responses: {
              '200': {
                description: 'OK',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: { id: { 'type': 'string', 'example': 'unsubstituted', 'x-variable': 'id' } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    it('substitutes path parameters in the fallback body', async () => {
      const server = await createMockServer({ document: documentWithVariableResponse('return undefined;') })

      const response = await server.request('/items/42')

      expect(await response.text()).toBe('{"id":"42"}')
    })

    it('substitutes path parameters in res[statusCode]', async () => {
      const server = await createMockServer({
        document: documentWithVariableResponse("return { fromRes: res['200'] };"),
      })

      const response = await server.request('/items/42')

      expect(await response.text()).toBe('{"fromRes":{"id":"42"}}')
    })
  })

  describe('res object with example responses', () => {
    it('handler can access explicit example via res[statusCode]', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/items': {
            post: {
              'x-handler': "return store.create('items', req.body);",
              responses: {
                '201': {
                  description: 'Created',
                },
              },
            },
          },
          '/items/{id}': {
            get: {
              'x-handler': `
                const item = store.get('items', req.params.id);
                if (!item) {
                  return res['404'];
                }
                return { ...res['200'], ...item };
              `,
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      example: {
                        id: 'example-id',
                        name: 'Example Item',
                      },
                    },
                  },
                },
                '404': {
                  description: 'Not Found',
                  content: {
                    'application/json': {
                      example: {
                        error: 'Item not found',
                        message: 'The requested item does not exist',
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      // Test 404 response - store.get returns null, so status is 404
      const notFoundResponse = await server.request('/items/non-existent')
      expect(notFoundResponse.status).toBe(404)
      const notFoundData = await notFoundResponse.json()
      expect(notFoundData).toEqual({
        error: 'Item not found',
        message: 'The requested item does not exist',
      })

      // Create an item first
      const createResponse = await server.request('/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Test Item' }),
      })
      const created = await createResponse.json()
      const itemId = created.id

      // Test 200 response with merged example
      const foundResponse = await server.request(`/items/${itemId}`)
      expect(foundResponse.status).toBe(200)
      const foundData = await foundResponse.json()
      expect(foundData).toHaveProperty('id')
      expect(foundData).toHaveProperty('name')
      // Should have merged example properties with actual item data
      expect(foundData.id).toBe(itemId)
    })

    it('handler can access named examples via res[statusCode]', async () => {
      const document = {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {
          '/user': {
            get: {
              'x-handler': "return res['200'];",
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: { type: 'object', properties: { name: { type: 'string' } } },
                      examples: {
                        ada: { value: { name: 'Ada' } },
                        alan: { value: { name: 'Alan' } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }
      const server = await createMockServer({ document })

      const first = await server.request('/user')
      const preferred = await server.request('/user', { headers: { Prefer: 'example=alan' } })

      expect(await first.json()).toStrictEqual({ name: 'Ada' })
      expect(await preferred.json()).toStrictEqual({ name: 'Alan' })
    })

    it('exposes a value instead of a serialized example via res[statusCode]', async () => {
      const document = {
        openapi: '3.2.0',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {
          '/user': {
            get: {
              'x-handler': "return res['200'];",
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: { type: 'object', properties: { name: { type: 'string' } } },
                      examples: { ada: { serializedValue: '{"name":"Ada"}' } },
                    },
                  },
                },
              },
            },
          },
        },
      }
      const server = await createMockServer({ document })

      const response = await server.request('/user')

      expect(await response.json()).toStrictEqual({ name: 'string' })
    })

    it('handler can access generated example from schema via res[statusCode]', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/items': {
            post: {
              'x-handler': "return store.create('items', req.body);",
              responses: {
                '201': {
                  description: 'Created',
                },
              },
            },
          },
          '/items/{id}': {
            get: {
              'x-handler': `
                const item = store.get('items', req.params.id);
                if (!item) {
                  return res['404'];
                }
                return { ...res['200'], ...item };
              `,
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        properties: {
                          id: {
                            type: 'string',
                            example: 'generated-id',
                          },
                          name: {
                            type: 'string',
                            example: 'Generated Item',
                          },
                        },
                      },
                    },
                  },
                },
                '404': {
                  description: 'Not Found',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        properties: {
                          error: {
                            type: 'string',
                            example: 'Not Found',
                          },
                          code: {
                            type: 'number',
                            example: 404,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      // Test 404 response with generated example
      const notFoundResponse = await server.request('/items/non-existent')
      expect(notFoundResponse.status).toBe(404)
      const notFoundData = await notFoundResponse.json()
      expect(notFoundData).toHaveProperty('error')
      expect(notFoundData).toHaveProperty('code')
      expect(notFoundData.error).toBe('Not Found')
      expect(notFoundData.code).toBe(404)

      // Create an item first
      const createResponse = await server.request('/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Test Item' }),
      })
      const created = await createResponse.json()
      const itemId = created.id

      // Test 200 response with generated example merged with actual data
      const foundResponse = await server.request(`/items/${itemId}`)
      expect(foundResponse.status).toBe(200)
      const foundData = await foundResponse.json()
      expect(foundData).toHaveProperty('id')
      expect(foundData).toHaveProperty('name')
      // Should have actual item id, not the generated example id
      expect(foundData.id).toBe(itemId)
    })

    it('handler can modify and return examples from res', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/items': {
            post: {
              'x-handler': `
                const example = res['201'];
                const item = store.create('items', { ...example, id: faker.string.uuid(), ...req.body });
                return item;
              `,
              responses: {
                '201': {
                  description: 'Created',
                  content: {
                    'application/json': {
                      example: {
                        id: 'template-id',
                        name: 'Template Name',
                        createdAt: '2024-01-01T00:00:00Z',
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Custom Item' }),
      })

      expect(response.status).toBe(201)
      const data = await response.json()
      expect(data).toHaveProperty('id')
      expect(data.name).toBe('Custom Item')
      expect(data.createdAt).toBe('2024-01-01T00:00:00Z')
      expect(data.id).not.toBe('template-id')
    })

    it('handler can access examples for multiple status codes', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/items': {
            post: {
              'x-handler': `
                const item = store.create('items', req.body);
                return res['201'];
              `,
              responses: {
                '201': {
                  description: 'Created',
                  content: {
                    'application/json': {
                      example: {
                        id: 'created-id',
                        status: 'created',
                      },
                    },
                  },
                },
              },
            },
            get: {
              'x-handler': `
                return res['200'];
              `,
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      example: {
                        items: [],
                        count: 0,
                      },
                    },
                  },
                },
              },
            },
          },
          '/items/{id}': {
            get: {
              'x-handler': `
                const item = store.get('items', req.params.id);
                if (!item) {
                  return res['404'];
                }
                return res['200'];
              `,
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      example: {
                        id: 'found-id',
                        found: true,
                      },
                    },
                  },
                },
                '404': {
                  description: 'Not Found',
                  content: {
                    'application/json': {
                      example: {
                        error: 'not found',
                        code: 404,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      // Test 201
      const createResponse = await server.request('/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Test' }),
      })
      expect(createResponse.status).toBe(201)
      const createData = await createResponse.json()
      expect(createData).toEqual({
        id: 'created-id',
        status: 'created',
      })

      // Test 200
      const listResponse = await server.request('/items')
      expect(listResponse.status).toBe(200)
      const listData = await listResponse.json()
      expect(listData).toEqual({
        items: [],
        count: 0,
      })

      // Test 404
      const notFoundResponse = await server.request('/items/non-existent')
      expect(notFoundResponse.status).toBe(404)
      const notFoundData = await notFoundResponse.json()
      expect(notFoundData).toEqual({
        error: 'not found',
        code: 404,
      })
    })

    it('res[statusCode] is null when neither example nor schema exists', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/items': {
            get: {
              'x-handler': `
                return res['204'];
              `,
              responses: {
                '200': {
                  description: 'OK',
                  content: {
                    'application/json': {
                      example: {
                        items: [],
                      },
                    },
                  },
                },
                '204': {
                  description: 'No Content',
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/items')
      expect(response.status).toBe(200)
      // Handler returns null (res['204']), but status is 200, so should use 200 example
      const data = await response.json()
      expect(data).toEqual({
        items: [],
      })
    })

    it('handler can use res with generated examples from schema', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/users': {
            post: {
              'x-handler': `
                const example = res['201'];
                const user = store.create('users', { ...example, id: faker.string.uuid(), ...req.body });
                return user;
              `,
              responses: {
                '201': {
                  description: 'Created',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        properties: {
                          id: {
                            type: 'string',
                            format: 'uuid',
                          },
                          name: {
                            type: 'string',
                            example: 'John Doe',
                          },
                          email: {
                            type: 'string',
                            format: 'email',
                            example: 'john@example.com',
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Jane Doe', email: 'jane@example.com' }),
      })

      expect(response.status).toBe(201)
      const data = await response.json()
      expect(data).toHaveProperty('id')
      expect(data.name).toBe('Jane Doe')
      expect(data.email).toBe('jane@example.com')
    })

    it('status code prioritizes semantically meaningful operations when multiple operations are performed', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/items/{id}': {
            get: {
              'x-handler': `
                // Perform get operation (semantically meaningful)
                const item = store.get('items', req.params.id);
                // Perform auxiliary create operation for logging (should not affect status code)
                store.create('logs', { action: 'get', itemId: req.params.id, timestamp: new Date().toISOString() });
                return item;
              `,
              responses: {
                '200': {
                  description: 'OK',
                },
                '404': {
                  description: 'Not Found',
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      // Create an item directly in the store for testing
      const created = store.create('items', { name: 'Test Item' })
      const itemId = created.id

      // Test 1: Get existing item - should return 200 (from get, not 201 from create)
      const getResponse = await server.request(`/items/${itemId}`)
      expect(getResponse.status).toBe(200) // Should be 200 from get, not 201 from create
      const data = await getResponse.json()
      expect(data.id).toBe(itemId)

      // Test 2: Get non-existent item - should return 404 (from get, not 201 from create)
      const getNotFoundResponse = await server.request('/items/non-existent-id')
      expect(getNotFoundResponse.status).toBe(404) // Should be 404 from get, not 201 from create

      // Verify that logs were created (auxiliary operation worked)
      const logs = store.list('logs')
      expect(logs.length).toBeGreaterThan(0)
    })

    it('status code prioritizes update over create when both operations are performed', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/items/{id}': {
            put: {
              'x-handler': `
                // Perform update operation (semantically meaningful)
                const updated = store.update('items', req.params.id, req.body);
                // Perform auxiliary create operation for logging (should not affect status code)
                store.create('logs', { action: 'update', itemId: req.params.id, timestamp: new Date().toISOString() });
                return updated;
              `,
              responses: {
                '200': {
                  description: 'OK',
                },
                '404': {
                  description: 'Not Found',
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      // Create an item directly in the store for testing
      const created = store.create('items', { name: 'Original Name' })
      const itemId = created.id

      // Update the item - should return 200 (from update, not 201 from create)
      const updateResponse = await server.request(`/items/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Updated Name' }),
      })
      expect(updateResponse.status).toBe(200) // Should be 200 from update, not 201 from create
      const data = await updateResponse.json()
      expect(data.name).toBe('Updated Name')
    })

    it('handler can access request headers via req.headers', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/echo-header': {
            get: {
              'x-handler': "return { value: req.headers['x-custom-header'] };",
              responses: {
                '200': {
                  description: 'OK',
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/echo-header', {
        headers: {
          'X-Custom-Header': 'hello-from-header',
        },
      })

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.value).toBe('hello-from-header')
    })

    it('handler parses application/x-www-form-urlencoded body', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/form': {
            post: {
              'x-handler': 'return req.body;',
              responses: {
                '200': {
                  description: 'OK',
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/form', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'name=Alice&age=30',
      })

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.name).toBe('Alice')
      expect(data.age).toBe('30')
    })

    it('handler parses text/plain body as string', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/text': {
            post: {
              'x-handler': 'return { text: req.body, type: typeof req.body };',
              responses: {
                '200': {
                  description: 'OK',
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/text', {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: 'Hello, world!',
      })

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.text).toBe('Hello, world!')
      expect(data.type).toBe('string')
    })

    it('async handler is awaited', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/async': {
            get: {
              'x-handler': "return Promise.resolve({ message: 'async result' });",
              responses: {
                '200': {
                  description: 'OK',
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/async')

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.message).toBe('async result')
    })

    it('malformed JSON body yields undefined req.body', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/body-check': {
            post: {
              'x-handler': 'return { hasBody: req.body !== undefined, bodyValue: req.body };',
              responses: {
                '200': {
                  description: 'OK',
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/body-check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: '{not valid json!!!',
      })

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.hasBody).toBe(false)
      expect(data.bodyValue).toBeUndefined()
    })

    it('handler with syntax error returns 500', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/broken': {
            get: {
              'x-handler': 'return {{{;',
              responses: {
                '200': {
                  description: 'OK',
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      const response = await server.request('/broken')

      expect(response.status).toBe(500)
      const data = await response.json()
      expect(data).toHaveProperty('error')

      consoleErrorSpy.mockRestore()
    })

    it('status code prioritizes delete over list when both operations are performed', async () => {
      const document = {
        openapi: '3.1.0',
        info: {
          title: 'Test API',
          version: '1.0.0',
        },
        paths: {
          '/items/{id}': {
            delete: {
              'x-handler': `
                // Perform delete operation (semantically meaningful)
                const deleted = store.delete('items', req.params.id);
                // Perform auxiliary list operation for logging (should not affect status code)
                store.list('items');
                return deleted;
              `,
              responses: {
                '204': {
                  description: 'No Content',
                },
                '404': {
                  description: 'Not Found',
                },
              },
            },
          },
        },
      }

      const server = await createMockServer({ document })

      // Create an item directly in the store for testing
      const created = store.create('items', { name: 'Test Item' })
      const itemId = created.id

      // Delete the item - should return 204 (from delete, not 200 from list)
      const deleteResponse = await server.request(`/items/${itemId}`, {
        method: 'DELETE',
      })
      expect(deleteResponse.status).toBe(204) // Should be 204 from delete, not 200 from list
    })
  })

  it('hides the parameters synthesized for routing from req.params', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        // The second segment cannot be routed as written, so it is registered as a parameter with a
        // generated name. That name is an implementation detail and must not reach the handler.
        '/{id}/items:batchGet': {
          get: {
            'x-handler': 'return req.params;',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/1/items:batchGet')

    expect(await response.json()).toStrictEqual({ id: '1' })
  })

  it('keeps a declared parameter named like a synthesized one when the route has none', async () => {
    const document = {
      openapi: '3.1.0',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/a/{__scalar_literal_0}': {
          get: {
            'x-handler': 'return req.params;',
            responses: {
              '200': {
                description: 'OK',
              },
            },
          },
        },
      },
    }

    const server = await createMockServer({ document })

    const response = await server.request('/a/hello')

    expect(await response.json()).toStrictEqual({ __scalar_literal_0: 'hello' })
  })
})
