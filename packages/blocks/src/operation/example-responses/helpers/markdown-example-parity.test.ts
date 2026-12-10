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
import { createSSRApp, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { operationToHar } from '../../../code-example/helpers/operation-to-har/operation-to-har'
import { REQUEST_BODY_COMPOSITION_INDEX_SYMBOL } from '../../../schema/request-body-composition-index'
import RequestBody from '../../components/RequestBody.vue'
import ExampleResponse from '../ExampleResponse.vue'
import { getExampleContent } from './get-example-content'
import { getResponseVariants } from './get-response-variants'
import { getExampleResponseStatusCodes } from './has-response-content'

/** Compare lines the way afdocs' markdown-content-parity check does. */
const normalize = (value: string): string => value.toLowerCase().replace(/[`<>]/g, '').replace(/\s+/g, ' ').trim()

/** The lines afdocs checks: unique, 20 characters or longer. */
const checkedLines = (value: string): string[] => [
  ...new Set(value.split('\n').filter((line) => line.trim().length >= 20)),
]

/** Read the response card's code rows before the reference hydrates. */
const serverRenderedRows = async (content: string, contentType?: string): Promise<string> => {
  const html = await renderToString(
    createSSRApp(ExampleResponse, { response: undefined, example: undefined, content, contentType }),
  )
  const template = document.createElement('template')
  template.innerHTML = html
  const rows = [...template.content.querySelectorAll('[data-code-line]')]
  if (rows.length) {
    return rows.map((row) => row.textContent).join('\n')
  }
  return template.content.querySelector('pre')?.textContent ?? ''
}

/** The example the response card opens on, as ExampleResponses picks it. */
const getDefaultResponseExample = (
  operation: OperationObject,
  openapiVersion: string,
  jsonSchemaDialect?: string,
): Promise<string> | undefined => {
  const status = getExampleResponseStatusCodes(operation.responses)[0]
  const response: ResponseObject | undefined = status ? getResolvedRef(operation.responses?.[status]) : undefined
  const contentType = Object.keys(response?.content ?? {})[0]
  const media = contentType ? response?.content?.[contentType] : undefined
  // Authored examples are not generated and Markdown has always printed them.
  if (!media || media.example !== undefined || Object.keys(media.examples ?? {}).length) {
    return undefined
  }
  const variants = getResponseVariants(media)
  const content = getExampleContent(media, undefined, {
    contentType,
    openapiVersion,
    jsonSchemaDialect,
    compositionSelection: variants ? { [variants.composition]: Number(variants.defaultKey) } : undefined,
  })
  return content === undefined ? undefined : serverRenderedRows(content, contentType)
}

/**
 * Linked-mode Markdown with `examples: 'generated'` must contain every line of the examples the
 * HTML reference generates, so the two stay in sync when either generator's options change.
 */
describe('markdown-example-parity', () => {
  const choice = {
    oneOf: [{ type: 'null' }, { type: 'object', properties: { id: { type: 'integer' } } }, { type: 'string' }],
  }
  const inline = { allOf: [{ description: 'Event payload' }, choice] }
  const field = (data: object) => ({ type: 'object', properties: { data } })
  const wideProperties = Object.fromEntries(
    Array.from({ length: 12 }, (_, index) => [`field${index}`, { type: 'integer' }]),
  )
  const wideValues = Object.fromEntries(Object.keys(wideProperties).map((name) => [name, 1]))
  it.each([
    { location: 'root', schema: inline, key: 'requestBody.0.oneOf', expected: null },
    {
      location: 'inline field',
      schema: field(inline),
      key: 'requestBody.data.0.oneOf',
      expected: { data: null },
    },
    {
      location: 'collapsed field',
      schema: field({ allOf: [{ type: 'object', properties: { common: { type: 'integer' } } }, choice] }),
      key: undefined,
      expected: { data: { common: 1, id: 1 } },
    },
    {
      location: 'merged scalar and object keywords',
      schema: field({
        allOf: [
          { type: ['null', 'string'] },
          { additionalProperties: false },
          { oneOf: [{ type: 'null' }, { type: 'string', const: 'named branch' }, { type: 'integer' }] },
        ],
      }),
      key: 'requestBody.data.0.oneOf',
      expected: { data: {} },
    },
    {
      location: 'field behind the request body disclosure',
      schema: { type: 'object', properties: { ...wideProperties, zzChoice: choice } },
      key: undefined,
      expected: { ...wideValues, zzChoice: { id: 1 } },
    },
    {
      location: 'field ordered before the request body disclosure',
      schema: { type: 'object', properties: { ...wideProperties, zzChoice: { ...choice, 'x-order': 1 } } },
      key: 'requestBody.zzChoice.oneOf',
      expected: { ...wideValues, zzChoice: null },
    },
  ])('uses the HTML request body selection for the $location', async ({ schema, key, expected }) => {
    const api = {
      openapi: '3.2.0',
      info: { title: 'Events', version: '1' },
      webhooks: {
        event: {
          post: {
            requestBody: { content: { 'application/json': { schema } } },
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
    const requestBody = getResolvedRef(operation.requestBody)
    assert(requestBody)

    const selection = ref<Record<string, number>>({})
    const wrapper = mount(RequestBody, {
      props: {
        requestBody,
        document,
        eventBus: null,
        options: {
          orderRequiredPropertiesFirst: true,
          orderSchemaPropertiesBy: 'alpha',
          hideModels: false,
          expandAllSchemaProperties: false,
          schemaKeyboardNav: false,
        },
      },
      global: { provide: { [REQUEST_BODY_COMPOSITION_INDEX_SYMBOL as symbol]: selection } },
    })
    wrapper.unmount()
    if (key) {
      expect(selection.value[key]).toBe(0)
    } else {
      expect(selection.value).toStrictEqual({})
    }

    const payload = operationToHar({
      operation,
      method: 'post',
      path: 'event',
      openapiVersion: document.openapi,
      requestBodyCompositionSelection: selection.value,
    }).postData?.text
    assert(payload !== undefined)
    expect(JSON.parse(payload)).toStrictEqual(expected)

    const renderer = await createOpenApiMarkdownRenderer(api)
    const markdown = await renderer.render({
      webhook: { name: 'event', method: 'post' },
      schemaReferences: { mode: 'linked', examples: 'generated' },
    })
    expect(markdown).toContain(['```json', prettyPrintJson(payload), '```'].join('\n'))
  })

  it('prints the actual server-rendered rows of a long response example', async () => {
    const properties = Object.fromEntries(
      Array.from({ length: 140 }, (_, index) => [`responseField${index}`, { type: 'integer' }]),
    )
    const schema = { type: 'object', properties }
    const api = {
      openapi: '3.2.0',
      info: { title: 'Wide response', version: '1' },
      paths: {
        '/wide': {
          get: {
            responses: {
              '200': { description: 'OK', content: { 'application/json': { schema } } },
            },
          },
        },
      },
    }
    const store = createWorkspaceStore()
    await store.addDocument({ name: 'wide', document: api })
    const document = store.workspace.documents.wide as OpenApiDocument
    const operation = getResolvedRef(getResolvedRef(document.paths?.['/wide'])?.get)
    assert(operation)
    const server = await getDefaultResponseExample(operation, document.openapi)
    assert(server)
    expect(server.split('\n').length).toBeLessThan(Object.keys(properties).length)

    const renderer = await createOpenApiMarkdownRenderer(api)
    const markdown = await renderer.render({
      operation: { path: '/wide', method: 'get' },
      schemaReferences: { mode: 'linked', examples: 'generated' },
    })
    expect(markdown).toContain(['```json', server, '```'].join('\n'))
  })

  it('prints every generated Galaxy example line that the HTML shows', async () => {
    // The HTML renders from the workspace store, so read its examples from the same document.
    const store = createWorkspaceStore()
    await store.addDocument({ name: 'galaxy', document: structuredClone(galaxy) })
    const document = store.workspace.documents.galaxy as OpenApiDocument
    const renderer = await createOpenApiMarkdownRenderer(galaxy)
    const schemaReferences = { mode: 'linked', examples: 'generated' } as const
    const openapiVersion = document['x-original-oas-version'] ?? document.openapi
    const pages: { name: string; markdown: Promise<string>; example: string | Promise<string> }[] = []

    for (const [path, pathItem] of Object.entries(document.paths ?? {})) {
      forEachPathItemOperation(getResolvedRef(pathItem), (method, reference) => {
        const operation = getResolvedRef(reference)
        const example = operation && getDefaultResponseExample(operation, openapiVersion, document.jsonSchemaDialect)
        if (example) {
          pages.push({
            name: `${method} ${path}`,
            markdown: renderer.render({ operation: { path, method }, schemaReferences }),
            example,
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
      for (const line of checkedLines(await example)) {
        if (!text.includes(normalize(line))) {
          missing.push(`${name}: ${line.trim()}`)
        }
      }
    }
    expect(missing).toStrictEqual([])
  })
})
