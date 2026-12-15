import { isResponseKey } from '@scalar/blocks/operation/reference'
import { isVersionLessThan } from '@scalar/helpers/general/compare-versions'
import { DEFAULT_MODELS_SECTION_LABEL, type ModelsSectionLabel } from '@scalar/types/api-reference'
import type { AsyncApiDocument } from '@scalar/types/asyncapi/3.1'
import { getPathItemOperation, getResolvedPathItem } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { combineParams } from '@scalar/workspace-store/request-example'
import type { TraversedEntry } from '@scalar/workspace-store/schemas/navigation'
import { isAsyncApiDocument, isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import type {
  MediaTypeObject,
  OpenApiDocument,
  OperationObject,
  ResponsesObject,
  SchemaObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import type { FuseData } from '@/features/Search/types'
import { getAsyncApiModelSchema } from '@/helpers/get-async-api-model-schema'
import { isIntroductionEntry } from '@/helpers/is-introduction-entry'
import { createSearchFieldExtractor, extractParameterDescriptions, extractParameterNames } from '@/helpers/openapi'

import { createAsyncApiSearchEntry } from './create-async-api-search-entry'

/** Documents the search index can ingest. */
type SearchableDocument = OpenApiDocument | AsyncApiDocument

/**
 * Resolves a schema from `components.schemas` for either document type.
 *
 * OpenAPI and AsyncAPI keep reusable schemas in the same place, so model search entries can read
 * property names and descriptions from both. AsyncAPI entries need extra handling (ref siblings,
 * multi-format wrappers, boolean schemas), which lives in {@link getAsyncApiModelSchema}.
 */
function getModelSchema(document: SearchableDocument | undefined, name: string): SchemaObject | undefined {
  if (isOpenApiDocument(document)) {
    return getResolvedRef(document.components?.schemas?.[name])
  }

  if (isAsyncApiDocument(document)) {
    return getAsyncApiModelSchema(document, name)
  }

  return undefined
}

function responseExampleValueToString(value: unknown): string {
  if (typeof value === 'string') {
    return value
  }

  try {
    return JSON.stringify(value) ?? ''
  } catch (_error) {
    return ''
  }
}

function mediaTypeExamplesToStrings(mediaType: MediaTypeObject, supportsOpenApi32Examples: boolean): string[] {
  const examplesFromNamedMap = Object.values(mediaType.examples ?? {})
    .flatMap((example) => {
      const resolvedExample = getResolvedRef(example)

      if (!resolvedExample) {
        return []
      }

      const legacyValue = responseExampleValueToString(resolvedExample.value)
      if (!supportsOpenApi32Examples) {
        return legacyValue
      }

      // An example can provide both its data and wire forms. Count identical text once in search ranking.
      return [
        ...new Set([
          legacyValue,
          responseExampleValueToString(resolvedExample.dataValue),
          responseExampleValueToString(resolvedExample.serializedValue),
        ]),
      ]
    })
    .filter((value) => value.length > 0)

  const mediaTypeExample =
    'example' in mediaType && mediaType.example !== undefined ? responseExampleValueToString(mediaType.example) : ''

  return mediaTypeExample ? [mediaTypeExample, ...examplesFromNamedMap] : examplesFromNamedMap
}

/** Collects distinct response descriptions, including responses with no payload. */
const extractResponseDescriptions = (responses: ResponsesObject | undefined): string[] => {
  const descriptions = new Set<string>()
  for (const [key, response] of Object.entries(responses ?? {})) {
    if (!isResponseKey(key)) {
      continue
    }

    const description = getResolvedRef(response)?.description
    if (typeof description === 'string' && description.trim()) {
      descriptions.add(description)
    }
  }
  return [...descriptions]
}

function extractResponseExamples(responses: ResponsesObject | undefined, supportsOpenApi32Examples: boolean): string[] {
  if (!responses) {
    return []
  }

  return Object.values(responses)
    .flatMap((response) => {
      const resolvedResponse = getResolvedRef(response)
      if (!resolvedResponse?.content) {
        return []
      }

      return Object.values(resolvedResponse.content).flatMap((mediaType) => {
        const resolvedMediaType = getResolvedRef(mediaType)
        if (!resolvedMediaType) {
          return []
        }

        return mediaTypeExamplesToStrings(resolvedMediaType, supportsOpenApi32Examples)
      })
    })
    .filter((value) => value.length > 0)
}

/** Settings for a single search index build. */
export type CreateSearchIndexOptions = {
  labels?: SearchIndexLabels
  modelsSectionLabel?: ModelsSectionLabel
}

type SearchIndexLabels = {
  heading: string
  tagGroup: string
  webhook: string
  webhooks: string
  introduction: string
}

const DEFAULT_SEARCH_INDEX_LABELS = {
  heading: 'Heading',
  tagGroup: 'Tag Group',
  webhook: 'Webhook',
  webhooks: 'Webhooks',
  introduction: 'Introduction',
} satisfies SearchIndexLabels

/**
 * Walk the navigation in display order. A caller can advance through one slice at a time.
 */
export function createSearchIndexBuild(
  document: SearchableDocument | undefined,
  options?: CreateSearchIndexOptions,
): { index: FuseData[]; advance: (budgetMs?: number) => boolean } {
  const index: FuseData[] = []
  const openApiDocument = isOpenApiDocument(document) ? document : undefined
  const openApiVersion = openApiDocument?.openapi
  const extractFields = createSearchFieldExtractor(/^3\.[12]\./.test(openApiVersion ?? ''))
  const supportsOpenApi32Examples = openApiVersion !== undefined && !isVersionLessThan(openApiVersion, '3.2.0')
  const modelsSectionTitle = options?.modelsSectionLabel ?? DEFAULT_MODELS_SECTION_LABEL
  const labels = options?.labels ?? DEFAULT_SEARCH_INDEX_LABELS
  const tagTitles = new Map(
    openApiDocument?.tags?.map((tag) => [tag.name, tag['x-displayName'] ?? tag.summary ?? tag.name]),
  )

  const asyncApiEntries = new Set<string>()

  function* processEntries(entriesToProcess: TraversedEntry[]): Generator<void> {
    for (const entry of entriesToProcess) {
      if (entry === undefined) {
        continue
      }
      if (isAsyncApiDocument(document) && entry.type.startsWith('asyncapi-')) {
        // Messages can appear under multiple operations. Keep their first rendered anchor, and
        // collapse repeated tag appearances without merging distinct channels sharing a message.
        let key = entry.id
        if (entry.type === 'asyncapi-message') {
          key = JSON.stringify([entry.type, entry.channelName, entry.messageName])
        } else if (entry.type === 'asyncapi-channel') {
          key = JSON.stringify([entry.type, entry.channelName])
        } else if (entry.type === 'asyncapi-operation') {
          key = JSON.stringify([entry.type, entry.operationName])
        }
        if (!asyncApiEntries.has(key)) {
          const result = createAsyncApiSearchEntry(document, entry)
          if (result) {
            index.push(result)
            asyncApiEntries.add(key)
          }
        }
      } else {
        addEntryToIndex(
          entry,
          index,
          document,
          modelsSectionTitle,
          labels,
          extractFields,
          tagTitles,
          supportsOpenApi32Examples,
        )
      }

      yield
      if ('children' in entry && entry.children) {
        yield* processEntries(entry.children)
      }
    }
  }

  const entries = processEntries(document?.['x-scalar-navigation']?.children ?? [])
  return {
    index,
    advance: (budgetMs = Number.POSITIVE_INFINITY) => {
      const now = budgetMs === Number.POSITIVE_INFINITY ? undefined : performance.now.bind(performance)
      const deadline = now ? now() + budgetMs : Number.POSITIVE_INFINITY
      // Make progress even if the first entry takes longer than the slice.
      let next = entries.next()
      while (!next.done && (!now || now() < deadline)) {
        next = entries.next()
      }
      return next.done === true
    },
  }
}

/** Creates an entire search index synchronously. */
export function createSearchIndex(
  document: SearchableDocument | undefined,
  options?: CreateSearchIndexOptions,
): FuseData[] {
  const build = createSearchIndexBuild(document, options)
  build.advance()
  return build.index
}

/**
 * Adds a single entry to the search index, handling all entry types recursively.
 *
 * AsyncAPI channels, operations, and messages are handled by the traversal above.
 */
function addEntryToIndex(
  entry: TraversedEntry,
  index: FuseData[],
  document: SearchableDocument | undefined,
  modelsSectionTitle: string,
  labels: SearchIndexLabels,
  extractFields: ReturnType<typeof createSearchFieldExtractor>,
  tagTitles: ReadonlyMap<string, string>,
  supportsOpenApi32Examples: boolean,
): void {
  // OpenAPI-only branches read fields that do not exist on AsyncAPI documents (paths, webhooks,
  // components.schemas). Narrow once here so each branch can dereference safely.
  const openApiDocument = isOpenApiDocument(document) ? document : undefined

  // Operation
  if (entry.type === 'operation') {
    const pathItem = getResolvedPathItem(openApiDocument?.paths?.[entry.path])
    const operation: OperationObject =
      getResolvedRef(getPathItemOperation(openApiDocument?.paths?.[entry.path], entry.method)) ?? {}
    const operationWithPathParams = {
      ...operation,
      parameters: combineParams(pathItem?.parameters, operation.parameters),
    }

    const parameters = extractParameterNames(operationWithPathParams.parameters ?? [])
    const parameterDescriptions = extractParameterDescriptions(operationWithPathParams.parameters ?? [])
    const { names: body, descriptions: bodyDescriptions } = extractFields.operation(operation)
    const responseExamples = extractResponseExamples(operationWithPathParams.responses, supportsOpenApi32Examples)

    index.push({
      type: 'operation',
      title: entry.title,
      id: entry.id,
      description: operationWithPathParams.description || '',
      method: entry.method,
      path: entry.path,
      body,
      bodyDescriptions,
      parameters,
      parameterDescriptions,
      responseDescriptions: extractResponseDescriptions(operation.responses),
      responseExamples,
      operationId: operationWithPathParams.operationId,
      tags: operation.tags?.flatMap((name) => {
        const title = tagTitles.get(name)
        return title && title !== name ? [name, title] : [name]
      }),
      entry,
    })

    return
  }

  // Webhook
  if (entry.type === 'webhook') {
    const webhook = getResolvedRef(getPathItemOperation(openApiDocument?.webhooks?.[entry.name], entry.method)) ?? {}
    const webhookDescription = webhook.description || ''
    const { names, descriptions } = extractFields.operation(webhook)

    index.push({
      id: entry.id,
      type: 'webhook',
      title: entry.title,
      description: 'Webhook',
      method: entry.method,
      body: names.length ? names : '',
      bodyDescriptions: webhookDescription ? [webhookDescription, ...descriptions] : descriptions,
      responseDescriptions: extractResponseDescriptions(webhook.responses),
      operationId: webhook.operationId,
      entry,
    })

    return
  }

  // Model
  if (entry.type === 'model') {
    const schema = getModelSchema(document, entry.name)
    const schemaDescription = schema?.description ?? ''
    const { names: propertyNames, descriptions: propertyDescriptions } = extractFields.schema(
      openApiDocument?.components?.schemas?.[entry.name] ?? schema,
    )

    index.push({
      type: 'model',
      title: entry.title,
      description: modelsSectionTitle,
      id: entry.id,
      body: propertyNames,
      bodyDescriptions: schemaDescription ? [schemaDescription, ...propertyDescriptions] : propertyDescriptions,
      entry,
    })

    return
  }

  // Models heading
  if (entry.type === 'models') {
    index.push({
      id: entry.id,
      type: 'heading',
      title: modelsSectionTitle,
      description: labels.heading,
      body: '',
      entry,
    })

    return
  }

  // Tag
  if (entry.type === 'tag' && entry.isWebhooks === true) {
    index.push({
      id: entry.id,
      type: 'heading',
      title: labels.webhooks,
      description: labels.heading,
      body: '',
      entry,
    })

    return
  }

  // Regular tags, including OpenAPI 3.2 operation-less parent sections (which are `isGroup: true`
  // but real tags), keep their own description.
  if (entry.type === 'tag' && entry.isTagGroup !== true) {
    index.push({
      id: entry.id,
      title: entry.title,
      description: entry.description || '',
      type: 'tag',
      body: '',
      entry,
    })

    return
  }

  // Legacy `x-tagGroups` wrappers are not real tags, so they carry the generic group label.
  if (entry.type === 'tag' && entry.isTagGroup === true) {
    index.push({
      id: entry.id,
      title: entry.title,
      description: labels.tagGroup,
      type: 'tag',
      body: '',
      entry,
    })

    return
  }

  // Headings from info.description
  if (entry.type === 'text') {
    index.push({
      id: entry.id,
      type: 'heading',
      title: isIntroductionEntry(entry) ? labels.introduction : (entry.title ?? ''),
      description: labels.heading,
      body: '',
      entry,
    })

    return
  }
}
