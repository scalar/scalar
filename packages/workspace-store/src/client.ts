import { upgrade as upgradeAsyncApi } from '@scalar/asyncapi-upgrader'
import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { getValueAtPath } from '@scalar/helpers/object/get-value-at-path'
import { isObject } from '@scalar/helpers/object/is-object'
import { preventPollution } from '@scalar/helpers/object/prevent-pollution'
import { generateHash } from '@scalar/helpers/string/generate-hash'
import { measureAsync, measureSync } from '@scalar/helpers/testing/measure'
import { makeUrlAbsolute } from '@scalar/helpers/url/make-url-absolute'
import { type LoaderPlugin, bundle } from '@scalar/json-magic/bundle'
import { fetchUrls } from '@scalar/json-magic/bundle/plugins/browser'
import { type Difference, apply, diff, merge } from '@scalar/json-magic/diff'
import { createMagicProxy, getRaw } from '@scalar/json-magic/magic-proxy'
import { asyncApiObjectSchema } from '@scalar/schemas/asyncapi/3.1'
import type { Record } from '@scalar/typebox'
import { Value } from '@scalar/typebox/value'
import type { AsyncApiDocument } from '@scalar/types/asyncapi/3.1'
import { type Schema, coerce } from '@scalar/validation'
import type { PartialDeep } from 'type-fest'
import { reactive } from 'vue'
import YAML from 'yaml'

import { type AuthStore, createAuthStore } from '@/entities/auth'
import { type HistoryStore, createHistoryStore } from '@/entities/history'
import type { OperationMeta } from '@/events/definitions/operation'
import { loadInlineAsyncApiSchemaResources } from '@/helpers/async-api-schema-resources/load-inline'
import {
  type AsyncApiSchemaResourceResolver,
  createAsyncApiSchemaResourceResolver,
} from '@/helpers/async-api-schema-resources/resolver'
import { createNativeSchemaEditTracker } from '@/helpers/async-api-schema-resources/track-edits'
import { asyncApiModelChunkReference } from '@/helpers/asyncapi-model-chunk-reference'
import { chunkReference, expandChunkIndex } from '@/helpers/chunk-index'
import { compactUpgradeMetadata } from '@/helpers/compact-upgrade-metadata'
import type { OverlayDiagnostic } from '@/helpers/compose-openapi-overlays'
import { deepClone } from '@/helpers/deep-clone'
import { createDetectChangesProxy } from '@/helpers/detect-changes-proxy'
import { bumpDocumentRevision, getDocumentRevision } from '@/helpers/document-revision'
import { getDocumentationBaseUri } from '@/helpers/documentation-url'
import { type ExternalExampleResolver, createExternalExampleResolver } from '@/helpers/external-examples'
import { type UnknownObject, safeAssign } from '@/helpers/general'
import { getFetch } from '@/helpers/get-fetch'
import { type RefNode, getResolvedRef } from '@/helpers/get-resolved-ref'
import {
  type DocumentLoadResult,
  type OverlaySource,
  getOverlayFileUri,
  isComposedDocumentHash,
  loadInlineDocument,
  loadOpenApiOverlays,
  loadUrlWithRetrievalUri,
} from '@/helpers/load-openapi-overlays'
import { mergeObjects } from '@/helpers/merge-object'
import { migrateServerSelections } from '@/helpers/migrate-server-selections'
import { normalizeBooleanSchemas } from '@/helpers/normalize-boolean-schemas'
import { createOverridesProxy, unpackOverridesProxy } from '@/helpers/overrides-proxy'
import { resolveSecurityRequirements, restoreSecurityRequirements } from '@/helpers/resolve-security-requirements'
import { type RequestBodyBaselines, snapshotRequestBodies } from '@/helpers/snapshot-request-bodies'
import { unpackProxyObject, unpackProxyShallow } from '@/helpers/unpack-proxy'
import { createNavigation, traverseAsyncApiDocument, traversePluginDocument } from '@/navigation'
import type { NavigationOptions } from '@/navigation/get-navigation-options'
import {
  externalValueResolver,
  loadingStatus,
  normalizeAuthSchemes,
  normalizeRefs,
  openApiDocument,
  refsEverywhere,
  removeExtraScalarKeys,
  resolveOpenApiDocument,
  restoreOriginalRefs,
  syncPathParameters,
} from '@/plugins/bundler'
import { asyncApiSchemaResources } from '@/plugins/bundler/async-api-schema-resources'
import { codeSampleSources } from '@/plugins/bundler/code-sample-sources'
import {
  documentationLinks,
  prepareDocumentationLinks,
  prepareNavigationDocumentationLinks,
  removeDocumentationBases,
} from '@/plugins/bundler/documentation-links'
import { extensions } from '@/schemas/extensions'
import type { InMemoryWorkspace } from '@/schemas/inmemory-workspace'
import type { TraversedDocument } from '@/schemas/navigation'
import {
  type DocumentTypeDefinition,
  PLUGIN_DOCUMENT_TYPE_KEY,
  type PluginDocument,
  findDocumentType,
} from '@/schemas/plugin-document'
import { isAsyncApiDocument, isOpenApiDocument } from '@/schemas/type-guards'
import { generateSchema } from '@/schemas/v3.2/openapi'
import { recursiveRef } from '@/schemas/v3.2/openapi/reference'
import type { RequestBodyObject } from '@/schemas/v3.2/strict/openapi-document'
import {
  OpenAPIDocumentSchema as OpenAPIDocumentSchemaStrict,
  type OpenAPIExtensions,
  type OpenApiDocument,
} from '@/schemas/v3.2/strict/openapi-document'
import type {
  DocumentMetaExtensions,
  Workspace,
  WorkspaceDocument,
  WorkspaceDocumentMeta,
  WorkspaceExtensions,
  WorkspaceMeta,
} from '@/schemas/workspace'
import type { WorkspaceSpecification } from '@/schemas/workspace-specification'
import type { WorkspacePlugin, WorkspaceStateChangeEvent } from '@/workspace-plugin'

import { upgradeDocuments } from './plugins/bundler/upgrade-documents'

/**
 * Maximum number of external references and example `externalValue`s fetched at once while bundling
 * a document. Keeps large documents (which can reference thousands of external examples) from opening
 * an unbounded number of connections on load.
 */
const EXTERNAL_FETCH_CONCURRENCY_LIMIT = 10

/** Removes the reserved key before assignment can change a workspace map's prototype. */
const omitReservedWorkspaceKey = <T extends object | null | undefined>(source: T): T => {
  if (!source || !Object.hasOwn(source, '__proto__')) {
    return source
  }

  console.warn('Ignoring reserved workspace key "__proto__".')
  // Copy before filtering so the caller retains its original snapshot.
  const copy = { ...source }
  Reflect.deleteProperty(copy, '__proto__')
  return copy
}

type ExtraDocumentConfigurations = Record<
  string,
  {
    fetch: WorkspaceDocumentMetaInput['fetch']
  }
>

/**
 * Input type for workspace document metadata and configuration.
 * This type defines the required and optional fields for initializing a document in the workspace.
 */
type WorkspaceDocumentMetaInput = {
  /** Optional metadata about the document like title, description, etc */
  meta?: WorkspaceDocumentMeta
  /** Required unique identifier for the document */
  name: string
  /** Overlay 1.2 sources to apply to the authored OpenAPI description in order. */
  overlays?: readonly OverlaySource[]
  /** Overrides for the document */
  overrides?: PartialDeep<OpenApiDocument>
  /** Optional custom fetch implementation to use when retrieving the document. By default the global fetch implementation will be used */
  fetch?: (input: string | URL | globalThis.Request, init?: RequestInit) => Promise<Response>
}

/**
 * Represents a document that is loaded from a URL.
 * This type extends WorkspaceDocumentMetaInput to include URL-specific properties.
 */
export type UrlDoc = {
  /** URL to fetch the OpenAPI document from */
  url: string
  /** Already fetched response for this URL. Its body is consumed instead of fetching the initial document. */
  response?: Response
} & WorkspaceDocumentMetaInput

/**
 * Represents a document that is loaded from a URL.
 * This type extends WorkspaceDocumentMetaInput to include URL-specific properties.
 */
export type FileDoc = {
  /** Path to the local file to read the OpenAPI document from */
  path: string
} & WorkspaceDocumentMetaInput

/** Represents a document that is provided directly as an object rather than loaded from a URL */
export type ObjectDoc = {
  /** The OpenAPI document object containing the API specification */
  document: Record<string, unknown>
  /** Base URI for relative references in an in-memory document. */
  documentSource?: string
} & WorkspaceDocumentMetaInput

/**
 * Union type representing the possible input formats for a workspace document:
 * - UrlDoc: Document loaded from a URL with optional fetch configuration
 * - ObjectDoc: Direct document object with metadata
 */
export type WorkspaceDocumentInput = UrlDoc | ObjectDoc | FileDoc

/**
 * Resolves a workspace document from various input sources (URL, local file, or direct document object).
 *
 * @param workspaceDocument - The document input to resolve, which can be:
 *   - A URL to fetch the document from
 *   - A direct document object
 * @returns A promise that resolves to an object containing:
 *   - ok: boolean indicating if the resolution was successful
 *   - data: The resolved document data
 *
 * @example
 * // Resolve from URL
 * const urlDoc = await loadDocument({ name: 'api', url: 'https://api.example.com/openapi.json' })
 *
 * // Resolve direct document
 * const directDoc = await loadDocument({
 *   name: 'inline',
 *   document: { openapi: '3.0.0', paths: {} }
 * })
 */
function loadDocument(
  workspaceDocument: OverlaySource & {
    fetch?: WorkspaceDocumentMetaInput['fetch']
    response?: Response
    captureRetrievalUri?: boolean
    snapshotInline?: boolean
    /** A file loader plugin for resolving local file references (for non browser environments) */
    fileLoader?: LoaderPlugin
  },
): Promise<DocumentLoadResult> {
  if ('url' in workspaceDocument) {
    const { response, url, captureRetrievalUri } = workspaceDocument
    const fetch = response ? () => Promise.resolve(response) : workspaceDocument.fetch
    if (captureRetrievalUri) {
      return loadUrlWithRetrievalUri(url, (transport) => fetchUrls({ fetch: transport }), fetch ?? globalThis.fetch)
    }
    return fetchUrls({ fetch }).exec(url)
  }

  if ('path' in workspaceDocument) {
    const loader = workspaceDocument.fileLoader
    if (!loader) {
      console.error('No loader provided for loading files')
      return Promise.resolve({
        ok: false,
      })
    }
    return loader.exec(workspaceDocument.path)
  }

  return loadInlineDocument(workspaceDocument.document, workspaceDocument.snapshotInline ?? false)
}

/**
 * Returns the base source of a workspace document if it was loaded from a URL or file.
 * If the document was loaded from a file, returns the path to the file.
 * If the document was provided directly as an object, returns undefined.
 * Which can be used to resolve relative references in the document.
 *
 * @param input - The workspace document input (either UrlDoc or ObjectDoc)
 * @returns The URL string if present, otherwise undefined
 */
const getDocumentSource = (input: OverlaySource, retrievalUrl?: string): string | undefined => {
  if ('url' in input) {
    // Match browser fetch resolution, including a page's <base href>.
    return makeUrlAbsolute(retrievalUrl ?? input.url, {
      baseUrl: typeof document === 'undefined' ? undefined : document.baseURI,
    })
  }
  if ('path' in input) {
    return input.path
  }
  if ('document' in input) {
    const originalSource = input.document['x-scalar-original-source-url']
    return input.documentSource ?? (typeof originalSource === 'string' ? originalSource : undefined)
  }
  return undefined
}

/**
 * Resolves the identity of a source without changing how the store loads it.
 */
const getOverlaySourceUri = (input: OverlaySource, source: string | undefined): string | undefined => {
  if ('path' in input) {
    return getOverlayFileUri(input.path)
  }
  if (source === undefined) {
    return undefined
  }
  const absolute = makeUrlAbsolute(source, {
    baseUrl: typeof document === 'undefined' ? undefined : document.baseURI,
  })
  return absolute.split('#', 1)[0]
}

/**
 * Configuration object for initializing a workspace store.
 * Defines the initial state and documents for the workspace.
 */
type WorkspaceProps = {
  /** Optional metadata for the workspace including theme, active document, etc */
  meta?: WorkspaceMeta
  /** Fetch function for retrieving documents */
  fetch?: WorkspaceDocumentInput['fetch']
  /**
   * Enables internal timing logs for workspace operations.
   * Disabled by default to avoid noisy console output.
   */
  verbose?: boolean
  /** A list of all registered plugins for the current workspace */
  plugins?: WorkspacePlugin[]
  /** A file loader plugin for resolving local file references (for non browser environments) */
  fileLoader?: LoaderPlugin
  /**
   * Document formats the store does not support natively. Each one is checked, in order, before the
   * built-in OpenAPI and AsyncAPI pipelines.
   */
  documentTypes?: readonly DocumentTypeDefinition[]
  /**
   * Whether writes to the workspace are observable. Defaults to `true`.
   *
   * When `true`, the workspace is wrapped in Vue's `reactive` and in the change-detection proxy, so a
   * write re-runs Vue effects, fires `onWorkspaceStateChanges` on every registered plugin, flips
   * `x-scalar-is-dirty` and bumps `getDocumentRevision`.
   *
   * When `false`, the workspace and its documents are plain objects and the whole API keeps working
   * unchanged: writes take effect and are visible on the next read, they simply notify nobody. This is
   * for a read-mostly consumer such as a server render, where every property read otherwise pays for
   * Vue reactivity and change detection and nothing observes the result. What does not happen:
   *
   * - no plugin `onWorkspaceStateChanges` events for the workspace meta, its documents,
   *   `originalDocuments`, `intermediateDocuments` or `overrides` — the auth and history stores keep
   *   their own reactivity and still fire their events, and `deleteDocument` still fires its own
   * - no automatic dirty tracking: `x-scalar-is-dirty` changes only where the store writes it directly
   *   (`saveDocument`, `replaceDocument`, `rebaseDocument`)
   * - `getDocumentRevision` stays `0` for every document, since it counts writes seen by the hooks
   * - Vue effects and computeds that read the workspace never re-run
   *
   * A document is also left unwrapped by the overrides proxy unless it actually has overrides, which
   * leaves the magic proxy as the only hop on a read, so `$ref-value` still resolves exactly as it
   * does in the default mode.
   */
  reactive?: boolean
}

/**
 * Type definition for the workspace store return object.
 * This explicit type is needed to avoid TypeScript inference limits.
 *
 * @see https://github.com/microsoft/TypeScript/issues/43817#issuecomment-827746462
 */
export type WorkspaceStore = {
  /** Resolve native schema dependencies only when a consumer displays them. */
  asyncApiSchemaResources: (documentName?: string) => AsyncApiSchemaResourceResolver
  /** Resolve external examples without mutating the document or its edit history. */
  externalExamples: (documentName?: string) => ExternalExampleResolver

  /**
   * The history store for the workspace
   */
  readonly history: HistoryStore
  /**
   * The auth store for the workspace
   */
  readonly auth: AuthStore
  /**
   * Returns the reactive workspace object with an additional activeDocument getter
   */
  readonly workspace: Workspace
  /**
   * Updates a specific metadata field in the workspace
   * @param key - The metadata field to update
   * @param value - The new value for the field
   * @example
   * // Update the workspace title
   * update('x-scalar-active-document', 'document-name')
   */
  update<K extends keyof WorkspaceMeta | keyof WorkspaceExtensions>(
    key: K,
    value: (WorkspaceMeta & WorkspaceExtensions)[K],
  ): void
  /**
   * Updates a specific metadata field for a given document in the workspace.
   * @param name - The document to update. Use 'active' for the currently active document, or provide a specific document name.
   * @param key - The metadata field to update, as defined in WorkspaceDocumentMeta.
   * @param value - The new value for the selected metadata field.
   * @returns true if the update was successful, false otherwise.
   * @example
   * // Update the selected server for the active document
   * updateDocument('active', 'x-scalar-selected-server', 'staging')
   * // Update the selected server for a specific document
   * updateDocument('document-name', 'x-scalar-selected-server', 'staging')
   */
  updateDocument<K extends keyof DocumentMetaExtensions>(
    name: 'active' | (string & {}),
    key: K,
    value: DocumentMetaExtensions[K],
  ): boolean
  /**
   * Replaces the content of a specific document in the workspace with the provided input.
   * This method computes the difference between the current document and the new input,
   * then applies only the necessary changes in place. The updates are applied atomically,
   * ensuring the document is updated in a single operation.
   *
   * @param documentName - The name of the document to update.
   * @param input - The new content to apply to the document (as a plain object).
   * @example
   * // Replace the content of the 'api' document with new data
   * store.replaceDocument('api', {
   *   openapi: '3.1.0',
   *   info: { title: 'Updated API', version: '1.0.1' },
   *   paths: {},
   * })
   */
  replaceDocument(documentName: string, input: Record<string, unknown>): Promise<void>
  /**
   * Resolves a reference in the active document by following the provided path and resolving any external $ref references.
   * This method traverses the document structure following the given path and resolves any $ref references it encounters.
   * During resolution, it sets a loading status and updates the reference with the resolved content.
   *
   * @param path - Array of strings representing the path to the reference (e.g. ['paths', '/users', 'get', 'responses', '200'])
   * @throws Error if the path is invalid or empty
   * @example
   * // Resolve a reference in the active document
   * resolve(['paths', '/users', 'get', 'responses', '200'])
   */
  resolve(path: string[]): Promise<unknown>
  /**
   * Adds a new document to the workspace
   * @param document - The document content to add. This should be a valid OpenAPI/Swagger document or other supported format
   * @param meta - Metadata for the document, including its name and other properties defined in WorkspaceDocumentMeta
   * @example
   * // Add a new OpenAPI document to the workspace
   * store.addDocument({
   *   name: 'name',
   *   document: {
   *     openapi: '3.0.0',
   *     info: { title: 'title' },
   *   },
   *   meta: {
   *     'x-scalar-selected-server': 'production'
   *   }
   * })
   */
  addDocument(input: WorkspaceDocumentInput, navigationOptions?: NavigationOptions): Promise<boolean>
  /**
   * Deletes a document from the workspace and all associated data.
   *
   * This method removes the document from the workspace along with all related data including:
   * - The document itself from the workspace documents map
   * - Original document data
   * - Intermediate document data (saved local versions)
   * - Document-specific configuration
   * - Document overrides
   * - Extra document configurations
   *
   * If the deleted document was the active document, the active document is automatically
   * reset to the first remaining document in the workspace, or undefined if no documents remain.
   *
   * The deletion is automatically tracked by the workspace change detection system,
   * and appropriate events will be fired to notify registered plugins.
   *
   * @param documentName - The name of the document to delete
   * @returns void
   *
   * @example
   * // Delete the document named 'api'
   * store.deleteDocument('api')
   *
   * @example
   * // Delete multiple documents
   * ['api', 'petstore'].forEach(name => store.deleteDocument(name))
   */
  deleteDocument(documentName: string): void
  /**
   * Exports the specified document in the requested format.
   *
   * This method serializes the most recently saved local version of the document (from the intermediateDocuments map)
   * to either JSON or YAML. The exported document reflects the last locally saved state, including any edits
   * that have been saved but not yet synced to a remote registry. Runtime/in-memory changes that have not been saved
   * will not be included.
   *
   * @param documentName - The name of the document to export.
   * @param format - The output format: 'json' for a JSON string, or 'yaml' for a YAML string.
   * @returns The document as a string in the requested format, or undefined if the document does not exist.
   *
   * @example
   * // Export a document as JSON
   * const jsonString = store.exportDocument('api', 'json')
   *
   * // Export a document as YAML
   * const yamlString = store.exportDocument('api', 'yaml')
   */
  exportDocument(documentName: string, format: 'json' | 'yaml', minify?: boolean): string | undefined
  /**
   * Exports the currently active document in the requested format.
   *
   * This is a convenience method that exports the active document (determined by the workspace's
   * activeDocument extension) without requiring the caller to specify the document name.
   * The exported document reflects the last locally saved state, including any edits that have
   * been saved but not yet synced to a remote registry.
   *
   * @param format - The output format: 'json' for a JSON string, or 'yaml' for a YAML string.
   * @returns The active document as a string in the requested format, or undefined if no active document exists.
   *
   * @example
   * // Export the active document as JSON
   * const jsonString = store.exportActiveDocument('json')
   *
   * // Export the active document as YAML
   * const yamlString = store.exportActiveDocument('yaml')
   */
  exportActiveDocument(format: 'json' | 'yaml', minify?: boolean): string | undefined
  /**
   * Returns the editable version of the specified document.
   *
   * @param documentName - The name of the document to get the editable version of.
   * @returns The editable version of the document, or undefined if the document does not exist.
   */
  getEditableDocument(documentName: string): Promise<WorkspaceDocument | null>
  /**
   * Returns the original version of the specified document.
   *
   * The original version of the document is the version that was loaded from the source which means the original version that we know of when we started editing the document.
   *
   * @param documentName - The name of the document to get the original version of.
   * @returns The original version of the document, or undefined if the document does not exist.
   */
  getOriginalDocument(documentName: string): Record<string, unknown> | null
  /**
   * Read the loaded or last-saved authored examples for a single request body.
   *
   * Workspace exports include resolved baselines, but IndexedDB persistence does not store them.
   * After an IndexedDB reload (or loading an older export), the first reset rebuilds the baseline
   * from the original document in a temporary store. This can refetch external references and
   * does not reapply configured overrides, so the restored values can differ from the loaded defaults.
   */
  getOriginalRequestBody(documentName: string, operation: OperationMeta): Promise<RequestBodyObject | undefined>
  /**
   * Returns the intermediate version of the specified document.
   *
   * The intermediate version of the document is the version that was saved to the intermediate documents map.
   * It should be used to push a new version of the document to the remote registry.
   *
   * @param documentName - The name of the document to get the intermediate version of.
   * @returns The intermediate version of the document, or undefined if the document does not exist.
   *
   * @deprecated The intermediate document layer is being phased out. The
   *   workspace store now keeps only two snapshots per document: the original
   *   (last saved / loaded baseline) and the active in-memory state. Use
   *   `getOriginalDocument` to read the saved baseline. The `intermediateDocuments`
   *   map is no longer updated by `saveDocument` or `rebaseDocument` and only
   *   reflects the document as it was first loaded into the workspace.
   */
  getIntermediateDocument(documentName: string): Record<string, unknown> | null
  /**
   * Saves the current state of the specified document as the new baseline.
   *
   * This function captures the latest (reactive) state of the document from
   * the workspace and writes a deep clone of it back into the
   * `originalDocuments` map - effectively promoting the in-memory state to
   * the new "last saved" snapshot. After saving, `getOriginalDocument`
   * returns the persisted edits and `revertDocumentChanges` rolls back to
   * exactly this state.
   *
   * The update is performed in-place. A deep clone of the current document
   * state is used to avoid mutating the reactive object directly. The
   * dirty flag (`x-scalar-is-dirty`) is cleared on success.
   *
   * @param documentName - The name of the document to save.
   * @returns `true` when the save succeeded, `false` if the document does
   *          not exist or cannot be serialised back into the original map.
   *
   * @example
   * // Save the current state of the document named 'api'
   * const isSuccess = await store.saveDocument('api')
   * if (isSuccess) {
   *   console.log('Document saved successfully')
   * } else {
   *   console.log('Failed to save document')
   * }
   */
  saveDocument(documentName: string): Promise<boolean>
  /**
   * Builds the sidebar for the specified document.
   *
   * @param documentName - The name of the document to build the sidebar for
   * @returns boolean indicating if the sidebar was built successfully
   */
  buildSidebar: (documentName: string) => boolean
  /**
   * Restores the specified document to its last locally saved state.
   *
   * This method updates the current reactive document (in the workspace)
   * with the contents of the corresponding original document (from the
   * `originalDocuments` map), effectively discarding any unsaved in-memory
   * changes and reverting to the last saved version. Vue reactivity is
   * preserved by updating the existing reactive object in place.
   *
   * **Warning:** This operation will discard all unsaved (in-memory) changes to the specified document.
   *
   * @param documentName - The name of the document to restore.
   * @returns void
   *
   * @example
   * // Restore the document named 'api' to its last saved state
   * store.revertDocumentChanges('api')
   */
  revertDocumentChanges(documentName: string): Promise<void>
  /**
   * Promotes the intermediate document to the original document for the given document name.
   *
   * The intermediate document (last locally saved version) becomes the new baseline/original.
   * Use this after syncing or merging when the current intermediate state should be treated
   * as the new known source (e.g. after resolving rebase conflicts and applying changes).
   *
   * @param documentName - The name of the document to update.
   * @returns boolean indicating if the intermediate document was promoted to the original document.
   * @example
   * // Promote the intermediate document to the original document
   * const result = store.promoteIntermediateToOriginal('api')
   * if (result) {
   *   console.log('Intermediate document promoted to original document')
   * } else {
   *   console.log('Intermediate document does not exist')
   * }
   *
   * @deprecated The intermediate document layer is being phased out.
   *   `saveDocument` already writes directly to `originalDocuments`, so this
   *   method has no remaining responsibility once the intermediate map stops
   *   being updated. It is kept for API compatibility and will be removed in
   *   a future release.
   */
  promoteIntermediateToOriginal(documentName: string): boolean
  /**
   * Commits the specified document.
   *
   * This method is intended to finalize and persist the current state of the document,
   * potentially syncing it with a remote registry or marking it as the latest committed version.
   *
   * @param documentName - The name of the document to commit.
   * @remarks
   * The actual commit logic is not implemented yet.
   */
  commitDocument(documentName: string): void
  /**
   * Exports the complete current workspace state as a plain JavaScript object.
   *
   * The returned object includes all workspace documents (with Vue reactivity removed), workspace metadata,
   * document configurations, and both the original and intermediate document maps. This object can be
   * serialized (e.g., with JSON.stringify) and later imported to fully restore the workspace—including
   * all documents, their configurations, metadata, and historical states.
   *
   * @returns An `InMemoryWorkspace` object representing the entire workspace state,
   *          suitable for persistence, backup, or sharing.
   */
  exportWorkspace(): InMemoryWorkspace
  /**
   * Imports a workspace from a serialized JSON string.
   *
   * Replaces the current workspace state — documents, metadata, and
   * configuration — with the imported values.
   *
   * @param input - The serialized workspace JSON string to import.
   */
  loadWorkspace(input: InMemoryWorkspace): void
  /**
   * Imports a workspace from a WorkspaceSpecification object.
   *
   * This method assigns workspace metadata and adds all documents defined in the specification.
   * Each document is added using its $ref and optional overrides.
   *
   * @example
   * ```ts
   * await store.importWorkspaceFromSpecification({
   *   documents: {
   *     api: { $ref: '/specs/api.yaml' },
   *     petstore: { $ref: '/specs/petstore.yaml' }
   *   },
   *   overrides: {
   *     api: { config: { features: { showModels: true } } }
   *   },
   *   info: { title: 'My Workspace' },
   *   workspace: 'v1',
   *   "x-scalar-color-mode": true
   * })
   * ```
   *
   * @param specification - The workspace specification to import.
   */
  importWorkspaceFromSpecification(specification: WorkspaceSpecification): Promise<boolean[]>
  /**
   * Rebases a document in the workspace by refetching its origin and merging with local edits.
   *
   * This method fetches the latest version of the document (optionally with custom fetch/config),
   * calculates changes relative to the original and locally edited versions,
   * and attempts to update the workspace document while preserving user edits.
   * If automatic resolution isn't possible due to conflicts, returns a conflict list for the caller to resolve.
   * If `resolvedConflicts` are provided (e.g., after user intervention), applies them to complete the rebase.
   *
   * For a composed description, pass the complete Overlay list again, or [] to remove it.
   *
   * @param input Object specifying which document to rebase
   * @returns A result with the changes, conflicts, and a method to apply them on success,
   * or a failure code and message otherwise. A completed Overlay composition also returns any
   * actions that matched no nodes, even when the rebase finds no changes.
   *
   * @example
   * // Rebase a document and handle conflicts interactively
   * const result = await store.rebaseDocument({ name: 'api', url: apiUrl, fetch: customFetch });
   * if (result.ok) {
   *   // Present conflicts to the user and collect resolutions...
   *   await result.applyChanges(userResolvedConflicts);
   * }
   */
  rebaseDocument: (input: WorkspaceDocumentInput) => Promise<
    | {
        ok: false
        type: 'CORRUPTED_STATE' | 'FETCH_FAILED' | 'NO_CHANGES_DETECTED' | 'OVERLAYS_REQUIRED' | 'OVERLAY_FAILED'
        message: string
        overlayDiagnostics?: OverlayDiagnostic[]
      }
    | {
        ok: true
        changes: ReturnType<typeof merge>['diffs']
        conflicts: ReturnType<typeof merge>['conflicts']
        overlayDiagnostics?: OverlayDiagnostic[]
        applyChanges: (
          applyChangesInput:
            | {
                resolvedConflicts: Difference<unknown>[]
              }
            | {
                resolvedDocument: Record<string, unknown>
              },
        ) => Promise<void>
      }
  >
}

const openapiSchema = generateSchema(recursiveRef)

/**
 * Top-level document keys that the dirty-tracker treats as metadata-only.
 * Mutations under these keys are programmatic bookkeeping (commit hashes,
 * cached conflict state, etc.) and never represent a user edit, so they
 * must not flip `x-scalar-is-dirty` to `true`.
 */
const METADATA_ONLY_DOCUMENT_KEYS = new Set<string>([
  // The dirty flag itself - flipping it would re-enter this branch forever.
  'x-scalar-is-dirty',
  // Programmatic bookkeeping for registry-backed documents (commit hash,
  // conflict cache).
  'x-scalar-registry-meta',
])

/**
 * Removes internal and metadata keys from the provided document object.
 *
 * This function deletes a list of known internal keys that are only meant for
 * in-memory/document processing use and should not be present in the final bundled document.
 * Most of these keys are injected by the bundler or used for Scalar OpenAPI document state tracking.
 *
 * Note: Nested internal keys are handled elsewhere in the bundler pipeline.
 *
 * @param document - The OpenAPI document object to be sanitized in-place.
 */
const purgeInternalDocumentKeys = <T extends Record<string, unknown>>(input: T): T => {
  const result = deepClone(input)
  compactUpgradeMetadata(result)
  type BundlerKeys = 'x-ext' | 'x-ext-urls' | 'x-scalar-original-refs' | typeof PLUGIN_DOCUMENT_TYPE_KEY
  // Top level keys that need to be excluded from the original document
  // Nested keys are removed during the previous step of the bundler process
  const EXCLUDE_KEYS: string[] = [
    // Bundler metadata fields added temporarily during document processing
    'x-ext',
    'x-ext-urls',
    'x-scalar-original-refs',
    // Scalar internal/external metadata fields
    'x-scalar-navigation',
    'x-scalar-navigation-chunk',
    'x-scalar-is-dirty',
    'x-original-oas-version',
    'x-scalar-original-document-hash',
    'x-scalar-original-source-url',
    'x-scalar-registry-meta',
    PLUGIN_DOCUMENT_TYPE_KEY,
  ] satisfies (keyof OpenAPIExtensions | BundlerKeys)[]

  // Remove top-level properties that should only exist temporarily or for internal usage
  // These properties are used for internal purposes and are not needed in the final bundled document
  for (const property of EXCLUDE_KEYS) {
    delete result[property]
  }
  return result
}

/**
 * Creates a reactive workspace store that manages documents and their metadata.
 * The store provides functionality for accessing, updating, and resolving document references.
 *
 * @param workspaceProps - Configuration object for the workspace
 * @param workspaceProps.meta - Optional metadata for the workspace
 * @param workspaceProps.documents - Optional record of documents to initialize the workspace with
 *  Documents that require asynchronous loading must be added using `1` after the store is created
 *  this allows atomic awaiting and does not block page load for the store initialization
 * @returns An object containing methods and getters for managing the workspace
 */
export const createWorkspaceStore = (workspaceProps?: WorkspaceProps): WorkspaceStore => {
  const { verbose = false, reactive: isReactiveWorkspace = true } = workspaceProps ?? {}

  const withMeasurementSync = <F extends () => unknown>(
    name: string,
    fn: ReturnType<F> extends Promise<unknown> ? never : F,
  ): ReturnType<F> => (verbose ? measureSync(name, fn) : fn()) as ReturnType<F>
  const withMeasurementAsync = <T>(name: string, fn: () => Promise<T>): Promise<T> =>
    verbose ? measureAsync(name, fn) : fn()

  /**
   * Holds additional configuration options for each document in the workspace.
   *
   * This can include settings that can not be persisted between sessions (not JSON serializable)
   */
  const extraDocumentConfigurations: ExtraDocumentConfigurations = {}
  const nativeSchemaResolvers = new WeakMap<object, AsyncApiSchemaResourceResolver>()
  const nativeSchemaEdits = new WeakSet<object>()
  const trackNativeSchemaEdits = createNativeSchemaEditTracker()
  const nativeSchemaRevisions = new WeakMap<object, number>()
  const checkNativeSchemaEdits = (document: object): void => {
    const raw = unpackProxyShallow(document)
    const revision = getDocumentRevision(raw)
    // Reactive workspaces can skip the source comparison until a write occurs. Plain workspaces
    // have no write hooks, so they compare on each read instead.
    if (isReactiveWorkspace && nativeSchemaRevisions.get(raw) === revision) return
    nativeSchemaRevisions.set(raw, revision)
    if (trackNativeSchemaEdits(document)) {
      nativeSchemaResolvers.delete(raw)
      nativeSchemaEdits.add(raw)
    }
  }
  const fallbackNativeSchemas = createAsyncApiSchemaResourceResolver()
  const externalExampleResolvers = new WeakMap<object, ExternalExampleResolver>()
  const fallbackExternalExamples = createExternalExampleResolver({
    fetch: workspaceProps?.fetch,
    fileLoader: workspaceProps?.fileLoader,
  })

  /**
   * Notifies all workspace plugins of a workspace state change event.
   *
   * This function iterates through all registered plugins (if any) and invokes
   * their onWorkspaceStateChanges hook with the given event object.
   *
   * @param event - The workspace state change event to broadcast to plugins
   */
  const fireWorkspaceChange = (event: WorkspaceStateChangeEvent) => {
    workspaceProps?.plugins?.forEach((plugin) => plugin.hooks?.onWorkspaceStateChanges?.(event))
  }

  /**
   * The plain workspace state, before any observability wrappers are applied.
   */
  const workspaceState: Workspace = {
    ...workspaceProps?.meta,
    documents: {},
    /**
     * Returns the currently active document from the workspace.
     * The active document is determined by the 'x-scalar-active-document' metadata field,
     * falling back to the first document in the workspace if no active document is specified.
     *
     * @returns The active document or undefined if no document is found
     */
    get activeDocument(): NonNullable<Workspace['activeDocument']> | undefined {
      const name = getActiveDocumentName()
      return getOwnEntry(workspace.documents, name)
    },
  }

  /**
   * An object containing the reactive workspace state.
   *
   * Every change to the workspace, is tracked and broadcast to all registered plugins.
   * allowing for change tracking.
   *
   * With `reactive: false` the state is used as-is, so reads cost nothing beyond the plain object and
   * nothing observes a write. See the `reactive` option for the full list of what stops happening.
   *
   * NOTE:
   * The detect changes proxy is applied separately beacause the vue reactitvity proxy have to be the outer most proxy.
   * If the order is reversed, Vue cannot properly track mutations, leading to lost reactivity and bugs.
   * By wrapping the contents with the detect changes proxy first, and then passing the result to Vue's `reactive`,
   * we ensure that Vue manages its reactivity as expected and our change detection hooks
   * are also triggered reliably.
   * Do not reverse this order‼️
   */
  const workspace: Workspace = !isReactiveWorkspace
    ? workspaceState
    : reactive<Workspace>(
        createDetectChangesProxy(workspaceState, {
          hooks: {
            onAfterChange(path) {
              const type = path[0]

              /** Document changes */
              if (type === 'documents') {
                // We are overriding the while documents object, ignore. This should not happen
                if (path.length < 2) {
                  console.log('[WARN]: Overriding entire documents object is not supported')
                  return
                }

                const documentName = path[1] as string
                const document = getOwnEntry(workspace.documents, documentName) ?? {
                  openapi: '3.1.0',
                  info: { title: '', version: '' },
                  'x-scalar-original-document-hash': '',
                }
                // Every write through the store passes here, which is what makes the revision a
                // complete record of the document changing.
                bumpDocumentRevision(document)
                const event = {
                  type: 'documents',
                  documentName,
                  value: unpackProxyObject(document),
                  path: path.slice(2),
                } satisfies WorkspaceStateChangeEvent

                // Don't mark as dirty when the document is first created or when
                // only metadata-only fields change. `x-scalar-registry-meta` is
                // updated programmatically (commit hash, conflict cache) and
                // does not represent a user edit.
                if (event.path.length > 0 && !METADATA_ONLY_DOCUMENT_KEYS.has(event.path[0] as string)) {
                  // The document has been modified since it was last saved
                  document['x-scalar-is-dirty'] = true
                }

                fireWorkspaceChange(event)
                return
              }

              /** Active document changes */
              if (type === 'activeDocument') {
                const documentName = getActiveDocumentName()
                const document = getOwnEntry(workspace.documents, documentName) ?? {
                  openapi: '3.1.0',
                  info: { title: '', version: '' },
                  'x-scalar-original-document-hash': '',
                }
                bumpDocumentRevision(document)
                // Active document changed
                const event = {
                  type: 'documents',
                  documentName,
                  value: unpackProxyObject(document),
                  path: path.slice(2),
                } satisfies WorkspaceStateChangeEvent

                // Don't mark as dirty when the document is first created or when
                // only metadata-only fields change. `x-scalar-registry-meta` is
                // updated programmatically (commit hash, conflict cache) and
                // does not represent a user edit.
                if (event.path.length > 0 && !METADATA_ONLY_DOCUMENT_KEYS.has(event.path[0] as string)) {
                  // The document has been modified since it was last saved
                  document['x-scalar-is-dirty'] = true
                }

                fireWorkspaceChange(event)
                return
              }

              /** Workspace meta changes */
              const { activeDocument: _a, documents: _d, ...meta } = workspace
              const event = {
                type: 'meta',
                value: unpackProxyObject(meta, { depth: 1 }),
              } satisfies WorkspaceStateChangeEvent

              fireWorkspaceChange(event)
              return
            },
          },
        }),
      )

  /** Resolved authored payloads remain available even when their remote sources go offline. */
  const requestBodyBaselines: Record<string, RequestBodyBaselines> = {}

  /** The plain document snapshot maps, before the detect changes proxy is applied. */
  const documentSnapshots: Pick<InMemoryWorkspace, 'originalDocuments' | 'intermediateDocuments' | 'overrides'> = {
    /**
     * Holds the original, unmodified documents as they were initially loaded into the workspace.
     * These documents are stored in their raw form—prior to any reactive wrapping, dereferencing, or bundling.
     * This map preserves the pristine structure of each document, using deep clones to ensure that
     * subsequent mutations in the workspace do not affect the originals.
     * The originals are retained so that we can restore, compare, or sync with the remote registry as needed.
     */
    originalDocuments: {},
    /**
     * Stores the intermediate state of documents after local edits but before syncing with the remote registry.
     *
     * This map acts as a local "saved" version of the document, reflecting the user's changes after they hit "save".
     * The `originalDocuments` map, by contrast, always mirrors the document as it exists in the remote registry.
     *
     * Use this map to stage local changes that are ready to be propagated back to the remote registry.
     * This separation allows us to distinguish between:
     *   - The last known remote version (`originalDocuments`)
     *   - The latest locally saved version (`intermediateDocuments`)
     *   - The current in-memory (possibly unsaved) workspace document (`workspace.documents`)
     */
    intermediateDocuments: {},
    /**
     * Stores per-document overrides for OpenAPI documents.
     * This object is used to override specific fields of a document
     * when you cannot (or should not) modify the source document directly.
     * For example, this enables UI-driven or temporary changes to be applied
     * on top of the original document, without mutating the source.
     * The key is the document name, and the value is a deep partial
     * OpenAPI document representing the overridden fields.
     */
    overrides: {},
  }

  /**
   * An object containing all the workspace state, wrapped in a detect changes proxy.
   *
   * Every change to the workspace state (documents, configs, metadata, etc.) can be detected here,
   * allowing for change tracking.
   *
   * With `reactive: false` the maps are used as-is and a write to them notifies nobody.
   */
  const { originalDocuments, intermediateDocuments, overrides } = !isReactiveWorkspace
    ? documentSnapshots
    : createDetectChangesProxy(documentSnapshots, {
        hooks: {
          onAfterChange(path) {
            const type = path[0]

            if (!type) {
              return
            }

            if (path.length < 2) {
              return
            }

            const documentName = path[1] as string
            if (type === 'originalDocuments') {
              const event = {
                type,
                documentName: documentName,
                value: unpackProxyObject(getOwnEntry(originalDocuments, documentName) ?? {}),
                path: path.splice(2),
              } satisfies WorkspaceStateChangeEvent
              fireWorkspaceChange(event)
            }

            if (type === 'intermediateDocuments') {
              const event = {
                type,
                documentName: documentName,
                value: unpackProxyObject(getOwnEntry(intermediateDocuments, documentName) ?? {}),
                path: path.splice(2),
              } satisfies WorkspaceStateChangeEvent
              fireWorkspaceChange(event)
            }

            if (type === 'overrides') {
              const event = {
                type,
                documentName: documentName,
                value: unpackProxyObject(getOwnEntry(overrides, documentName) ?? {}),
              } satisfies WorkspaceStateChangeEvent
              fireWorkspaceChange(event)
            }
          },
        },
      })

  /**
   * This store is used to track the history of requests and responses for documents and operations.
   */
  const history = createHistoryStore({
    hooks: {
      onHistoryChange: (documentName) => {
        fireWorkspaceChange({
          type: 'history',
          documentName,
          value: getOwnEntry(history.export(), documentName) ?? {},
        } satisfies WorkspaceStateChangeEvent)
      },
    },
  })

  /**
   * The auth store for the workspace
   */
  const auth = createAuthStore({
    hooks: {
      onAuthChange: (documentName) => {
        fireWorkspaceChange({
          type: 'auth',
          documentName,
          value: getOwnEntry(auth.export(), documentName) ?? {
            secrets: {},
            selected: { document: { selectedIndex: 0, selectedSchemes: [] }, path: {} },
          },
        } satisfies WorkspaceStateChangeEvent)
      },
    },
  })

  /**
   * Whether a document needs to be wrapped in the overrides proxy.
   *
   * A reactive workspace always wraps, so the default mode keeps every document the same shape it has
   * always had. A non-reactive workspace wraps only a document that actually has overrides: with an
   * empty override map the proxy resolves to the target on every read and write anyway, so all it adds
   * is a proxy hop on every nested read. Nothing outside this file reads the proxy's identity, and the
   * store rebuilds the document from the current override map whenever the map changes, so a document
   * that gains overrides later gains the proxy along with them.
   */
  const needsOverridesProxy = (documentOverrides: unknown): boolean =>
    isReactiveWorkspace || (isObject(documentOverrides) && Object.keys(documentOverrides).length > 0)

  /**
   * Returns the name of the currently active document in the workspace.
   * The active document is determined by the 'x-scalar-active-document' metadata field,
   * falling back to the first document in the workspace if no active document is specified.
   *
   * @returns The name of the active document or an empty string if no document is found
   */
  function getActiveDocumentName() {
    return workspace[extensions.workspace.activeDocument] ?? Object.keys(workspace.documents)[0] ?? ''
  }

  function exportDocument(documentName: string, format: 'json' | 'yaml', minify?: boolean) {
    // The original document map now holds the most recently saved state of
    // the document - `saveDocument` writes directly into it and
    // `revertDocumentChanges` reads from it. Exporting therefore mirrors
    // exactly what the user would get if they reverted to the last save.
    const savedDocument = getOwnEntry(originalDocuments, documentName)

    if (!savedDocument) {
      return
    }

    if (format === 'json') {
      return minify ? JSON.stringify(savedDocument) : JSON.stringify(savedDocument, null, 2)
    }

    return YAML.stringify(savedDocument)
  }

  // Save the current state of the specified document as the new baseline.
  // The reactive workspace document is serialised back into a plain shape
  // (with bundler-internal keys stripped) and stored under
  // `originalDocuments[documentName]` - the original map is now the single
  // source of truth for "what the user has saved". The intermediate map is
  // deprecated, but we keep mirroring writes into it so any consumer still
  // reading from `getIntermediateDocument` observes fresh content while
  // the layer is being phased out.
  const saveDocument: WorkspaceStore['saveDocument'] = async (documentName) => {
    const activeDocument = getOwnEntry(workspace.documents, documentName)
    const newDocument = await getEditableDocument(documentName)

    if (!activeDocument || !newDocument) {
      console.warn('Failed to save document, active document is missing')
      return false
    }

    // Promote the in-memory edits to the new saved baseline. Two stores
    // get a deep clone each so subsequent mutations on either one stay
    // isolated.
    originalDocuments[documentName] = newDocument
    requestBodyBaselines[documentName] = withMeasurementSync('snapshotRequestBodies', () =>
      snapshotRequestBodies(activeDocument),
    )
    intermediateDocuments[documentName] = deepClone(newDocument)
    // Mark the document as not dirty since we are saving it
    activeDocument['x-scalar-is-dirty'] = false
    return true
  }

  /** The placeholder shown for a document that could not be loaded. */
  const createLoadFailedDocument = (name: string, meta: WorkspaceDocumentMeta | undefined): OpenApiDocument => ({
    ...meta,
    openapi: '3.1.0',
    info: {
      title: `Document '${name}' could not be loaded`,
      version: 'unknown',
    },
    'x-scalar-original-document-hash': 'not-a-hash',
  })

  // A proxied HTTP response can expose the proxy's URL instead of the requested document's URI.
  const usesDirectTransport = (input: WorkspaceDocumentInput): boolean =>
    Boolean(input.fetch || workspaceProps?.fetch || !workspace['x-scalar-active-proxy'])

  const composeDocument = async (
    input: WorkspaceDocumentInput,
    base: { data: Record<string, unknown>; raw: string; retrievalUri?: string },
    overlays: readonly OverlaySource[],
    fetch: WorkspaceDocumentInput['fetch'],
  ): ReturnType<typeof loadOpenApiOverlays> => {
    // A plugin can claim a raw document even when it carries an OpenAPI version field.
    const authoredDocument = deepClone(base.data)
    delete authoredDocument[PLUGIN_DOCUMENT_TYPE_KEY]
    if (findDocumentType(workspaceProps?.documentTypes, authoredDocument) || isAsyncApiDocument(authoredDocument)) {
      throw new Error('Overlays require an OpenAPI description')
    }
    const captureRetrievalUri = usesDirectTransport(input)
    return await loadOpenApiOverlays(
      { ...base, sourceUri: getOverlaySourceUri(input, base.retrievalUri ?? getDocumentSource(input)) },
      overlays,
      (source) =>
        loadDocument({
          ...source,
          fetch,
          captureRetrievalUri,
          snapshotInline: true,
          fileLoader: workspaceProps?.fileLoader,
        }),
      (source) => getOverlaySourceUri(source, 'document' in source ? source.documentSource : getDocumentSource(source)),
    )
  }

  // Add a document to the store from an in-memory OpenAPI or AsyncAPI document
  async function addInMemoryDocument(
    input: ObjectDoc & { initialize?: boolean; documentSource?: string; documentHash: string; composed?: boolean },
    navigationOptions?: NavigationOptions,
  ) {
    const { name } = input
    const meta = deepClone(input.meta)
    const clonedRawInputDocument = withMeasurementSync('deepClone', () => deepClone(input.document))

    // A compact sparse document is expanded back into per-node chunk references before anything
    // else reads it, so every step below — including the check for a server-generated navigation —
    // sees the document a non-compact server store would have sent.
    withMeasurementSync('expandChunkIndex', () => expandChunkIndex(clonedRawInputDocument))

    // The marker belongs to the store, never the source. Remove it before capturing the saved
    // baseline so an export before the first save cannot leak it or misclassify the document.
    delete clonedRawInputDocument[PLUGIN_DOCUMENT_TYPE_KEY]

    // Registered detectors own the document before any format-specific processing.
    const documentType = input.composed
      ? undefined
      : findDocumentType(workspaceProps?.documentTypes, clonedRawInputDocument)

    withMeasurementSync('initialize', () => {
      if (input.initialize !== false) {
        const baseline = deepClone(clonedRawInputDocument)
        if (!documentType && baseline[extensions.document.navigation] !== undefined) {
          removeDocumentationBases(baseline)
        }
        // Store the original document in the originalDocuments map
        // This is used to track the original state of the document as it was loaded into the workspace
        originalDocuments[name] = baseline

        // Store the intermediate document state for local edits
        // This is used to track the last saved state of the document
        // It allows us to differentiate between the original document and the latest saved version
        // This is important for local edits that are not yet synced with the remote registry
        // The intermediate document is used to store the latest saved state of the document
        // This allows us to track changes and revert to the last saved state if needed
        intermediateDocuments[name] = deepClone(baseline)
        // Store the overrides for this document, or an empty object if none are provided
        overrides[name] = input.overrides ?? {}
        // Store extra document configurations that can not be persisted
        extraDocumentConfigurations[name] = { fetch: input.fetch }
      }
    })

    const loaders = [
      fetchUrls({
        fetch: getOwnEntry(extraDocumentConfigurations, name)?.fetch ?? workspaceProps?.fetch,
        // Cap concurrent fetches so a document with many external references or example
        // `externalValue`s (potentially thousands) does not flood the network on load.
        limit: EXTERNAL_FETCH_CONCURRENCY_LIMIT,
      }),
    ]

    // If a file loader plugin is provided, use it to resolve local file references
    // This is useful for non browser environments
    if (workspaceProps?.fileLoader) {
      loaders.push(workspaceProps.fileLoader)
    }

    // Registered document types come first, so a format they claim never reaches the OpenAPI
    // upgrade and coercion below (which would turn it into a broken OpenAPI document).
    if (documentType) {
      // Third-party code runs here, so a failure ends up as the usual "could not be loaded" document
      // instead of leaving the workspace without this document.
      try {
        const ingestedDocument = await withMeasurementAsync(
          'ingest',
          async () =>
            (await documentType.ingest?.(deepClone(clonedRawInputDocument), { documentName: name })) ??
            clonedRawInputDocument,
        )

        const pluginDocument = createMagicProxy({
          ...ingestedDocument,
          info: isObject(ingestedDocument.info) ? ingestedDocument.info : {},
          ...meta,
          [PLUGIN_DOCUMENT_TYPE_KEY]: documentType.type,
          'x-scalar-original-document-hash': input.documentHash,
          'x-scalar-original-source-url': input.documentSource,
        }) as PluginDocument

        if (documentType.bundle && pluginDocument[extensions.document.navigation] === undefined) {
          await withMeasurementAsync(
            'bundle',
            async () =>
              await bundle(getRaw(pluginDocument), {
                treeShake: false,
                plugins: loaders,
                urlMap: true,
                origin: input.documentSource,
              }),
          )
        }

        if (pluginDocument[extensions.document.navigation] === undefined) {
          pluginDocument[extensions.document.navigation] = traversePluginDocument(
            name,
            pluginDocument,
            documentType,
            navigationOptions,
          )
        }

        const pluginOverrides = unpackProxyObject(overrides[name])
        workspace.documents[name] = needsOverridesProxy(pluginOverrides)
          ? createOverridesProxy(pluginDocument, { overrides: pluginOverrides })
          : pluginDocument
        return true
      } catch (error) {
        console.error(`Failed to load document '${name}' with document type '${documentType.type}':`, error)
        workspace.documents[name] = createLoadFailedDocument(name, meta)
        return false
      }
    }

    // AsyncAPI ingestion: skip the OpenAPI-specific upgrade and validation pipeline.
    // The OpenAPI `coerce` step would otherwise inject an empty `openapi: ''` field
    // and break the type discriminator. We still run the AsyncAPI-specific upgrader so
    // 1.x/2.x documents are converted to the 3.x shape the renderer and traversal expect
    // (e.g. lifting channel `publish`/`subscribe` into top-level `operations`).
    if (isAsyncApiDocument(clonedRawInputDocument)) {
      // Capture the original version before the upgrader bumps `asyncapi` to the latest.
      const originalAasVersion = clonedRawInputDocument.asyncapi
      if (originalAasVersion.startsWith('2.')) {
        // Preserve the 2.x message-level schema format before upgrading its channel structure.
        await loadInlineAsyncApiSchemaResources(
          createMagicProxy(clonedRawInputDocument),
          input.documentSource ?? '/',
          loaders,
          { lazy: true },
        )
      }
      // The upgrader is typed against the loose `UnknownObject` shape; the result is a valid
      // 3.x AsyncAPI document, so cast it back so the spread below still satisfies `AsyncApiDocument`.
      const upgradedAsyncApiDocument = withMeasurementSync(
        'upgrade',
        () => upgradeAsyncApi(deepClone(clonedRawInputDocument)) as AsyncApiDocument,
      )

      const asyncApiDocument = createMagicProxy({
        ...upgradedAsyncApiDocument,
        ...meta,
        'x-original-aas-version': originalAasVersion,
        'x-scalar-original-document-hash': input.documentHash,
        'x-scalar-original-source-url': input.documentSource,
      }) satisfies AsyncApiDocument

      if (asyncApiDocument[extensions.document.navigation] === undefined) {
        await withMeasurementAsync(
          'bundle',
          async () =>
            await bundle(getRaw(asyncApiDocument), {
              traversal: 'document',
              treeShake: false,
              plugins: [asyncApiSchemaResources(), ...loaders],
              urlMap: true,
              origin: input.documentSource,
            }),
        )
        const coerced = withMeasurementSync('coerceValue', () =>
          coerce<Schema>(asyncApiObjectSchema, deepClone(getRaw(asyncApiDocument))),
        )
        withMeasurementSync('mergeObjects', () => mergeObjects(asyncApiDocument, coerced))
      }

      if (asyncApiDocument[extensions.document.navigation] === undefined) {
        const navigation = traverseAsyncApiDocument(name, asyncApiDocument, navigationOptions)
        asyncApiDocument[extensions.document.navigation] = navigation
      }

      checkNativeSchemaEdits(asyncApiDocument)
      const asyncApiOverrides = unpackProxyObject(overrides[name])
      workspace.documents[name] = needsOverridesProxy(asyncApiOverrides)
        ? createOverridesProxy(asyncApiDocument, { overrides: asyncApiOverrides })
        : asyncApiDocument
      checkNativeSchemaEdits(workspace.documents[name])
      return true
    }

    const inputDocument = deepClone(clonedRawInputDocument)

    const strictDocument: UnknownObject = createMagicProxy(
      {
        ...inputDocument,
        // Partial API descriptions still need document traversal rather than standalone schema traversal.
        openapi: inputDocument.openapi ?? '',
        ...meta,
        'x-original-oas-version':
          clonedRawInputDocument['x-original-oas-version'] ??
          clonedRawInputDocument.openapi ??
          clonedRawInputDocument.swagger,
        'x-scalar-original-document-hash': input.documentHash,
        'x-scalar-original-source-url': input.documentSource,
      },
      { showInternal: true, documentUri: resolveOpenApiDocument(inputDocument, input.documentSource ?? '/')?.baseUri },
    )

    // If the document navigation is not already present, bundle the entire document to resolve all references.
    // This typically applies when the document is not preprocessed by the server and needs local reference resolution.
    // We need to bundle document first before we validate, so we can also validate the external references
    if (strictDocument[extensions.document.navigation] === undefined) {
      await withMeasurementAsync(
        'bundle',
        async () =>
          await bundle(getRaw(strictDocument), {
            // Example values and other literal data may contain authored `$ref` keys.
            traversal: 'document',
            treeShake: false,
            plugins: [
              ...loaders,
              codeSampleSources(),
              upgradeDocuments(clonedRawInputDocument.openapi ?? clonedRawInputDocument.swagger),
              openApiDocument(),
              documentationLinks(),
              normalizeRefs(),
              externalValueResolver({ lazy: true }),
              refsEverywhere(),
              normalizeAuthSchemes(),
              syncPathParameters(),
            ],
            urlMap: true,
            origin: input.documentSource, // use the document origin (if provided) as the base URL for resolution
          }),
      )

      await resolveSecurityRequirements(getRaw(strictDocument), { origin: input.documentSource, loaders })

      // We coerce the values only when the document is not preprocessed by the server-side-store
      const coerced = withMeasurementSync('coerceValue', () =>
        coerce<Schema>(openapiSchema, normalizeBooleanSchemas(deepClone(strictDocument))),
      )
      withMeasurementSync('mergeObjects', () => mergeObjects(strictDocument, coerced))
    } else {
      const source = inputDocument['x-scalar-original-source-url']
      prepareDocumentationLinks(getRaw(strictDocument), typeof source === 'string' ? source : input.documentSource)
    }

    const isValid = Value.Check(OpenAPIDocumentSchemaStrict, strictDocument)

    if (!isValid) {
      const validationErrors = Array.from(Value.Errors(OpenAPIDocumentSchemaStrict, strictDocument))

      console.warn('document validation errors: ')
      console.warn(
        validationErrors.map((error) => ({
          message: error.message,
          path: error.path,
          schema: error.schema,
          value: error.value,
        })),
      )
    }

    // Skip navigation generation if the document already has a server-side generated navigation structure
    if (strictDocument[extensions.document.navigation] === undefined) {
      const navigation = createNavigation(name, strictDocument as OpenApiDocument, navigationOptions)
      strictDocument[extensions.document.navigation] = navigation
    }

    // Create a proxied document with magic proxy and apply any overrides, then store it in the workspace documents map
    // We create a new proxy here in order to hide internal properties after validation and processing
    // This ensures that the workspace document only exposes the intended OpenAPI properties and extensions
    const documentOverrides = unpackProxyObject(overrides[name])
    const magicDocument = createMagicProxy(getRaw(strictDocument), {
      documentUri: resolveOpenApiDocument(getRaw(strictDocument), input.documentSource ?? '/')?.baseUri,
    }) as OpenApiDocument
    migrateServerSelections(magicDocument)
    workspace.documents[name] = needsOverridesProxy(documentOverrides)
      ? createOverridesProxy(magicDocument, { overrides: documentOverrides })
      : magicDocument
    const baselineDocument = workspace.documents[name]
    requestBodyBaselines[name] = withMeasurementSync('snapshotRequestBodies', () =>
      snapshotRequestBodies(baselineDocument),
    )
    return true
  }

  // Asynchronously adds a new document to the workspace by loading and validating the input.
  // If loading fails, a placeholder error document is added instead.
  async function addDocument(input: WorkspaceDocumentInput, navigationOptions?: NavigationOptions) {
    const { name, meta } = input
    // Assignment to this key on a plain document map changes its prototype.
    if (name === '__proto__') {
      console.error(`Invalid workspace document name: "${name}"`)
      return false
    }

    /** Ensure we use the active proxy to fetch documents unless we have a custom fetch override */
    const fetch = getFetch({
      fetch: input.fetch ?? workspaceProps?.fetch,
      proxyUrl: workspace['x-scalar-active-proxy'] ?? undefined,
    })

    if (input.overlays?.length) {
      const overlays = input.overlays
      const composed = await withMeasurementAsync('composeDocument', async () => {
        try {
          const resolved = await loadDocument({
            ...input,
            fetch,
            captureRetrievalUri: usesDirectTransport(input),
            snapshotInline: true,
            fileLoader: workspaceProps?.fileLoader,
          })
          if (!resolved.ok || !isObject(resolved.data)) {
            throw new Error('Failed to load the base OpenAPI description')
          }
          const result = await composeDocument(input, { ...resolved, data: resolved.data }, overlays, fetch)
          return { ...result, documentSource: resolved.retrievalUri ?? getDocumentSource(input) }
        } catch (error) {
          console.error('Failed to compose document', name, error)
          return undefined
        }
      })
      if (!composed) {
        // A different load may have registered the document while composition was pending.
        if (!getOwnEntry(workspace.documents, name)) {
          workspace.documents[name] = createLoadFailedDocument(name, meta)
        }
        return false
      }
      return await addInMemoryDocument({ ...input, ...composed, composed: true }, navigationOptions)
    }

    const resolve = await withMeasurementAsync(
      'loadDocument',
      async () => await loadDocument({ ...input, fetch, fileLoader: workspaceProps?.fileLoader }),
    )

    // Log the time taken to add a document
    return await withMeasurementAsync('addDocument', async () => {
      if (!resolve.ok) {
        console.error(`Failed to fetch document '${name}': request was not successful`)

        workspace.documents[name] = createLoadFailedDocument(name, meta)

        return false
      }

      if (!isObject(resolve.data)) {
        console.error(`Failed to load document '${name}': response data is not a valid object`)

        workspace.documents[name] = createLoadFailedDocument(name, meta)

        return false
      }

      return await addInMemoryDocument(
        {
          ...input,
          document: resolve.data,
          documentSource: getDocumentSource(
            input,
            workspace['x-scalar-active-proxy'] ? undefined : resolve.retrievalUrl,
          ),
          documentHash: generateHash(resolve.raw),
        },
        navigationOptions,
      )
    })
  }

  const getOriginalDocument = (documentName: string) => {
    return unpackProxyObject(getOwnEntry(originalDocuments, documentName), { depth: 1 }) ?? null
  }

  const getIntermediateDocument = (documentName: string) => {
    return unpackProxyObject(getOwnEntry(intermediateDocuments, documentName), { depth: 1 }) ?? null
  }

  /**
   * Promotes the intermediate document to the original document so the
   * current intermediate becomes the new baseline.
   *
   * The intermediate layer is deprecated: `saveDocument` now writes
   * directly into `originalDocuments`, so by the time anyone could call
   * this method the original map already holds the latest saved baseline.
   * Copying the (now stale) intermediate over the original would clobber
   * the user's save, so this is a no-op for existing documents and only
   * reports `false` when the document does not exist at all.
   */
  const promoteIntermediateToOriginal: WorkspaceStore['promoteIntermediateToOriginal'] = (documentName) => {
    return Boolean(getOwnEntry(intermediateDocuments, documentName))
  }

  /**
   * Retrieves an editable clone of a workspace document.
   *
   * - Unpacks the proxied document from the workspace.
   * - Reverses all external references, restoring original $refs.
   * - Removes transient/in-memory keys defined in EXCLUDE_KEYS.
   *
   * @param documentName The name of the document to retrieve.
   * @returns The editable document object, or null if not found.
   */
  const getEditableDocument = async (documentName: string) => {
    const rawDocument = unpackProxyObject(getOwnEntry(workspace.documents, documentName), { depth: 1 })

    if (!rawDocument) {
      // If the document does not exist, return null
      return null
    }

    // This is the shared cleanup boundary for editing and saving. Both JSON and YAML
    // exports read the cleaned saved baseline, so serializers need no marker filtering.
    // Reverse all external references and restore original $refs.
    const authoredDocument = deepClone(rawDocument)
    removeDocumentationBases(authoredDocument)
    restoreSecurityRequirements(authoredDocument)
    const original = (await bundle(authoredDocument, {
      traversal: isAsyncApiDocument(authoredDocument) ? 'document' : undefined,
      plugins: [openApiDocument(), restoreOriginalRefs(), removeExtraScalarKeys()],
      treeShake: false,
      urlMap: true,
    })) as WorkspaceDocument & { 'x-ext-urls'?: unknown; 'x-ext'?: unknown }

    return purgeInternalDocumentKeys(original)
  }

  /**
   * Builds (or updates) the navigation sidebar for the specified document.
   *
   * This method generates the sidebar navigation structure for a workspace document,
   * and attaches it to the document's metadata under the navigation extension key.
   * The document is unpacked to avoid assigning proxy objects as direct property references.
   *
   * - Only the top-level object is proxied; all child objects should be unproxied.
   * - This approach enables safe unpacking of the proxy object without recursively traversing the full object tree.
   *
   * @param documentName - The name/key of the document whose sidebar should be built.
   * @returns {boolean} True if the sidebar was built successfully, false if the document does not exist.
   */
  const buildSidebar = (documentName: string): boolean => {
    const document = getOwnEntry(workspace.documents, documentName)

    if (!document) {
      // Log and exit if the document does not exist in the workspace
      console.error(`Document '${documentName}' does not exist in the workspace.`)
      return false
    }

    // Sidebar navigation is OpenAPI-only for now.
    if (!isOpenApiDocument(document)) {
      return false
    }

    // Generate the navigation structure for the sidebar.
    const navigation = createNavigation(documentName, document)

    // Set the computed navigation structure on the document metadata.
    document[extensions.document.navigation] = navigation

    return true
  }

  /**
   * Fetches the chunk a compact document keeps its navigation children in.
   *
   * The reference is bundled on an object of its own rather than in the document, so nothing of it
   * is left behind: the chunk lands in that object's `x-ext` and is dropped along with it, and the
   * navigation is never a reference, not even while the request is in flight. Navigation has one
   * owner, so the children go on the document as they are and there is nothing for a shared `x-ext`
   * entry to save.
   *
   * `depth: 0` stops the bundler at the reference itself, which is as far as a navigation chunk
   * goes: its entries address the document through their own `ref` strings and carry no `$ref`.
   *
   * The chunk is handed back unwrapped: what it holds goes on the document, and a magic proxy there
   * would enumerate a virtual `$ref-value` and stop the document being structured-cloned into
   * storage. Unwrapping one level is enough, because the proxy wraps lazily.
   *
   * @returns The navigation the chunk holds, or `undefined` when it could not be loaded — the
   *   bundler reports that failure the same way it reports an unreachable component chunk.
   */
  const fetchNavigationChunk = async (
    documentName: string,
    ref: string,
    origin: string | undefined,
  ): Promise<TraversedDocument | undefined> => {
    const holder: RefNode<TraversedDocument> = createMagicProxy(chunkReference(ref))

    await bundle(getRaw(holder), {
      plugins: [
        fetchUrls({
          fetch: getOwnEntry(extraDocumentConfigurations, documentName)?.fetch ?? workspaceProps?.fetch,
          limit: EXTERNAL_FETCH_CONCURRENCY_LIMIT,
        }),
        ...(workspaceProps?.fileLoader ? [workspaceProps.fileLoader] : []),
      ],
      treeShake: false,
      origin,
      depth: 0,
      urlMap: true,
    })

    return getRaw(getResolvedRef(holder))
  }

  /** Share concurrent requests only within the same document instance, including after a workspace reload. */
  const navigationChildrenLoads = new WeakMap<OpenApiDocument | AsyncApiDocument, Promise<void>>()

  /**
   * Loads a compact document's navigation children and assigns them onto its navigation in place.
   *
   * Only a compact document carries `x-scalar-navigation-chunk`, and only until its children are
   * loaded, so the key answers both "is there anything to load" and "has it already happened". It
   * travels with the document, which is what lets a workspace exported before the children were
   * loaded still load them once it has been imported into another store. A failed load leaves the
   * key in place, so asking again retries.
   */
  const loadNavigationChildren = async (documentName: string): Promise<void> => {
    const document = getOwnEntry(workspace.documents, documentName)

    if (!isOpenApiDocument(document) && !isAsyncApiDocument(document)) {
      return
    }

    const chunkDocument = document as typeof document & { 'x-scalar-navigation-chunk'?: string }
    const ref = chunkDocument[extensions.document.navigationChunk]
    const navigation = document[extensions.document.navigation]

    if (ref === undefined || navigation === undefined || !Object.hasOwn(document, extensions.document.navigation)) {
      return
    }

    const pending = navigationChildrenLoads.get(document)

    if (pending) {
      return pending
    }

    const load = (async () => {
      const chunk = await fetchNavigationChunk(documentName, ref, document['x-scalar-original-source-url'])

      // A replaced or deleted document must not publish changes from a stale request.
      if (chunk === undefined || getOwnEntry(workspace.documents, documentName) !== document) {
        return
      }

      if (isOpenApiDocument(document)) {
        const retrievalUrl = document['x-scalar-original-source-url']
        const source =
          getDocumentationBaseUri(document) ??
          resolveOpenApiDocument(document, retrievalUrl ?? '/')?.baseUri ??
          retrievalUrl
        if (source) {
          prepareNavigationDocumentationLinks(chunk, source)
        }
      }

      // Assigned through the store's document, so the write is observed: a Vue effect reading the
      // children re-runs, and the workspace plugins see the document change.
      navigation.children = chunk.children ?? []
      delete chunkDocument[extensions.document.navigationChunk]
    })()

    navigationChildrenLoads.set(document, load)

    try {
      await load
    } finally {
      navigationChildrenLoads.delete(document)
    }
  }

  // Cache to track visited nodes during reference resolution to prevent bundling the same subtree multiple times
  // This is needed because we are doing partial bundle operations
  const visitedNodesCaches = new WeakMap<object, Set<unknown>>()

  return {
    asyncApiSchemaResources: (documentName) => {
      const name = documentName ?? getActiveDocumentName()
      const document = getOwnEntry(workspace.documents, name)
      if (!document) return fallbackNativeSchemas
      const raw = unpackProxyShallow(document)
      checkNativeSchemaEdits(document)
      const cached = nativeSchemaResolvers.get(raw)
      if (cached) return cached
      const resolve = createAsyncApiSchemaResourceResolver({
        origin: document['x-scalar-original-source-url'],
        usePreparedResources: !nativeSchemaEdits.has(raw),
        fileLoader: workspaceProps?.fileLoader,
        fetch: getOwnEntry(extraDocumentConfigurations, name)?.fetch ?? workspaceProps?.fetch,
      })
      nativeSchemaResolvers.set(raw, resolve)
      return resolve
    },
    externalExamples: (documentName) => {
      const name = documentName ?? getActiveDocumentName()
      const document = getOwnEntry(workspace.documents, name)
      if (!document) {
        return fallbackExternalExamples
      }
      const existing = externalExampleResolvers.get(document)
      if (existing) {
        return existing
      }
      const resolver = createExternalExampleResolver({
        origin: document['x-scalar-original-source-url'],
        fileLoader: workspaceProps?.fileLoader,
        fetch: getOwnEntry(extraDocumentConfigurations, name)?.fetch ?? workspaceProps?.fetch,
      })
      externalExampleResolvers.set(document, resolver)
      return resolver
    },
    get workspace() {
      return workspace
    },
    get history() {
      return history
    },
    get auth() {
      return auth
    },
    update(key, value) {
      preventPollution(key)
      Object.assign(workspace, { [key]: value })
    },
    getEditableDocument,
    getOriginalDocument,
    async getOriginalRequestBody(documentName, { path, method }) {
      // IndexedDB hydration and older workspace exports have no resolved payload snapshots.
      // Recover saved examples once; this may refetch references and does not reapply overrides.
      if (!Object.hasOwn(requestBodyBaselines, documentName)) {
        const original = getOriginalDocument(documentName)
        if (!original) {
          return undefined
        }
        const baselineStore = createWorkspaceStore({
          fetch: workspaceProps?.fetch,
          fileLoader: workspaceProps?.fileLoader,
        })
        const loaded = await baselineStore.addDocument({
          name: documentName,
          document: original,
          documentSource: getOwnEntry(workspace.documents, documentName)?.['x-scalar-original-source-url'],
          fetch: getOwnEntry(extraDocumentConfigurations, documentName)?.fetch,
        })
        if (!loaded) {
          return undefined
        }
        requestBodyBaselines[documentName] = withMeasurementSync('snapshotRequestBodies', () =>
          snapshotRequestBodies(baselineStore.workspace.documents[documentName]!),
        )
      }
      return requestBodyBaselines[documentName]?.[path]?.[method]
    },
    getIntermediateDocument,
    updateDocument<K extends keyof DocumentMetaExtensions>(
      name: 'active' | (string & {}),
      key: K,
      value: DocumentMetaExtensions[K],
    ) {
      const documentName = name === 'active' ? getActiveDocumentName() : name
      const currentDocument = getOwnEntry(workspace.documents, documentName)

      if (!currentDocument) {
        return false
      }

      preventPollution(key)
      Object.assign(currentDocument, { [key]: value })
      return true
    },
    async replaceDocument(documentName: string, input: Record<string, unknown>) {
      // Used to preserve the original metadata of the document (we need to unpack so we don't store a proxy object)
      const currentDocument = unpackProxyObject(getOwnEntry(workspace.documents, documentName), { depth: 1 })

      if (!currentDocument) {
        return console.error(`Document '${documentName}' does not exist in the workspace.`)
      }

      // Replace the whole document
      await addInMemoryDocument({
        name: documentName,
        document: input,
        // Preserve the current metadata. Source url, document hash, and
        // registry meta are typed identically on the OpenAPI and AsyncAPI
        // document shapes, so the union access does not need narrowing.
        documentSource: currentDocument['x-scalar-original-source-url'],
        documentHash: currentDocument['x-scalar-original-document-hash'],
        meta: {
          // Preserve the registry meta
          'x-scalar-registry-meta': currentDocument['x-scalar-registry-meta'],
          // Set the document as dirty
          'x-scalar-is-dirty': true,
          // Clear the navigation to trigger a rebuild
          'x-scalar-navigation': undefined,
        },
        initialize: false,
      })
    },
    resolve: async (path) => {
      const activeDocument = workspace.activeDocument

      // The navigation is never a reference: a compact document externalizes its children alone, and
      // loading them is all there is to resolve here. Everything a navigation entry points at, it
      // points at with a `ref` string of its own, so the bundler has nothing left to follow.
      if (path[0] === extensions.document.navigation) {
        await loadNavigationChildren(getActiveDocumentName())
        return getValueAtPath(activeDocument, path)
      }

      const target = getValueAtPath(activeDocument, path)

      if (!isObject(target)) {
        console.error(
          `Invalid path provided for resolution. Path: [${path.join(', ')}]. Found value of type: ${typeof target}. Expected an object.`,
        )
        return Promise.resolve()
      }

      if (
        isAsyncApiDocument(activeDocument) &&
        path.length === 3 &&
        path[0] === 'components' &&
        path[1] === 'schemas'
      ) {
        const node = unpackProxyShallow(target)
        const name = path[2]
        if (name && typeof node.$ref === 'string' && node.$global === true) {
          node.$ref = asyncApiModelChunkReference(node.$ref, name)
        }
      }

      // Bundle the target document with the active document as root, resolving any external references
      // and tracking resolution status through hooks.
      //
      // The origin is the URL the document was loaded from. A static server workspace writes its chunk
      // references relative to the document (`./chunks/…`), and without the origin the loader has
      // nothing to resolve them against, so every chunk fails before a request is made. SSR
      // workspaces write absolute URLs and never needed it.
      const visitedNodes = activeDocument
        ? (visitedNodesCaches.get(activeDocument) ?? new Set<unknown>())
        : new Set<unknown>()
      if (activeDocument) {
        visitedNodesCaches.set(activeDocument, visitedNodes)
      }

      const result = await bundle(target, {
        inputPath: path,
        traversal: 'document',
        root: activeDocument,
        origin: activeDocument?.['x-scalar-original-source-url'],
        treeShake: false,
        plugins: [
          ...(activeDocument && isOpenApiDocument(activeDocument)
            ? [upgradeDocuments(activeDocument['x-original-oas-version'])]
            : []),
          codeSampleSources(),
          asyncApiSchemaResources(),
          openApiDocument(),
          documentationLinks(),
          fetchUrls({
            fetch: getOwnEntry(extraDocumentConfigurations, getActiveDocumentName())?.fetch ?? workspaceProps?.fetch,
            limit: EXTERNAL_FETCH_CONCURRENCY_LIMIT,
          }),
          ...(workspaceProps?.fileLoader ? [workspaceProps.fileLoader] : []),
          loadingStatus(),
          externalValueResolver({ lazy: true }),
        ],
        urlMap: true,
        visitedNodes,
      })
      if (activeDocument) checkNativeSchemaEdits(activeDocument)
      return result
    },
    addDocument,
    /**
     * Deletes a document from the workspace and all associated data.
     *
     * This function removes the document and all related data structures.
     * If the deleted document was active, it automatically selects the first remaining document.
     */
    deleteDocument: (documentName: string): void => {
      // Check if the document exists before attempting deletion
      if (!getOwnEntry(workspace.documents, documentName)) {
        return
      }

      // Delete the document from the workspace (this will trigger change detection events)
      delete workspace.documents[documentName]

      // Clean up all associated data structures
      delete requestBodyBaselines[documentName]
      delete originalDocuments[documentName]
      delete intermediateDocuments[documentName]
      delete overrides[documentName]
      delete extraDocumentConfigurations[documentName]
      history.clearDocumentHistory(documentName)
      auth.clearDocumentAuth(documentName)

      // Get remaining documents before deletion to properly set the active document
      const remainingDocuments = Object.keys(workspace.documents)
      const wasActiveDocument = workspace['x-scalar-active-document'] === documentName

      // Reset the active document to the first remaining one if the deleted document was the active one
      if (wasActiveDocument) {
        workspace['x-scalar-active-document'] = remainingDocuments[0] ?? undefined
      }

      // Fire the deleteDocument event
      fireWorkspaceChange({
        type: 'deleteDocument',
        documentName,
      })
    },
    exportDocument,
    exportActiveDocument: (format, minify) => exportDocument(getActiveDocumentName(), format, minify),
    buildSidebar,
    saveDocument,
    promoteIntermediateToOriginal,
    async revertDocumentChanges(documentName: string) {
      // Used to preserve the original metadata of the document (we need to unpack so we don't store a proxy object)
      const workspaceDocument = unpackProxyObject(getOwnEntry(workspace.documents, documentName), { depth: 1 })
      // Restore from the original (last saved) snapshot. `saveDocument`
      // writes here, so this reliably rolls back to whatever the user
      // last persisted - matching the soft-deprecation path away from the
      // intermediate document layer.
      const baseline = getOriginalDocument(documentName)

      if (!workspaceDocument || !baseline) {
        return
      }

      // Keep the deprecated intermediate map aligned with the original so
      // any consumer still reading from `getIntermediateDocument` sees the
      // post-revert state instead of the pre-revert one.
      intermediateDocuments[documentName] = deepClone(baseline)

      await addInMemoryDocument({
        name: documentName,
        document: baseline,
        documentSource: workspaceDocument['x-scalar-original-source-url'],
        documentHash: workspaceDocument['x-scalar-original-document-hash'],
        composed: isComposedDocumentHash(workspaceDocument['x-scalar-original-document-hash']),
        initialize: false,
        meta: {
          // Preserve the registry meta
          'x-scalar-registry-meta': workspaceDocument['x-scalar-registry-meta'],
        },
      })
    },
    commitDocument(documentName: string) {
      // TODO: Implement commit logic
      console.warn(`Commit operation for document '${documentName}' is not implemented yet.`)
    },
    exportWorkspace() {
      const { activeDocument: _, documents, ...meta } = unpackProxyObject(workspace)
      return {
        documents: {
          ...Object.fromEntries(
            Object.entries(documents).map(([name, doc]) => [
              name,
              // Get the raw document without any proxies
              unpackProxyObject(doc),
            ]),
          ),
        },
        meta: unpackProxyObject(meta) ?? {},
        originalDocuments: unpackProxyObject(originalDocuments),
        intermediateDocuments: unpackProxyObject(intermediateDocuments),
        overrides: unpackProxyObject(overrides),
        ...(Object.values(requestBodyBaselines).some((baseline) => Object.keys(baseline).length > 0)
          ? { requestBodyBaselines: deepClone(requestBodyBaselines) }
          : {}),
        history: history.export(),
        auth: auth.export(),
      } satisfies InMemoryWorkspace
    },
    loadWorkspace(input: InMemoryWorkspace) {
      const documents = omitReservedWorkspaceKey(input.documents)
      const loadedOverrides = omitReservedWorkspaceKey(input.overrides)

      // A workspace from a compact server store carries an index rather than per-node chunk
      // references; expanded here for the same reason `addInMemoryDocument` expands.
      for (const document of Object.values(documents)) {
        expandChunkIndex(document)
      }

      safeAssign(
        workspace.documents,
        Object.fromEntries(
          Object.entries(documents).map(([name, doc]) => {
            // Reuse the processed document. Snapshots can predate stored documentation link bases.
            prepareDocumentationLinks(doc, doc['x-scalar-original-source-url'])
            const magicDocument = createMagicProxy(doc, {
              documentUri: resolveOpenApiDocument(doc, doc['x-scalar-original-source-url'] ?? '/')?.baseUri,
            })
            const documentOverrides = getOwnEntry(loadedOverrides, name)
            if (isAsyncApiDocument(magicDocument)) checkNativeSchemaEdits(magicDocument)
            if (isOpenApiDocument(magicDocument)) {
              migrateServerSelections(magicDocument)
            }

            return [
              name,
              needsOverridesProxy(documentOverrides)
                ? createOverridesProxy(magicDocument, { overrides: documentOverrides })
                : magicDocument,
            ]
          }),
        ),
      )

      for (const document of Object.values(workspace.documents)) {
        if (isAsyncApiDocument(document)) checkNativeSchemaEdits(document)
      }

      safeAssign(originalDocuments, omitReservedWorkspaceKey(input.originalDocuments))
      safeAssign(intermediateDocuments, omitReservedWorkspaceKey(input.intermediateDocuments))
      safeAssign(overrides, loadedOverrides)
      safeAssign(requestBodyBaselines, deepClone(omitReservedWorkspaceKey(input.requestBodyBaselines) ?? {}))
      safeAssign(workspace, omitReservedWorkspaceKey(input.meta))
      history.load(omitReservedWorkspaceKey(input.history))
      auth.load(omitReservedWorkspaceKey(input.auth))
    },
    importWorkspaceFromSpecification: async (specification: WorkspaceSpecification) => {
      const { documents, overrides, info: _info, workspace: _workspaceVersion, ...meta } = specification

      for (const entries of [documents, overrides]) {
        if (entries && Object.hasOwn(entries, '__proto__')) {
          preventPollution('__proto__', 'workspace document name')
        }
      }

      // Assign workspace metadata
      safeAssign(workspace, omitReservedWorkspaceKey(meta))

      // Add workspace documents
      return await Promise.all(
        Object.entries(documents ?? {}).map(([name, doc]) =>
          addDocument({
            url: doc.$ref,
            name,
            overrides: getOwnEntry(overrides, name),
          }),
        ),
      )
    },
    rebaseDocument: async (input) => {
      const { name } = input

      // ---- Get the current documents
      // The intermediate snapshot has been deprecated. Rebase now reasons
      // about exactly two local snapshots: the original (last saved
      // baseline, written by `saveDocument`) and the active in-memory
      // document (with any unsaved edits on top).
      const originalDocument = getOriginalDocument(name)
      // raw version without any proxies
      const activeDocumentRaw = unpackProxyObject(getOwnEntry(workspace.documents, name), { depth: 1 })
      // editable version of the document (reversing bundling and also remove internal metadata)
      const activeDocument = await getEditableDocument(name)

      if (!originalDocument || !activeDocument || !activeDocumentRaw) {
        // If any required document state is missing, do nothing
        return {
          ok: false,
          type: 'CORRUPTED_STATE' as const,
          message: `Cannot rebase document '${name}': missing original or active document state`,
        }
      }

      const previousHash = activeDocumentRaw['x-scalar-original-document-hash']
      const wasComposed = isComposedDocumentHash(previousHash)
      if (wasComposed && !Array.isArray(input.overlays)) {
        return {
          ok: false,
          type: 'OVERLAYS_REQUIRED' as const,
          message: `Rebasing document '${name}' requires an explicit Overlay list. Use [] to remove all Overlays.`,
        }
      }

      // ---- Resolve input document
      const overlayRebase = wasComposed || Boolean(input.overlays?.length)
      // Refresh composed documents through the same transport as their initial add. Plain rebases
      // preserve the existing caller-controlled fetch behavior.
      const fetch = overlayRebase
        ? getFetch({
            fetch: input.fetch ?? workspaceProps?.fetch,
            proxyUrl: workspace['x-scalar-active-proxy'] ?? undefined,
          })
        : (input.fetch ?? workspaceProps?.fetch)
      const resolve = await withMeasurementAsync(
        'loadDocument',
        async () =>
          await loadDocument({
            ...input,
            fetch,
            captureRetrievalUri: overlayRebase && usesDirectTransport(input),
            snapshotInline: overlayRebase,
            fileLoader: workspaceProps?.fileLoader,
          }),
      )

      if (!resolve.ok || !isObject(resolve.data)) {
        return {
          ok: false,
          type: 'FETCH_FAILED' as const,
          message: `Failed to fetch document '${name}': request was not successful or returned invalid data`,
        }
      }

      // Compare document hashes to see if the document has changed
      // When the hashes match, we can skip the rebase process
      const composed = input.overlays?.length
        ? await composeDocument(input, { ...resolve, data: resolve.data }, input.overlays, fetch).catch(
            (error: unknown) => ({
              error,
            }),
          )
        : undefined
      if (composed && 'error' in composed) {
        return {
          ok: false,
          type: 'OVERLAY_FAILED' as const,
          message: `Failed to compose document '${name}': ${composed.error instanceof Error ? composed.error.message : String(composed.error)}`,
        }
      }

      const overlayDiagnostics = composed ? { overlayDiagnostics: composed.diagnostics } : {}
      const newHash = composed?.documentHash ?? generateHash(resolve.raw)
      if (previousHash === newHash) {
        return {
          ok: false,
          type: 'NO_CHANGES_DETECTED' as const,
          message: `No changes detected for document '${name}': document hash matches the active document`,
          ...overlayDiagnostics,
        }
      }

      // Source markers are not classification evidence, including when rebasing a saved baseline.
      const newDocumentOrigin = composed?.document ?? deepClone(resolve.data)
      delete newDocumentOrigin[PLUGIN_DOCUMENT_TYPE_KEY]

      const documentSource = getDocumentSource(input, resolve.retrievalUri ?? resolve.retrievalUrl)
      const applyInputConfiguration = (): void => {
        overrides[name] = input.overrides ?? {}
        extraDocumentConfigurations[name] = { fetch: input.fetch }
      }
      if (!overlayRebase) {
        applyInputConfiguration()
      }

      // ---- Compute the merge between upstream and local edits
      // Two-way merge anchored on the original (last saved) snapshot:
      //   - changelogIncoming: changes the registry made on top of the
      //     original (what we want to pull in)
      //   - changelogLocal: changes the user has made on top of the
      //     original since the last save (what we want to keep)
      const changelogIncoming = diff(originalDocument, newDocumentOrigin)

      if (changelogIncoming.length === 0) {
        if (!overlayRebase) {
          return {
            ok: false,
            type: 'NO_CHANGES_DETECTED' as const,
            message: `No changes detected for document '${name}' after fetching the latest version.`,
          }
        }
        // Changing the retrieval URI can give the same authored references new targets.
        if (documentSource === activeDocumentRaw['x-scalar-original-source-url']) {
          return {
            ok: true,
            changes: [],
            conflicts: [],
            ...overlayDiagnostics,
            applyChanges: () => {
              const document = unpackOverridesProxy(getOwnEntry(workspaceState.documents, name))
              if (document && document['x-scalar-original-document-hash'] === previousHash) {
                // Rebind the overrides without merging local edits into the saved baseline.
                document['x-scalar-original-document-hash'] = newHash
                applyInputConfiguration()
                const nextOverrides = unpackProxyObject(overrides[name])
                workspace.documents[name] = needsOverridesProxy(nextOverrides)
                  ? createOverridesProxy(document, { overrides: nextOverrides })
                  : document
              }
              return Promise.resolve()
            },
          }
        }
      }

      const changelogLocal = diff(originalDocument, activeDocument)

      const merged = merge(changelogIncoming, changelogLocal)

      return {
        ok: true,
        conflicts: merged.conflicts,
        changes: merged.diffs,
        ...overlayDiagnostics,
        applyChanges: async (applyChangesInput) => {
          // Helper function to compute the new active document based on
          // resolved conflicts or a resolved document. With the
          // intermediate layer gone, the merged result *is* the new
          // active document - there is no longer an intermediate hop.
          const getNewActiveDocument = () => {
            if ('resolvedConflicts' in applyChangesInput) {
              const changeset = merged.diffs.concat(applyChangesInput.resolvedConflicts)

              // Apply the merged changes (diffs + resolved conflicts) to the original document
              return apply(deepClone(originalDocument), changeset)
            }

            // If the caller provided a fully resolved document, use it as-is.
            return applyChangesInput.resolvedDocument
          }

          const mergedDocument = deepClone(getNewActiveDocument())
          delete mergedDocument[PLUGIN_DOCUMENT_TYPE_KEY]

          // Detect whether the rebase folded in any local edits. When the
          // merged result matches the upstream snapshot the pull was
          // effectively a fast-forward (no unsaved local work to carry
          // over), so the document is clean relative to the registry.
          // When it differs we still hold unpushed changes locally - flag
          // the document as dirty so the push flow can surface them, the
          // same way `git pull --rebase` leaves you "ahead of origin"
          // once your local commits get replayed on top.
          const hasLocalChangesAgainstUpstream = diff(newDocumentOrigin, mergedDocument).length > 0

          // The merged result becomes the new saved baseline so a subsequent
          // revert restores to the post-rebase state, not to the
          // pre-rebase original. Mirror the same content into the
          // deprecated intermediate map so any lingering consumer reads
          // the post-rebase state too. We do not coerce against the strict
          // OpenAPI schema here — `addInMemoryDocument` re-runs the full
          // ingestion pipeline (which handles AsyncAPI vs OpenAPI separately
          // and coerces OpenAPI documents internally), and pre-coercing
          // would inject OpenAPI fields into AsyncAPI documents and break
          // the document type discriminator.
          originalDocuments[name] = mergedDocument
          intermediateDocuments[name] = deepClone(mergedDocument)
          if (overlayRebase) {
            applyInputConfiguration()
          }

          // Document-level UI settings never come from the upstream source and
          // would otherwise be wiped on every rebase. Carry over only the keys
          // that are actually set so we don't spread `undefined` into the
          // rebuilt document. The strict document type does not declare every
          // x-scalar-* UI extension, so read them through an untyped view.
          const isOpenApi = isOpenApiDocument(activeDocumentRaw)
          const environments = isOpenApi ? activeDocumentRaw['x-scalar-environments'] : undefined
          const order = isOpenApi ? activeDocumentRaw['x-scalar-order'] : undefined

          // Keep user-configured servers when the merged document has none
          // (build-time generated specs typically declare no servers). When the
          // merged result already carries servers — whether from upstream or
          // preserved local edits — those stay authoritative.
          const mergedServers = mergedDocument.servers
          const activeServers = activeDocumentRaw.servers
          const mergedHasServers = Array.isArray(mergedServers) && mergedServers.length > 0
          const activeHasServers = Array.isArray(activeServers) && activeServers.length > 0
          // A composed baseline can intentionally remove servers that were present in the previous input.
          const hadAuthoredServers =
            overlayRebase && Array.isArray(originalDocument.servers) && originalDocument.servers.length > 0
          // add the new active document to the workspace but don't re-initialize
          await addInMemoryDocument({
            ...input,
            document: {
              ...mergedDocument,
              // force regeneration of navigation
              // when we are rebasing, we want to ensure that the navigation is always up to date
              [extensions.document.navigation]: undefined,
            },
            documentSource,
            documentHash: newHash,
            composed: composed !== undefined,
            initialize: false,
            meta: {
              ...input.meta,
              // Preserve the registry meta
              'x-scalar-registry-meta': activeDocumentRaw['x-scalar-registry-meta'],
              // Preserve document-level UI settings (see note above).
              'x-scalar-watch-mode': activeDocumentRaw['x-scalar-watch-mode'],
              'x-scalar-selected-server': activeDocumentRaw['x-scalar-selected-server'],
              ...(environments !== undefined ? { 'x-scalar-environments': environments } : {}),
              ...(order !== undefined ? { 'x-scalar-order': order } : {}),
              // Flag local edits that need pushing - see note above.
              'x-scalar-is-dirty': hasLocalChangesAgainstUpstream,
            },
          })

          // Re-ingestion determines the resulting format. Raw input can carry OpenAPI-looking fields
          // while being claimed by a plugin, so only preserve HTTP servers after classification.
          const rebasedDocument = workspace.documents[name]
          if (
            isOpenApi &&
            isOpenApiDocument(rebasedDocument) &&
            !mergedHasServers &&
            activeHasServers &&
            !hadAuthoredServers
          ) {
            rebasedDocument.servers = deepClone(activeServers)
          }
        },
      }
    },
  }
}

// biome-ignore lint/performance/noBarrelFile: It's a package entry point
export { generateClientMutators } from '@/mutators'
