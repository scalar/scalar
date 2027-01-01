import { isHttpMethod } from '@scalar/helpers/http/is-http-method'
import { isObject } from '@scalar/helpers/object/is-object'
import { getPathItemOperation, getResolvedPathItem } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef, mergeSiblingReferences } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type {
  OpenApiDocument,
  OperationObject,
  ParameterObject,
  PathItemObject,
  RequestBodyObject,
  ResponseObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { Heading, ListItem, PhrasingContent, RootContent } from 'mdast'

import { anchor, type createDocumentAnchors } from './document-anchors'
import type { DocumentExamples } from './document-examples'
import {
  describe,
  field,
  heading,
  inlineCode,
  item,
  link,
  list,
  paragraph,
  strong,
  text,
  withBadges,
} from './markdown-nodes'
import type { DescriptionParser } from './parse-description'
import { prepareCodeSamples, renderGeneratedSample } from './render-code-samples'
import { renderExamples } from './render-examples'
import { renderExternalDocs } from './render-external-docs'
import {
  formatFieldFlags,
  renderEncoding,
  renderHeaders,
  renderMediaSchemas,
  renderResponseLinks,
  resolveMediaType,
} from './render-operation-details'
import type { SchemaRenderer } from './render-schema'
import { renderSdkInstallation } from './render-sdk-installation'
import { renderSecurity } from './render-security'
import { type CodeSampleOptions, type DocumentLookup, visibleParameters } from './select-document'

/** Dependencies shared by all sections of one prepared renderer. */
type RenderContext = {
  tagLabels: ReadonlyMap<string, string>
  callbackRequests: DocumentLookup['callbackRequests']
  description: DescriptionParser
  schemas: SchemaRenderer
  examples?: DocumentExamples
  documentContext?: DocumentContext
  /** The heading level of the operation title: 1 on its own page, 3 inside a document. */
  level?: number
  /** The source keeps server and security inheritance intact when rendering a selected page. */
  sourceDocument: OpenApiDocument
  /** Generate a request example when the operation has no authored code samples. */
  codeSamples?: CodeSampleOptions['codeSamples']
  /** In linked mode, generate response and webhook payload examples up to this many characters. */
  maxGeneratedLength?: number
}

/** Destinations for defaults that a whole document explains once. */
export type DocumentContext = {
  anchors: ReturnType<typeof createDocumentAnchors>
  servers?: string
  authentication?: string
  pathServers: WeakMap<object, string>
}

/** Parameter locations in reading order, with the section title for each. */
const parameterLocations: [string, string][] = [
  ['path', 'Path parameters'],
  ['query', 'Query parameters'],
  ['querystring', 'Query string'],
  ['header', 'Header parameters'],
  ['cookie', 'Cookie parameters'],
]

/** A short label for one media type, instead of a heading per content type. */
const contentType = (mediaType: string): RootContent =>
  paragraph(strong(text('Content type:')), text(' '), inlineCode(mediaType))

/**
 * Responses that only differ in status and description, such as a list of error statuses that all
 * return the same error schema, share one key. Anything else a response declares keeps it separate.
 */
const getResponseKey = (
  response: ResponseObject,
  ids: Map<object, number>,
  openapiVersion: string,
): string | undefined => {
  if (Object.keys(response.headers ?? {}).length || Object.keys(response.links ?? {}).length) {
    return undefined
  }
  const content = Object.entries(response.content ?? {})
  if (!content.length) {
    return undefined
  }
  const parts: unknown[] = []
  for (const [mediaType, reference] of content) {
    const media = resolveMediaType(reference, openapiVersion)
    const schema = getResolvedRef(media.schema)
    if (
      !isObject(schema) ||
      media.itemSchema !== undefined ||
      media.example !== undefined ||
      media.examples ||
      media.encoding
    ) {
      return undefined
    }
    if (!ids.has(schema)) {
      ids.set(schema, ids.size)
    }
    // Reference siblings change the schema, so only a plain reference shares its target's identity.
    const siblings = isObject(media.schema) ? Object.keys(media.schema).filter((key) => !key.startsWith('$')) : []
    if (siblings.length) {
      return undefined
    }
    parts.push(mediaType, ids.get(schema))
  }
  return JSON.stringify(parts)
}

/** Format standard HTTP methods while preserving custom method names. */
export const formatOperationMethod = (method: string): string =>
  method === method.toLowerCase() && isHttpMethod(method) ? method.toUpperCase() : method

/** Render effective operation context without mutating the prepared document. */
export const renderOperation = async (
  document: OpenApiDocument,
  path: string,
  method: string,
  pathItem: PathItemObject,
  operation: OperationObject,
  webhook: boolean,
  {
    description,
    schemas,
    examples,
    documentContext,
    level = 3,
    sourceDocument,
    codeSamples,
    maxGeneratedLength,
    callbackRequests,
    tagLabels,
  }: RenderContext,
): Promise<RootContent[]> => {
  const h = (offset: number): Heading['depth'] => Math.min(6, level + offset) as Heading['depth']
  const displayMethod = formatOperationMethod(method)
  const openapiVersion = document['x-original-oas-version'] ?? document.openapi
  // `deprecated` wins over the stability extension, like it does in the API reference.
  const stability =
    operation.deprecated && operation['x-scalar-stability'] ? 'deprecated' : operation['x-scalar-stability']
  const deprecatedLabel = operation.deprecated ? ' ⚠️ Deprecated' : ''
  const title = (operation.summary || `${displayMethod} ${path}`) + (stability ? ` (${stability})` : deprecatedLabel)
  const metadata = [field('Method', inlineCode(displayMethod)), field(webhook ? 'Webhook' : 'Path', inlineCode(path))]
  if (operation.operationId) {
    metadata.push(field('Operation ID', inlineCode(operation.operationId)))
  }
  if (operation.tags) {
    metadata.push(field('Tags', text(operation.tags.map((name) => tagLabels.get(name) ?? name).join(', '))))
  }
  if (stability) {
    metadata.push(field('Stability', text(stability)))
  }
  const nodes: RootContent[] = [
    heading(h(0), ...withBadges(text(title), operation)),
    list(metadata),
    ...(await description(operation.description)),
    ...renderExternalDocs(document, operation.externalDocs),
  ]
  const servers = operation.servers ?? pathItem.servers ?? document.servers
  let inheritedServers: string | undefined
  let serverAnchor: string | undefined
  if (documentContext && operation.servers === undefined) {
    if (pathItem.servers === undefined) {
      inheritedServers = documentContext.servers
    } else {
      inheritedServers = documentContext.pathServers.get(pathItem)
      if (inheritedServers === undefined) {
        serverAnchor = documentContext.anchors.get(
          'context',
          JSON.stringify([webhook ? 'webhook' : 'path', path]),
          `servers-${webhook ? 'webhook-' : ''}${path}`,
        )
        documentContext.pathServers.set(pathItem, serverAnchor)
      }
    }
  }
  if (inheritedServers) {
    nodes.push(paragraph(strong(text('Servers:')), text(' '), link(`#${inheritedServers}`, 'Inherited servers')))
  } else if (servers !== undefined) {
    if (serverAnchor) {
      nodes.push(anchor(serverAnchor))
    }
    nodes.push(heading(h(1), text('Effective servers')))
    const serverItems: ListItem[] = []
    // An explicit empty server array overrides inherited servers with the OAS default `/`.
    const effectiveServers: NonNullable<OperationObject['servers']> = servers?.length ? servers : [{ url: '/' }]
    for (const server of effectiveServers) {
      const blocks: ListItem['children'] = [
        paragraph(inlineCode(server.url)),
        ...((await description(server.description)) as ListItem['children']),
      ]
      const variables = Object.entries(server.variables ?? {})
      if (variables.length) {
        blocks.push(
          list(
            await Promise.all(
              variables.map(async ([name, variable]) =>
                item(
                  paragraph(
                    text(`${name}: `),
                    inlineCode(variable.default),
                    ...(variable.enum?.length
                      ? [text(', possible values: '), inlineCode(variable.enum.join(', '))]
                      : []),
                  ),
                  ...((await description(variable.description)) as ListItem['children']),
                ),
              ),
            ),
          ),
        )
      }
      serverItems.push(item(...blocks))
    }
    nodes.push(list(serverItems))
  }
  if (documentContext?.authentication && operation.security === undefined) {
    nodes.push(
      paragraph(
        strong(text('Authentication:')),
        text(' '),
        link(`#${documentContext.authentication}`, 'Global authentication'),
      ),
    )
  } else {
    nodes.push(
      ...(await renderSecurity(
        operation.security ?? document.security,
        document.components?.securitySchemes,
        description,
        h(1),
        openapiVersion,
      )),
    )
  }
  const parameters = visibleParameters(pathItem.parameters, operation.parameters).map((reference) =>
    getResolvedRef(reference, mergeSiblingReferences),
  )
  const locations = [
    ...parameterLocations,
    ...[...new Set(parameters.map((parameter) => parameter.in))]
      .filter((location) => !parameterLocations.some(([known]) => known === location))
      .map((location): [string, string] => [location, `Parameters in ${location}`]),
  ]
  for (const [location, sectionTitle] of locations) {
    const entries: ListItem[] = []
    for (const parameter of parameters) {
      if (parameter.in !== location) {
        continue
      }
      entries.push(await renderParameter(parameter, { description, schemas, examples, openapiVersion, document }))
    }
    if (entries.length) {
      nodes.push(heading(h(1), text(sectionTitle)), list(entries))
    }
  }
  // Tag and operation selectors keep authored samples and copy inherited parameters onto the operation.
  // Only generated requests need the original document to find which server was selected.
  const sdkLanguages = level === 1 ? new Set<string>() : undefined
  const samples = webhook ? undefined : prepareCodeSamples(operation, pathItem, openapiVersion, h(1), sdkLanguages)
  const bodyStart = nodes.length
  const body: RequestBodyObject | undefined = getResolvedRef(operation.requestBody, mergeSiblingReferences)
  if (body) {
    nodes.push(heading(h(1), text('Request body')), ...(await description(body.description)))
    if (typeof body.required === 'boolean') {
      nodes.push(paragraph(strong(text('Required:')), text(' '), inlineCode(body.required)))
    }
    for (const [mediaType, reference] of Object.entries(body.content ?? {})) {
      const content = resolveMediaType(reference, openapiVersion)
      nodes.push(contentType(mediaType), ...renderMediaSchemas(content, schemas, mediaType))
      nodes.push(
        ...(await renderExamples(content, description, mediaType, 'write', openapiVersion, document.openapi, {
          linked: schemas.linked,
          // The API reference shows an operation's generated body inside its request sample, which
          // `codeSamples` prints. A webhook has no sample, so its payload is the example.
          maxGeneratedLength: webhook ? maxGeneratedLength : undefined,
          examples,
          linkedSamples: samples?.linked,
        })),
      )
      nodes.push(
        ...(await renderEncoding(content, mediaType, description, schemas, openapiVersion, document.openapi, examples)),
      )
    }
  }
  if (samples) {
    // When a body example has a sample, installation belongs before the whole request body section.
    const installationIndex = sdkLanguages?.size ? bodyStart : nodes.length
    nodes.push(...samples.standalone())
    if (sdkLanguages?.size) {
      nodes.splice(
        installationIndex,
        0,
        ...(await renderSdkInstallation(sourceDocument.info, description, sdkLanguages)),
      )
    }
  } else if (!webhook && codeSamples) {
    const sourcePath = sourceDocument.paths?.[path]
    const samplePath = sourceDocument === document ? pathItem : getResolvedPathItem(sourcePath)
    const sampleOperation =
      sourceDocument === document
        ? operation
        : getResolvedRef(getPathItemOperation(sourcePath, method), mergeSiblingReferences)
    if (samplePath && sampleOperation) {
      nodes.push(...renderGeneratedSample(sourceDocument, path, method, samplePath, sampleOperation, h(1), codeSamples))
    }
  }
  const responses = Object.entries(operation.responses ?? {}).flatMap(([status, reference]) => {
    const response: ResponseObject | undefined = getResolvedRef(reference, mergeSiblingReferences)
    return response ? [{ status, response }] : []
  })
  // Group responses that share everything but their status, in the order they first appear.
  const ids = new Map<object, number>()
  const groups = new Map<string, { status: string; response: ResponseObject }[]>()
  for (const entry of responses) {
    const key = getResponseKey(entry.response, ids, openapiVersion) ?? `status:${entry.status}`
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }
  if (responses.length) {
    nodes.push(heading(h(1), text('Responses')))
  }
  for (const group of groups.values()) {
    const { response } = group[0]!
    if (group.length > 1) {
      nodes.push(
        heading(h(2), text(group.map(({ status }) => status).join(', '))),
        list(
          group.map(({ status, response }) =>
            item(paragraph(inlineCode(status), ...(response.description ? [text(` ${response.description}`)] : []))),
          ),
        ),
      )
    } else {
      const { status } = group[0]!
      nodes.push(heading(h(2), text(`${status}${response.description ? ` ${response.description}` : ''}`)))
    }
    nodes.push(
      ...(await renderHeaders(response.headers, description, schemas, openapiVersion, document.openapi, examples)),
      ...(await renderResponseLinks(response.links, description)),
    )
    for (const [mediaType, reference] of Object.entries(response.content ?? {})) {
      const content = resolveMediaType(reference, openapiVersion)
      nodes.push(contentType(mediaType), ...renderMediaSchemas(content, schemas))
      nodes.push(
        ...(await renderExamples(content, description, mediaType, 'read', openapiVersion, document.openapi, {
          linked: schemas.linked,
          maxGeneratedLength,
          examples,
        })),
      )
    }
  }
  nodes.push(...(await renderCallbacks(operation.callbacks, description, h, callbackRequests)))
  return nodes
}

/** Out-of-band requests the API sends back: each callback by name, with its method, expression and summary. */
const renderCallbacks = async (
  callbacks: OperationObject['callbacks'],
  description: DescriptionParser,
  h: (offset: number) => Heading['depth'],
  callbackRequests: DocumentLookup['callbackRequests'],
): Promise<RootContent[]> => {
  const nodes: RootContent[] = []
  for (const [name, reference] of Object.entries(callbacks ?? {})) {
    const requests = callbackRequests(reference)
    if (!requests.length) {
      continue
    }
    if (!nodes.length) {
      nodes.push(heading(h(1), text('Callbacks')))
    }
    const items: ListItem[] = []
    for (const { method, expression, operation } of requests) {
      const line: PhrasingContent[] = [inlineCode(formatOperationMethod(method)), text(' '), inlineCode(expression)]
      if (operation.summary) {
        line.push(text(`: ${operation.summary}`))
      }
      items.push(item(paragraph(...line), ...((await description(operation.description)) as ListItem['children'])))
    }
    nodes.push(heading(h(2), text(name)), list(items))
  }
  return nodes
}

/** One parameter as a list item: its name and type on one line, then its description and details. */
const renderParameter = async (
  parameter: ParameterObject,
  {
    description,
    schemas,
    examples,
    openapiVersion,
    document,
  }: {
    description: DescriptionParser
    schemas: SchemaRenderer
    examples?: DocumentExamples
    openapiVersion: string
    document: OpenApiDocument
  },
): Promise<ListItem> => {
  const flags = formatFieldFlags(parameter)
  const schema = 'schema' in parameter ? parameter.schema : undefined
  const contents = Object.entries('content' in parameter ? (parameter.content ?? {}) : {}).map(
    ([mediaType, reference]) => [mediaType, resolveMediaType(reference, openapiVersion)] as const,
  )
  // A parameter defines either a schema or a single media type.
  const media = contents[0]?.[1]
  const badgeSchema = schema ?? media?.schema ?? media?.itemSchema
  const title = withBadges(
    strong(inlineCode(parameter.name), ...(flags ? [text(flags)] : [])),
    badgeSchema === undefined ? undefined : schemas.view(badgeSchema),
  )
  const schemaSummary = schema === undefined ? undefined : schemas.summarize(schema)
  const summary = schemaSummary?.line ?? []
  const add = (label: string, value: unknown): void => {
    if (value !== undefined) {
      summary.push(text(`${summary.length ? ', ' : ''}${label}: `), inlineCode(value))
    }
  }
  if ('style' in parameter) {
    add('style', parameter.style)
  }
  if ('explode' in parameter && typeof parameter.explode === 'boolean') {
    add('explode', parameter.explode)
  }
  if (parameter.allowEmptyValue) {
    add('allowEmptyValue', true)
  }
  if ('allowReserved' in parameter && parameter.allowReserved) {
    add('allowReserved', true)
  }
  if (summary.length) {
    title.push(text(': '), ...summary)
  }
  const blocks: ListItem['children'] = [
    paragraph(...title),
    ...((await description(parameter.description)) as ListItem['children']),
  ]
  if (schema !== undefined) {
    // The schema's own description usually repeats the parameter's, so print it only when it differs.
    const schemaDescription = schemas.view(schema).description
    if (schemaDescription?.trim() !== parameter.description?.trim()) {
      blocks.push(...describe(schemaDescription))
    }
    if (schemaSummary?.enumList) {
      blocks.push(schemaSummary.enumList)
    }
    blocks.push(
      ...(schemas.render(schema, 0, [], {
        hideDetails: true,
        enumOverride: schemaSummary?.enumList ? false : undefined,
      }) as ListItem['children']),
    )
  }
  if ('example' in parameter || 'examples' in parameter) {
    blocks.push(
      ...((await renderExamples(
        { example: parameter.example, examples: parameter.examples },
        description,
        'application/json',
        'write',
        openapiVersion,
        document.openapi,
        { examples },
      )) as ListItem['children']),
    )
  }
  for (const [mediaType, content] of contents) {
    blocks.push(contentType(mediaType) as ListItem['children'][number])
    blocks.push(...(renderMediaSchemas(content, schemas) as ListItem['children']))
    blocks.push(
      ...((await renderExamples(content, description, mediaType, 'write', openapiVersion, document.openapi, {
        linked: schemas.linked,
        examples,
      })) as ListItem['children']),
    )
  }
  return item(...blocks)
}
