import { isAbsolute, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

import { parseJsonPointerSegments } from '@scalar/helpers/json/parse-json-pointer-segments'
import { isObject } from '@scalar/helpers/object/is-object'
import { type DocumentResolver, bundle, visitDocumentNodes } from '@scalar/json-magic/bundle'
import type { DocumentLoadOptions } from '@scalar/json-magic/bundle/plugins/node'
import { convertToLocalRef } from '@scalar/json-magic/helpers/convert-to-local-ref'
import { getId, getSchemas } from '@scalar/json-magic/helpers/get-schemas'
import { getValueByPath } from '@scalar/json-magic/helpers/get-value-by-path'
import { isHttpUrl } from '@scalar/json-magic/helpers/is-http-url'
import { getRaw } from '@scalar/json-magic/magic-proxy'
import { upgrade } from '@scalar/openapi-upgrader'
import { deepClone } from '@scalar/workspace-store/helpers/deep-clone'
import { DOCUMENTATION_BASE_URI } from '@scalar/workspace-store/helpers/documentation-url'
import { resolveSecurityRequirements } from '@scalar/workspace-store/helpers/resolve-security-requirements'
import {
  codeSampleSources,
  loadCodeSampleSources,
  resolveOpenApiDocument,
} from '@scalar/workspace-store/plugins/bundler'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import {
  OpenAPIDocumentSchema,
  type OpenApiDocument,
  SchemaObjectSchema,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import { type KindPosition, getChildKind, referenceTargetSchemas } from './object-kinds'
import { type SchemaPosition, getChildPosition, restoreBooleanSchemas } from './restore-boolean-schemas'

type AttachRefValuesOptions = {
  /** Report external references without linking anything. */
  detectOnly?: boolean
  /** Resolve targets that are missing from the document, such as values coercion dropped. */
  fallback?: {
    /** The uncoerced source document. */
    source: unknown
    /** Keep boolean schemas, which OpenAPI 3.1 introduced, instead of casting them to objects. */
    booleanSchemas: boolean
  }
}

type ResolvedTarget = {
  value: unknown
  /** The base of the resource that contains the target. */
  context: string
  /** Whether the target is part of the walked document rather than the fallback source. */
  linked: boolean
  /** The object schema that coercion applied at this position, if any. */
  schema?: Parameters<typeof coerceValue>[0]
}

/**
 * Link references in a private, bundled document without proxies or expanded copies.
 * JSON Magic owns `$id` and anchor indexing, which keeps local-reference behavior
 * aligned with the external-reference bundler without retaining a second resolver.
 * Non-enumerable links preserve serialization and share recursive schema targets.
 * With `detectOnly`, nothing is linked and the pass only looks for external references.
 * Returns whether external references remain and require bundling.
 */
const attachRefValues = (
  document: unknown,
  schemas = getSchemas(document),
  { detectOnly = false, fallback }: AttachRefValuesOptions = {},
): boolean => {
  // Fallback targets are linked outside the walked tree and can be reached again from it,
  // so one set keeps every object to a single visit.
  const seen = new WeakSet<object>()
  // Large descriptions repeat the same reference strings thousands of times.
  const targets = new Map<string, ResolvedTarget | undefined>()
  // Share one cast copy between every reference of the same kind to the same dropped target.
  const castFallbacks = new WeakMap<object, Map<unknown, unknown>>()
  let hasExternalReferences = false

  const lookUp = (path: string, ref: string): ResolvedTarget => {
    // An empty path is a resource root, unless the fragment is the pointer to the empty key.
    const segments = path === '' && !ref.includes('#/') ? [] : parseJsonPointerSegments(`/${path}`)
    const linked = getValueByPath(document, segments)
    let position: SchemaPosition | undefined = 'document'
    let kind: KindPosition | undefined = 'document'
    let parent = document
    for (const key of segments) {
      position = Array.isArray(parent) ? position : position && getChildPosition(position, key, kind)
      kind = kind && getChildKind(kind, key)
      // Arbitrary extension and example data has not passed an OpenAPI object schema.
      if (position === 'document' && kind === undefined) {
        position = undefined
      }
      parent = getValueByPath(parent, [key]).value
    }
    const schema = getTargetSchema(position, kind)
    if ((linked.value !== undefined && schema !== undefined) || fallback === undefined) {
      return { ...linked, linked: true, schema }
    }
    // The context is the base of the resource that contains the fallback target.
    return { ...getValueByPath(fallback.source, segments), linked: false }
  }

  const resolve = (ref: string, base: string): ResolvedTarget | undefined => {
    const key = `${base}\u0000${ref}`
    if (targets.has(key)) {
      return targets.get(key)
    }

    // JSON Magic has no entry for an empty fragment, which names the root of the current resource.
    const path = ref === '#' ? (schemas.get(base) ?? '') : convertToLocalRef(ref, base, schemas)
    const resolved = path === undefined ? undefined : lookUp(path, ref)

    targets.set(key, resolved)
    return resolved
  }

  // Cast dropped targets like the objects they stand in for, so the renderer never sees uncoerced shapes.
  const castFallback = (
    value: unknown,
    schema: Parameters<typeof coerceValue>[0],
    position: SchemaPosition,
    kind: KindPosition | undefined,
  ): unknown => {
    // OpenAPI 3.1 keeps boolean schemas, and a nested reference is linked once it is walked.
    if (value === undefined || (fallback?.booleanSchemas && position === 'schema' && typeof value === 'boolean')) {
      return value
    }
    if (!isObject(value)) {
      return coerceValue(schema, value)
    }
    const casts = castFallbacks.get(value) ?? new Map<unknown, unknown>()
    castFallbacks.set(value, casts)
    if (!casts.has(schema)) {
      // Cast schema siblings without losing the reference. Other Reference Objects only
      // support summary and description; casting them as their targets would add defaults.
      // Path Item Objects declare their own $ref field, so their siblings are cast normally.
      const reference = typeof value.$ref === 'string' ? value.$ref : undefined
      let cast: unknown
      if (reference === undefined || schema === referenceTargetSchemas.pathItem) {
        cast = coerceValue(schema, value)
      } else if (position === 'schema') {
        cast = { ...coerceValue(SchemaObjectSchema, value), $ref: reference }
      } else {
        cast = {
          $ref: reference,
          ...(typeof value.summary === 'string' ? { summary: value.summary } : {}),
          ...(typeof value.description === 'string' ? { description: value.description } : {}),
        }
      }
      if (fallback?.booleanSchemas) {
        restoreBooleanSchemas(value, cast, position, kind)
      }
      casts.set(schema, cast)
    }
    return casts.get(schema)
  }

  // Schemas are recognized by their position, and every other object by the field that holds it.
  const getTargetSchema = (
    position: SchemaPosition | undefined,
    kind: KindPosition | undefined,
  ): Parameters<typeof coerceValue>[0] | undefined => {
    if (position === 'schema') {
      return SchemaObjectSchema
    }
    return typeof kind === 'string' ? referenceTargetSchemas[kind] : undefined
  }

  const visit = (
    node: unknown,
    context: string,
    position: SchemaPosition | undefined,
    kind: KindPosition | undefined,
  ): void => {
    if (node === null || typeof node !== 'object' || seen.has(node)) {
      return
    }
    seen.add(node)

    // Nested `$id` values redefine the base for relative references and anchors.
    const base = getId(node) ?? context

    if (isObject(node) && typeof node.$ref === 'string') {
      const ref = node.$ref

      if (detectOnly) {
        // JSON Magic only needs to bundle references outside this document's resource index.
        if (ref.split('#')[0] && convertToLocalRef(ref, base, schemas) === undefined) {
          hasExternalReferences = true
        }
      } else if (getTargetSchema(position, kind)) {
        const resolved = resolve(ref, base)
        const expectedSchema = getTargetSchema(position, kind)
        const schema = resolved?.schema === expectedSchema ? undefined : expectedSchema
        // Point to the target instead of copying it into every reference.
        const target = schema ? castFallback(resolved?.value, schema, position ?? 'document', kind) : resolved?.value

        if (target !== undefined) {
          Object.defineProperty(node, '$ref-value', {
            value: target,
            enumerable: false,
            configurable: true,
            writable: true,
          })
        }
        // Fallback targets live outside the walked tree, so link their own references too.
        if (resolved && (!resolved.linked || schema)) {
          visit(target, resolved.context, position, kind)
        }
      }
    }

    // Preserve the nearest resource base while walking into child schemas.
    for (const [key, child] of Object.entries(node)) {
      const childKind = kind && getChildKind(kind, key)
      const childPosition = Array.isArray(node) ? position : position && getChildPosition(position, key, kind)
      visit(child, base, childPosition === 'document' && childKind === undefined ? undefined : childPosition, childKind)
    }
  }
  visit(document, getId(document) ?? '', 'document', 'document')
  return hasExternalReferences
}

export type { DocumentLoadOptions } from '@scalar/json-magic/bundle/plugins/node'

// A relative $self is a URI reference even when the document was retrieved from a local path.
const resolveNodeOpenApiDocument: DocumentResolver = (document, retrievalUri) =>
  resolveOpenApiDocument(document, isAbsolute(retrievalUri) ? pathToFileURL(retrievalUri).href : retrievalUri)

/** Keep the author's URL for the Markdown label while carrying its base through bundling and coercion. */
const rememberExternalDocsBase = (node: Record<string, unknown>, base: string): void => {
  const { externalDocs } = node
  if (isObject(externalDocs) && typeof externalDocs.url === 'string' && isHttpUrl(base)) {
    node.externalDocs = { ...externalDocs, [DOCUMENTATION_BASE_URI]: base }
  }
}

/** Coerce one plain document and keep references linked to shared targets. */
export const loadDocument = async (
  input: OpenApiDocument | Record<string, unknown> | string,
  options: DocumentLoadOptions = {},
): Promise<OpenApiDocument> => {
  const { createDocumentLoader } = await import('@scalar/json-magic/bundle/plugins/node')
  const loader = createDocumentLoader(options)
  // Reference links are attached below, so never mutate the caller's document.
  const { value: raw, origin } =
    typeof input === 'string'
      ? await loader.load(input, 'OpenAPI')
      : { value: deepClone(getRaw(input)), origin: undefined }
  if (!isObject(raw)) {
    throw new Error('Failed to load OpenAPI document')
  }

  // Check identity before upgrading so older descriptions cannot acquire $self semantics.
  // In-memory input has no retrieval URI. Keep the fallback directory's trailing separator
  // so relative identities resolve inside it rather than alongside it.
  const retrievalUri = origin ?? `${resolve(options.basePath ?? '.')}${sep}`
  const referenceOrigin = origin ?? (options.basePath === undefined ? undefined : retrievalUri)
  const entryIdentity = resolveNodeOpenApiDocument(raw, retrievalUri)
  const documentationBase = entryIdentity?.baseUri ?? origin
  // Upgrade before indexing so reference resolution sees one consistent dialect.
  const declaredOpenapiVersion = typeof raw.openapi === 'string' ? raw.openapi : '2.0'
  const isThreeTwo = /^3\.2\.\d+$/.test(declaredOpenapiVersion)
  const { document: upgraded } = upgrade(raw, '3.2', { onIncompatible: 'collect' })
  const upgradedSchemas = getSchemas(upgraded)

  let document = upgraded
  let schemas = upgradedSchemas

  // The local fast path only indexes schema IDs. Let the bundler handle document identities.
  if (entryIdentity || attachRefValues(upgraded, upgradedSchemas, { detectOnly: true })) {
    const errors: string[] = []
    document = await bundle(upgraded, {
      plugins: [...loader.plugins, codeSampleSources()],
      // Example payloads can contain literal $ref keys.
      traversal: 'document',
      origin: referenceOrigin,
      treeShake: false,
      urlMap: isThreeTwo,
      hooks: {
        resolveDocument: (resource, retrievalUri) =>
          resource === upgraded ? entryIdentity : resolveNodeOpenApiDocument(resource, retrievalUri),
        // Each external Path Item can come from a different document.
        onBeforeNodeProcess: (node, { origin: source }) => rememberExternalDocsBase(node, source),
        onResolveError: (node) => errors.push(`Failed to resolve ${node.$ref}`),
      },
    })
    if (errors.length) {
      throw new Error(errors.join('\n'))
    }
    schemas = getSchemas(document)
    // References from nested schema resources can be rewritten to absolute pointers into the entry document.
    if (entryIdentity) {
      schemas.set(entryIdentity.baseUri, '')
    }
  } else {
    await loadCodeSampleSources(document, referenceOrigin ?? '/', loader.plugins)
    if (documentationBase && isHttpUrl(documentationBase)) {
      visitDocumentNodes(document, documentationBase, rememberExternalDocsBase)
    }
  }

  // URI requirements are not $ref fields, so they need the same alias pass as the workspace store.
  // Check the authored version because upgrading older descriptions must not enable URI semantics.
  if (isThreeTwo) {
    await resolveSecurityRequirements(document, { origin: retrievalUri, loaders: loader.plugins })
    schemas = getSchemas(document)
    // The URI pass can add resources, so retain the entry identity in the refreshed index.
    if (entryIdentity) {
      schemas.set(entryIdentity.baseUri, '')
    }
  }

  // Cast the document before linking references. TypeBox clones every value that already
  // matches a union or array schema, and its clone follows all own properties, including
  // non-enumerable `$ref-value` links. On densely linked descriptions, each clone would copy
  // most of the reference graph again, which costs gigabytes of transient memory.
  // Reference branches accept a missing `$ref-value`, and every target is cast in its own
  // position, so one target that fails a strict check can no longer replace the reference.
  const coerced = coerceValue(OpenAPIDocumentSchema, document)
  // Rendering must use the declared version for features added after OpenAPI 3.1.
  coerced['x-original-oas-version'] = declaredOpenapiVersion
  // Server URLs use the retrieval location even when the description declares a different $self.
  if (origin && isHttpUrl(origin)) {
    coerced['x-scalar-original-source-url'] = origin
  }

  // Exported Markdown can be published away from the description. Keep its web base without embedding local paths.
  if (coerced.externalDocs && documentationBase && isHttpUrl(documentationBase)) {
    Object.assign(coerced.externalDocs, { [DOCUMENTATION_BASE_URI]: documentationBase })
  }

  // Boolean schemas were introduced in OpenAPI 3.1; older descriptions retain their existing coercion.
  const booleanSchemas = /^3\.[12]\./.test(declaredOpenapiVersion)
  if (booleanSchemas) {
    restoreBooleanSchemas(document, coerced)
  }

  // Keep extension resources that local and bundled references can target.
  for (const [key, value] of Object.entries(document)) {
    if (key.startsWith('x-') && !(key in coerced)) {
      Object.defineProperty(coerced, key, {
        value,
        enumerable: true,
        configurable: true,
        writable: true,
      })
    }
  }

  // Link references to coerced targets. Targets that coercion dropped fall back to source values,
  // which are cast according to the object kind expected at the reference.
  attachRefValues(coerced, schemas, { fallback: { source: document, booleanSchemas } })

  return coerced
}
