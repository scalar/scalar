import { describe, expect, it } from 'vitest'

import type { TagsMap } from '@/navigation/types'
import type { OpenApiDocument } from '@/schemas/v3.2/strict/openapi-document'

import { traverseWebhooks } from './traverse-webhooks'

describe('traverse-webhooks', () => {
  describe('traverseWebhooks', () => {
    it('should handle empty webhooks', () => {
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {},
        'x-scalar-original-document-hash': '',
      }

      const tagsMap: TagsMap = new Map()

      const result = traverseWebhooks({
        document,
        tagsMap,
        untaggedWebhooksParentId: 'document-id',
        documentId: 'document-id',
        generateId: (options) => {
          if (options.type === 'webhook') {
            return `${options.parentTag?.tag.name ?? 'untagged'}-${options.method || 'unknown'}-${options.name}`
          }
          return 'unknown-id'
        },
      })

      expect(result).toEqual([])
      expect(tagsMap.size).toBe(0)
    })

    it('should process webhooks with tags', () => {
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {},
        webhooks: {
          'test-webhook': {
            post: {
              summary: 'Test Webhook',
              tags: ['webhook-tag'],
              operationId: 'testWebhook',
            },
          },
        },
        'x-scalar-original-document-hash': '',
      }

      const tagsMap: TagsMap = new Map()

      const result = traverseWebhooks({
        document,
        tagsMap,
        generateId: (options) => {
          if (options.type === 'webhook') {
            return `${options.parentTag?.tag.name ?? 'untagged'}-${options.method || 'unknown'}-${options.name}`
          }
          return 'unknown-id'
        },
        documentId: 'document-id',
        untaggedWebhooksParentId: 'document-id',
      })

      expect(result).toEqual([]) // Should be empty as webhook has a tag
      expect(tagsMap.get('webhook-tag')?.entries).toHaveLength(1)
      expect(tagsMap.get('webhook-tag')?.entries[0]).toEqual({
        type: 'webhook',
        ref: '#/webhooks/test-webhook/post',
        operationId: 'testWebhook',
        isDeprecated: false,
        id: 'webhook-tag-post-test-webhook',
        title: 'Test Webhook',
        name: 'test-webhook',
        method: 'post',
      })
    })

    it('should process untagged webhooks', () => {
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {},
        webhooks: {
          'untagged-webhook': {
            post: {
              summary: 'Untagged Webhook',
              operationId: 'untaggedWebhook',
            },
          },
        },
        'x-scalar-original-document-hash': '',
      }

      const tagsMap: TagsMap = new Map()

      const result = traverseWebhooks({
        document,
        tagsMap,
        generateId: (options) => {
          if (options.type === 'webhook') {
            return `${options.parentTag?.tag.name ?? 'untagged'}-${options.method || 'unknown'}-${options.name}`
          }
          return 'unknown-id'
        },
        documentId: 'document-id',
        untaggedWebhooksParentId: 'document-id',
      })

      expect(result).toHaveLength(1)
      expect(result[0]).toEqual({
        id: 'untagged-post-untagged-webhook',
        title: 'Untagged Webhook',
        isDeprecated: false,
        name: 'untagged-webhook',
        method: 'post',
        type: 'webhook',
        ref: '#/webhooks/untagged-webhook/post',
        operationId: 'untaggedWebhook',
      })
    })

    it('should skip internal webhooks', () => {
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {},
        webhooks: {
          'internal-webhook': {
            post: {
              summary: 'Internal Webhook',
              'x-internal': true,
              operationId: 'internalWebhook',
            },
          },
        },
        'x-scalar-original-document-hash': '',
      }

      const tagsMap: TagsMap = new Map()

      const result = traverseWebhooks({
        document,
        tagsMap,
        generateId: (options) => {
          if (options.type === 'webhook') {
            return `${options.parentTag?.tag.name ?? 'untagged'}-${options.method || 'unknown'}-${options.name}`
          }
          return 'unknown-id'
        },
        documentId: 'document-id',
        untaggedWebhooksParentId: 'document-id',
      })

      expect(result).toEqual([])
      expect(tagsMap.size).toBe(0)
    })

    it('should skip scalar-ignore webhooks', () => {
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {},
        webhooks: {
          'ignored-webhook': {
            post: {
              summary: 'Ignored Webhook',
              'x-scalar-ignore': true,
              operationId: 'ignoredWebhook',
            },
          },
        },
        'x-scalar-original-document-hash': '',
      }

      const tagsMap: TagsMap = new Map()

      const result = traverseWebhooks({
        document,
        tagsMap,
        generateId: (options) => {
          if (options.type === 'webhook') {
            return `${options.parentTag?.tag.name ?? 'untagged'}-${options.method || 'unknown'}-${options.name}`
          }
          return 'unknown-id'
        },
        documentId: 'document-id',
        untaggedWebhooksParentId: 'document-id',
      })

      expect(result).toEqual([])
      expect(tagsMap.size).toBe(0)
    })

    it('skips $ref-wrapped webhooks with x-internal sibling extension', () => {
      // The wrapper has x-internal as a sibling to $ref. The resolved target does not.
      // See: https://github.com/scalar/scalar/issues/9114
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {},
        webhooks: {
          'hidden-webhook': {
            post: {
              'x-internal': true,
              $ref: '#/components/pathItems/HiddenWebhook',
              '$ref-value': {
                summary: 'Should not show',
                operationId: 'hiddenWebhook',
              },
            } as any,
          },
        },
        'x-scalar-original-document-hash': '',
      }

      const tagsMap: TagsMap = new Map()

      const result = traverseWebhooks({
        document,
        tagsMap,
        generateId: (options) => {
          if (options.type === 'webhook') {
            return `${options.parentTag?.tag.name ?? 'untagged'}-${options.method || 'unknown'}-${options.name}`
          }
          return 'unknown-id'
        },
        documentId: 'document-id',
        untaggedWebhooksParentId: 'document-id',
      })

      expect(result).toEqual([])
    })

    it('skips $ref-wrapped webhooks with x-scalar-ignore sibling extension', () => {
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {},
        webhooks: {
          'ignored-webhook': {
            post: {
              'x-scalar-ignore': true,
              $ref: '#/components/pathItems/IgnoredWebhook',
              '$ref-value': {
                summary: 'Should not show',
                operationId: 'ignoredWebhook',
              },
            } as any,
          },
        },
        'x-scalar-original-document-hash': '',
      }

      const tagsMap: TagsMap = new Map()

      const result = traverseWebhooks({
        document,
        tagsMap,
        generateId: (options) => {
          if (options.type === 'webhook') {
            return `${options.parentTag?.tag.name ?? 'untagged'}-${options.method || 'unknown'}-${options.name}`
          }
          return 'unknown-id'
        },
        documentId: 'document-id',
        untaggedWebhooksParentId: 'document-id',
      })

      expect(result).toEqual([])
    })

    it('should handle deprecated webhooks', () => {
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {},
        webhooks: {
          'deprecated-webhook': {
            post: {
              summary: 'Deprecated Webhook',
              deprecated: true,
              operationId: 'deprecatedWebhook',
            },
          },
        },
        'x-scalar-original-document-hash': '',
      }

      const tagsMap: TagsMap = new Map()

      const result = traverseWebhooks({
        document,
        tagsMap,
        generateId: (options) => {
          if (options.type === 'webhook') {
            return `${options.parentTag?.tag.name ?? 'untagged'}-${options.method || 'unknown'}-${options.name}`
          }
          return 'unknown-id'
        },
        documentId: 'document-id',
        untaggedWebhooksParentId: 'document-id',
      })

      expect(result).toHaveLength(1)
      expect(result[0]).toEqual({
        type: 'webhook',
        ref: '#/webhooks/deprecated-webhook/post',
        operationId: 'deprecatedWebhook',
        id: 'untagged-post-deprecated-webhook',
        isDeprecated: true,
        title: 'Deprecated Webhook',
        name: 'deprecated-webhook',
        method: 'post',
      })
    })

    it('should handle webhooks with multiple methods', () => {
      const document: OpenApiDocument = {
        openapi: '3.1.0',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {},
        webhooks: {
          'multi-method-webhook': {
            post: {
              summary: 'POST Webhook',
              operationId: 'postWebhook',
            },
            get: {
              summary: 'GET Webhook',
              operationId: 'getWebhook',
            },
          },
        },
        'x-scalar-original-document-hash': '',
      }

      const tagsMap: TagsMap = new Map()

      const result = traverseWebhooks({
        document,
        tagsMap,
        generateId: (options) => {
          if (options.type === 'webhook') {
            return `${options.parentTag?.tag.name ?? 'untagged'}-${options.method || 'unknown'}-${options.name}`
          }
          return 'unknown-id'
        },
        documentId: 'document-id',
        untaggedWebhooksParentId: 'document-id',
      })

      expect(result).toHaveLength(2)
      expect(result).toEqual(
        expect.arrayContaining([
          {
            type: 'webhook',
            ref: '#/webhooks/multi-method-webhook/post',
            operationId: 'postWebhook',
            isDeprecated: false,
            id: 'untagged-post-multi-method-webhook',
            title: 'POST Webhook',
            name: 'multi-method-webhook',
            method: 'post',
          },
          {
            type: 'webhook',
            ref: '#/webhooks/multi-method-webhook/get',
            operationId: 'getWebhook',
            isDeprecated: false,
            id: 'untagged-get-multi-method-webhook',
            title: 'GET Webhook',
            name: 'multi-method-webhook',
            method: 'get',
          },
        ]),
      )
    })
  })
})
