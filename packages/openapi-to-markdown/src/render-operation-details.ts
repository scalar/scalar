import { parseMimeType } from '@scalar/helpers/http/mime-type'
import { isObject } from '@scalar/helpers/object/is-object'
import {
  followReferenceChain,
  getResolvedRef,
  mergeSiblingReferences,
} from '@scalar/workspace-store/helpers/get-resolved-ref'
import type {
  MediaTypeObject,
  ReferenceType,
  ResponseObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { ListItem, RootContent } from 'mdast'

import type { DocumentExamples } from './document-examples'
import { inlineCode, item, list, paragraph, strong, text } from './markdown-nodes'
import type { DescriptionParser } from './parse-description'
import { renderExamples } from './render-examples'
import type { SchemaRenderer } from './render-schema'

/** Follow reusable media types in OpenAPI 3.2, keeping unresolved entries available as content type labels. */
export const resolveMediaType = (media: ReferenceType<MediaTypeObject>, openapiVersion: string): MediaTypeObject => {
  if (!('$ref' in media) || !/^3\.2\./.test(openapiVersion)) {
    return media
  }
  const { value } = followReferenceChain(media)
  return isObject(value) && !('$ref' in value) ? value : {}
}

/** Label the per-item schema separately from the schema for the complete content. */
export const renderMediaSchemas = (media: MediaTypeObject, schemas: SchemaRenderer): RootContent[] => {
  const blocks = media.schema === undefined ? [] : schemas.render(media.schema)
  if (media.itemSchema !== undefined) {
    blocks.push(paragraph(strong(text('Item schema:'))), ...schemas.render(media.itemSchema))
  }
  return blocks
}

/** Render response or multipart headers, whose names come from their containing map. */
export const renderHeaders = async (
  headers: ResponseObject['headers'],
  description: DescriptionParser,
  schemas: SchemaRenderer,
  openapiVersion: string,
  schemaOpenapiVersion = openapiVersion,
  examples?: DocumentExamples,
): Promise<RootContent[]> => {
  const entries: ListItem[] = []
  for (const [name, reference] of Object.entries(headers ?? {})) {
    // OpenAPI reserves Content-Type for the media type map / encoding field.
    if (name.toLowerCase() === 'content-type') {
      continue
    }
    if (!getResolvedRef(reference)) {
      continue
    }
    const header = getResolvedRef(reference, mergeSiblingReferences)
    // Same flags as parameters, so a deprecated header is not presented as current.
    const flags = [header.required ? 'required' : '', header.deprecated ? 'deprecated' : ''].filter(Boolean)
    const blocks: ListItem['children'] = [
      paragraph(strong(inlineCode(name)), text(flags.length ? ` (${flags.join(', ')})` : '')),
      ...((await description(header.description)) as ListItem['children']),
    ]
    if ('schema' in header && header.schema !== undefined) {
      blocks.push(...(schemas.render(header.schema) as ListItem['children']))
    }
    if ('example' in header || 'examples' in header) {
      blocks.push(
        ...((await renderExamples(
          { example: header.example, examples: header.examples },
          description,
          'application/json',
          undefined,
          openapiVersion,
          schemaOpenapiVersion,
          { linked: schemas.linked, examples },
        )) as ListItem['children']),
      )
    }
    for (const [mediaType, reference] of Object.entries('content' in header ? (header.content ?? {}) : {})) {
      const content = resolveMediaType(reference, openapiVersion)
      blocks.push(paragraph(strong(text('Content-Type:')), text(` ${mediaType}`)))
      blocks.push(...(renderMediaSchemas(content, schemas) as ListItem['children']))
      blocks.push(
        ...((await renderExamples(content, description, mediaType, undefined, openapiVersion, schemaOpenapiVersion, {
          linked: schemas.linked,
          examples,
        })) as ListItem['children']),
      )
    }
    entries.push(item(...blocks))
  }
  return entries.length ? [paragraph(strong(text('Headers:'))), list(entries)] : []
}

/** Preserve explicit encoding settings, including false flags and part headers. */
export const renderEncoding = async (
  { encoding, prefixEncoding, itemEncoding }: MediaTypeObject,
  mediaType: string,
  description: DescriptionParser,
  schemas: SchemaRenderer,
  openapiVersion: string,
  schemaOpenapiVersion = openapiVersion,
  examples?: DocumentExamples,
): Promise<RootContent[]> => {
  const { type, essence } = parseMimeType(mediaType)
  const multipart = type === 'multipart'
  if (!multipart && essence !== 'application/x-www-form-urlencoded') {
    return []
  }
  const encodings = Object.entries(encoding ?? {})
  if (multipart && !encoding && /^3\.2\./.test(openapiVersion)) {
    prefixEncoding?.forEach((entry, index) => encodings.push([`Part ${index + 1}`, entry]))
    if (itemEncoding) {
      encodings.push([encodings.length ? 'Remaining parts' : 'Each part', itemEncoding])
    }
  }
  const entries: ListItem[] = []
  for (const [name, entry] of encodings) {
    const fields: ListItem[] = []
    for (const [key, label] of [
      ['contentType', 'Content-Type'],
      ['style', 'Style'],
      ['explode', 'Explode'],
      ['allowReserved', 'Allow reserved'],
    ] as const) {
      if (entry[key] !== undefined) {
        fields.push(item(paragraph(text(`${label}: `), inlineCode(entry[key]))))
      }
    }
    const blocks: ListItem['children'] = [paragraph(strong(inlineCode(name)))]
    if (fields.length) {
      blocks.push(list(fields))
    }
    if (multipart) {
      blocks.push(
        ...((await renderHeaders(
          entry.headers,
          description,
          schemas,
          openapiVersion,
          schemaOpenapiVersion,
          examples,
        )) as ListItem['children']),
      )
    }
    entries.push(item(...blocks))
  }
  return entries.length ? [paragraph(strong(text('Encoding:'))), list(entries)] : []
}

const formatValue = (value: unknown): string => (typeof value === 'string' ? value : (JSON.stringify(value) ?? ''))

/** Render response link expressions as literal values, without evaluating them. */
export const renderResponseLinks = async (
  links: ResponseObject['links'],
  description: DescriptionParser,
): Promise<RootContent[]> => {
  const entries: ListItem[] = []
  for (const [name, reference] of Object.entries(links ?? {})) {
    if (!getResolvedRef(reference)) {
      continue
    }
    const link = getResolvedRef(reference, mergeSiblingReferences)
    const blocks: ListItem['children'] = [
      paragraph(strong(text(name))),
      ...((await description(link.description)) as ListItem['children']),
    ]
    if (link.operationId) {
      blocks.push(paragraph(strong(text('Operation ID:')), text(' '), inlineCode(link.operationId)))
    }
    if (link.operationRef) {
      blocks.push(paragraph(strong(text('Operation reference:')), text(' '), inlineCode(link.operationRef)))
    }
    const parameters = Object.entries(link.parameters ?? {})
    if (parameters.length) {
      blocks.push(
        list(
          parameters.map(([name, value]) =>
            item(paragraph(strong(text(`${name}:`)), text(' '), inlineCode(formatValue(value)))),
          ),
        ),
      )
    }
    if (link.requestBody !== undefined) {
      blocks.push(paragraph(strong(text('Request body:')), text(' '), inlineCode(formatValue(link.requestBody))))
    }
    if (link.server) {
      blocks.push(paragraph(strong(text('Server:')), text(' '), inlineCode(link.server.url)))
    }
    entries.push(item(...blocks))
  }
  return entries.length ? [paragraph(strong(text('Links:'))), list(entries)] : []
}
