import galaxy from '@scalar/galaxy/3.1.json'
import { prettyPrintJson } from '@scalar/helpers/json/pretty-print-json'
import { createOpenApiMarkdownRenderer } from '@scalar/openapi-to-markdown'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { forEachPathItemOperation } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type {
  OpenApiDocument,
  OperationObject,
  ResponseObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { mount } from '@vue/test-utils'
import { assert, describe, expect, it } from 'vitest'
import { ref } from 'vue'

import { operationToHar } from '../../../code-example/helpers/operation-to-har/operation-to-har'
import { REQUEST_BODY_COMPOSITION_INDEX_SYMBOL } from '../../../schema/request-body-composition-index'
import Schema from '../../../schema/Schema.vue'
import { getExampleContent } from './get-example-content'
import { getResponseVariants } from './get-response-variants'
import { getExampleResponseStatusCodes } from './has-response-content'

/** Compare lines the way afdocs' markdown-content-parity check does. */
const normalize = (value: string): string => value.toLowerCase().replace(/[`<>]/g, '').replace(/\s+/g, ' ').trim()

/** The lines afdocs checks: unique, 20 characters or longer. */
const checkedLines = (value: string): string[] => [
  ...new Set(value.split('\n').filter((line) => line.trim().length >= 20)),
]

/** The rows ScalarCodeBlock server-renders for a virtualized response example. */
const serverRenderedRows = (content: string): string => {
  const lines = content.split('\n')
  return lines.length > 100 || content.length > 8_192 ? lines.slice(0, 29).join('\n') : content
}

/** The example the response card opens on, as ExampleResponses picks it. */
const getDefaultResponseExample = (
  operation: OperationObject,
  openapiVersion: string,
  jsonSchemaDialect?: string,
): string | undefined => {
  const status = getExampleResponseStatusCodes(operation.responses)[0]
  const response: ResponseObject | undefined = status ? getResolvedRef(operation.responses?.[status]) : undefined
  const contentType = Object.keys(response?.content ?? {})[0]
  const media = contentType ? response?.content?.[contentType] : undefined
  // Authored examples are not generated and Markdown has always printed them.
  if (!media || media.example !== undefined || Object.keys(media.examples ?? {}).length) {
    return undefined
  }
  const variants = getResponseVariants(media)
  return getExampleContent(media, undefined, {
    contentType,
    openapiVersion,
    jsonSchemaDialect,
    compositionSelection: variants ? { [variants.composition]: Number(variants.defaultKey) } : undefined,
  })
}

/**
 * Linked-mode Markdown with `examples: 'generated'` must contain every line of the examples the
 * HTML reference generates, so the two stay in sync when either generator's options change.
 */
describe('markdown-example-parity', () => {
  it('uses the HTML request body selection for an allOf webhook payload', async () => {
    const api = {
      openapi: '3.2.0',
      info: { title: 'Events', version: '1' },
      webhooks: {
        event: {
          post: {
            requestBody: {
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { description: 'Event payload' },
                      {
                        oneOf: [
                          { type: 'null' },
                          { type: 'object', properties: { id: { type: 'integer' } } },
                          { type: 'string' },
                        ],
                      },
                    ],
                  },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    }
    const store = createWorkspaceStore()
    await store.addDocument({ name: 'events', document: api })
    const document = store.workspace.documents.events as OpenApiDocument
    const operation = getResolvedRef(getResolvedRef(document.webhooks?.event)?.post)
    assert(operation)
    const schema = getResolvedRef(getResolvedRef(operation.requestBody)?.content['application/json']?.schema)
    assert(schema)

    const selection = ref<Record<string, number>>({})
    const wrapper = mount(Schema, {
      props: {
        schema,
        name: 'Request body',
        eventBus: null,
        noncollapsible: true,
        schemaContext: 'requestBody',
        compositionPath: ['requestBody'],
        options: {},
      },
      global: { provide: { [REQUEST_BODY_COMPOSITION_INDEX_SYMBOL as symbol]: selection } },
    })
    wrapper.unmount()
    expect(selection.value['requestBody.0.oneOf']).toBe(0)

    const payload = operationToHar({
      operation,
      method: 'post',
      path: 'event',
      openapiVersion: document.openapi,
      requestBodyCompositionSelection: selection.value,
    }).postData?.text
    expect(payload).toBe('null')

    const renderer = await createOpenApiMarkdownRenderer(api)
    const markdown = await renderer.render({
      webhook: { name: 'event', method: 'post' },
      schemaReferences: { mode: 'linked', examples: 'generated' },
    })
    expect(markdown).toContain('```json\nnull\n```')
  })

  it('prints every generated Galaxy example line that the HTML shows', async () => {
    // The HTML renders from the workspace store, so read its examples from the same document.
    const store = createWorkspaceStore()
    await store.addDocument({ name: 'galaxy', document: structuredClone(galaxy) })
    const document = store.workspace.documents.galaxy as OpenApiDocument
    const renderer = await createOpenApiMarkdownRenderer(galaxy)
    const schemaReferences = { mode: 'linked', examples: 'generated' } as const
    const openapiVersion = document['x-original-oas-version'] ?? document.openapi
    const pages: { name: string; markdown: Promise<string>; example: string }[] = []

    for (const [path, pathItem] of Object.entries(document.paths ?? {})) {
      forEachPathItemOperation(getResolvedRef(pathItem), (method, reference) => {
        const operation = getResolvedRef(reference)
        const example = operation && getDefaultResponseExample(operation, openapiVersion, document.jsonSchemaDialect)
        if (example) {
          pages.push({
            name: `${method} ${path}`,
            markdown: renderer.render({ operation: { path, method }, schemaReferences }),
            example: serverRenderedRows(example),
          })
        }
      })
    }
    for (const [name, pathItem] of Object.entries(document.webhooks ?? {})) {
      forEachPathItemOperation(getResolvedRef(pathItem), (method, reference) => {
        const operation = getResolvedRef(reference)
        const payload =
          operation &&
          operationToHar({
            operation,
            method,
            path: name,
            openapiVersion,
            jsonSchemaDialect: document.jsonSchemaDialect,
            defaultDisabledParameters: true,
          }).postData?.text
        if (payload) {
          pages.push({
            name: `webhook ${method} ${name}`,
            markdown: renderer.render({ webhook: { name, method }, schemaReferences }),
            // ScalarCodeBlock re-indents a payload that parses as JSON before it renders it.
            example: prettyPrintJson(payload),
          })
        }
      })
    }

    expect(pages.length).toBeGreaterThan(5)
    const missing: string[] = []
    for (const { name, markdown, example } of pages) {
      const text = normalize(await markdown)
      for (const line of checkedLines(example)) {
        if (!text.includes(normalize(line))) {
          missing.push(`${name}: ${line.trim()}`)
        }
      }
    }
    expect(missing).toStrictEqual([])
  })
})
