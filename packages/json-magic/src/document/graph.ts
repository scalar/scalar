import { decodeUriFragment } from '@scalar/helpers/json/decode-uri-fragment'
import { isObject as isDocument } from '@scalar/helpers/object/is-object'
import { type Result, err, ok } from '@scalar/helpers/types/result'

import { escapeJsonPointer } from '@/helpers/escape-json-pointer'
import { resolveReferencePath } from '@/helpers/resolve-reference-path'

import { pointerSegments, pointerValue } from './pointer'
import {
  type ReferenceContext,
  childReferenceContext,
  getSchemaVocabulary,
  isReferenceContext,
  isSchemaContext,
  isSchemaMapContext,
} from './reference-context'
import {
  type ReferencePosition,
  childReferencePosition,
  ignoresReferenceSiblings,
  referencePosition,
} from './reference-position'

type Entry = {
  value: unknown
  path: string
  origin: string
  base: string
  context: ReferenceContext
  position?: ReferencePosition
  /** Stored fragments have no authored schema vocabulary until a reference supplies it. */
  inferredContext: boolean
  /** Keep the original value whole even when a native reference supplies schema context. */
  literalTarget: boolean
}
type IndexContext = {
  context: ReferenceContext
  inferredContext?: boolean
  literalTarget?: boolean
  customReferences?: boolean
  schemaSiblings?: boolean
}
/** Indexed locations and reference resolution for a bundled API description. */
type DocumentGraph = {
  entries: Map<string, Entry>
  errors: Map<string, string>
  resolve: (reference: string, from?: string) => string | undefined
  expose: (
    path: string,
    context: ReferenceContext,
    source?: ReferencePosition,
    followLiteralSchema?: boolean,
  ) => boolean
}
/** HTTP operation fields understood by the OpenAPI graph and use-site filters. */
const operationMethods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace', 'query']
/** Append a literal key to a document pointer, preserving slash and tilde characters. */
const childPath = (parent: string, key: string): string => `${parent}/${escapeJsonPointer(key)}`

const isApiDocument = (value: unknown): value is Record<string, unknown> =>
  isDocument(value) &&
  (typeof value.openapi === 'string' || value.swagger === '2.0' || typeof value.asyncapi === 'string')

const documentAt = (document: Record<string, unknown>, path: string): Record<string, unknown> => {
  if (path.startsWith('/x-ext/')) {
    const segments = pointerSegments(path)
    const stored = pointerValue(document, segments.slice(0, 2))
    if (isApiDocument(stored)) {
      return stored
    }
  }
  return document
}

const modernSchemaDocument = (document: Record<string, unknown>): boolean =>
  document.swagger !== '2.0' && !String(document.openapi).startsWith('3.0.')

const traversalContext = (
  value: object,
  context: ReferenceContext,
  key: string,
  document: Record<string, unknown>,
): ReferenceContext => {
  if (!Array.isArray(value)) {
    return childReferenceContext(context, key, {
      swagger: document.swagger === '2.0',
      asyncapi: typeof document.asyncapi === 'string',
      schemaFormat: isDocument(value) && typeof value.schemaFormat === 'string' ? value.schemaFormat : undefined,
    })
  }
  if (context === 'messages') {
    return 'message'
  }
  if (isSchemaMapContext(context)) {
    return childReferenceContext(context, key, {
      swagger: document.swagger === '2.0',
      asyncapi: typeof document.asyncapi === 'string',
    })
  }
  return context === 'objects' ? 'object' : context
}

/** Index the bundled graph without fetching anything after transformations. */
const createGraph = (
  document: Record<string, unknown>,
  origin: string,
  includeCustomReferences: boolean,
): DocumentGraph => {
  const entries = new Map<string, Entry>()
  const resources = new Map<string, string>([[origin, '']])
  const anchors = new Map<string, string>()
  const errors = new Map<string, string>()
  const externalUrls = document['x-ext-urls']
  const nativeContexts = new Map<string, IndexContext>()
  const resolveIdentity = (base: string, identity: string, path: string): string | undefined => {
    try {
      return resolveReferencePath(base, identity)
    } catch {
      errors.set(path, `${path || '/'}: Cannot resolve schema identity ${identity} against ${base}`)
      return undefined
    }
  }
  const index = (
    value: unknown,
    path: string,
    base: string,
    interpretation: IndexContext,
    ancestors: Set<object>,
  ): void => {
    const nativeContext = nativeContexts.get(path)
    const {
      context: inherited,
      inferredContext = false,
      literalTarget = false,
      customReferences = false,
      schemaSiblings,
    } = ((interpretation.context !== 'data' || nativeContext?.literalTarget) && nativeContext) || interpretation
    const owner = documentAt(document, path)
    const modernSchemas = modernSchemaDocument(owner)
    const position = includeCustomReferences
      ? referencePosition(value, inherited, schemaSiblings ?? modernSchemas, customReferences)
      : undefined
    const context = position?.context ?? inherited
    const ignoresSiblings = position !== undefined && ignoresReferenceSiblings(value, position)
    const vocabulary = getSchemaVocabulary(context, position?.customReferences)
    const externalRoot = path.startsWith('/x-ext/') && path.indexOf('/', '/x-ext/'.length) === -1
    const externalKey = path.slice('/x-ext/'.length)
    const literalCopy =
      includeCustomReferences &&
      externalRoot &&
      /^literal-\d+$/.test(externalKey) &&
      !(isDocument(externalUrls) && Object.hasOwn(externalUrls, externalKey))
    // Literal copies inherit the use site's schema vocabulary.
    const hasSchemaIdentity = modernSchemas || typeof owner.asyncapi === 'string' || customReferences
    const schemaIdKeyword = hasSchemaIdentity ? vocabulary?.idKeyword : undefined
    const idKeyword = externalRoot && !literalCopy ? '$id' : schemaIdKeyword
    const identity =
      isDocument(value) && idKeyword && !(ignoresSiblings && isSchemaContext(context)) ? value[idKeyword] : undefined
    const currentOrigin = typeof identity === 'string' ? resolveIdentity(base, identity, path) : base
    if (currentOrigin === undefined) {
      return
    }
    entries.set(path, { value, path, base, origin: currentOrigin, context, position, inferredContext, literalTarget })
    if (value === null || typeof value !== 'object' || context === 'data' || ancestors.has(value)) {
      return
    }
    ancestors.add(value)
    if (typeof identity === 'string') {
      resources.set(currentOrigin, path)
    }
    if (isDocument(value) && vocabulary && !ignoresSiblings) {
      for (const anchor of (modernSchemas || customReferences) && vocabulary.anchors
        ? [value.$anchor, value.$dynamicAnchor]
        : []) {
        if (typeof anchor === 'string') {
          anchors.set(`${currentOrigin}#${anchor}`, path)
        }
      }
    }
    for (const [key, child] of Object.entries(value)) {
      const next =
        position && !ignoresSiblings && !(path === '' && key === 'x-ext')
          ? childReferencePosition(
              value,
              key,
              position,
              {
                swagger: owner.swagger === '2.0',
                asyncapi: typeof owner.asyncapi === 'string',
                openapi30: String(owner.openapi).startsWith('3.0.'),
              },
              includeCustomReferences,
            )
          : {
              context: ignoresSiblings ? ('data' as const) : traversalContext(value, context, key, owner),
              customReferences,
            }
      index(
        child,
        childPath(path, key),
        currentOrigin,
        { ...next, inferredContext, schemaSiblings: position?.childSchemaSiblings },
        ancestors,
      )
    }
    ancestors.delete(value)
  }
  index(document, '', origin, { context: 'object' }, new Set())
  if (isDocument(document['x-ext'])) {
    for (const [key, value] of Object.entries(document['x-ext'])) {
      const path = childPath('/x-ext', key)
      const api = isDocument(value) && ('openapi' in value || 'swagger' in value || 'asyncapi' in value)
      // References into stored fragments supply their semantic context at the use site.
      index(value, path, origin, { context: api ? 'object' : 'schema', inferredContext: !api }, new Set())
    }
  }
  const expose = (
    path: string,
    context: ReferenceContext,
    source?: ReferencePosition,
    followLiteralSchema = false,
  ): boolean => {
    const entry = entries.get(path)
    const custom = source?.customReferences ?? false
    const canExposeLiteral = followLiteralSchema && source?.customReferences === false && isSchemaContext(context)
    if (includeCustomReferences) {
      const targetContext =
        custom && context === 'object' && entry
          ? referencePosition(entry.value, context, source.schemaSiblings, custom).context
          : context
      // A custom edge can give an external fragment its context. Standard API positions carry their own.
      if (
        entry &&
        !entry.inferredContext &&
        ((entry.context === 'data' && !canExposeLiteral) ||
          (custom && !entry.position?.customReferences) ||
          (custom === entry.position?.customReferences &&
            (entry.context === targetContext || (isSchemaContext(entry.context) && isSchemaContext(targetContext)))))
      ) {
        return false
      }
    } else if (
      entry?.context === context ||
      (isSchemaContext(entry?.context) && isSchemaContext(context) && !entry.inferredContext)
    ) {
      return false
    }
    let ancestor = entry
    for (let parent = path; !ancestor && parent; ) {
      parent = parent.slice(0, parent.lastIndexOf('/'))
      ancestor = entries.get(parent)
    }
    const value = pointerValue(document, pointerSegments(path))
    const literalTarget = includeCustomReferences && ancestor?.context === 'data'
    // A native schema reference can use a literal as a schema without rewriting the value.
    if (value === undefined || (literalTarget && !canExposeLiteral)) {
      return false
    }
    const base = entry?.base ?? ancestor?.origin ?? origin
    const interpretation = { context, customReferences: custom, schemaSiblings: source?.schemaSiblings, literalTarget }
    const nativeExposure =
      includeCustomReferences &&
      !custom &&
      !nativeContexts.has(path) &&
      Boolean(literalTarget || entry?.position?.customReferences || entry?.inferredContext)
    if (nativeExposure) {
      // Later exposure of an ancestor must preserve an established native context.
      nativeContexts.set(path, interpretation)
      // Reinterpreting a custom subtree can make its children and schema identities opaque.
      const includesPath = (location: string): boolean => location === path || location.startsWith(`${path}/`)
      for (const locations of [entries, errors]) {
        for (const location of locations.keys()) {
          if (includesPath(location)) {
            locations.delete(location)
          }
        }
      }
      for (const identities of [resources, anchors]) {
        for (const [identity, location] of identities) {
          if (includesPath(location)) {
            identities.delete(identity)
          }
        }
      }
    }
    index(value, path, base, interpretation, new Set())
    return nativeExposure
  }

  const resolve = (reference: string, from = ''): string | undefined => {
    try {
      const base = entries.get(from)?.origin ?? origin
      const [prefix, authoredFragment = ''] = reference.split('#', 2)
      const fragment = decodeUriFragment(authoredFragment)
      const source = prefix ? resolveReferencePath(base, prefix) : base
      if (fragment && !fragment.startsWith('/')) {
        return anchors.get(`${source}#${fragment}`)
      }
      const resource = resources.get(source)
      if (resource === undefined) {
        return undefined
      }
      const pointer = fragment
      const target = resource + pointer
      if (pointerValue(document, pointerSegments(target)) !== undefined) {
        return target
      }
      // Bundled global chunks can retain pointers into the outer document.
      if (!prefix && pointerValue(document, pointerSegments(pointer)) !== undefined) {
        return pointer
      }
      return undefined
    } catch {
      return undefined
    }
  }

  return { entries, errors, resolve, expose }
}

/**
 * Check an in-memory OpenAPI 2.0/3.x or AsyncAPI 2/3 graph, optionally removing unreachable reusable content.
 * Mutates the document only after successful checking. No files or URLs are fetched.
 * Unresolved external edges can retain all reusable content with warnings; missing local targets always fail.
 */
export const checkDocument = (
  document: Record<string, unknown>,
  {
    origin,
    prune = false,
    includeCustomReferences = false,
    unresolvedReferences = 'error',
  }: {
    origin: string
    prune?: boolean
    /**
     * Follow references in extensions and unknown schema keywords.
     * During pruning, a reachable native schema reference can supply schema context to a literal target.
     */
    includeCustomReferences?: boolean
    /** Retain all reusable content when an unresolved external edge makes reachability uncertain. */
    unresolvedReferences?: 'error' | 'retain'
  },
): Result<{ document: Record<string, unknown>; warnings: string[] }> => {
  const graph = createGraph(document, origin, includeCustomReferences)
  const async = typeof document.asyncapi === 'string'
  const async3 = async && String(document.asyncapi).startsWith('3.')
  const errors = new Set<string>()
  const warnings = new Set<string>()
  const live = new Set<string>()
  const visited = new Set<string>()
  const candidates = new Set<string>()
  const schemaChildren = new Map<string, Set<string>>()
  const expandedDiscriminators = new Set<string>()
  const operationLinks: { id: string; path: string }[] = []
  let nativeExposure = false

  if (prune && includeCustomReferences) {
    // Even an unused Response can establish how a reachable fragment treats $ref siblings.
    // expose reindexes the target at the end of the map, so forwarded references are visited in turn.
    for (const { path, value, context, position, inferredContext } of graph.entries.values()) {
      if (
        inferredContext ||
        position?.customReferences ||
        !isReferenceContext(context) ||
        !isDocument(value) ||
        typeof value.$ref !== 'string'
      ) {
        continue
      }
      const target = graph.resolve(value.$ref, path)
      if (target !== undefined) {
        const entry = graph.entries.get(target)
        if (entry?.inferredContext || entry?.position?.customReferences) {
          graph.expose(target, context, position)
        }
      }
    }
  }

  for (const entry of graph.entries.values()) {
    const segments = pointerSegments(entry.path)
    if (
      (segments.length === 3 && segments[0] === 'components' && !String(segments[1]).startsWith('x-')) ||
      (segments.length === 2 &&
        ['definitions', 'parameters', 'responses', 'securityDefinitions', 'x-ext'].includes(segments[0] ?? ''))
    ) {
      candidates.add(entry.path)
    }
  }

  // Named schemas can inherit the discriminator of a parent reached through allOf.
  const indexDiscriminatorSubtypes = (): void => {
    if (!prune) {
      return
    }
    schemaChildren.clear()
    for (const { path, context, value } of graph.entries.values()) {
      const segments = pointerSegments(path)
      const location = segments[0] === 'x-ext' ? segments.slice(2) : segments
      const owner = documentAt(document, path)
      const namedSchema =
        (owner.swagger === '2.0' && location.length === 2 && location[0] === 'definitions') ||
        (typeof owner.openapi === 'string' &&
          location.length === 3 &&
          location[0] === 'components' &&
          location[1] === 'schemas')
      if (!namedSchema || !isSchemaContext(context) || !isDocument(value) || !Array.isArray(value.allOf)) {
        continue
      }
      for (const [index, parent] of value.allOf.entries()) {
        if (!isDocument(parent) || typeof parent.$ref !== 'string') {
          continue
        }
        const target = graph.resolve(parent.$ref, `${path}/allOf/${index}`)
        if (target !== undefined) {
          const children = schemaChildren.get(target) ?? new Set<string>()
          children.add(path)
          schemaChildren.set(target, children)
        }
      }
    }
  }

  const visitSubtypes = (path: string): void => {
    if (expandedDiscriminators.has(path)) {
      return
    }
    expandedDiscriminators.add(path)
    for (const child of schemaChildren.get(path) ?? []) {
      visit(child, 'schema')
      visitSubtypes(child)
    }
  }

  const mark = (path: string): void => {
    if (live.has(path)) {
      return
    }
    live.add(path)
    if (path) {
      mark(path.slice(0, path.lastIndexOf('/')))
    }
  }
  const visitTarget = (
    target: string,
    context?: ReferenceContext,
    source?: ReferencePosition,
    followLiteralSchema = false,
  ): void => {
    visit(target, context, source, followLiteralSchema)
    // Arrays retain their indices, so all retained elements need their dependencies.
    const segments = pointerSegments(target)
    for (const index of segments.keys()) {
      const parentPath = segments.slice(0, index).reduce(childPath, '')
      if (Array.isArray(pointerValue(document, segments.slice(0, index)))) {
        visit(parentPath, includeCustomReferences ? undefined : context)
      }
    }
    // Root components are retained whole, so their other children must remain valid too.
    if (!target.startsWith('/x-ext/')) {
      for (
        let parent = target.slice(0, target.lastIndexOf('/'));
        parent;
        parent = parent.slice(0, parent.lastIndexOf('/'))
      ) {
        if (candidates.has(parent)) {
          visit(parent)
          break
        }
      }
    }
  }
  const follow = (reference: string, from: string, context?: ReferenceContext, source?: ReferencePosition): void => {
    const target = graph.resolve(reference, from)
    if (target !== undefined) {
      visitTarget(target, context, source, prune)
      return
    }
    const message = `${from || '/'}: Reference target does not exist: ${reference}`
    if (unresolvedReferences === 'retain' && !reference.startsWith('#')) {
      warnings.add(message)
    } else {
      errors.add(message)
    }
  }
  const retainsSchemaSiblings = (path: string): boolean => {
    if (includeCustomReferences || !path.startsWith('/x-ext/')) {
      return true
    }
    // The external sweep removes unvisited object fields and preserves arrays whole.
    for (let parent = path; parent; ) {
      parent = parent.slice(0, parent.lastIndexOf('/'))
      if (Array.isArray(graph.entries.get(parent)?.value)) {
        return true
      }
    }
    return false
  }
  const retainSchemaSiblingTargets = (entry: Entry, owner: Record<string, unknown>): void => {
    const ancestors = new Set<object>()
    const scan = (value: unknown, context: ReferenceContext): void => {
      if (context === 'data' || value === null || typeof value !== 'object' || ancestors.has(value)) {
        return
      }
      ancestors.add(value)
      // Keep existing targets of ignored siblings for bundle integrity.
      if (value !== entry.value && isSchemaContext(context) && isDocument(value) && typeof value.$ref === 'string') {
        const target = graph.resolve(value.$ref, entry.path)
        if (target !== undefined) {
          const targetEntry = graph.entries.get(target)
          visitTarget(target, targetEntry && !targetEntry.inferredContext ? undefined : 'schema', entry.position)
        }
      }
      for (const [key, child] of Object.entries(value)) {
        scan(child, traversalContext(value, context, key, owner))
      }
      ancestors.delete(value)
    }
    scan(entry.value, 'openapi-3.0-schema')
  }
  const namedReference = (name: string, path: string, container: string): string => {
    const segments = pointerSegments(path)
    const root = segments[0] === 'x-ext' ? childPath('/x-ext', segments[1] ?? '') : ''
    const local = `${root}${container}/${escapeJsonPointer(name)}`
    return pointerValue(document, pointerSegments(local)) !== undefined
      ? `#${local}`
      : `#${container}/${escapeJsonPointer(name)}`
  }
  const security = (value: unknown, path: string): void => {
    const owner = documentAt(document, path)
    if (String(owner.asyncapi).startsWith('3.') || !Array.isArray(value)) {
      return
    }
    for (const requirement of value) {
      if (!isDocument(requirement)) {
        continue
      }
      for (const name of Object.keys(requirement)) {
        const named = namedReference(
          name,
          path,
          owner.swagger === '2.0' ? '/securityDefinitions' : '/components/securitySchemes',
        )
        follow(
          String(owner.openapi).startsWith('3.2.') && graph.resolve(named, path) === undefined ? name : named,
          path,
        )
      }
    }
  }
  const visit = (
    path: string,
    override?: ReferenceContext,
    source?: ReferencePosition,
    followLiteralSchema = false,
  ): void => {
    if (override && graph.expose(path, override, source, followLiteralSchema)) {
      nativeExposure = true
    }
    const entry = graph.entries.get(path)
    if (!entry) {
      if (includeCustomReferences && override) {
        mark(path)
      }
      return
    }
    const { position } = entry
    const context =
      position || (isSchemaContext(entry.context) && isSchemaContext(override))
        ? entry.context
        : (override ?? entry.context)
    mark(path)
    const visitKey = `${context}:${position?.customReferences ?? false}:${position?.schemaSiblings ?? false}:${path}`
    if (visited.has(visitKey)) {
      return
    }
    visited.add(visitKey)
    const value = entry.value
    const owner = documentAt(document, path)
    if (value === null || typeof value !== 'object' || context === 'data') {
      return
    }
    if (isDocument(value) && isReferenceContext(context) && typeof value.$ref === 'string') {
      follow(value.$ref, path, context, position)
      if (isSchemaContext(context)) {
        const legacyOpenApi = !modernSchemaDocument(owner)
        const ignoresSiblings = position
          ? ignoresReferenceSiblings(value, position)
          : legacyOpenApi || !getSchemaVocabulary(context)?.referenceSiblings
        if (prune && ignoresSiblings && legacyOpenApi && retainsSchemaSiblings(path)) {
          retainSchemaSiblingTargets(entry, owner)
        }
        if (ignoresSiblings && !position) {
          return
        }
      }
    }
    if (isDocument(value) && isReferenceContext(context) && !(position && ignoresReferenceSiblings(value, position))) {
      if (isSchemaContext(context) && typeof value.$dynamicRef === 'string') {
        follow(value.$dynamicRef, path, 'schema', position)
        const target = graph.resolve(value.$dynamicRef, path)
        const targetValue = target === undefined ? undefined : graph.entries.get(target)?.value
        if (isDocument(targetValue) && typeof targetValue.$dynamicAnchor === 'string') {
          // Dynamic scope can select another resource's matching anchor; retain every possible target.
          for (const candidate of graph.entries.values()) {
            if (
              isSchemaContext(candidate.context) &&
              isDocument(candidate.value) &&
              candidate.value.$dynamicAnchor === targetValue.$dynamicAnchor
            ) {
              visit(candidate.path, 'schema')
            }
          }
        }
      }
      if (isSchemaContext(context) && '$recursiveRef' in value) {
        errors.add(`${path}: $recursiveRef is not supported; use a supported $ref or $dynamicRef before transforming.`)
      }
      if (
        isSchemaContext(context) &&
        (owner.swagger === '2.0'
          ? typeof value.discriminator === 'string'
          : typeof owner.openapi === 'string' && isDocument(value.discriminator) && !value.oneOf && !value.anyOf)
      ) {
        visitSubtypes(path)
      }
      if (isSchemaContext(context) && isDocument(value.discriminator)) {
        for (const target of [
          ...Object.values(isDocument(value.discriminator.mapping) ? value.discriminator.mapping : {}),
          ...(String(owner.openapi).startsWith('3.2.') && typeof value.discriminator.defaultMapping === 'string'
            ? [value.discriminator.defaultMapping]
            : []),
        ]) {
          if (typeof target === 'string') {
            follow(
              target.includes('/') ||
                target.includes('#') ||
                target.includes(':') ||
                (target.includes('.') &&
                  graph.resolve(namedReference(target, path, '/components/schemas'), path) === undefined)
                ? target
                : namedReference(target, path, '/components/schemas'),
              path,
              'schema',
            )
          }
        }
      }
      if (context === 'link') {
        if (typeof value.operationRef === 'string') {
          follow(value.operationRef, path, 'object')
        }
        if (typeof value.operationId === 'string') {
          operationLinks.push({ id: value.operationId, path })
        }
      }
      if (!position?.customReferences && (context === 'object' || context === 'path-item')) {
        security(value.security, path)
      }
      if (!position?.customReferences && typeof owner.asyncapi === 'string' && Array.isArray(value.servers)) {
        for (const server of value.servers) {
          if (typeof server === 'string') {
            follow(`#/servers/${escapeJsonPointer(server)}`, path)
          }
        }
      }
    }
    for (const [key, child] of Object.entries(value)) {
      const nextPath = childPath(path, key)
      if (prune && !includeCustomReferences && candidates.has(nextPath)) {
        continue
      }
      if (prune && path === '') {
        if (['x-ext', 'definitions', 'parameters', 'responses', 'securityDefinitions'].includes(key)) {
          continue
        }
        // Only extensions of Components are roots. A reference to the map visits its entries normally.
        if (key === 'components') {
          if (includeCustomReferences && isDocument(child)) {
            for (const name of Object.keys(child)) {
              if (name.startsWith('x-')) {
                visit(childPath(nextPath, name))
              }
            }
          }
          continue
        }
      }
      if (path === '' && key === 'x-ext' && isDocument(child)) {
        for (const name of Object.keys(child)) {
          visit(childPath(nextPath, name))
        }
        continue
      }
      if (child !== undefined) {
        visit(nextPath, position ? undefined : traversalContext(value, context, key, owner))
      }
    }
  }
  const visitOperationLinks = (): void => {
    // Visiting linked operations can expose new Path Items and add more links.
    let pendingLinks = operationLinks.splice(0)
    while (pendingLinks.length) {
      const operationIds = new Map<string, Set<string>>()
      for (const entry of graph.entries.values()) {
        const segments = pointerSegments(entry.path)
        const parent = graph.entries.get(entry.path.slice(0, entry.path.lastIndexOf('/')))
        if (
          isDocument(entry.value) &&
          typeof entry.value.operationId === 'string' &&
          ((parent?.context === 'path-item' && operationMethods.includes(segments.at(-1) ?? '')) ||
            (segments.at(-2) === 'additionalOperations' &&
              graph.entries.get(entry.path.slice(0, entry.path.lastIndexOf('/additionalOperations/')))?.context ===
                'path-item') ||
            (async && ['publish', 'subscribe'].includes(segments.at(-1) ?? '')) ||
            (async3 && segments[0] === 'operations' && segments.length === 2))
        ) {
          const paths = operationIds.get(entry.value.operationId) ?? new Set<string>()
          paths.add(entry.path)
          operationIds.set(entry.value.operationId, paths)
        }
      }
      const unresolvedLinks = []
      const visitedBefore = visited.size
      for (const link of pendingLinks) {
        const targets = operationIds.get(link.id)
        if (!targets) {
          unresolvedLinks.push(link)
          continue
        }
        if (prune && ![...targets].some((target) => live.has(target))) {
          for (const target of targets) {
            const pathItem = target.replace(/\/(?:additionalOperations\/)?[^/]+$/, '')
            visit(pathItem)
          }
        }
      }
      if (operationLinks.length === 0 && visited.size === visitedBefore) {
        for (const link of unresolvedLinks) {
          errors.add(`${link.path}: Operation does not exist: ${link.id}`)
        }
        break
      }
      pendingLinks = [...unresolvedLinks, ...operationLinks.splice(0)]
    }
  }

  const visitDocument = (): void => {
    indexDiscriminatorSubtypes()
    visit('')
    visitOperationLinks()
  }

  visitDocument()
  // Most documents need one pass. Repeat only when the previous pass recorded a new native context
  // that may invalidate reachability or diagnostics from a custom interpretation.
  while (nativeExposure) {
    nativeExposure = false
    live.clear()
    visited.clear()
    errors.clear()
    warnings.clear()
    expandedDiscriminators.clear()
    operationLinks.length = 0
    visitDocument()
  }
  if (graph.errors.size || errors.size) {
    return err([...graph.errors.values(), ...errors].join('\n'))
  }
  if (prune && warnings.size === 0) {
    for (const path of [...candidates].sort((a, b) => b.length - a.length)) {
      if (live.has(path)) {
        continue
      }
      const segments = pointerSegments(path)
      const parent = pointerValue(document, segments.slice(0, -1))
      if (isDocument(parent)) {
        delete parent[segments.at(-1) ?? '']
      }
    }
    const sweepExternal = (value: unknown, path: string): void => {
      const entry = graph.entries.get(path)
      if (!isDocument(value) || entry?.context === 'data' || entry?.literalTarget) {
        return
      }
      for (const [key, child] of Object.entries(value)) {
        const location = childPath(path, key)
        // An ancestor's schema identity still defines the base of a retained descendant.
        if (
          ['$id', '$anchor', '$dynamicAnchor', '$schema', '$global'].includes(key) ||
          (path.startsWith('/x-ext/') &&
            path.lastIndexOf('/') === '/x-ext'.length &&
            isApiDocument(value) &&
            ['openapi', 'swagger', 'asyncapi', 'info', 'jsonSchemaDialect'].includes(key))
        ) {
          continue
        }
        if (!live.has(location)) {
          delete value[key]
        } else {
          sweepExternal(child, location)
        }
      }
    }
    if (isDocument(document['x-ext'])) {
      for (const [key, value] of Object.entries(document['x-ext'])) {
        sweepExternal(value, childPath('/x-ext', key))
      }
    }
  }
  return ok({
    document,
    warnings: warnings.size
      ? [
          'Skipping unused-component removal because preserved external references make reachability uncertain.',
          ...warnings,
        ]
      : [],
  })
}
