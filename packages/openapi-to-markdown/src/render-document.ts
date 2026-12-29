import { isObject } from '@scalar/helpers/object/is-object'
import { createMarkdownSerializer } from '@scalar/markdown'
import {
  forEachPathItemOperation,
  getResolvedPathItem,
} from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import type {
  OpenApiDocument,
  OperationObject,
  PathItemObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { ListItem, PhrasingContent, Root, RootContent } from 'mdast'

import { anchor, createDocumentAnchors } from './document-anchors'
import { createDocumentExamples } from './document-examples'
import { field, heading, inlineCode, item, link, list, paragraph, strong, text } from './markdown-nodes'
import { type DescriptionParser, createDescriptionParser, expandDescriptions } from './parse-description'
import { renderExamples } from './render-examples'
import { renderExternalDocs } from './render-external-docs'
import { type DocumentContext, formatOperationMethod, renderOperation } from './render-operation'
import { type SchemaView, type ShownSchema, createSchemaRenderer } from './render-schema'
import { renderSdkInstallation } from './render-sdk-installation'
import { renderSecurity } from './render-security'
import { getTagLabel, getTagSections } from './render-tags'
import { indexSchemaDialects } from './schema-dialects'
import { type OpenApiRenderOptions, createDocumentLookup, selectDocument } from './select-document'

const serialize = createMarkdownSerializer({
  bullet: '-',
  join: [
    (left, right, parent) => {
      if (!('spread' in parent)) {
        return undefined
      }
      // Inside a tight list item, content after a nested list would otherwise continue its last item.
      if (left.type === 'list' && right.type !== 'list') {
        return 1
      }
      // Code blocks in descriptions read better apart from the prose around them.
      if (left.type === 'code' || right.type === 'code') {
        return 1
      }
      return undefined
    },
  ],
})

/** The longest generated example linked mode prints unless the caller sets its own limit. */
const MAX_GENERATED_EXAMPLE_LENGTH = 4_000

/** The caller's limit for generated examples in linked mode, or undefined when they are not asked for. */
const getGeneratedExampleLimit = (options: OpenApiRenderOptions): number | undefined => {
  const requested = options.schemaReferences?.generatedExamples
  if (!requested) {
    return undefined
  }
  const { maxLength } = requested
  // `NaN` compares as false against every length, so it would print every example.
  const limit = typeof maxLength === 'number' && maxLength >= 0 ? maxLength : MAX_GENERATED_EXAMPLE_LENGTH
  // No example fits a limit below one character, so nothing is generated either.
  return limit < 1 ? undefined : limit
}

/** Authored values must survive even when the model does not generate an object example. */
const hasAuthoredExamples = (view: SchemaView): boolean =>
  isObject(view.schema) &&
  (view.schema.example !== undefined || (Array.isArray(view.schema.examples) && view.schema.examples.length > 0))

/**
 * Refer to a model that an operation or an earlier model on the same page already expanded.
 * Keep what that expansion did not print: a title, and a description that a reference sibling replaced.
 */
const renderShownModel = async (
  name: string,
  view: SchemaView,
  previous: ShownSchema,
  description: DescriptionParser,
): Promise<ListItem> => {
  const label: PhrasingContent[] =
    view.title && view.title !== name
      ? [strong(text(view.title)), text(' ('), inlineCode(name), text(')')]
      : [inlineCode(name)]
  label.push(text(' — shown above'))
  if (previous.name !== name) {
    label.push(text(' as '), inlineCode(previous.name))
  }
  label.push(text('.'))
  const blocks: ListItem['children'] = [paragraph(...label)]
  if (view.description && view.description !== previous.description) {
    blocks.push(...((await description(view.description)) as ListItem['children']))
  }
  return item(...blocks)
}

/** Build Markdown directly, retaining caches only for this immutable document snapshot. */
export const createDocumentRenderer = (
  sourceDocument: OpenApiDocument,
): ((options?: OpenApiRenderOptions) => Promise<string>) => {
  const descriptions = createDescriptionParser()
  const openapiVersion = sourceDocument['x-original-oas-version'] ?? sourceDocument.openapi
  const dialects = indexSchemaDialects(sourceDocument, sourceDocument.jsonSchemaDialect)
  const lookup = createDocumentLookup(sourceDocument)
  const schemaRenderer = createSchemaRenderer({
    hiddenSchemas: lookup.hiddenSchemas,
    openapiVersion,
    getSchemaDialect: (schema) => dialects.get(schema) ?? sourceDocument.jsonSchemaDialect,
  })
  const tagLabels = new Map(sourceDocument.tags?.map((tag) => [tag.name, getTagLabel(tag, openapiVersion)]))
  return async (options = {}) => {
    const document = selectDocument(sourceDocument, options, lookup)
    const description = descriptions()
    const whole = [options.operation, options.webhook, options.model, options.tag, options.introduction].every(
      (selector) => selector === undefined,
    )
    const anchors = createDocumentAnchors()
    const examples = whole ? createDocumentExamples(anchors) : undefined
    const documentContext: DocumentContext | undefined = whole
      ? {
          anchors,
          servers: document.servers !== undefined ? anchors.get('context', 'global-servers') : undefined,
          authentication: document.security !== undefined ? anchors.get('context', 'global-authentication') : undefined,
          pathServers: new WeakMap(),
        }
      : undefined
    const destinations = whole
      ? new Map(
          Object.keys(document.components?.schemas ?? {}).map((name) => [
            name,
            `#${encodeURIComponent(anchors.get('schema', name))}`,
          ]),
        )
      : undefined
    const groups = [
      { title: 'Operations', paths: document.paths, webhook: false },
      { title: 'Webhooks', paths: document.webhooks, webhook: true },
    ].map((group) => {
      const entries: {
        path: string
        method: string
        pathItem: PathItemObject
        operation: OperationObject
        label: string
        id?: string
      }[] = []
      for (const [path, reference] of Object.entries(group.paths ?? {})) {
        const pathItem = getResolvedPathItem(reference)
        if (!pathItem) {
          continue
        }
        forEachPathItemOperation(reference, (method, operationRef) => {
          const operation = lookup.visibleOperation(operationRef)
          if (!operation) {
            return
          }
          const label = `${formatOperationMethod(method)} ${path}`
          entries.push({
            path,
            method,
            pathItem,
            operation,
            label,
            id: whole
              ? anchors.get(group.webhook ? 'webhook' : 'operation', JSON.stringify([path, method]), label)
              : undefined,
          })
        })
      }
      return { ...group, entries }
    })
    // Each page expands a shared schema once, then refers back to it.
    const schemas = schemaRenderer.forDocument(document.components?.schemas, options, destinations)
    const maxGeneratedLength = schemas.linked ? getGeneratedExampleLimit(options) : undefined
    // A page for one operation, webhook or model starts with that item, not with the API.
    const single = options.operation !== undefined || options.webhook !== undefined || options.model !== undefined
    const nodes: RootContent[] = []
    const sections: string[] = []
    const flush = async (): Promise<void> => {
      if (!nodes.length) {
        return
      }
      const children = nodes.splice(0)
      await expandDescriptions(children, description)
      sections.push(serialize({ type: 'root', children } satisfies Root).trimEnd())
    }
    if (!single) {
      const { info } = document
      const metadata = [field('OpenAPI Version', inlineCode(openapiVersion))]
      if (info.version) {
        metadata.push(field('API Version', inlineCode(info.version)))
      }
      if (info.termsOfService) {
        metadata.push(field('Terms of service', link(info.termsOfService, info.termsOfService)))
      }
      if (info.contact) {
        const { url, email } = info.contact
        const name = info.contact.name?.trim()
        // Separate only the parts that exist, so a contact without a name has no doubled space.
        const contact = [
          ...(name ? [text(name)] : []),
          ...(url ? [link(url, url)] : []),
          ...(email ? [link(`mailto:${email}`, email)] : []),
        ].flatMap((node, index) => (index ? [text(' '), node] : [node]))
        if (contact.length) {
          metadata.push(item(paragraph(strong(text('Contact:')), text(' '), ...contact)))
        }
      }
      if (info.license) {
        const { name, url, identifier } = info.license
        const license: PhrasingContent[] = [url ? link(url, name ?? '') : text(name)]
        // OpenAPI 3.1 can name the license by SPDX expression instead of a URL.
        if (identifier && identifier !== name) {
          license.push(text(' ('), inlineCode(identifier), text(')'))
        }
        metadata.push(item(paragraph(strong(text('License:')), text('\u00a0'), ...license)))
      }
      if (whole || options.introduction) {
        const links = info['x-scalar-links']
        for (const entry of Array.isArray(links) ? links : []) {
          if (typeof entry?.name !== 'string' || !entry.name.trim() || typeof entry.url !== 'string') {
            continue
          }
          const namedLink = link(entry.url.trim(), entry.name.trim())
          if (namedLink.url) {
            metadata.push(item(paragraph(namedLink)))
          }
        }
      }
      nodes.push(
        heading(1, text(info.title)),
        // OpenAPI 3.1 added a one-line summary of the API, shown before the metadata.
        ...(info.summary ? [paragraph(text(info.summary))] : []),
        list(metadata),
        ...(await description(info.description)),
      )
      nodes.push(...renderExternalDocs(document, document.externalDocs))
      const installation = whole || options.introduction ? await renderSdkInstallation(info, description) : []
      const installationId = whole && installation.length ? anchors.get('context', 'sdk-installation') : undefined
      if (whole) {
        const contents: RootContent[] = []
        if (installationId) {
          contents.push(paragraph(strong(link(`#${installationId}`, 'SDK installation'))))
        }
        for (const group of groups) {
          if (!group.entries.length) {
            continue
          }
          contents.push(
            paragraph(strong(text(group.title))),
            list(group.entries.map(({ id, label }) => item(paragraph(link(`#${encodeURIComponent(id!)}`, label))))),
          )
        }
        if (destinations?.size) {
          contents.push(
            paragraph(strong(text('Schemas'))),
            list([...destinations].map(([name, url]) => item(paragraph(link(url, name))))),
          )
        }
        if (contents.length) {
          nodes.push(heading(2, text('Contents')), ...contents)
        }
      }
      if (installationId) {
        nodes.push(anchor(installationId))
      }
      nodes.push(...installation)
      if (document.servers?.length || (whole && document.servers !== undefined)) {
        if (documentContext?.servers) {
          nodes.push(anchor(documentContext.servers))
        }
        nodes.push(heading(2, text('Servers')))
        const effectiveServers: NonNullable<OpenApiDocument['servers']> = document.servers?.length
          ? document.servers
          : [{ url: '/' }]
        const servers = effectiveServers.map((server) => {
          const nested: ListItem[] = []
          if (server.description) {
            nested.push(field('Description', text(server.description)))
          }
          const variables = Object.entries(server.variables ?? {})
          if (variables.length) {
            nested.push(
              item(
                paragraph(strong(text('Variables:'))),
                list(
                  variables.map(([name, variable]) =>
                    item(
                      paragraph(
                        inlineCode(name),
                        text(' (default: '),
                        inlineCode(variable.default),
                        text(')'),
                        ...(whole && variable.enum?.length
                          ? [text(', possible values: '), inlineCode(variable.enum.join(', '))]
                          : []),
                        text(variable.description ? `: ${variable.description}` : ''),
                      ),
                    ),
                  ),
                ),
              ),
            )
          }
          const entry = field('URL', inlineCode(server.url))
          if (nested.length) {
            entry.children.push(list(nested))
          }
          return entry
        })
        nodes.push(list(servers))
      }
      if (documentContext?.authentication) {
        nodes.push(anchor(documentContext.authentication))
      }
      nodes.push(
        ...(await renderSecurity(
          document.security,
          document.components?.securitySchemes,
          description,
          2,
          openapiVersion,
        )),
      )
      const tagGroups = whole ? document['x-tagGroups'] : undefined
      const tagSections = getTagSections(
        document.tags ?? [],
        openapiVersion,
        tagGroups,
        () => new Set(groups.flatMap(({ entries }) => entries.flatMap(({ operation }) => operation.tags ?? []))),
      )
      if (tagSections.length) {
        nodes.push(heading(2, text('Tags')))
        for (const { tag, title } of tagSections) {
          nodes.push(heading(3, text(title)), ...(await description(tag.description)))
          nodes.push(...renderExternalDocs(document, tag.externalDocs))
        }
      }
      await flush()
    }
    for (const group of groups) {
      let hasOperations = false
      for (const { path, pathItem, method, operation, id } of group.entries) {
        if (!hasOperations && !single) {
          nodes.push(heading(2, text(group.title)))
        }
        hasOperations = true
        schemas.beginSection()
        if (id) {
          nodes.push(anchor(id))
        }
        nodes.push(
          ...(await renderOperation(document, path, method, pathItem, operation, group.webhook, {
            description,
            schemas,
            examples,
            documentContext,
            level: single ? 1 : 3,
            sourceDocument,
            callbackRequests: lookup.callbackRequests,
            tagLabels,
            codeSamples: options.codeSamples,
            maxGeneratedLength,
          })),
        )
        await flush()
      }
    }
    // A model page renders its own model first, as the page title.
    const models = Object.entries(document.components?.schemas ?? {}).sort(
      ([a], [b]) => Number(b === options.model) - Number(a === options.model),
    )
    const renderModel = async (name: string, schema: (typeof models)[number][1], level: 1 | 3): Promise<void> => {
      const view = schemas.view(schema)
      const { line, enumList } = schemas.summarize(schema)
      if (whole) {
        nodes.push(anchor(anchors.get('schema', name)))
      }
      nodes.push(heading(level, text(view.title ?? name)))
      if (line.length) {
        nodes.push(paragraph(strong(text('Type:')), text('\u00a0'), ...line))
      }
      nodes.push(
        ...(await description(view.description)),
        ...(enumList ? [enumList] : []),
        ...schemas.render(schema, 0, [], { hideDetails: true, name, enumOverride: enumList ? false : undefined }),
      )
      if (view.type === 'object' || hasAuthoredExamples(view)) {
        // A model page's own schema is bounded, so it gets a generated example even in linked mode.
        const own = name === options.model
        nodes.push(
          ...(await renderExamples(
            { schema: own ? schemas.exampleSchema(schema) : schema },
            description,
            'application/json',
            undefined,
            openapiVersion,
            document.openapi,
            {
              linked: schemas.linked && !own,
              quiet: schemas.linked,
              examples,
            },
          )),
        )
      }
      await flush()
    }
    const selected = models.find(([name]) => name === options.model)
    if (selected) {
      schemas.beginSection()
      await renderModel(selected[0], selected[1], 1)
    }
    const dependencies = models.filter(([name]) => name !== options.model)
    if (dependencies.length) {
      nodes.push(heading(2, text('Schemas')))
    }
    // Models the page already expanded cost one line each, grouped into a single list.
    const shownAbove: ListItem[] = []
    const flushShownAbove = (): void => {
      if (shownAbove.length) {
        nodes.push(list(shownAbove.splice(0)))
      }
    }
    for (const [name, schema] of dependencies) {
      schemas.beginSection()
      const view = schemas.view(schema)
      const previous = schemas.shownAs(schema)
      // A generated example only restates the schema, but an authored one is not printed above.
      if (!whole && previous && !hasAuthoredExamples(view)) {
        shownAbove.push(await renderShownModel(name, view, previous, description))
        continue
      }
      flushShownAbove()
      await renderModel(name, schema, 3)
    }
    flushShownAbove()
    await flush()
    return `${sections.join('\n\n')}\n`
  }
}
