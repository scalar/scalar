import { decodeUriFragment } from '@scalar/helpers/json/decode-uri-fragment'
import { unescapeJsonPointerSegment } from '@scalar/helpers/json/unescape-json-pointer-segment'
import { isObject } from '@scalar/helpers/object/is-object'
import { preventPollution } from '@scalar/helpers/object/prevent-pollution'

import { formatLoadLocation } from '@/helpers/format-load-location'
import { getId } from '@/helpers/get-schemas'
import { getValueByPath } from '@/helpers/get-value-by-path'
import { isFilePath } from '@/helpers/is-file-path'
import { isHttpUrl } from '@/helpers/is-http-url'
import { resolveReferencePath } from '@/helpers/resolve-reference-path'
import { resolveResourcePath, tryResolveResourcePath } from '@/helpers/resolve-resource-path'
import { setValueAtPath } from '@/helpers/set-value-at-path'
import { toRelativePath } from '@/helpers/to-relative-path'
import { getRaw } from '@/magic-proxy/symbols'
import type { UnknownObject } from '@/types'

import {
  type ReferenceContext,
  getSchemaVocabulary,
  isReferenceContext,
  isSchemaContext,
} from '../document/reference-context'
import { escapeJsonPointer } from '../helpers/escape-json-pointer'
import { getSegmentsFromPath } from '../helpers/get-segments-from-path'
import type { ReferenceDiagnostic } from './bundle-with-diagnostics'
import { createOutputUri } from './create-output-uri'
import {
  type DocumentLocation,
  type DocumentResolver,
  type SchemaIdentity,
  bundledDocumentUri,
  documentReferences,
  resolveInitialDynamicRef,
} from './document-references'
import { documentTraversal } from './document-traversal'
import { type RelocationTarget, type SourceReference, relocateReferences } from './relocate-references'
import { getHash, uniqueValueGeneratorFactory } from './value-generator'

/** Type guard to check if a value is an object with a $ref property */
const hasRef = (value: unknown): value is UnknownObject & Record<'$ref', string> =>
  isObject(value) && '$ref' in value && typeof value['$ref'] === 'string'

/**
 * Checks if a string is a local reference (starts with #)
 * @param value - The reference string to check
 * @returns true if the string is a local reference, false otherwise
 * @example
 * ```ts
 * isLocalRef('#/components/schemas/User') // true
 * isLocalRef('https://example.com/schema.json') // false
 * isLocalRef('./local-schema.json') // false
 * ```
 */
export function isLocalRef(value: string): boolean {
  return value.startsWith('#')
}

/** The loaded content and the final HTTP URL when the request followed a redirect. */
export type ResolveResult =
  | { ok: true; data: unknown; raw: string; retrievalUrl?: string }
  | { ok: false; status?: number }

/**
 * Resolves a string by finding and executing the appropriate plugin.
 * @param value - The string to resolve (URL, file path, etc)
 * @param plugins - Array of plugins that can handle different types of strings
 * @returns A promise that resolves to either the content or an error result
 * @example
 * // Using a URL plugin
 * await resolveContents('https://example.com/schema.json', [urlPlugin])
 * // Using a file plugin
 * await resolveContents('./schemas/user.json', [filePlugin])
 * // No matching plugin returns { ok: false }
 * await resolveContents('#/components/schemas/User', [urlPlugin, filePlugin])
 */
function resolveContents(value: string, plugins: LoaderPlugin[]): Promise<ResolveResult> {
  const plugin = plugins.find((p) => p.validate(value))

  if (plugin) {
    return plugin.exec(value)
  }

  return Promise.resolve({
    ok: false,
  })
}

/**
 * Prefixes an internal JSON reference with a given path prefix.
 * Takes a local reference (starting with #) and prepends the provided prefix segments.
 *
 * @param input - The internal reference string to prefix (must start with #)
 * @param prefix - Array of path segments to prepend to the reference
 * @returns The prefixed reference string
 * @throws Error if input is not a local reference
 * @example
 * prefixInternalRef('#/components/schemas/User', ['definitions'])
 * // Returns: '#/definitions/components/schemas/User'
 */
export function prefixInternalRef(input: string, prefix: string[]) {
  if (!isLocalRef(input)) {
    throw 'Please provide an internal ref'
  }

  return `#/${prefix.map(escapeJsonPointer).join('/')}${input.substring(1)}`
}

/**
 * Updates internal references in an object by adding a prefix to their paths.
 * Recursively traverses the input object and modifies any local $ref references
 * by prepending the given prefix to their paths. This is used when embedding external
 * documents to maintain correct reference paths relative to the main document.
 *
 * @param input - The object to update references in
 * @param prefix - Array of path segments to prepend to internal reference paths
 * @returns void
 * @example
 * ```ts
 * const input = {
 *   foo: {
 *     $ref: '#/components/schemas/User'
 *   }
 * }
 * prefixInternalRefRecursive(input, ['definitions'])
 * // Result:
 * // {
 * //   foo: {
 * //     $ref: '#/definitions/components/schemas/User'
 * //   }
 * // }
 * ```
 */
export function prefixInternalRefRecursive(input: unknown, prefix: string[]) {
  if (Array.isArray(input)) {
    input.forEach((el) => prefixInternalRefRecursive(el, prefix))
    return
  }

  if (!isObject(input)) {
    return
  }

  Object.values(input).forEach((el) => prefixInternalRefRecursive(el, prefix))

  if (typeof input === 'object' && '$ref' in input && typeof input['$ref'] === 'string') {
    const ref = input['$ref']

    if (!isLocalRef(ref)) {
      return
    }

    input['$ref'] = prefixInternalRef(ref, prefix)
  }
}

/**
 * Sets a value in the target document, creating any missing containers with the same shape
 * they have in the source document.
 *
 * We cannot let `setValueAtPath` guess here: it creates an array whenever the next segment
 * looks like a number, so copying `#/components/schemas/400` first would turn
 * `components.schemas` into a sparse array instead of a map keyed by schema name.
 */
const setValueMirroringSource = (
  targetDocument: unknown,
  sourceDocument: unknown,
  segments: string[],
  value: unknown,
): void => {
  if (segments.length === 0) {
    throw new Error("Cannot set value at root ('') pointer")
  }

  segments.forEach((segment) => preventPollution(segment))

  let target = targetDocument as Record<string, unknown>
  let source = sourceDocument as Record<string, unknown> | undefined

  for (const [index, segment] of segments.entries()) {
    if (index === segments.length - 1) {
      target[segment] = value
      return
    }

    source = isObject(source) || Array.isArray(source) ? (source[segment] as Record<string, unknown>) : undefined

    if (typeof target[segment] !== 'object' || target[segment] === null) {
      target[segment] = Array.isArray(source) ? [] : {}
    }

    target = target[segment] as Record<string, unknown>
  }
}

/**
 * Resolves and copies referenced values from a source document to a target document.
 * This function traverses the document and copies referenced values to the target document,
 * while tracking processed references to avoid duplicates. It only processes references
 * that belong to the same external document.
 *
 * @param targetDocument - The document to copy referenced values to
 * @param sourceDocument - The source document containing the references
 * @param referencePath - The JSON pointer path to the reference
 * @param externalRefsKey - The key used for external references (e.g. 'x-ext')
 * @param documentKey - The key identifying the external document
 * @param bundleLocalRefs - Also bundles the local refs
 * @param processedNodes - Set of already processed nodes to prevent duplicates
 * @example
 * ```ts
 * const source = {
 *   components: {
 *     schemas: {
 *       User: {
 *         $ref: '#/x-ext/users~1schema/definitions/Person'
 *       }
 *     }
 *   }
 * }
 *
 * const target = {}
 * resolveAndCopyReferences(
 *   target,
 *   source,
 *   '/components/schemas/User',
 *   'x-ext',
 *   'users/schema'
 * )
 * // Result: target will contain the User schema with resolved references
 * ```
 */
export const resolveAndCopyReferences = (
  targetDocument: unknown,
  sourceDocument: unknown,
  referencePath: string,
  externalRefsKey: string,
  documentKey: string,
  bundleLocalRefs = false,
  processedNodes = new Set(),
  documentMetadata: Record<string, unknown> = {},
  shouldVisit: (node: object) => boolean = () => true,
  resolveReference: (node: object, reference: string) => string | undefined = (_node, reference) => reference,
  parsePath: (path: string) => string[] = getSegmentsFromPath,
) => {
  const referencedValue = getValueByPath(sourceDocument, parsePath(referencePath)).value

  if (processedNodes.has(referencedValue)) {
    return
  }
  processedNodes.add(referencedValue)

  // Only relocated copies need canonical metadata; keep the authored source unchanged.
  const segments = parsePath(referencePath)
  const copiedValue =
    segments.length === 2 && isObject(referencedValue) && Object.keys(documentMetadata).length > 0
      ? { ...referencedValue, ...documentMetadata }
      : referencedValue
  setValueMirroringSource(targetDocument, sourceDocument, segments, copiedValue)

  // Keep every enclosing base when copying a subtree, so later partial bundles
  // resolve against the same document and schema resources as the original.
  for (let length = 2; length < segments.length; length++) {
    const ancestorPath = segments.slice(0, length)
    const ancestor = getValueByPath(sourceDocument, ancestorPath).value
    if (!isObject(ancestor)) {
      continue
    }
    if (length === 2) {
      for (const [key, value] of Object.entries(documentMetadata)) {
        setValueAtPath(targetDocument, `/${[...ancestorPath, key].map(escapeJsonPointer).join('/')}`, value, parsePath)
      }
    }
    if (typeof ancestor.$id === 'string') {
      setValueAtPath(
        targetDocument,
        `/${[...ancestorPath, '$id'].map(escapeJsonPointer).join('/')}`,
        ancestor.$id,
        parsePath,
      )
    }
  }

  // Do the same for each local ref
  const traverse = (node: unknown) => {
    if (!node || typeof node !== 'object' || !shouldVisit(node)) {
      return
    }

    const reference =
      '$ref' in node && typeof node['$ref'] === 'string' ? resolveReference(node, node['$ref']) : undefined
    if (reference !== undefined) {
      // We only process references from the same external document because:
      // 1. Other documents will be handled in separate recursive branches
      // 2. The source document only contains the current document's content
      // This prevents undefined behavior and maintains proper document boundaries
      if (reference.startsWith(`#/${externalRefsKey}/${escapeJsonPointer(documentKey)}`)) {
        resolveAndCopyReferences(
          targetDocument,
          sourceDocument,
          reference.substring(1),
          externalRefsKey,
          documentKey,
          bundleLocalRefs,
          processedNodes,
          documentMetadata,
          shouldVisit,
          resolveReference,
          parsePath,
        )
      }
      // Bundle the local refs as well
      else if (bundleLocalRefs) {
        resolveAndCopyReferences(
          targetDocument,
          sourceDocument,
          reference.substring(1),
          externalRefsKey,
          documentKey,
          bundleLocalRefs,
          processedNodes,
          documentMetadata,
          shouldVisit,
          resolveReference,
          parsePath,
        )
      }
    }

    for (const value of Object.values(node)) {
      traverse(value)
    }
  }

  traverse(referencedValue)
}

/**
 * A loader plugin for resolving external references during bundling.
 * Loader plugins are responsible for handling specific types of external references,
 * such as files, URLs, or custom protocols. Each loader plugin must provide:
 *
 * - A `validate` function to determine if the plugin can handle a given reference string.
 * - An `exec` function to asynchronously fetch and resolve the referenced data,
 *   returning a Promise that resolves to a `ResolveResult`.
 *
 * Loader plugins enable extensible support for different reference sources in the bundler.
 *
 * @property type - The plugin type, always 'loader' for loader plugins.
 * @property validate - Function to check if the plugin can handle a given reference value.
 * @property exec - Function to fetch and resolve the reference, returning the resolved data.
 */
export type LoaderPlugin = {
  type: 'loader'
  // Returns true if this plugin can handle the given reference value
  validate: (value: string) => boolean
  // Asynchronously fetches and resolves the reference, returning the resolved data
  exec: (
    value: string,
    options?: { /** Read source code without parsing it as JSON or YAML. */ parseAs?: 'text' },
  ) => Promise<ResolveResult>
}

/**
 * Context information for a node during traversal or processing.
 *
 * Note: The `path` parameter represents the path to the current node being processed.
 * If you are performing a partial bundle (i.e., providing a custom root), this path will be relative
 * to the root you provide, not the absolute root of the original document. You may need to prefix
 * it with your own base path if you want to construct a full path from the absolute document root.
 *
 * - `path`: The JSON pointer path (as an array of strings) from the document root to the current node.
 * - `resolutionCache`: A cache for storing promises of resolved references.
 * - `origin`: The origin (URL or file path) of the document this node lives in. Lifecycle plugins can
 *   use it to resolve relative references (for example an example's `externalValue`) into absolute URLs.
 */
type NodeProcessContext = {
  path: readonly string[]
  referencedFromPath?: readonly string[]
  /** Authored vocabulary position, so plugins can distinguish schemas from literal data. */
  referenceContext?: ReferenceContext
  resolutionCache: Map<string, Promise<Readonly<ResolveResult>>>
  parentNode: UnknownObject | null
  rootNode: UnknownObject
  loaders: LoaderPlugin[]
  origin: string
  /** Server workspace chunks keep the base of their referring description. */
  inChunk?: boolean
  /** Resolve a reference in this node's resource, including bundled targets. */
  resolveReference: (
    reference: string,
  ) => { path: readonly string[]; value: unknown; resourceRelative: boolean } | undefined
}

/** Resource loading is shared by transforms and the bundler. Bundling mutates input, cache, and target resources. */
export type DocumentLoadContext = {
  /** True for resources already stored inside the input bundle. */
  stored?: boolean
  uri: string
  loadDocument: (uri: string) => Promise<ResolveResult>
}

/** A resolved target retains its resource and referring location before bundle storage is assigned. */
export type TargetProcessContext = {
  document: unknown
  path: readonly string[]
  uri: string
  referencedFrom: NodeProcessContext
  /** Semantic source location, including the owning location for a partial input or server chunk. */
  referenceSource: DocumentLocation
}

/** A transformed value is written at path (the original target path by default).
 * An empty path replaces the resource keys; a separate path retains contextual variants.
 */
export type TargetTransformation = { value: unknown; path?: readonly string[] }

/**
 * A plugin type for lifecycle hooks, allowing custom logic to be injected into the bundler's process.
 * This type extends the Config['hooks'] interface and is identified by type: 'lifecycle'.
 */
export type LifecyclePlugin = { type: 'lifecycle' } & Config['hooks']

/**
 * Represents a plugin used by the bundler for extensibility.
 *
 * Plugins can be either:
 * - Loader plugins: Responsible for resolving and loading external references (e.g., from files, URLs, or custom sources).
 * - Lifecycle plugins: Provide lifecycle hooks to customize or extend the bundling process.
 *
 * Loader plugins must implement:
 *   - `validate`: Checks if the plugin can handle a given reference value.
 *   - `exec`: Asynchronously resolves and returns the referenced data.
 *
 * Lifecycle plugins extend the bundler's lifecycle hooks for custom logic.
 */
export type Plugin = LoaderPlugin | LifecyclePlugin

/**
 * Configuration options for the bundler.
 * Controls how external references are resolved and processed during bundling.
 */
export type Config = {
  /** Opt in to OpenAPI/AsyncAPI and JSON Schema literal-data boundaries. */
  traversal?: 'document' | 'generic'

  /** With document traversal, follow references in extensions and unknown schema keywords while retaining literal data. */
  includeCustomReferences?: boolean

  /**
   * Array of plugins that handle resolving references from different sources.
   * Each plugin is responsible for fetching and processing data from specific sources
   * like URLs or the filesystem.
   */
  plugins: Plugin[]

  /**
   * Return true to retain an authored $ref without resolving, loading, or rewriting it.
   * Receives the effective source base, including enclosing $id values. Sibling fields
   * are still traversed. Root loading is unaffected; resolution hooks are not called
   * for preserved edges. With this option, $id values are made absolute for relocation.
   */
  preserveReference?: (ref: string, context: { origin: string }) => boolean

  /**
   * Optional root object that serves as the base document when bundling a subpart.
   * This allows resolving references relative to the root document's location,
   * ensuring proper path resolution for nested references.
   */
  root?: UnknownObject
  /** Location of a partial input within root; prefixes context.path for every node lifecycle hook. */
  inputPath?: readonly string[]

  /**
   * Optional maximum depth for reference resolution.
   * Limits how deeply the bundler will follow and resolve nested $ref pointers.
   * Useful for preventing infinite recursion or excessive resource usage.
   */
  depth?: number

  /**
   * Optional origin path for the bundler.
   * Used to resolve relative paths in references, especially when the input is a string URL or file path.
   * If not provided, the bundler will use the input value as the origin.
   */
  origin?: string

  /**
   * Absolute serialization base for relative schema identities in the entry document and local imports.
   * Enables resource relocation without changing loader paths or explicitly absolute identifiers.
   * Unresolved local references retain their original source location for later retries.
   */
  outputBase?: string

  /**
   * Optional cache to store promises of resolved references.
   * Helps avoid duplicate fetches/reads of the same resource by storing
   * the resolution promises for reuse.
   */
  cache?: Map<string, Promise<ResolveResult>>

  /**
   * Cache of visited nodes during partial bundling.
   * Used to prevent re-bundling the same tree multiple times when doing partial bundling,
   * improving performance by avoiding redundant processing of already bundled sections.
   */
  visitedNodes?: Set<unknown>

  /**
   * Enable tree shaking to optimize the bundle size.
   * When enabled, only the parts of external documents that are actually referenced
   * will be included in the final bundle.
   */
  treeShake: boolean

  /**
   * Optional flag to generate a URL map.
   * When enabled, tracks the original source URLs of bundled references
   * in an section for reference mapping defined by externalDocumentsMappingsKey.
   */
  urlMap?: boolean

  /**
   * Custom OpenAPI extension key used to store external references.
   * This key will contain all bundled external documents.
   * The key is used to maintain a clean separation between the main
   * OpenAPI document and its bundled external references.
   * @default 'x-ext'
   */
  externalDocumentsKey?: string

  /**
   * Custom OpenAPI extension key used to maintain a mapping between
   * hashed keys and their original URLs.
   * This mapping is essential for tracking the source of bundled references
   * @default 'x-ext-urls'
   */
  externalDocumentsMappingsKey?: string

  /**
   * Optional function to compress input URLs or file paths before bundling.
   * Returns either a Promise resolving to the compressed string or the compressed string directly.
   */
  compress?: (value: string) => Promise<string> | string

  /**
   * Optional hooks to monitor the bundler's lifecycle.
   * Allows tracking the progress and status of reference resolution.
   */
  hooks?: Partial<{
    /** Transform a parsed resource before it is indexed, including input and cached resources. */
    onDocumentLoaded: (document: unknown, context: DocumentLoadContext) => unknown | Promise<unknown>
    /** Transform a resolved fragment before traversing it. Return undefined to leave it unchanged.
     * Returned values are written into the resource at path; path: [] replaces its keys.
     */
    onBeforeTargetProcess: (
      target: unknown,
      context: TargetProcessContext,
    ) => TargetTransformation | undefined | Promise<TargetTransformation | undefined>

    /** Called once a complete document is available, including cached and saved documents.
     * The first resolver returning an identity supplies its base URI and retained metadata.
     * This hook is synchronous because identities are indexed before following references.
     */
    resolveDocument: DocumentResolver
    /**
     * Optional hook called when the bundler starts resolving a $ref.
     * Useful for tracking or logging the beginning of a reference resolution.
     */
    onResolveStart: (node: UnknownObject & Record<'$ref', unknown>) => void
    /**
     * Optional hook called when the bundler fails to resolve a $ref.
     * Can be used for error handling, logging, or custom error reporting.
     */
    onResolveError: (node: UnknownObject & Record<'$ref', unknown>) => void
    /**
     * Optional hook called when the bundler successfully resolves a $ref.
     * Useful for tracking successful resolutions or custom post-processing.
     */
    onResolveSuccess: (node: UnknownObject & Record<'$ref', unknown>) => void
    /**
     * Optional hook invoked before processing a node.
     * Can be used for preprocessing, mutation, or custom logic before the node is handled by the bundler.
     */
    onBeforeNodeProcess: (node: UnknownObject, context: NodeProcessContext) => void | Promise<void>
    /**
     * Optional hook invoked after processing a node.
     * Useful for postprocessing, cleanup, or custom logic after the node has been handled by the bundler.
     */
    onAfterNodeProcess: (node: UnknownObject, context: NodeProcessContext) => void | Promise<void>
  }>
}

/**
 * Extension keys used for bundling external references in OpenAPI documents.
 * These custom extensions help maintain the structure and traceability of bundled documents.
 */
export const extensions = {
  /**
   * Custom OpenAPI extension key used to store external references.
   * This key will contain all bundled external documents.
   * The x-ext key is used to maintain a clean separation between the main
   * OpenAPI document and its bundled external references.
   */
  externalDocuments: 'x-ext',

  /**
   * Custom OpenAPI extension key used to maintain a mapping between
   * hashed keys and their original URLs in x-ext.
   * This mapping is essential for tracking the source of bundled references
   */
  externalDocumentsMappings: 'x-ext-urls',
} as const

type HookFn<T extends keyof Config['hooks']> =
  NonNullable<Config['hooks'][T]> extends (...args: infer A) => any ? (...args: A) => any : never

/**
 * Bundles an OpenAPI specification by resolving all external references.
 * This function traverses the input object recursively and embeds external $ref
 * references into an x-ext section. External references can be URLs or local files.
 * The original $refs are updated to point to their embedded content in the x-ext section.
 * If the input is an object, it will be modified in place by adding an x-ext
 * property to store resolved external references.
 *
 * @param input - The OpenAPI specification to bundle. Can be either an object or string.
 *                If a string is provided, it will be resolved using the provided plugins.
 *                If no plugin can process the input, the onReferenceError hook will be invoked
 *                and an error will be emitted to the console.
 * @param config - Configuration object containing plugins and options for bundling OpenAPI specifications
 * @returns A promise that resolves to the bundled specification with all references embedded
 * @example
 * // Example with object input
 * const spec = {
 *   paths: {
 *     '/users': {
 *       $ref: 'https://example.com/schemas/users.yaml'
 *     }
 *   }
 * }
 *
 * const bundled = await bundle(spec, {
 *   plugins: [fetchUrls()],
 *   treeShake: true,
 *   urlMap: true,
 *   hooks: {
 *     onResolveStart: (ref) => console.log('Resolving:', ref.$ref),
 *     onResolveSuccess: (ref) => console.log('Resolved:', ref.$ref),
 *     onResolveError: (ref) => console.log('Failed to resolve:', ref.$ref)
 *   }
 * })
 * // Result:
 * // {
 * //   paths: {
 * //     '/users': {
 * //       $ref: '#/x-ext/abc123'
 * //     }
 * //   },
 * //   'x-ext': {
 * //     'abc123': {
 * //       // Resolved content from users.yaml
 * //     }
 * //   },
 * //   'x-ext-urls': {
 * //     'https://example.com/schemas/users.yaml': 'abc123'
 * //   }
 * // }
 *
 * // Example with URL input
 * const bundledFromUrl = await bundle('https://example.com/openapi.yaml', {
 *   plugins: [fetchUrls()],
 *   treeShake: true,
 *   urlMap: true,
 *   hooks: {
 *     onResolveStart: (ref) => console.log('Resolving:', ref.$ref),
 *     onResolveSuccess: (ref) => console.log('Resolved:', ref.$ref),
 *     onResolveError: (ref) => console.log('Failed to resolve:', ref.$ref)
 *   }
 * })
 * // The function will first fetch the OpenAPI spec from the URL,
 * // then bundle all its external references into the x-ext section
 */
export const bundle = (input: UnknownObject | string, config: Config): Promise<object> => bundleDocument(input, config)

/** Shared engine; diagnostics are opt-in through bundleWithDiagnostics. */
export const bundleDocument = async (
  input: UnknownObject | string,
  config: Config,
  diagnostics?: ReferenceDiagnostic[],
): Promise<object> => {
  // Set the default external documents key and mappings key if not provided in the config
  config.externalDocumentsKey = config.externalDocumentsKey ?? extensions.externalDocuments
  config.externalDocumentsMappingsKey = config.externalDocumentsMappingsKey ?? extensions.externalDocumentsMappings

  // Reject unsafe storage keys before cache indexing or loaders can mutate the document.
  preventPollution(config.externalDocumentsKey)
  preventPollution(config.externalDocumentsMappingsKey)

  // Cache for storing promises of resolved external references (URLs and local files)
  // to avoid duplicate fetches/reads of the same resource
  const cache = config.cache ?? new Map<string, Promise<ResolveResult>>()

  const relocate = config.preserveReference !== undefined || config.outputBase !== undefined

  const loaderPlugins = config.plugins.filter((it) => it.type === 'loader')
  const lifecyclePlugin = config.plugins.filter((it) => it.type === 'lifecycle')

  /**
   * Executes lifecycle hooks defined both in the bundler configuration and any extended lifecycle plugins.
   * This utility function ensures that all relevant hooks for a given event type are called in order:
   * - First, the hook directly provided via the config (if present)
   * - Then, all matching hooks from registered lifecycle plugins (if present)
   *
   * Hooks are awaited in sequence for the given event type and argument list.
   *
   * @param type The hook event type, corresponding to a key of Config['hooks'].
   * @param args Arguments to pass to the hook function, matching HookFn<T>.
   */
  const executeHooks = async <T extends keyof Config['hooks']>(
    type: T,
    ...args: Parameters<HookFn<T>>
  ): Promise<void> => {
    // Run hook defined directly in config, if present
    const hook = config.hooks?.[type] as HookFn<T> | undefined
    if (hook) {
      await hook(...args)
    }
    // Additionally run the hook for every lifecycle plugin, if present
    for (const plugin of lifecyclePlugin) {
      const pluginHook = plugin[type] as HookFn<T> | undefined
      if (pluginHook) {
        await pluginHook(...args)
      }
    }
  }

  const sourceDocuments = new Map<string, Promise<ResolveResult>>()
  const loadDocument = (uri: string): Promise<ResolveResult> => {
    const existing = sourceDocuments.get(uri)
    if (existing) {
      return existing
    }
    const pending =
      config.cache?.get(uri) ??
      config.cache?.get(toRelativePath(uri, getDefaultOrigin())) ??
      resolveContents(uri, loaderPlugins)
    sourceDocuments.set(uri, pending)
    return pending
  }
  const preparedDocuments = new Map<unknown, unknown>()
  const prepareDocument = async (value: unknown, uri: string, stored = false): Promise<unknown> => {
    if (preparedDocuments.has(value)) {
      return preparedDocuments.get(value)
    }
    let document = value
    for (const hook of [config.hooks?.onDocumentLoaded, ...lifecyclePlugin.map((plugin) => plugin.onDocumentLoaded)]) {
      if (hook) {
        document = (await hook(document, { uri, loadDocument, stored })) ?? document
      }
    }
    preparedDocuments.set(value, document)
    preparedDocuments.set(document, document)
    return document
  }

  /**
   * Resolves the input value by either returning it directly if it's not a string,
   * or attempting to resolve it using the provided plugins if it is a string.
   * @returns The resolved input data or throws an error if resolution fails
   */
  const resolveInput = async () => {
    if (typeof input !== 'string') {
      return input
    }
    const result = await loadDocument(input)

    if (result.ok && typeof result.data === 'object' && (!diagnostics || isObject(result.data))) {
      return result.data
    }

    throw new Error(
      'Failed to resolve input: Please provide a valid string value or pass a loader to process the input',
    )
  }

  // Determines the initial origin path for the bundler based on the input type.
  // For string inputs that are URLs or file paths, uses the input as the origin.
  // For non-string inputs or other string types, returns an '/' as a root path.
  const getDefaultOrigin = () => {
    if (config.origin) {
      return config.origin
    }

    if (typeof input !== 'string') {
      return '/'
    }

    if (isHttpUrl(input) || isFilePath(input)) {
      return input
    }

    return '/'
  }

  // Resolve the input specification, which could be either a direct object or a string URL/path
  const sourceSpecification = await resolveInput()
  const sourceRoot = config.root ?? sourceSpecification
  sourceDocuments.set(
    getDefaultOrigin(),
    Promise.resolve({
      ok: true,
      raw: '',
      data: sourceRoot,
    }),
  )
  const transformedRoot = await prepareDocument(sourceRoot, getDefaultOrigin())
  // Preserve the public in-place bundle contract while keeping source data separate.
  if (transformedRoot !== sourceRoot && isObject(sourceRoot) && isObject(transformedRoot)) {
    sourceDocuments.set(getDefaultOrigin(), Promise.resolve({ ok: true, raw: '', data: structuredClone(sourceRoot) }))
    for (const key of Object.keys(sourceRoot)) {
      delete sourceRoot[key]
    }
    Object.assign(sourceRoot, transformedRoot)
  }
  const rawSpecification = sourceSpecification

  // Document root used to write all external documents
  // We need this when we want to do a partial bundle of a document
  const documentRoot = config.root ?? rawSpecification

  // Determines if the bundling operation is partial.
  // Partial bundling occurs when:
  // - A root document is provided that is different from the raw specification being bundled, or
  // - A maximum depth is specified in the config.
  // In these cases, only a subset of the document may be bundled.
  const isPartialBundling =
    (config.root !== undefined && config.root !== rawSpecification) || config.depth !== undefined

  // Set of nodes that have already been processed during bundling to prevent duplicate processing
  const processedNodes = config.visitedNodes ?? new Set()

  // Registry paths are JSON pointers; only authored URI fragments need percent decoding.
  const parsePath = (pointer: string): string[] => pointer.split('/').slice(1).map(unescapeJsonPointerSegment)
  const setPath = (target: object, path: string, value: unknown): void => setValueAtPath(target, path, value, parsePath)
  const customTraversal = config.traversal === 'document' && config.includeCustomReferences === true
  const createTraversal = (): ReturnType<typeof documentTraversal> =>
    documentTraversal(documentRoot, {
      aware: config.traversal === 'document',
      enabled: config.traversal === 'document' || diagnostics !== undefined,
      includeCustomReferences: customTraversal,
    })
  const traversal = createTraversal()
  /** Vocabulary changes must resolve authored references rather than bundled storage pointers. */
  const authoredReferences = customTraversal ? new WeakMap<object, string>() : undefined
  // Multiple exposures can report the same authored failure. Keep it until its last owner is cleared.
  const customDiagnostics =
    customTraversal && diagnostics
      ? {
          byKey: new Map<string, { diagnostic: ReferenceDiagnostic; owners: Set<object> }>(),
          byNode: new Map<object, Set<string>>(),
        }
      : undefined
  const clearDiagnostics = (node: object): void => {
    if (!customDiagnostics) {
      return
    }
    for (const key of customDiagnostics.byNode.get(node) ?? []) {
      const entry = customDiagnostics.byKey.get(key)
      if (entry && entry.owners.delete(node) && entry.owners.size === 0) {
        customDiagnostics.byKey.delete(key)
      }
    }
    customDiagnostics.byNode.delete(node)
  }
  /** Native references may reinterpret custom subtrees; caller-supplied visited nodes stay excluded. */
  const processedContexts = customTraversal ? new WeakMap<object, ReturnType<typeof traversal.location>[]>() : undefined
  traversal.register(documentRoot, getDefaultOrigin())
  const deferredCopies: (() => void)[] = []
  const copyReferences = (owner: object, ...args: Parameters<typeof resolveAndCopyReferences>): void => {
    const exposure = processedContexts?.get(owner)?.at(-1)
    const copy = (): void =>
      resolveAndCopyReferences(
        args[0],
        args[1],
        args[2],
        args[3],
        args[4],
        args[5],
        args[6],
        args[7],
        (node) => traversal.location(node)?.context !== 'data',
        (node, ref) => {
          const context = traversal.location(node)?.context
          if (context && !isReferenceContext(context)) {
            return undefined
          }
          const target = references.resolve(ref, references.origin(node) ?? defaultOrigin)
          return target?.value !== undefined ? `#/${target.path}` : ref
        },
        parsePath,
      )
    if (diagnostics || customTraversal) {
      deferredCopies.push(() => {
        if (
          customTraversal &&
          (processedContexts?.get(owner)?.at(-1) !== exposure || traversal.location(owner)?.context === 'data')
        )
          return
        copy()
      })
    } else {
      copy()
    }
  }
  const identifySchema = (node: object): SchemaIdentity | undefined => {
    if (!isObject(node)) {
      return undefined
    }
    const location = traversal.location(node)
    const vocabulary = getSchemaVocabulary(
      config.traversal === 'document' ? location?.context : 'schema',
      location?.customReferences,
    )
    if (!vocabulary) {
      return undefined
    }
    if (
      config.traversal === 'document' &&
      ((hasRef(node) && location?.schemaSiblings !== true) ||
        (location?.context === 'asyncapi-schema' && typeof node.schemaFormat === 'string'))
    ) {
      return undefined
    }
    const id = vocabulary.idKeyword === undefined ? undefined : node[vocabulary.idKeyword]
    return {
      id: typeof id === 'string' && id !== '' ? id : undefined,
      idKeyword: vocabulary.idKeyword,
      anchor: vocabulary.anchors && typeof node.$anchor === 'string' ? node.$anchor : undefined,
      dynamicAnchor: vocabulary.anchors && typeof node.$dynamicAnchor === 'string' ? node.$dynamicAnchor : undefined,
    }
  }
  const references = documentReferences(
    config.externalDocumentsKey,
    (document, retrievalUri) => {
      for (const resolver of [
        config.hooks?.resolveDocument,
        ...lifecyclePlugin.map((plugin) => plugin.resolveDocument),
      ]) {
        const identity = resolver?.(document, retrievalUri)
        if (identity !== undefined) {
          return identity
        }
      }
      return undefined
    },
    relocate,
    (node) => traversal.location(node)?.context !== 'data',
    identifySchema,
    relocate ? createOutputUri(getDefaultOrigin(), config.outputBase) : undefined,
  )
  references.register(documentRoot, getDefaultOrigin())
  const defaultOrigin = references.origin(documentRoot) ?? getDefaultOrigin()
  const mappingOrigin = relocate ? (references.retrievalOrigin(documentRoot) ?? getDefaultOrigin()) : defaultOrigin
  const hasRootIdentity =
    references.identity(documentRoot) !== undefined || identifySchema(documentRoot)?.id !== undefined
  const relocationTargets = new WeakMap<object, RelocationTarget>()
  const sourceReferences = new Map<object, SourceReference>()
  /** Native targets keep their vocabulary; literal targets inherit the referring custom context. */
  const getAuthoredTargetLocation = (value: unknown): ReturnType<typeof traversal.location> => {
    const location = customTraversal && isObject(value) ? traversal.location(value) : undefined
    return location && location.context !== 'data' && location.context !== 'data-container' ? location : undefined
  }
  const relocationContext = (
    value: unknown,
    fallback: ReferenceContext,
    customReferences?: true,
    schemaSiblings?: boolean,
  ): Pick<RelocationTarget, 'context' | 'customReferences' | 'schemaSiblings'> => {
    const location = getAuthoredTargetLocation(value)
    if (location) {
      return {
        context: location.context,
        schemaSiblings: location.schemaSiblings,
        ...(location.customReferences ? { customReferences: true } : {}),
      }
    }
    return {
      context: fallback,
      ...(customTraversal ? { schemaSiblings } : {}),
      ...(customReferences ? { customReferences: true } : {}),
    }
  }
  const referenceToRoot = (pointer: string, sourceOrigin: string): string => {
    const fragment = pointer
      .split('/')
      .map((segment, index) => (index === 0 ? segment : encodeURI(segment).replace(/#/g, '%23')))
      .join('/')
    return hasRootIdentity && references.isSchemaResource(sourceOrigin) && sourceOrigin !== defaultOrigin
      ? `${defaultOrigin}${fragment}`
      : fragment
  }

  // Copy only owned mappings so writes cannot reach an inherited or shared object.
  const existingMappings = Object.hasOwn(documentRoot, config.externalDocumentsMappingsKey)
    ? documentRoot[config.externalDocumentsMappingsKey]
    : undefined
  const mappings = isObject(existingMappings)
    ? Object.fromEntries(
        Object.entries(existingMappings).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
      )
    : {}
  Object.defineProperty(documentRoot, config.externalDocumentsMappingsKey, {
    value: mappings,
    enumerable: true,
    configurable: true,
    writable: true,
  })
  // Index supplied and previously bundled documents before resolving canonical identities.
  const storedDocuments = documentRoot[config.externalDocumentsKey]
  // Synthetic copies have no source URL. Reserve their keys independently of the URL map.
  const literalKeys = customTraversal ? new Set<string>() : undefined
  const { generate } = uniqueValueGeneratorFactory(config.compress ?? getHash, mappings, literalKeys)
  if (isObject(storedDocuments)) {
    for (const [key, document] of Object.entries(storedDocuments)) {
      const source = Object.hasOwn(mappings, key) ? mappings[key] : undefined
      if (literalKeys && source === undefined && /^literal-\d+$/.test(key)) {
        literalKeys.add(key)
      }
      const retrievalUri = bundledDocumentUri(mappingOrigin, key, source)
      const prepared = await prepareDocument(document, retrievalUri, true)
      if (prepared !== document) {
        Object.defineProperty(storedDocuments, key, {
          value: prepared,
          enumerable: true,
          configurable: true,
          writable: true,
        })
      }
      traversal.register(
        prepared,
        source ? retrievalUri : `#/${escapeJsonPointer(config.externalDocumentsKey)}/${escapeJsonPointer(key)}`,
      )
      references.register(
        prepared,
        retrievalUri,
        [config.externalDocumentsKey, key],
        resolveReferencePath(mappingOrigin, source ?? key),
        // Authored URL maps cannot turn an embedded remote document into a local source.
        isHttpUrl(getDefaultOrigin()) ? getDefaultOrigin() : retrievalUri,
      )
    }
  }
  for (const [uri, pending] of [...cache]) {
    const result = await pending
    if (result.ok) {
      const retrievalUri = resolveReferencePath(mappingOrigin, uri)
      const relativeUri = toRelativePath(retrievalUri, mappingOrigin)
      if (diagnostics) {
        cache.set(relativeUri, pending)
      }
      const key = await generate(relativeUri)
      sourceDocuments.set(retrievalUri, pending)
      const data = await prepareDocument(result.data, retrievalUri)
      const prepared = Promise.resolve({ ...result, data })
      if (data !== result.data) {
        cache.set(uri, prepared)
      }
      traversal.register(data, retrievalUri)
      references.register(data, retrievalUri, [config.externalDocumentsKey, key])
    }
  }

  const chunkReferences = new Map<string, ReturnType<typeof documentReferences>>()

  /** Chunks keep their internal origin, so validate their targets in a separate registry. */
  const getTargetReferences = (
    isChunk: boolean,
    document: unknown,
    origin: string,
    key: string,
  ): ReturnType<typeof documentReferences> => {
    if (!isChunk) {
      return references
    }
    const existing = chunkReferences.get(origin)
    if (existing) {
      return existing
    }
    const targets = documentReferences(config.externalDocumentsKey)
    targets.register(document, origin, [config.externalDocumentsKey, key])
    chunkReferences.set(origin, targets)
    return targets
  }

  const literalTargets = new WeakMap<object, Map<string, NonNullable<ReturnType<typeof references.resolve>>>>()
  let literalTargetIndex = 0
  /** Literal occurrences stay opaque; references expose independent, addressable copies. */
  const exposeLiteralTarget = (
    target: NonNullable<ReturnType<typeof references.resolve>>,
    location: ReturnType<typeof traversal.location>,
  ): NonNullable<ReturnType<typeof references.resolve>> => {
    const value = target.value
    if (!customTraversal || !location || value === null || typeof value !== 'object') return target
    const authored = traversal.location(value)
    if (!authored || !['data', 'data-container'].includes(authored.context)) return target
    const vocabulary = `${location.context}:${Boolean(location.customReferences)}:${location.schemaSiblings}`
    const copies = literalTargets.get(value) ?? new Map()
    const existing = copies.get(vocabulary)
    if (existing) return existing
    const cloned = new WeakMap<object, unknown>()
    const copy = (node: unknown): unknown => {
      if (node === null || typeof node !== 'object') return node
      const raw = getRaw(node)
      if (cloned.has(raw)) return cloned.get(raw)
      const result = Array.isArray(node) ? [] : {}
      cloned.set(raw, result)
      for (const key of Object.keys(raw)) {
        Object.defineProperty(result, key, {
          value: copy(Reflect.get(node, key)),
          enumerable: true,
          writable: true,
          configurable: true,
        })
      }
      return result
    }
    const fragment = copy(value)
    let parent = target.document
    let origin = isObject(parent) ? references.origin(parent) : undefined
    let retrievalBase = isObject(parent) ? references.retrievalOrigin(parent) : undefined
    for (const key of target.segments.slice(target.documentPath.length, -1)) {
      if (parent === null || typeof parent !== 'object') break
      parent = Reflect.get(parent, key)
      if (parent !== null && typeof parent === 'object') {
        origin = references.origin(parent) ?? origin
        retrievalBase = references.retrievalOrigin(parent) ?? retrievalBase
      }
    }
    const sourceUri = isObject(target.document) ? references.sourceOrigin(target.document) : undefined
    let storage = documentRoot[config.externalDocumentsKey]
    if (!isObject(storage)) {
      storage = {}
      Object.defineProperty(documentRoot, config.externalDocumentsKey, {
        value: storage,
        enumerable: true,
        writable: true,
        configurable: true,
      })
    }
    let key: string
    do {
      key = `literal-${literalTargetIndex++}`
    } while (Object.hasOwn(storage, key) || Object.hasOwn(mappings, key) || literalKeys?.has(key))
    literalKeys?.add(key)
    const segments = [config.externalDocumentsKey, key]
    traversal.registerCopy(fragment, { ...location, source: authored.source, pointer: authored.pointer })
    references.registerFragment(fragment, {
      origin: origin ?? defaultOrigin,
      retrievalBase: retrievalBase ?? origin ?? defaultOrigin,
      sourceUri: sourceUri ?? authored.source,
      path: segments,
    })
    Object.defineProperty(storage, key, { value: fragment, enumerable: true, writable: true, configurable: true })
    const exposed = {
      ...target,
      value: fragment,
      document: fragment,
      documentPath: segments,
      segments,
      path: segments.map(escapeJsonPointer).join('/'),
      preserveReference: false,
      resourceRelative: false,
    }
    copies.set(vocabulary, exposed)
    literalTargets.set(value, copies)
    return exposed
  }

  const prepareTarget = async (
    target: NonNullable<ReturnType<typeof references.resolve>>,
    context: NodeProcessContext,
    location: ReturnType<typeof traversal.location>,
    referenceSource: DocumentLocation,
  ): Promise<NonNullable<ReturnType<typeof references.resolve>>> => {
    const sourceTarget = target
    const sourcePath = target.segments.slice(target.documentPath.length)
    target = exposeLiteralTarget(target, location)
    const targetLocation = getAuthoredTargetLocation(target.value) ?? location
    const originalPath = target.segments.slice(target.documentPath.length)
    let path = originalPath
    let value = target.value
    for (const hook of [
      config.hooks?.onBeforeTargetProcess,
      ...lifecyclePlugin.map((plugin) => plugin.onBeforeTargetProcess),
    ]) {
      const transformed = await hook?.(value, {
        document: sourceTarget.document,
        path: sourcePath,
        uri: isObject(sourceTarget.document)
          ? (references.retrievalOrigin(sourceTarget.document) ?? context.origin)
          : context.origin,
        referencedFrom: context,
        referenceSource,
      })
      if (transformed) {
        value = transformed.value
        if (transformed.path) {
          target = sourceTarget
          path = [...transformed.path]
        }
      }
    }
    if (value === target.value && path === originalPath) {
      return target
    }
    if (path.length) {
      setPath(target.document as object, `/${path.map(escapeJsonPointer).join('/')}`, value)
    } else if (isObject(target.document) && isObject(value)) {
      for (const key of Object.keys(target.document)) {
        delete target.document[key]
      }
      Object.assign(target.document, value)
      if (target !== sourceTarget) value = target.document
    }
    const uri = isObject(target.document)
      ? (references.retrievalOrigin(target.document) ?? context.origin)
      : context.origin
    if (target !== sourceTarget && targetLocation) {
      traversal.registerCopy(target.document, targetLocation)
    } else {
      traversal.register(
        target.document,
        uri,
        targetLocation?.context,
        path,
        targetLocation?.customReferences,
        customTraversal ? targetLocation?.schemaSiblings : undefined,
      )
    }
    references.refresh(target.document, path)
    const segments = [...target.documentPath, ...path]
    return { ...target, value, segments, path: segments.map(escapeJsonPointer).join('/'), preserveReference: false }
  }

  /** Custom children wait until native references establish the format of their targets. */
  const pendingCustomVisits: (() => Promise<void>)[] = []
  let customVisitIndex = 0
  const visitCustomValues = async (): Promise<void> => {
    while (customVisitIndex < pendingCustomVisits.length) {
      await pendingCustomVisits[customVisitIndex++]!()
    }
  }
  const pendingAnchors: (() => Promise<void>)[] = []
  /** Anchors can become visible when a later reference exposes a literal-data subtree. */
  const resolvePendingAnchors = async (): Promise<void> => {
    for (const resolveAnchor of pendingAnchors) {
      await resolveAnchor()
      await visitCustomValues()
    }
  }

  /** Retain complete source documents until every reference has been checked. */
  const applyDeferredCopies = (): void => {
    if ((!diagnostics && !customTraversal) || !config.treeShake || (diagnostics?.length ?? 0) > 0) {
      return
    }
    if (storedDocuments === undefined) {
      delete documentRoot[config.externalDocumentsKey]
    } else {
      documentRoot[config.externalDocumentsKey] = storedDocuments
    }
    for (const copy of deferredCopies) {
      copy()
    }
  }

  const dynamicDocuments = new Map<string, { document: unknown; retrievalUri: string }>()
  const retainDynamicDocument = (key: string, document: unknown, retrievalUri: string): void => {
    dynamicDocuments.set(key, { document, retrievalUri })
    setPath(documentRoot, `/${config.externalDocumentsKey}/${escapeJsonPointer(key)}`, document)
    setPath(documentRoot, `/${config.externalDocumentsMappingsKey}/${escapeJsonPointer(key)}`, retrievalUri)
  }

  const bundler = async (
    root: unknown,
    origin: string = defaultOrigin,
    isChunkParent = false,
    depth = 0,
    currentPath: readonly string[] = [],
    parent: UnknownObject = null,
    referencedFromPath?: readonly string[],
  ) => {
    // If a maximum depth is set in the config, stop bundling when the current depth reaches or exceeds it
    if (config.depth !== undefined && depth > config.depth) {
      return
    }

    if (!isObject(root) && !Array.isArray(root)) {
      return
    }

    const location = traversal.location(root)
    if (location?.context === 'data') {
      if (customTraversal) clearDiagnostics(root)
      return
    }

    // Skip if this node has already been processed to prevent infinite recursion
    // and duplicate processing of the same node
    const contexts = processedContexts?.get(root)
    if (
      processedNodes.has(root) &&
      (!contexts ||
        contexts.some(
          (previous) =>
            previous?.context === location?.context &&
            previous?.customReferences === location?.customReferences &&
            previous?.schemaSiblings === location?.schemaSiblings,
        ))
    ) {
      return
    }
    // Mark this node as processed before continuing
    processedNodes.add(root)
    processedContexts?.set(root, [...(contexts ?? []), location])
    if (customTraversal && contexts?.length) clearDiagnostics(root)
    if (authoredReferences && hasRef(root)) {
      const reference = authoredReferences.get(root)
      if (reference !== undefined && contexts?.length) {
        root.$ref = reference
        relocationTargets.delete(getRaw(root))
        sourceReferences.delete(getRaw(root))
      } else authoredReferences.set(root, root.$ref)
    }

    // A node with its own `$id` establishes a new base for resolving relative references within it.
    // Fall back to the origin inherited from the parent document otherwise.
    const id = getId(root)
    const nodeOrigin = references.origin(root) ?? (id ? resolveReferencePath(origin, id) : origin)

    const resolveReference = (reference: string): ReturnType<typeof references.resolve> =>
      references.resolve(reference, nodeOrigin, Boolean(diagnostics))
    const isCurrentExposure = (): boolean => !customTraversal || processedContexts?.get(root)?.at(-1) === location

    const context = {
      path: currentPath,
      referencedFromPath,
      referenceContext: location?.context,
      resolutionCache: cache,
      parentNode: parent,
      rootNode: documentRoot as UnknownObject,
      loaders: loaderPlugins,
      origin: nodeOrigin,
      ...(isChunkParent ? { inChunk: true } : {}),
      resolveReference: (reference: string): ReturnType<NodeProcessContext['resolveReference']> => {
        const resolved = resolveReference(reference)
        return (
          resolved && { path: resolved.segments, value: resolved.value, resourceRelative: resolved.resourceRelative }
        )
      },
    }

    const referenceSource = references.source(root) ?? {
      document: documentRoot,
      uri: defaultOrigin,
      path: referencedFromPath ? [...referencedFromPath, ...currentPath.slice(2)] : currentPath,
    }

    const authoredReference = hasRef(root) ? root.$ref : undefined
    await executeHooks('onBeforeNodeProcess', root as UnknownObject, context)

    // Dynamic references keep their URI and the complete initial resource. Rewriting to a
    // storage pointer or pruning anchor declarations would change which schema can bind.
    if (
      isObject(root) &&
      typeof root.$dynamicRef === 'string' &&
      (config.traversal !== 'document' ||
        getSchemaVocabulary(location?.context, location?.customReferences)?.anchors) &&
      !config.preserveReference?.(root.$dynamicRef, { origin: nodeOrigin })
    ) {
      const prefix = root.$dynamicRef.split('#', 1)[0]
      // A retrieval base cannot make a relative reference valid under an opaque lexical base.
      const lexicalUri = prefix ? tryResolveResourcePath(nodeOrigin, prefix) : undefined
      const retrievalOrigin = references.retrievalOrigin(root) ?? nodeOrigin
      const retrievalUri =
        lexicalUri === undefined || retrievalOrigin === nodeOrigin
          ? lexicalUri
          : tryResolveResourcePath(retrievalOrigin, prefix)
      if (retrievalUri !== undefined) {
        const known = resolveInitialDynamicRef(references, prefix, nodeOrigin)
        if (known?.documentPath.length) {
          const source = isObject(known.document) ? references.source(known.document)?.uri : undefined
          retainDynamicDocument(known.documentPath[1]!, known.document, source ?? retrievalUri)
          await bundler(known.document, source ?? retrievalUri, false, depth + 1, known.documentPath)
        } else if (
          !known &&
          (!isHttpUrl(references.sourceOrigin(root) ?? getDefaultOrigin()) || isHttpUrl(retrievalUri))
        ) {
          const result = await loadDocument(retrievalUri)
          if (result.ok && result.data !== undefined) {
            const document = await prepareDocument(result.data, retrievalUri)
            const key = await generate(toRelativePath(retrievalUri, mappingOrigin))
            const path = [config.externalDocumentsKey, key]
            traversal.register(document, retrievalUri, 'schema')
            references.register(document, retrievalUri, path)
            retainDynamicDocument(key, document, retrievalUri)
            await bundler(document, retrievalUri, false, depth + 1, path)
          }
        }
      }
    }

    const visitChild = (key: string, deferred = false): Promise<void> => {
      const parentNode: unknown = deferred
        ? getValueByPath(referenceSource.document, [...referenceSource.path]).value
        : root
      const child: unknown = deferred ? getValueByPath(parentNode, [key]).value : root[key]
      if (
        !deferred &&
        customTraversal &&
        child !== null &&
        typeof child === 'object' &&
        traversal.location(child)?.customReferences
      ) {
        pendingCustomVisits.push(() => visitChild(key, true))
        return Promise.resolve()
      }
      return bundler(
        child,
        nodeOrigin,
        isChunkParent,
        depth + 1,
        [...currentPath, key],
        parentNode as UnknownObject,
        referencedFromPath,
      )
    }
    const visitChildren = async (): Promise<void> => {
      for (const key of Object.keys(config.traversal === 'document' ? getRaw(root) : root)) {
        if (key === '$ref' || key === config.externalDocumentsKey || key === config.externalDocumentsMappingsKey) {
          continue
        }
        await visitChild(key)
      }
    }
    if (hasRef(root) && (!location || isReferenceContext(location.context))) {
      const ref = root['$ref']
      const report = (kind: ReferenceDiagnostic['kind']): void => {
        if (!diagnostics) return
        const diagnostic = {
          kind,
          reference: authoredReference ?? ref,
          source: location?.source ?? origin,
          pointer: `${location?.pointer ?? '#/' + currentPath.map(escapeJsonPointer).join('/')}/$ref`,
        }
        if (!customDiagnostics) {
          diagnostics.push(diagnostic)
          return
        }
        const key = JSON.stringify([diagnostic.kind, diagnostic.reference, diagnostic.source, diagnostic.pointer])
        const entry = customDiagnostics.byKey.get(key) ?? { diagnostic, owners: new Set<object>() }
        entry.owners.add(root)
        customDiagnostics.byKey.set(key, entry)
        const keys = customDiagnostics.byNode.get(root) ?? new Set<string>()
        keys.add(key)
        customDiagnostics.byNode.set(root, keys)
      }
      // Schema and Path Item siblings retain their authored structure; they are not merged.
      if (
        config.traversal === 'document' &&
        (location?.context === 'path-item' ||
          location?.customReferences ||
          (isSchemaContext(location?.context) && location?.schemaSiblings))
      ) {
        await visitChildren()
      }
      if (config.preserveReference?.(ref, { origin: nodeOrigin })) {
        if (config.traversal !== 'document') {
          await visitChildren()
        }
        await executeHooks('onAfterNodeProcess', root, context)
        return
      }
      if (relocate) sourceReferences.set(getRaw(root), { reference: ref, origin: nodeOrigin, path: currentPath })
      const isChunk = '$global' in root && typeof root['$global'] === 'boolean' && root['$global']

      // Try to convert the reference to a local reference if possible
      // This handles cases where the reference points to a local schema using $id or $anchor
      // If it can be converted to a local reference, we do not need to bundle it
      // and can skip further processing for this reference
      // In case of partial bundling, we still need to ensure that all dependencies
      // of the local reference are bundled to create a complete and self-contained partial bundle
      // This is important to maintain the integrity of the partial bundle
      const initialTarget = resolveReference(ref)
      const local =
        initialTarget && !isChunk
          ? await prepareTarget(initialTarget, context, location, referenceSource)
          : initialTarget
      const localRef = local?.path

      if (localRef !== undefined) {
        if (diagnostics && local.value === undefined) {
          report('missing-target')
          await executeHooks('onResolveError', root)
          await executeHooks('onAfterNodeProcess', root, context)
          return
        }
        // A fragment under an embedded $id resolves within that schema, not the document.
        // Without a declared root identity, retain references to root resources rather
        // than baking a retrieval location into an otherwise portable bundle.
        const preserveRootResourceReference =
          !hasRootIdentity &&
          local.document === documentRoot &&
          references.isSchemaResource(nodeOrigin) &&
          nodeOrigin !== defaultOrigin
        if (!local.preserveReference && !preserveRootResourceReference) {
          root.$ref = referenceToRoot(localRef ? `#/${localRef}` : '#', nodeOrigin)
        }
        const targetLocation = isObject(local.value) ? traversal.location(local.value) : undefined
        const exposesTarget =
          config.traversal === 'document' &&
          location !== undefined &&
          isObject(local.value) &&
          local.value !== root &&
          (targetLocation?.context !== location.context ||
            (targetLocation?.customReferences && !location.customReferences) ||
            (customTraversal && targetLocation?.schemaSiblings !== location.schemaSiblings))
        if (exposesTarget) {
          const source = isObject(local.document) ? traversal.location(local.document)?.source : undefined
          const targetPath = parsePath(`/${localRef}`).slice(local.documentPath.length)
          traversal.register(
            local.document,
            source ?? location.source,
            location.context,
            targetPath,
            location.customReferences,
            customTraversal ? location.schemaSiblings : undefined,
          )
          references.refresh(local.document, targetPath)
        }
        if (relocate && local.value !== undefined)
          relocationTargets.set(getRaw(root), {
            path: local.segments,
            ...relocationContext(
              local.value,
              location?.context ?? 'schema',
              location?.customReferences,
              location?.schemaSiblings,
            ),
          })
        if (
          exposesTarget ||
          isPartialBundling ||
          lifecyclePlugin.some((plugin) => plugin.onBeforeTargetProcess) ||
          config.hooks?.onBeforeTargetProcess ||
          customTraversal ||
          (diagnostics && config.traversal === 'document')
        ) {
          const segments = parsePath(`/${localRef}`)
          const parent = segments.length > 0 ? getValueByPath(documentRoot, segments.slice(0, -1)).value : undefined

          const targetValue = {
            value: local.value,
            context: isObject(local.value) ? references.origin(local.value) : nodeOrigin,
          }

          // A newly exposed target can have dependencies that the main traversal skipped.
          // Partial bundles also need to include dependencies outside the selected subtree.
          //
          // The pointer addresses the root document, so the target's base is the nearest `$id` on
          // the way to it, else the document origin. `getValueByPath` reports no `$id` as an empty
          // string, and handing that on as the origin left a relative reference under the target
          // (a chunk reference written relative to the document) with nothing to resolve against.
          await bundler(
            targetValue.value,
            targetValue.context || defaultOrigin,
            isChunkParent,
            depth + 1,
            segments,
            parent,
            referencedFromPath,
          )
        }
        const importedTargets =
          initialTarget && local.document !== initialTarget.document ? [local, initialTarget] : [local]
        for (const imported of importedTargets) {
          if (!imported.documentPath.length) continue
          const origin =
            isObject(imported.document) || Array.isArray(imported.document)
              ? references.origin(imported.document)
              : nodeOrigin
          if (!references.identity(imported.document)?.visitReferencedSubtrees) {
            await bundler(imported.document, origin, isChunkParent, depth + 1, imported.documentPath)
          }
          if (config.treeShake && imported === local) {
            const [key, documentKey] = imported.documentPath
            copyReferences(
              root,
              documentRoot,
              { [key]: { [documentKey]: imported.document } },
              `/${localRef}`,
              key,
              documentKey,
              false,
              new Set(),
              references.identity(imported.document)?.metadata,
            )
          }
          if (!config.treeShake || diagnostics) {
            const metadata = references.identity(imported.document)?.metadata
            setPath(
              documentRoot,
              `/${imported.documentPath.map(escapeJsonPointer).join('/')}`,
              isObject(imported.document) && metadata ? { ...imported.document, ...metadata } : imported.document,
            )
          }
        }
        await executeHooks('onAfterNodeProcess', root, context)
        return
      }

      const [prefix, path = ''] = ref.split('#', 2)
      if (diagnostics && !prefix) {
        // A later fragment may expose an anchor in a document already loaded in memory.
        pendingAnchors.push(async () => {
          if (!isCurrentExposure()) return
          const target = references.resolve(ref, nodeOrigin)
          if (target?.value !== undefined) {
            if (relocate)
              relocationTargets.set(getRaw(root), {
                path: target.segments,
                ...relocationContext(
                  target.value,
                  location?.context ?? 'schema',
                  location?.customReferences,
                  location?.schemaSiblings,
                ),
              })
            if (!target.preserveReference) {
              root.$ref = referenceToRoot(`#/${target.path}`, nodeOrigin)
            }
          } else {
            report('missing-target')
            await executeHooks('onResolveError', root)
          }
          await executeHooks('onAfterNodeProcess', root, context)
        })
        return
      }

      // Combine the current origin with the new path to resolve relative references
      // correctly within the context of the external file being processed
      const retrievalOrigin = references.retrievalOrigin(root) ?? nodeOrigin
      const resolvedPath = relocate
        ? resolveResourcePath(retrievalOrigin, prefix)
        : resolveReferencePath(retrievalOrigin, prefix)
      // A schema identifier changes resolution scope, never filesystem authority.
      // Use the document's retrieval source so a remote $id cannot grant disk access.
      if (isHttpUrl(references.sourceOrigin(root) ?? getDefaultOrigin()) && !isHttpUrl(resolvedPath)) {
        report('unresolved-document')
        await executeHooks('onResolveError', root)
        await executeHooks('onAfterNodeProcess', root, context)
        return
      }
      const relativePath = toRelativePath(resolvedPath, mappingOrigin)

      // Generate a unique compressed path for the external document
      // This is used as a key to store and reference the bundled external document
      // The compression helps reduce the overall file size of the bundled document
      const compressedPath = await generate(relativePath)

      const seen = cache.has(relativePath)

      if (!seen) {
        cache.set(
          relativePath,
          loadDocument(resolvedPath).then(async (result) =>
            result.ok ? { ...result, data: await prepareDocument(result.data, resolvedPath) } : result,
          ),
        )
      }

      await executeHooks('onResolveStart', root)

      // Resolve the remote document
      const result = await cache.get(relativePath)

      if (result.ok && (!diagnostics || result.data !== undefined)) {
        // Custom references can expose a cached document through a different schema vocabulary.
        // Context tracking prevents repeated processing of the same exposure.
        if (!seen || customTraversal) {
          const fragmentPath = parsePath(decodeUriFragment(path))
          traversal.register(
            result.data,
            resolvedPath,
            location?.context ?? 'generic',
            fragmentPath,
            location?.customReferences,
            customTraversal ? location?.schemaSiblings : undefined,
          )
          // Index the whole external document before following references within it.
          // Chunks retain the referring context because they are already self-contained.
          if (!isChunk) {
            if (seen) references.refresh(result.data, fragmentPath)
            else references.register(result.data, resolvedPath, [config.externalDocumentsKey, compressedPath])
          }

          // Recursively process the resolved content
          // to handle any nested references it may contain. We pass the resolvedPath as the new origin
          // to ensure any relative references within this content are resolved correctly relative to
          // their new location in the bundled document.
          if (isChunk || !references.identity(result.data)?.visitReferencedSubtrees) {
            await bundler(
              result.data,
              isChunk ? origin : resolvedPath,
              isChunk,
              depth + 1,
              [config.externalDocumentsKey, compressedPath],
              null,
              // Keep the referring document path across external hops, replacing the storage wrapper.
              referencedFromPath ? [...referencedFromPath, ...currentPath.slice(2)] : currentPath,
            )
          }

          // Store the mapping between hashed keys and original URLs in x-ext-urls
          // This allows tracking which external URLs were bundled and their corresponding locations
          setPath(
            documentRoot,
            `/${config.externalDocumentsMappingsKey}/${escapeJsonPointer(compressedPath)}`,
            relativePath,
          )
        }

        const targetReferences = getTargetReferences(isChunk, result.data, resolvedPath, compressedPath)
        const finishResolution = async (): Promise<void> => {
          if (!isCurrentExposure()) return
          const initialTarget = targetReferences.resolve(ref, retrievalOrigin)
          const target =
            initialTarget && !isChunk
              ? await prepareTarget(initialTarget, context, location, referenceSource)
              : initialTarget
          // A hook can add a target after the complete external document was already traversed.
          if (
            target &&
            !isChunk &&
            (target !== initialTarget ||
              references.identity(result.data)?.visitReferencedSubtrees ||
              (customTraversal && target.document !== result.data))
          ) {
            await bundler(
              target.value,
              resolvedPath,
              false,
              depth + 1,
              target.segments,
              null,
              referencedFromPath ? [...referencedFromPath, ...currentPath.slice(2)] : currentPath,
            )
          }
          if (!isCurrentExposure()) return
          if (diagnostics && target?.value === undefined) {
            setPath(documentRoot, `/${config.externalDocumentsKey}/${escapeJsonPointer(compressedPath)}`, result.data)
            report('missing-target')
            await executeHooks('onResolveError', root)
            await executeHooks('onAfterNodeProcess', root, context)
            return
          }
          const bundledReference = target
            ? `#/${target.path}`
            : prefixInternalRef(`#${path}`, [config.externalDocumentsKey, compressedPath])
          if (relocate)
            relocationTargets.set(getRaw(root), {
              path: parsePath(bundledReference.substring(1)),
              ...relocationContext(
                target?.value,
                location?.context ?? 'schema',
                location?.customReferences,
                location?.schemaSiblings,
              ),
            })
          const copiedDocument = customTraversal ? (target?.document ?? result.data) : result.data
          const copiedKey = customTraversal ? (target?.documentPath[1] ?? compressedPath) : compressedPath
          if (config.treeShake === true) {
            // Store only the subtree that is actually used
            // This optimizes the bundle size by only including the parts of the external document
            // that are referenced, rather than the entire document
            copyReferences(
              root,
              documentRoot,
              { [config.externalDocumentsKey]: { [copiedKey]: copiedDocument } },
              bundledReference.substring(1),
              config.externalDocumentsKey,
              copiedKey,
              false,
              new Set(),
              references.identity(copiedDocument)?.metadata,
            )
          }
          if ((!config.treeShake || diagnostics) && (!seen || customTraversal)) {
            // Store the external document in the main document's x-ext key
            // When tree shaking is disabled, we include the entire external document
            // This preserves all content and is faster since we don't need to analyze and copy
            // specific parts. This approach is ideal when storing the result in memory
            // as it avoids the overhead of tree shaking operations
            const metadata = references.identity(result.data)?.metadata
            setPath(
              documentRoot,
              `/${config.externalDocumentsKey}/${compressedPath}`,
              isObject(result.data) && metadata ? { ...result.data, ...metadata } : result.data,
            )
          }

          // Update the $ref to point to the embedded document in x-ext
          // This is necessary because we need to maintain the correct path context
          // for the embedded document while preserving its internal structure
          root.$ref = referenceToRoot(bundledReference, nodeOrigin)

          await executeHooks('onResolveSuccess', root)

          await executeHooks('onAfterNodeProcess', root, context)
          return
        }
        if (
          diagnostics &&
          path &&
          !path.startsWith('/') &&
          targetReferences.resolve(ref, nodeOrigin)?.value === undefined
        ) {
          pendingAnchors.push(finishResolution)
        } else {
          await finishResolution()
        }
        return
      }

      report('unresolved-document')
      await executeHooks('onResolveError', root)

      await executeHooks('onAfterNodeProcess', root, context)
      if (diagnostics) {
        return
      }
      return console.warn(
        `Failed to resolve external reference ${JSON.stringify(formatLoadLocation(resolvedPath))}. The reference may be invalid, inaccessible, or missing a loader for this type of reference.`,
      )
    }

    // Recursively traverse all child properties of the current object to resolve nested $ref references.
    // This step ensures that any $refs located deeper within the object hierarchy are discovered and processed.
    // We explicitly skip the extension keys (x-ext and x-ext-urls) to avoid reprocessing already bundled or mapped content.
    // Match the authored keys indexed by document traversal; virtual proxy links
    // can otherwise revisit the document through nodes that have no data context.
    for (const key in root) {
      if (config.traversal === 'document' && !Object.hasOwn(getRaw(root), key)) {
        continue
      }
      if (key === config.externalDocumentsKey || key === config.externalDocumentsMappingsKey) {
        continue
      }

      await visitChild(key)
    }

    await executeHooks('onAfterNodeProcess', root as UnknownObject, context)
  }

  await bundler(rawSpecification, defaultOrigin, false, 0, config.inputPath ?? [])
  if (diagnostics && !config.treeShake && isObject(storedDocuments)) {
    for (const [key, document] of Object.entries(storedDocuments)) {
      await bundler(document, defaultOrigin, false, 1, [config.externalDocumentsKey, key], storedDocuments)
    }
  }
  await visitCustomValues()
  await resolvePendingAnchors()
  if (customDiagnostics && diagnostics) {
    for (const node of customDiagnostics.byNode.keys()) {
      const context = traversal.location(node)?.context
      if (context && !isReferenceContext(context)) {
        clearDiagnostics(node)
      }
    }
    for (const { diagnostic } of customDiagnostics.byKey.values()) {
      diagnostics.push(diagnostic)
    }
  }
  applyDeferredCopies()
  for (const [key, { document, retrievalUri }] of dynamicDocuments) {
    retainDynamicDocument(key, document, retrievalUri)
  }

  // Cache indexing reserves keys before we know which edges will be preserved.
  // Do not expose reservations for resources that were never included in the output.
  if (relocate) {
    relocateReferences(documentRoot, {
      targets: relocationTargets,
      schemas: references.schemas(),
      externalDocumentsKey: config.externalDocumentsKey,
      createTraversal,
      documents: references.documents().map(({ path, value }) => {
        const location = isObject(value) ? traversal.location(value) : undefined
        return {
          path,
          context: location?.context ?? 'schema',
          ...(customTraversal ? { schemaSiblings: location?.schemaSiblings } : {}),
          ...(location?.customReferences ? { customReferences: location.customReferences } : {}),
        }
      }),
      sourceReferences,
      outputBase: config.outputBase,
    })
  }
  // Dynamic targets need retrieval aliases even in a full bundle without an explicit URL map.
  const keepAllMappings = config.urlMap || isPartialBundling
  if (!keepAllMappings && dynamicDocuments.size === 0) {
    delete documentRoot[config.externalDocumentsMappingsKey]
  } else if (!keepAllMappings || relocate || customTraversal) {
    const documents = documentRoot[config.externalDocumentsKey]
    const mappings = Object.fromEntries(
      Object.entries(documentRoot[config.externalDocumentsMappingsKey]).filter(
        ([key]) =>
          (keepAllMappings || dynamicDocuments.has(key)) && isObject(documents) && Object.hasOwn(documents, key),
      ),
    )
    Object.defineProperty(documentRoot, config.externalDocumentsMappingsKey, {
      value: mappings,
      enumerable: true,
      configurable: true,
      writable: true,
    })
  }

  return rawSpecification
}
