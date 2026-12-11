import { Buffer } from 'node:buffer'
import { resolve } from 'node:path'

import { upgrade as upgradeAsyncApi } from '@scalar/asyncapi-upgrader'
import { isHttpMethod } from '@scalar/helpers/http/is-http-method'
import { parseJsonPointerSegments } from '@scalar/helpers/json/parse-json-pointer-segments'
import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { isObject, isObjectLike } from '@scalar/helpers/object/is-object'
import { type LoaderPlugin, bundle, extensions as bundleExtensions } from '@scalar/json-magic/bundle'
import { fetchUrls, readFiles } from '@scalar/json-magic/bundle/plugins/node'
import { escapeJsonPointer } from '@scalar/json-magic/helpers/escape-json-pointer'
import { formatLoadLocation } from '@scalar/json-magic/helpers/format-load-location'
import { unescapeJsonPointer } from '@scalar/json-magic/helpers/unescape-json-pointer'
import { createMagicProxy, getRaw } from '@scalar/json-magic/magic-proxy'
import { upgrade } from '@scalar/openapi-upgrader'
import { asyncApiObjectSchema } from '@scalar/schemas/asyncapi/3.1'
import type { AsyncApiDocument } from '@scalar/types/asyncapi/3.1'
import { type Schema, coerce } from '@scalar/validation'

import { loadInlineAsyncApiSchemaResources } from '@/helpers/async-api-schema-resources/load-inline'
import { asyncApiChunkGroups } from '@/helpers/asyncapi-chunk-groups'
import {
  CHUNK_INDEX_KEY,
  buildChunkIndex,
  chunkRefTemplates,
  chunkReference,
  encodeSsrComponentName,
  fillChunkRef,
  navigationHeader,
} from '@/helpers/chunk-index'
import { compactUpgradeMetadata } from '@/helpers/compact-upgrade-metadata'
import { createChunkWriter } from '@/helpers/create-chunk-writer'
import { deepClone } from '@/helpers/deep-clone'
import { encodeChunkName } from '@/helpers/encode-chunk-name'
import { forEachPathItemOperation, getResolvedPathItem } from '@/helpers/for-each-path-item-operation'
import { keyOf } from '@/helpers/general'
import { getResolvedRef } from '@/helpers/get-resolved-ref'
import {
  type DocumentLoadResult,
  type OverlaySource,
  getOverlayFileUri,
  loadInlineDocument,
  loadOpenApiOverlays,
} from '@/helpers/load-openapi-overlays'
import { mergeObjects } from '@/helpers/merge-object'
import { normalizeBooleanSchemas } from '@/helpers/normalize-boolean-schemas'
import { resolveSecurityRequirements } from '@/helpers/resolve-security-requirements'
import { createNavigation, traverseAsyncApiDocument } from '@/navigation'
import type { NavigationOptions } from '@/navigation/get-navigation-options'
import { codeSampleSources, loadCodeSampleSources } from '@/plugins/bundler/code-sample-sources'
import { documentationLinks, prepareDocumentationLinks } from '@/plugins/bundler/documentation-links'
import { openApiDocument, resolveOpenApiDocument } from '@/plugins/bundler/openapi-document'
import { upgradeDocuments } from '@/plugins/bundler/upgrade-documents'
import { extensions } from '@/schemas/extensions'
import { isAsyncApiDocument } from '@/schemas/type-guards'
import { coerceValue } from '@/schemas/typebox-coerce'
import {
  type ComponentsObject,
  OpenAPIDocumentSchema,
  type OpenApiDocument,
  type OperationObject,
  type PathsObject,
} from '@/schemas/v3.2/strict/openapi-document'

import type { Workspace, WorkspaceDocumentMeta, WorkspaceMeta } from './schemas/workspace'

const DEFAULT_ASSETS_FOLDER = 'assets'
export const WORKSPACE_FILE_NAME = 'scalar-workspace.json'

type WorkspaceDocumentInput = OverlaySource & {
  name: string
  meta?: WorkspaceDocumentMeta
  /** Overlay 1.2 sources to apply to the authored OpenAPI description in order. */
  overlays?: readonly OverlaySource[]
}

/**
 * How the store loads URL and file documents and everything they reference externally.
 *
 * Either configure the built-in loaders with `allowPrivateNetworks` and `basePath`, or supply your
 * own `loaders`. The two settings only configure the built-in loaders, so they cannot be combined
 * with `loaders`.
 */
type DocumentLoading =
  | {
      /** Allow private-network requests only for trusted input. Defaults to false. */
      allowPrivateNetworks?: boolean
      /** Approved directory for local files. File access is disabled when omitted. */
      basePath?: string
      loaders?: undefined
    }
  | {
      allowPrivateNetworks?: never
      basePath?: never
      /**
       * Loader plugins that replace the built-in URL and file loaders, for callers that apply their
       * own policy (timeouts, size limits, redirects, logging) to every external load.
       *
       * The store then fetches and reads nothing itself: URL and file documents, Overlays, external
       * references, URI security requirements, code sample sources and AsyncAPI schema resources
       * all go through the first loader whose `validate` accepts the location. Only plugins with
       * `type: 'loader'` are used. An empty array disables external loading. The store bundles
       * external references in OpenAPI 3.2 and can load external parameters during OpenAPI 2.0
       * upgrades to identify and convert body or form parameters. External path items in OpenAPI
       * 2.0 and 3.0 stay lazy. External `$ref`s in OpenAPI 3.1 and AsyncAPI remain unresolved on
       * the server. Code sample sources and AsyncAPI schema resources are still loaded.
       *
       * The built-in private-network block and `basePath` confinement do not apply. These loaders
       * are responsible for any network and file rules.
       *
       * If `validate` returns `false` or throws, the next loader is tried. To refuse a location,
       * have the first matching loader return `true` from `validate` and `{ ok: false }` from
       * `exec`. The first matching loader's result is final for that load.
       *
       * A successful `exec` returns `{ ok: true, data, raw }` with a string `raw` and defined
       * parsed `data`. Code sample sources and AsyncAPI schema resources use `{ parseAs: 'text' }`
       * and can return `data: undefined`. The wrapper warns about thrown errors, rejections,
       * and invalid results with a location stripped of URL credentials, query strings, and fragments.
       */
      loaders: readonly LoaderPlugin[]
    }

type CreateServerWorkspaceStoreBase = {
  documents: WorkspaceDocumentInput[]
  meta?: WorkspaceMeta
  navigationOptions?: NavigationOptions
  /** Permissions applied to initial documents, later additions, and external references. */
  documentLoading?: DocumentLoading
  /**
   * Sends the sparse document in its compact form, for documents large enough that the sparse
   * document is itself a cost.
   *
   * It changes the wire shape only. The per-node chunk references under `components` and `paths`
   * are replaced by the `x-scalar-chunk-index` extension, which lists what exists and how a
   * reference to it is spelled, and `x-scalar-navigation` keeps its document entry but leaves its
   * children in a chunk. The client store expands the index as it ingests the document and loads
   * the children on request, so what it holds in memory — and everything reading from it — is
   * exactly what it would have held without this option.
   *
   * `getResolvedDocument()` is unaffected: it carries the whole document and its navigation either
   * way. AsyncAPI documents externalize their channels, operations, and components; compact mode
   * moves their navigation children into a chunk too.
   *
   * @default false
   */
  compact?: boolean
}
type CreateServerWorkspaceStoreProps =
  | ({
      directory?: string
      mode: 'static'
    } & CreateServerWorkspaceStoreBase)
  | ({
      baseUrl: string
      mode: 'ssr'
    } & CreateServerWorkspaceStoreBase)

/** Custom methods must remain distinct even on case-insensitive filesystems. */
const getOperationChunkFilename = (method: string): string =>
  isHttpMethod(method) && method === method.toLowerCase() ? method : `additional-${Buffer.from(method).toString('hex')}`

/**
 * Wraps a document so local `$ref`s resolve while the store inspects it.
 *
 * Navigation building and externalization both read through `getResolvedRef`, which needs the
 * `$ref-value` the magic proxy supplies. Without it a `$ref`'d path item reads as a bare `{ $ref }`,
 * so its operations reach neither the sidebar nor the generated chunks and disappear from the
 * rendered document with no error. This is the same treatment the client store gives every document.
 *
 * Resolution is lazy and local, so this stays synchronous and never fetches. The proxy is only ever
 * read through: everything the store keeps is unwrapped with `getRaw` first, because `$ref-value` is
 * enumerable on a proxy and serializing one would inline every referenced value beside its `$ref`.
 */
const resolveLocalReferences = <T extends object>(document: T): T =>
  createMagicProxy(document as Record<string, never>, {
    documentUri: resolveOpenApiDocument(document, '/')?.baseUri,
  }) as T

/**
 * The keys `@scalar/json-magic` bundling parks external documents under.
 *
 * Sourced straight from the bundler's own `extensions` defaults so the two cannot drift: if bundling
 * ever renames a bucket, this follows without a silent break.
 *
 * Both are needed. `x-ext` holds the bundled documents that rewritten references resolve against,
 * and `x-ext-urls` maps each bucket key back to the URL it came from — `restoreOriginalRefs` reads it
 * to turn the local pointers back into the references the author wrote.
 *
 * Note that both are served: they stay on the stored document and ship in the workspace payload,
 * because the generated chunks keep their `#/x-ext/…` pointers and the client resolves those against
 * the document root. Only the client's export path (`purgeInternalDocumentKeys`) strips them.
 */
const BUNDLED_EXTERNAL_KEYS = [
  bundleExtensions.externalDocuments,
  bundleExtensions.externalDocumentsMappings,
  'x-scalar-upgrade',
  'x-scalar-security-uri-aliases',
  'x-scalar-original-security-keys',
] as const

/**
 * Copies the buckets bundling parks external documents in onto the coerced document.
 *
 * Bundling does not inline an external reference — it moves the target under `x-ext` and rewrites the
 * `$ref` to a local pointer into that bucket. The OpenAPI schema does not model those keys, so
 * coercion drops them and leaves every rewritten reference dangling, which is how a split-file
 * document loses the operations it keeps in its other files.
 *
 * Use the normalized source so external boolean schema targets keep their converted semantics.
 * Changed targets were copied during normalization; unchanged buckets remain shared and are not mutated here.
 */
const preserveBundledExternals = (source: Record<string, unknown>, target: Record<string, unknown>): void => {
  for (const key of BUNDLED_EXTERNAL_KEYS) {
    if (source[key] !== undefined) {
      target[key] = source[key]
    }
  }
}

/**
 * Filters an OpenAPI PathsObject to only include standard HTTP methods.
 * Removes any vendor extensions or other non-HTTP properties.
 *
 * @param paths - The OpenAPI PathsObject to filter
 * @returns A new PathsObject containing only standard HTTP methods
 *
 * @example
 * Input: {
 *   "/users": {
 *     "get": {...},
 *     "x-custom": {...},
 *     "post": {...}
 *   }
 * }
 * Output: {
 *   "/users": {
 *     "get": {...},
 *     "post": {...}
 *   }
 * }
 */
export function filterHttpMethodsOnly(paths: PathsObject): Record<string, Record<string, OperationObject>> {
  const result: Record<string, Record<string, OperationObject>> = {}

  for (const [path, pathItemRef] of Object.entries(paths)) {
    // Paths Object extensions can contain objects that resemble HTTP operations.
    if (path.startsWith('x-')) {
      continue
    }

    const operations = new Map<string, OperationObject>()

    forEachPathItemOperation(pathItemRef, (method, operation) => {
      // Unwrapped because the caller hands us a resolved document. A magic proxy enumerates a
      // virtual `$ref-value`, so storing one would inline every referenced component beside its
      // `$ref` when the chunk is written — and a self-referential schema would never finish
      // serializing. Unwrapping one level is enough: the proxy wraps lazily, so a raw target's
      // children are already raw.
      operations.set(method, getRaw(getResolvedRef(operation) ?? operation))
    })

    if (operations.size > 0) {
      result[path] = Object.fromEntries(operations)
    }
  }

  return result
}

/**
 * Escapes path keys in an OpenAPI PathsObject to be JSON Pointer compatible.
 * This is necessary because OpenAPI paths can contain characters that need to be escaped
 * when used as JSON Pointer references (like '/' and '~').
 *
 * @example
 * Input: { "/users/{id}": { ... } }
 * Output: { "/users~1{id}": { ... } }
 */
export function escapePaths(
  paths: Record<string, Record<string, OperationObject>>,
): Record<string, Record<string, OperationObject>> {
  const result: Record<string, Record<string, OperationObject>> = {}

  Object.keys(paths).forEach((path) => {
    if (paths[path]) {
      result[escapeJsonPointer(path)] = paths[path]
    }
  })

  return result
}

/**
 * Externalizes components by turning them into refs.
 */
export function externalizeComponentReferences(
  document: OpenApiDocument,
  meta: { mode: 'ssr'; name: string; baseUrl: string } | { mode: 'static'; name: string; directory: string },
): Record<string, Record<string, { $ref: string; $global: boolean }>> {
  if (!document.components) {
    return {}
  }

  // Define both dictionary levels as own properties so untrusted keys cannot invoke prototype setters.
  return Object.fromEntries(
    Object.entries(document.components)
      .filter(([, component]) => component && typeof component === 'object')
      .map(([type, component]) => [
        type,
        Object.fromEntries(
          Object.keys(component).map((name) => {
            const ref =
              meta.mode === 'ssr'
                ? `${meta.baseUrl}/${meta.name}/components/${type}/${encodeSsrComponentName(name)}#`
                : `./chunks/${encodeChunkName(meta.name)}/components/${encodeChunkName(type)}/${encodeChunkName(name)}.json#`

            return [name, { '$ref': ref, $global: true }]
          }),
        ),
      ]),
  )
}

/**
 * Externalizes paths operations by turning them into refs.
 */
export function externalizePathReferences(
  document: OpenApiDocument,
  meta: { mode: 'ssr'; name: string; baseUrl: string } | { mode: 'static'; name: string; directory: string },
) {
  const result: Record<string, any> = {}

  if (!document.paths) {
    return result
  }

  Object.entries(document.paths).forEach(([path, pathItemRef]) => {
    if (path.startsWith('x-')) {
      result[path] = getRaw(pathItemRef)
      return
    }

    const pathItem = getResolvedPathItem(pathItemRef)
    if (!pathItem || typeof pathItem !== 'object') {
      return
    }

    const pathItemRecord: Record<string, unknown> = pathItem

    result[path] = {}

    const escapedPath = escapeJsonPointer(path)

    keyOf(pathItemRecord).forEach((type) => {
      if (isHttpMethod(type)) {
        const ref =
          meta.mode === 'ssr'
            ? `${meta.baseUrl}/${meta.name}/operations/${escapedPath}/${type}#`
            : `./chunks/${encodeChunkName(meta.name)}/operations/${encodeChunkName(path)}/${type}.json#`

        result[path][type] = { '$ref': ref, $global: true }
      } else if (type === 'additionalOperations') {
        result[path][type] = Object.fromEntries(
          Object.keys(pathItem.additionalOperations ?? {}).map((method) => [
            method,
            {
              '$ref':
                meta.mode === 'ssr'
                  ? `${meta.baseUrl}/${meta.name}/operations/${escapedPath}/${getOperationChunkFilename(method)}#`
                  : `./chunks/${encodeChunkName(meta.name)}/operations/${encodeChunkName(path)}/${getOperationChunkFilename(method)}.json#`,
              $global: true,
            },
          ]),
        )
      } else if (type !== '$ref' && type !== '$ref-value') {
        // Skip the reference plumbing merged in by getResolvedPathItem. The referenced path item is
        // externalized on its own and its operations are externalized above, so keeping the `$ref`
        // would emit a hybrid entry carrying both a component reference and inlined operation
        // references. `$ref-value` is meant to be virtual and never belongs in a stored document.
        //
        // Unwrapped for the same reason as in filterHttpMethodsOnly: what is kept here is stored.
        result[path][type] = getRaw(pathItemRecord[type])
      }
    })
  })

  return result
}

type ServerWorkspace = Omit<Workspace, 'activeDocument'>

/** The loaders one document is loaded with: every external load the store performs uses only these. */
type DocumentLoaders = {
  /** Loader plugins for external references, code sample sources and AsyncAPI schema resources. */
  plugins: LoaderPlugin[]
  /** Loads a `url` or `path` document input. */
  load: (input: { url: string } | { path: string }) => ReturnType<LoaderPlugin['exec']>
}

/**
 * Treat malformed custom loader results as failed loads so references remain available for retry.
 * Copy parsed results because bundling rewrites references in place, and callers may cache them.
 */
const failSafeLoader = (loader: LoaderPlugin): LoaderPlugin => ({
  type: 'loader',
  validate: (value) => {
    try {
      return loader.validate(value)
    } catch {
      console.warn(`Loader validate failed for ${JSON.stringify(formatLoadLocation(value))}`)
      return false
    }
  },
  exec: async (value, options) => {
    try {
      const result: unknown = await loader.exec(value, options)
      if (!isObjectLike(result) || typeof result.ok !== 'boolean') {
        console.warn(`Loader returned an invalid result for ${JSON.stringify(formatLoadLocation(value))}`)
        return { ok: false }
      }
      if (!result.ok) {
        return typeof result.status === 'number' ? { ok: false, status: result.status } : { ok: false }
      }

      const { raw, data, retrievalUrl } = result
      if (typeof raw !== 'string') {
        console.warn(`Loader returned an invalid raw field for ${JSON.stringify(formatLoadLocation(value))}`)
        return { ok: false }
      }
      const textLoad = options?.parseAs === 'text'
      if (!textLoad && data === undefined) {
        console.warn(`Loader returned an invalid data field for ${JSON.stringify(formatLoadLocation(value))}`)
        return { ok: false }
      }

      // Match the inline document's JSON representation and skip virtual magic-proxy properties.
      const copy = textLoad ? data : JSON.parse(JSON.stringify(data, (_key, value: unknown) => getRaw(value)))
      return {
        ok: true,
        raw,
        data: copy,
        ...(typeof retrievalUrl === 'string' ? { retrievalUrl } : {}),
      }
    } catch {
      console.warn(`Loader exec failed for ${JSON.stringify(formatLoadLocation(value))}`)
      return { ok: false }
    }
  },
})

/** The one place that decides between the caller's loaders and the built-in ones. */
const createDocumentLoaders = (options: DocumentLoading | null = {}): DocumentLoaders => {
  // JavaScript callers can pass `null`, which has always meant the defaults.
  const { loaders, allowPrivateNetworks, basePath } = options ?? {}
  if (loaders) {
    // The bundler only uses loader plugins, so every other load site skips anything else as well.
    const plugins = loaders.filter((plugin) => plugin.type === 'loader').map(failSafeLoader)
    const loadLocation = (location: string): ReturnType<LoaderPlugin['exec']> =>
      plugins.find((plugin) => plugin.validate(location))?.exec(location) ?? Promise.resolve({ ok: false })
    return { plugins, load: (input) => loadLocation('url' in input ? input.url : input.path) }
  }

  const urlLoader = fetchUrls({ blockPrivateNetworks: !allowPrivateNetworks })
  const fileLoader = basePath === undefined ? undefined : readFiles({ basePath })
  return {
    plugins: [urlLoader, ...(fileLoader ? [fileLoader] : [])],
    // A `url` input is only ever fetched and a `path` input only ever read, never the other way round.
    load: (input) =>
      'url' in input ? urlLoader.exec(input.url) : (fileLoader?.exec(input.path) ?? Promise.resolve({ ok: false })),
  }
}

/**
 * Resolves a workspace document from various input sources (URL, local file, or direct document object).
 *
 * @param workspaceDocument - The document input to resolve, which can be:
 *   - A URL to fetch the document from
 *   - A local file path to read the document from
 *   - A direct document object
 *   An input with more than one source loads from `url`, else from `path`; `document` is used only
 *   when neither is present.
 * @param loaders - The loaders from `createDocumentLoaders`, which load `url` and `path` inputs
 * @returns A promise that resolves to an object containing:
 *   - ok: boolean indicating if the resolution was successful
 *   - data: The resolved document data
 *
 * @example
 * const loaders = createDocumentLoaders()
 *
 * // Resolve from URL
 * const urlDoc = await loadDocument({ url: 'https://api.example.com/openapi.json' }, loaders)
 *
 * // Resolve direct document
 * const directDoc = await loadDocument({ document: { openapi: '3.0.0', paths: {} } }, loaders)
 */
function loadDocument(
  workspaceDocument: OverlaySource,
  loaders: DocumentLoaders,
  compose = false,
): Promise<DocumentLoadResult> {
  if ('url' in workspaceDocument || 'path' in workspaceDocument) {
    return loaders.load(workspaceDocument)
  }

  return loadInlineDocument(workspaceDocument.document, compose)
}

const getDocumentSource = (source: OverlaySource, retrievalUrl?: string): string | undefined => {
  if ('url' in source) {
    return retrievalUrl ?? source.url
  }
  return 'path' in source ? source.path : source.documentSource
}

/** Resolves a retrieval URI for comparing Overlay and OpenAPI document identities. */
const getOverlaySourceUri = (source: OverlaySource, retrievalUrl?: string): string | undefined => {
  if (!('url' in source) && 'path' in source) {
    return getOverlayFileUri(source.path)
  }
  return getDocumentSource(source, retrievalUrl)?.split('#', 1)[0]
}

/**
 * Server workspace store interface
 */
export type ServerWorkspaceStore = {
  /**
   * Loads and registers a document in the workspace.
   *
   * Supported inputs include:
   * - `url`: fetch and parse an OpenAPI or AsyncAPI document from a remote URL
   * - `path`: read and parse an OpenAPI or AsyncAPI document from the filesystem
   * - `document`: use an in-memory OpenAPI or AsyncAPI object with an optional `documentSource` base URI
   *
   * An input with more than one of these loads from `url`, else from `path`, and ignores `document`.
   *
   * If loading fails, the document is not added.
   *
   * @example
   * ```ts
   * await store.addDocument({
   *   url: 'https://example.com/openapi.json',
   *   name: 'petstore',
   * })
   *
   * await store.addDocument({
   *   path: './specs/billing.yaml',
   *   name: 'billing',
   * })
   * ```
   *
   * @param input - Source and metadata used to load and register the document
   */
  addDocument: (input: WorkspaceDocumentInput, navigationOptions?: NavigationOptions) => Promise<void>
  /**
   * Generates chunk files for all loaded documents.
   *
   * Only available in `static` mode. Writes chunk files for:
   * - workspace metadata
   * - components (schemas, parameters, responses, etc.)
   * - operations (grouped by path and HTTP method)
   *
   * After generation, workspace references point to relative file paths.
   *
   * @example
   * ```ts
   * const store = await createServerWorkspaceStore({
   *   mode: 'static',
   *   outputPath: './dist/workspace',
   *   meta: { title: 'Docs' },
   * })
   *
   * await store.generateWorkspaceChunks()
   * ```
   *
   * @throws {Error} If called when mode is not 'static'
   */
  generateWorkspaceChunks: () => Promise<void>
  /**
   * Returns the current workspace payload.
   *
   * The payload contains workspace metadata plus sparse documents whose heavy
   * sections are replaced by references:
   * - in `ssr` mode, references resolve from in-memory assets
   * - in `static` mode, references point to generated chunk files
   *
   * @example
   * ```ts
   * const workspace = store.getWorkspace()
   *
   * // Read available document names
   * const names = Object.keys(workspace.documents)
   * ```
   *
   * @returns Workspace metadata and document references used by the client
   */
  getWorkspace: () => ServerWorkspace
  /**
   * Resolves a chunk by JSON Pointer.
   *
   * Pointers can target component and operation chunks for loaded documents.
   * Returns `undefined` when the pointer does not resolve.
   *
   * @example
   * ```ts
   * // Resolve a component chunk
   * const userSchema = store.get('#/petstore/components/schemas/User')
   *
   * // Resolve an operation chunk
   * const listPets = store.get('#/petstore/operations/pets/get')
   * ```
   *
   * @param pointer - JSON Pointer to the desired chunk
   * @returns The resolved chunk, or `undefined` when not found
   */
  get: (pointer: string) => unknown
  /**
   * Returns a document whole, with local references resolving, for rendering on the server.
   *
   * `getWorkspace()` hands back the sparse document: every component and operation is a reference
   * to a chunk, which is what the browser wants so it can load only what a page needs. A server
   * render wants the opposite — the complete document, read through one reference, with `$ref-value`
   * resolving locally and nothing fetched. That is the document the store built its navigation and
   * chunks from, so this is that object rather than a second copy: it shares the components and
   * operations the chunks are written from, and carries the same metadata and navigation as the
   * sparse document.
   *
   * It is a magic proxy, never reactive, so reading it costs a property lookup and a pointer
   * resolution. Use `getRaw` to serialize it: `$ref-value` is enumerable on the proxy and would
   * inline every referenced value beside its `$ref`.
   *
   * @example
   * ```ts
   * const document = store.getResolvedDocument('petstore')
   *
   * // A real operation, not a chunk reference
   * document?.paths?.['/pets']?.get
   * ```
   *
   * @param name - The document name it was added under
   * @returns The resolved document, or `undefined` when no document has that name
   */
  getResolvedDocument: (name: string) => ServerWorkspace['documents'][string] | undefined
}

/**
 * Create server state workspace store
 */
export async function createServerWorkspaceStore(
  workspaceProps: CreateServerWorkspaceStoreProps,
): Promise<ServerWorkspaceStore> {
  /**
   * Base workspace document containing essential metadata and document references.
   *
   * This workspace document provides the minimal information needed for initial rendering.
   * All components and path operations are replaced with references to enable lazy loading.
   *
   * In SSR mode, references point to API endpoints.
   * In static mode, references point to filesystem chunks.
   */
  const workspace: ServerWorkspace = {
    ...workspaceProps.meta,
    documents: {},
  }

  /**
   * A map of document chunks that can be loaded asynchronously by the client.
   * Each document is split into components and operations to enable lazy loading.
   * The keys are document names and values contain the components and operations
   * for that document.
   */
  const assets: Record<
    string,
    {
      asyncapi?: Record<string, Record<string, unknown>>
      components?: ComponentsObject
      operations?: Record<string, Record<string, OperationObject>>
      /** Only in compact mode, where the navigation children travel as a chunk. */
      navigation?: unknown
    }
  > = {}

  /**
   * Each document whole, for `getResolvedDocument`.
   *
   * Written at the same point as `workspace.documents`, after everything that can throw, so a failed
   * add leaves neither map with a half-processed entry.
   */
  const resolvedDocuments: Record<string, ServerWorkspace['documents'][string]> = {}

  /**
   * Adds an AsyncAPI document to the workspace.
   *
   * Channels, operations and components become global chunk references. References inside each
   * chunk retain their document-relative pointers so shared and recursive dependencies resolve
   * against the same root. The whole document remains available for server rendering.
   *
   * @param document - The AsyncAPI document to process and add
   * @param meta - The document name plus any metadata to merge onto the stored document
   */
  const addAsyncApiDocumentSync = (
    document: AsyncApiDocument,
    { name, documentMeta }: { name: string; documentMeta: WorkspaceDocumentMeta },
    navigationOptions?: NavigationOptions,
  ) => {
    // Capture the original version before the upgrader bumps `asyncapi` to the latest.
    const originalAasVersion = document.asyncapi

    // Clone first: the upgrader and the traversal both write to the document they are handed, and
    // the caller may keep using the object it passed in.
    // The upgrader is typed against the loose `UnknownObject` shape; the result is a valid 3.x
    // AsyncAPI document, so cast it back.
    const asyncApiDocument = upgradeAsyncApi(deepClone(document)) as AsyncApiDocument

    // Coerced against the AsyncAPI schema for the same reason the OpenAPI path coerces against its
    // own: the traversal and every consumer downstream expect a normalized document. Skipping it
    // leaves `info` missing on a partial document (which the traversal reads unguarded) and passes
    // shapes like `channels: null` straight through to the browser. Merged rather than assigned, so
    // nothing the schema does not model is dropped.
    mergeObjects(asyncApiDocument, coerce<Schema>(asyncApiObjectSchema, deepClone(asyncApiDocument)))

    // Traversed before the spread below: its last act is a top-level `x-scalar-order` write on the
    // document, and a snapshot taken first would both miss it and preserve whatever stale order the
    // input arrived with.
    const navigation = traverseAsyncApiDocument(
      name,
      // Resolved so the traversal can follow references the same way the client store does. A
      // channel names its messages by `$ref` into `components.messages`, and an unresolved
      // traversal falls back to the map key — so the sidebar reads `planetCreated` where the
      // rendered page reads "Planet Created".
      resolveLocalReferences(asyncApiDocument),
      navigationOptions ?? workspaceProps.navigationOptions,
    )

    const whole = {
      ...documentMeta,
      ...asyncApiDocument,
      'x-original-aas-version': originalAasVersion,
      [extensions.document.navigation]: navigation,
    }
    delete (whole as Record<string, unknown>)['openapi']

    const options =
      workspaceProps.mode === 'static'
        ? { mode: 'static' as const, name }
        : { mode: 'ssr' as const, name, baseUrl: workspaceProps.baseUrl }
    const refs = chunkRefTemplates(options)
    const asyncapi: Record<string, Record<string, unknown>> = {}
    const resolvedComponents = getRaw(getResolvedRef(resolveLocalReferences(asyncApiDocument).components))
    const groups = asyncApiChunkGroups({ ...asyncApiDocument, components: resolvedComponents })
    const externalize = (
      section: string,
      entries: Record<string, unknown> = {},
    ): Record<string, { $ref: string; $global: true }> => {
      const chunks: Record<string, unknown> = {}
      const references = Object.entries(entries).map(([key, value]) => {
        const group = groups.get(`${section}/${key}`)
        const filename = group ?? key
        if (group) {
          const values = (chunks[escapeJsonPointer(group)] ??= {}) as Record<string, unknown>
          Object.defineProperty(values, key, { value, enumerable: true, configurable: true, writable: true })
        } else {
          Object.defineProperty(chunks, escapeJsonPointer(key), {
            value,
            enumerable: true,
            configurable: true,
            writable: true,
          })
        }
        const fragment = group ? `#/${encodeURIComponent(escapeJsonPointer(key))}` : '#'
        return [
          key,
          chunkReference(
            workspaceProps.mode === 'static'
              ? `./chunks/${encodeChunkName(name)}/asyncapi/${section}/${encodeChunkName(filename)}.json${fragment}`
              : `${workspaceProps.baseUrl}/${name}/asyncapi/${section}/${encodeURIComponent(escapeJsonPointer(filename))}${fragment}`,
          ),
        ]
      })
      asyncapi[section] = chunks
      return Object.fromEntries(references)
    }
    const components = Object.fromEntries(
      Object.entries(resolvedComponents ?? {}).map(([type, entries]) => [
        type,
        type === 'servers' || type === 'securitySchemes'
          ? entries
          : externalize(`components-${type}`, entries as Record<string, unknown>),
      ]),
    )
    asyncapi.models = Object.fromEntries(
      Object.entries(resolvedComponents?.schemas ?? {}).map(([key, value]) => [escapeJsonPointer(key), value]),
    )
    const channels = externalize('channels', asyncApiDocument.channels)
    const operations = externalize('operations', asyncApiDocument.operations)
    assets[name] = {
      asyncapi,
      ...(workspaceProps.compact ? { navigation } : {}),
    }
    workspace.documents[name] = {
      ...whole,
      components,
      channels,
      operations,
      ...(workspaceProps.compact
        ? {
            [extensions.document.navigation]: navigationHeader(navigation),
            [extensions.document.navigationChunk]: fillChunkRef(refs.navigation),
          }
        : {}),
    } as ServerWorkspace['documents'][string]
    resolvedDocuments[name] = resolveLocalReferences(whole)
  }

  /**
   * Adds a new document to the workspace.
   *
   * This function processes an OpenAPI document by:
   * 1. Converting it to OpenAPI 3.1 format if needed
   * 2. Separating it into reusable components and path operations
   * 3. Externalizing references based on the workspace mode (SSR or static)
   * 4. Adding the processed document to the workspace with its metadata
   *
   * The resulting document contains minimal information with externalized references
   * that will be resolved on-demand through the workspace's get() method.
   *
   * @param document - The OpenAPI document to process and add
   * @param meta - Document metadata containing the required name and optional settings
   */
  const addDocumentSync = (
    document: Record<string, unknown>,
    meta: { name: string } & WorkspaceDocumentMeta,
    navigationOptions?: NavigationOptions,
  ) => {
    const { name, ...documentMeta } = meta

    // AsyncAPI documents get their own ingestion path, mirroring the client store. The OpenAPI
    // upgrade and coerce steps would strip `channels` and `operations`, inject an empty
    // `openapi: ''` that breaks the type discriminator, and add an empty `paths` object.
    if (isAsyncApiDocument(document)) {
      addAsyncApiDocumentSync(document, { name, documentMeta }, navigationOptions)
      return
    }

    const originalOpenapiVersion = document['x-original-oas-version'] ?? document.openapi ?? document.swagger
    const upgradedDocument = upgrade(document, '3.1')
    // Copy only containers changed by normalization; unchanged x-ext graphs remain shared.
    const normalizedDocument = normalizeBooleanSchemas(upgradedDocument)
    const documentV3 = coerceValue(OpenAPIDocumentSchema, {
      ...normalizedDocument,
      ...(originalOpenapiVersion !== upgradedDocument.openapi
        ? { 'x-original-oas-version': originalOpenapiVersion }
        : {}),
    })
    preserveBundledExternals(normalizedDocument, documentV3)

    // Everything that inspects the document reads through this; everything that stores a piece of it
    // stores the raw `documentV3` or a `getRaw` of the piece.
    const resolvedDocument = resolveLocalReferences(documentV3)

    // add the assets
    const documentAssets: (typeof assets)[string] = {
      // Components need no resolution: they are externalized as authored, and the client resolves the
      // references inside them the same way it resolves the ones this store leaves behind.
      components: documentV3.components,
      operations:
        resolvedDocument.paths &&
        escapePaths(
          Object.fromEntries(
            Object.entries(filterHttpMethodsOnly(resolvedDocument.paths)).map(([path, operations]) => [
              path,
              workspaceProps.mode === 'ssr'
                ? Object.fromEntries(
                    Object.entries(operations).map(([method, operation]) => [
                      getOperationChunkFilename(method),
                      operation,
                    ]),
                  )
                : operations,
            ]),
          ),
        ),
    }
    assets[meta.name] = documentAssets

    const options =
      workspaceProps.mode === 'ssr'
        ? { mode: workspaceProps.mode, name, baseUrl: workspaceProps.baseUrl }
        : { mode: workspaceProps.mode, name, directory: workspaceProps.directory ?? DEFAULT_ASSETS_FOLDER }

    const components = externalizeComponentReferences(documentV3, options)
    const paths = externalizePathReferences(resolvedDocument, options)

    // Build the sidebar entries
    const navigation = createNavigation(name, resolvedDocument, navigationOptions ?? workspaceProps.navigationOptions)

    // The document is now a minimal version with externalized references to components and operations.
    // These references will be resolved asynchronously when needed through the workspace's get() method.
    if (workspaceProps.compact) {
      const refs = chunkRefTemplates(options)

      // The navigation joins the chunks, so `get()` and the generated chunk files can serve it. The
      // whole tree is served, header included, so a chunk stands on its own the way every other one
      // does; the client keeps the children and already holds the header.
      documentAssets.navigation = navigation

      // `components` and `paths` are dropped from the document: the index carries every reference
      // that was in them, plus the path-item keys that were never externalized.
      const { components: _components, paths: _paths, ...documentWithoutChunkedSections } = documentV3

      // Cast because a compact document is a wire form rather than a document: its two chunked
      // sections are absent and its navigation children are elsewhere, both of which the client
      // undoes — the sections as it ingests the document, the children when they are asked for.
      workspace.documents[meta.name] = {
        ...documentMeta,
        ...documentWithoutChunkedSections,
        [CHUNK_INDEX_KEY]: buildChunkIndex({ mode: options.mode, refs, components, paths }),
        [extensions.document.navigation]: navigationHeader(navigation),
        [extensions.document.navigationChunk]: fillChunkRef(refs.navigation),
      } as unknown as ServerWorkspace['documents'][string]
    } else {
      workspace.documents[meta.name] = {
        ...documentMeta,
        ...documentV3,
        components,
        paths,
        [extensions.document.navigation]: navigation,
      }
    }

    // The same document without the externalization, for server rendering. A shallow spread, so the
    // components and operations are the objects the chunks are written from rather than copies.
    resolvedDocuments[meta.name] = resolveLocalReferences({
      ...documentMeta,
      ...documentV3,
      [extensions.document.navigation]: navigation,
    })
  }

  /**
   * Adds a new document to the workspace asynchronously.
   *
   * This function:
   * 1. Loads the document using the provided input
   * 2. Checks if the document loaded successfully
   * 3. If successful, adds the document to the workspace using addDocumentSync
   *
   * @param input - The document input containing the document source and metadata
   */
  const addDocument: ServerWorkspaceStore['addDocument'] = async (input, navigationOptions) => {
    // The document name is used as a key on plain maps.
    if (input.name === '__proto__') {
      console.warn(`Invalid server workspace document name: "${input.name}"`)
      return
    }

    try {
      const documentLoaders = createDocumentLoaders(workspaceProps.documentLoading)
      const document = await loadDocument(input, documentLoaders, Boolean(input.overlays?.length))

      if (!document.ok) {
        console.warn(`Failed to load document "${input.name}"`)
        return
      }

      let loaded = document.data as Record<string, unknown>
      if (input.overlays?.length) {
        if (!isObject(loaded) || isAsyncApiDocument(loaded)) {
          throw new Error('Overlays require an OpenAPI description')
        }
        const composed = await loadOpenApiOverlays(
          { ...document, data: loaded, sourceUri: getOverlaySourceUri(input, document.retrievalUrl) },
          input.overlays,
          (source) => loadDocument(source, documentLoaders, true),
          getOverlaySourceUri,
        )
        loaded = composed.document
      }
      const isThreeTwo = typeof loaded.openapi === 'string' && /^3\.2\.\d+$/.test(loaded.openapi)
      // URI resolution adds working aliases; keep the caller's authored object unchanged.
      const data: Record<string, unknown> = JSON.parse(JSON.stringify(loaded))
      const origin = getDocumentSource(input, document.retrievalUrl)
      const loaders = documentLoaders.plugins
      if (loaded.swagger === '2.0' || (typeof loaded.openapi === 'string' && loaded.openapi.startsWith('3.0.'))) {
        await bundle(data, {
          origin,
          traversal: 'document',
          // Relocated local pointers must be rewritten before components become server chunks.
          // External fragments remain lazy and retain their original owning dialect.
          preserveReference: (ref) => !ref.startsWith('#'),
          treeShake: false,
          plugins: [upgradeDocuments(loaded.openapi ?? loaded.swagger), documentationLinks(), ...loaders],
        })
        compactUpgradeMetadata(data)
      }
      if (isThreeTwo) {
        await bundle(data, {
          traversal: 'document',
          origin,
          treeShake: false,
          urlMap: true,
          plugins: [
            upgradeDocuments(loaded.openapi ?? loaded.swagger),
            codeSampleSources(),
            openApiDocument(),
            documentationLinks(),
            ...loaders,
          ],
        })
        await resolveSecurityRequirements(data, { origin, loaders })
      } else if (isAsyncApiDocument(data)) {
        await loadInlineAsyncApiSchemaResources(resolveLocalReferences(data), origin ?? '/', loaders)
      } else {
        prepareDocumentationLinks(data, origin)
        await loadCodeSampleSources(data, origin ?? '/', loaders)
      }
      // Only synchronous registration can modify the assets. Capture their current state
      // here so a failed load cannot roll back another add that finished while this one waited.
      const assetsBeforeAdd = getOwnEntry(assets, input.name)
      try {
        addDocumentSync(
          data,
          { ...(origin ? { 'x-scalar-original-source-url': origin } : {}), ...input.meta, name: input.name },
          navigationOptions,
        )
      } catch (error) {
        if (assetsBeforeAdd === undefined) {
          delete assets[input.name]
        } else {
          assets[input.name] = assetsBeforeAdd
        }
        throw error
      }
    } catch (error) {
      // Honours the contract above: a document that cannot be processed is skipped rather than
      // taking the workspace with it, since the initial documents are ingested together and one
      // malformed description should not fail an entire documentation build. Loading is inside the
      // try too, so a document that cannot even be serialized is skipped the same way.
      console.warn('Failed to process document', input.name, error)
    }
  }

  // Load and process all initial documents in parallel
  await Promise.all(workspaceProps.documents.map((document) => addDocument(document)))

  return {
    generateWorkspaceChunks: async () => {
      if (workspaceProps.mode !== 'static') {
        throw 'Mode has to be set to `static` to generate filesystem workspace chunks'
      }

      // Write the workspace document
      const basePath = resolve(workspaceProps.directory ?? DEFAULT_ASSETS_FOLDER)
      const writeChunk = await createChunkWriter(basePath)
      await writeChunk([WORKSPACE_FILE_NAME], workspace)

      for (const [name, { components, operations, navigation, asyncapi }] of Object.entries(assets)) {
        // Only compact documents chunk their navigation; otherwise it stays whole on the document.
        if (navigation !== undefined) {
          await writeChunk(['chunks', encodeChunkName(name), 'navigation.json'], navigation)
        }

        if (asyncapi) {
          for (const [section, entries] of Object.entries(asyncapi)) {
            for (const [key, value] of Object.entries(entries)) {
              await writeChunk(
                [
                  'chunks',
                  encodeChunkName(name),
                  'asyncapi',
                  section,
                  `${encodeChunkName(unescapeJsonPointer(key))}.json`,
                ],
                value,
              )
            }
          }
        }

        if (components) {
          for (const [type, component] of Object.entries(components)) {
            for (const [key, value] of Object.entries(component)) {
              await writeChunk(
                ['chunks', encodeChunkName(name), 'components', encodeChunkName(type), `${encodeChunkName(key)}.json`],
                value,
              )
            }
          }
        }

        if (operations) {
          for (const [path, methods] of Object.entries(operations)) {
            for (const [method, operation] of Object.entries(methods)) {
              await writeChunk(
                [
                  'chunks',
                  encodeChunkName(name),
                  'operations',
                  encodeChunkName(unescapeJsonPointer(path)),
                  `${getOperationChunkFilename(method)}.json`,
                ],
                operation,
              )
            }
          }
        }
      }
    },
    getWorkspace: () => {
      return workspace
    },
    getResolvedDocument: (name) => getOwnEntry(resolvedDocuments, name),
    get: (pointer: string) => {
      const pointerPath = (() => {
        if (pointer.startsWith('#')) {
          return pointer.slice(1)
        }

        if (pointer.startsWith('/')) {
          return pointer
        }

        try {
          return new URL(pointer).pathname
        } catch {
          return pointer
        }
      })()

      // Keep the path segments escaped cuz we store them on the filesystem as escaped sequences
      const segments = pointerPath.split('/').slice(1)
      const path =
        segments[1] === 'asyncapi'
          ? segments.map((segment) =>
              escapeJsonPointer(decodeURIComponent(segment).replaceAll('~1', '/').replaceAll('~0', '~')),
            )
          : parseJsonPointerSegments(
              segments[1] === 'components' && !pointer.startsWith('#')
                ? `/${segments
                    .map((segment) => {
                      try {
                        return decodeURIComponent(segment)
                      } catch {
                        return segment
                      }
                    })
                    .join('/')}`
                : pointerPath,
            ).map((segment, index) =>
              segments[1] === 'components' && index >= 3 ? segment : escapeJsonPointer(segment),
            )
      return path.reduce<unknown>(
        (value, segment) => (isObjectLike(value) ? getOwnEntry(value, segment) : undefined),
        assets,
      )
    },
    addDocument,
  }
}
