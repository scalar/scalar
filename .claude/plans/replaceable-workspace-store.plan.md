---
name: Replaceable workspace store
overview: Put reference resolution, coercion and document storage behind three separate seams so each can be swapped on its own. Resolution is passed down as a `refs` object instead of being read from the virtual `$ref-value` property, one small PR at a time, with no behaviour change until each default is flipped.
stages:
  - id: ref-seam
    title: One place that reads $ref-value
    goal: Every read of `$ref-value` goes through a single one-hop function, and the store can hand out a `refs` object built on it.
    verification: The only non-test read of `$ref-value` in workspace-store, blocks, api-client and api-reference is `readInlineRef`, and all four suites pass unchanged.
    todos:
      - id: read-ref-store
        content: Add `readInlineRef` and route the direct reads in six workspace-store files through it — see One place that reads $ref-value
        status: pending
      - id: read-ref-ui
        content: Route the direct reads in three blocks files and `api-reference/src/helpers/openapi.ts` through `readInlineRef` — see One place that reads $ref-value
        status: pending
      - id: create-refs
        content: Add `createRefs(readRef)` and `inlineRefs` in `helpers/refs.ts`, with the existing exports delegating to `inlineRefs` — see The refs object
        status: pending
      - id: store-refs
        content: Add `store.refs(documentName?)`, the `REFS` injection key and `useRefs()`, provided at every Vue root — see The refs object
        status: pending
  - id: pass-store
    title: Pass refs through workspace-store
    goal: Every function in workspace-store that resolves a reference accepts the resolver.
    verification: Biome rejects an import of the module-level resolvers in each migrated folder, and tests and types pass in every package that imports workspace-store.
    todos:
      - id: pass-helpers
        content: Take `refs` in `src/helpers`, `client.ts` and `server.ts` (40 calls, 20 files), starting with `for-each-path-item-operation.ts` — see Pass refs through workspace-store
        status: pending
      - id: pass-navigation
        content: Take `refs` in `src/navigation` (20 calls, 7 files) — see Pass refs through workspace-store
        status: pending
      - id: pass-channel-example
        content: Take `refs` in `src/channel-example` (27 calls, 9 files) — see Pass refs through workspace-store
        status: pending
      - id: pass-request-builder
        content: Take `refs` in `src/request-example/builder` and `src/request-example/xml` — see Pass refs through workspace-store
        status: pending
      - id: pass-request-context
        content: Take `refs` in `src/request-example/context` and `src/request-example/har` — see Pass refs through workspace-store
        status: pending
      - id: pass-mutators
        content: Take `refs` from the store in the mutator factories (53 calls, 10 files) — see Pass refs through workspace-store
        status: pending
  - id: pass-ui
    title: Pass refs through the UI packages
    goal: Components get `refs` from `useRefs()` and hand it to their pure helpers.
    verification: Biome rejects the module-level resolvers in blocks, api-client, api-reference, agent-chat and scalar-app sources, and their suites pass.
    todos:
      - id: pass-blocks-schema
        content: Use `refs` in `blocks/src/schema` (65 calls, 24 files) — see Pass refs through the UI packages
        status: pending
      - id: pass-blocks-rest
        content: Use `refs` in `blocks/src/operation`, `code-example` and `shared` (50 calls, 30 files), giving `serverPathValue` its own resolver — see Pass refs through the UI packages
        status: pending
      - id: pass-api-client
        content: Use `refs` in `api-client/src` (30 calls, 15 files) — see Pass refs through the UI packages
        status: pending
      - id: pass-api-reference
        content: Use `refs` in `api-reference/src` and `agent-chat/src` (58 calls, 25 files) — see Pass refs through the UI packages
        status: pending
      - id: pass-scalar-app
        content: Use `refs` in `projects/scalar-app/src` (8 calls, 6 files) — see Pass refs through the UI packages
        status: pending
  - id: coercion
    title: Coercion as its own step
    goal: Turning a loaded file into a clean document is a function from plain object to plain object that the store is given.
    verification: A test passes a no-op `coerceDocument` and sees its output stored, and coerced galaxy documents match the current output apart from the listed marker difference.
    todos:
      - id: extract-ingest
        content: Move the OpenAPI and AsyncAPI pipelines out of `addInMemoryDocument` into `src/ingest/`, with no behaviour change — see Coercion as its own step
        status: pending
      - id: coerce-option
        content: Add a `coerceDocument` option to `createWorkspaceStore` whose default is the current behaviour — see Coercion as its own step
        status: pending
      - id: coerce-plain
        content: Coerce the plain OpenAPI document without following references, then coerce targets outside typed positions — see Coercion as its own step
        status: pending
      - id: coerce-asyncapi
        content: Do the same for the AsyncAPI pipeline and its `recursiveRef` in `packages/schemas` — see Coercion as its own step
        status: pending
      - id: coerce-server
        content: Route both coercions in `server.ts` through a `coerceDocument` option that defaults to the current schemas — see Coercion as its own step
        status: pending
      - id: coerce-on-read
        content: Make the per-read cast inside `resolve.schema` an injected `coerceSchema` on `refs`, after `create-refs` — see Coercion as its own step
        status: pending
  - id: document-refs
    title: Resolve without the proxy
    goal: A resolver works from the document and a node, with no virtual property involved.
    verification: Every suite passes with the checking resolver on, meaning both resolvers returned the same node for every reference the tests read.
    todos:
      - id: reference-index
        content: Export the reference index that `createMagicProxy` builds internally as `createReferenceIndex` from json-magic — see Resolve without the proxy
        status: pending
      - id: create-document-refs
        content: Add `createDocumentRefs(view)`, which finds the target by path from the view it was given — see Resolve without the proxy
        status: pending
      - id: detached-views
        content: Record where a merged or coerced copy came from, so `$id`-relative references inside it still resolve — see Resolve without the proxy
        status: pending
      - id: index-refresh
        content: Refresh the reference index after edits, including in a non-reactive store — see Resolve without the proxy
        status: pending
      - id: dynamic-refs
        content: Resolve `$dynamicRef` from an explicit scope instead of `$dynamicRef-value` — see Resolve without the proxy
        status: pending
      - id: checked-refs
        content: Add a test mode that throws when the two resolvers disagree or when a stored node reaches the `inlineRefs` fallback, and run every suite with it — see Resolve without the proxy
        status: pending
      - id: flip-refs
        content: Make `store.refs()` return `createDocumentRefs` — see Resolve without the proxy
        status: pending
  - id: storage
    title: Swappable document storage
    goal: How a document is held, wrapped, overridden and observed is one object passed to `createWorkspaceStore`.
    verification: The conformance suite passes against both the current backend and one that never calls `createMagicProxy`.
    todos:
      - id: document-view
        content: Replace the four places in `client.ts` that wrap a document with one `createDocumentView` function — see Swappable document storage
        status: pending
      - id: raw-access
        content: Replace proxy unwrapping in 13 UI files with `refs.getSource`, `toPlainValue` or `readView` — see Swappable document storage
        status: pending
      - id: direct-writes
        content: Move the direct document writes in api-reference and scalar-app into mutators or `updateDocument`, checked by a test mode that rejects other writes — see Swappable document storage
        status: pending
      - id: ingest-refs
        content: Give ingestion and `server.ts` a document resolver over the plain document in place of their own `createMagicProxy` calls — see Swappable document storage
        status: pending
      - id: backend-option
        content: Define `DocumentBackend` and accept it in `createWorkspaceStore`, defaulting to the current stack — see Swappable document storage
        status: pending
      - id: conformance-suite
        content: Add a behaviour suite that takes a backend, and run it against the current one — see Swappable document storage
        status: pending
      - id: plain-backend
        content: Add a backend with no magic proxy and pass the conformance suite with it — see Swappable document storage
        status: pending
      - id: flip-backend
        content: Make the plain backend the default — see Swappable document storage
        status: pending
  - id: cleanup
    title: Remove $ref-value from the store
    goal: Nothing in the store or UI packages mentions `$ref-value`.
    verification: A search for `$ref-value` in workspace-store, blocks, api-client, api-reference and scalar-app sources finds only the inline test resolver.
    todos:
      - id: synthetic-links
        content: Replace the five places that write a `$ref-value` onto a node they build with `linkRef(node, target)` — see Remove $ref-value from the store
        status: pending
      - id: drop-types
        content: Remove `$ref-value` from the strict reference types and both `recursiveRef` helpers — see Remove $ref-value from the store
        status: pending
      - id: drop-snapshots
        content: Simplify `snapshot-schema.ts`, `merge-object.ts` and `reset-request-body.ts`, which only handle the virtual property — see Remove $ref-value from the store
        status: pending
      - id: drop-exports
        content: Remove the module-level resolvers, make `refs` a required argument, and pass `inlineRefs` from the packages that link their own documents — see Remove $ref-value from the store
        status: pending
---

## Context

The store hides four jobs behind one property. Reading `node['$ref-value']` on a stored document resolves the reference, wraps the target in the right proxies, lets writes reach the shared component, and supplies the scope for `$dynamicRef`. Consumers rely on all four without naming any of them, so none can be replaced alone.

Size of the coupling today, excluding tests:

| What | Where | Count |
|---|---|---|
| Direct reads of `$ref-value` | workspace-store, blocks, api-reference | about 25 reads in 10 files |
| Calls to a resolver (`getResolvedRef`, `resolve.schema` and similar) | workspace-store, blocks, api-client, api-reference, agent-chat, scalar-app | about 440 calls in 170 files |
| The same, in packages that do not use the store | mock-server, openapi-to-markdown, asyncapi-to-markdown | about 95 calls in 32 files |
| `createMagicProxy` calls | [`client.ts`](../../packages/workspace-store/src/client.ts) | 7, of which 4 produce the stored document and 3 are used during loading |
| Document coercion | `client.ts` (2), [`server.ts`](../../packages/workspace-store/src/server.ts) (2), [`resolve/index.ts`](../../packages/workspace-store/src/resolve/index.ts) (once per schema read) | 5 |
| Test files with inline `$ref-value` fixtures | the store and UI packages | 116 |

The direct reads are few. The work is in passing the resolver to the 440 calls.

### Size

Each todo is meant to be one PR.

| Stage | PRs | Kind of work | Risk |
|---|---|---|---|
| 1. One place that reads `$ref-value` | 4 | Refactor | Low |
| 2. Pass refs through workspace-store | 6 | Mechanical, wide | Low |
| 3. Pass refs through the UI packages | 5 | Mechanical, wide | Medium, two stores on one page |
| 4. Coercion as its own step | 6 | Extraction, then a behaviour change | Medium |
| 5. Resolve without the proxy | 7 | New code, then a default flip | High, `$id` scopes and `$dynamicRef` |
| 6. Swappable document storage | 8 | New seam, then a default flip | High, reactivity and dirty tracking |
| 7. Remove `$ref-value` | 4 | Deletion | Low |

Coercion is replaceable after `coerce-option`, the second PR of stage 4. Storage is replaceable after `plain-backend` in stage 6.

### What was tested before planning

Prototypes ran against the built packages on the galaxy 3.1 and 3.2 documents, three small edge-case documents, and a generated one with 230 operations and 600 schemas.

| Question | Result |
|---|---|
| Can a resolver match the proxy using only the document and the node? | Yes. All 2,290 references resolved to the same object. |
| Does that hold for a copy of a node, such as the merged view `resolve.schema` returns? | Not inside a schema with `$id`. A copy has no known location, so 2 of 3 references in that document failed. |
| Do child nodes keep their identity through `resolve.schema`? | Yes. Only the top-level view is a copy. |
| Can coercion skip references? | Mostly. Targets in external files or custom `x-` keys stopped being coerced, and some untyped schemas gained a `__scalar_` marker. |
| Is that faster? | Median load of the generated document went from 608 ms to 351 ms over 12 alternating runs. Related to scalar/scalar#11514. |

### An existing bug this fixes

An override on a component depends on read order. With an override on `components.schemas.B.description`, reading `B` through a `$ref` first returns the original description, and so does every later direct read. Reading `B` directly first returns the override both ways. The overrides proxy caches by target, and a target reached through `$ref-value` is cached with no overrides. Resolving by path from the document root removes the second route.

## Approach

**One primitive.** A store has to supply one function, `readRef(node)`, that returns the immediate target of a reference. Following chains, merging siblings, AsyncAPI rules and security schemes are policies on top of it, and stay as shared pure code. A new store does not reimplement them.

**Pass an object, not a function.** Callers need several of those policies at once, so `refs` is passed down, and `refs.getResolvedRef(node)` replaces the import. In Vue it is injected the way [`EXTERNAL_EXAMPLES`](../../packages/workspace-store/src/helpers/use-external-examples.ts) already is. In plain functions it is an argument.

**Move callers first, change behaviour second.** Stages 1 to 3 keep reading `$ref-value` underneath, so each PR is a mechanical refactor and existing fixtures keep working. The resolver is swapped once, in stage 5, after every caller goes through `refs`.

**Order.** Stages 1, 2, 3, 5, 6 and 7 are sequential. Stage 4 can run alongside from the start, except `coerce-on-read`, which needs `create-refs`. `document-view` in stage 6 is also independent.

**Assumption about the new store.** It returns live nodes that can be written to and that Vue can track, as today. Mutators resolve a node and then assign to it, so an immutable or asynchronous store would need command-style mutators, which is one more stage before stage 6.

## One place that reads $ref-value

```ts
/** The immediate target of a reference, as the document proxy or a static loader linked it. */
export const readInlineRef = (node: object): unknown => Reflect.get(node, '$ref-value')
```

Files with direct reads:

| Package | Files |
|---|---|
| workspace-store | `helpers/get-resolved-ref.ts`, `get-resolved-async-api-ref.ts`, `get-resolved-security-scheme.ts`, `for-each-path-item-operation.ts`, `snapshot-schema.ts`, `request-example/xml/get-xml-example.ts` |
| blocks | `schema/helpers/openapi-schema-view.ts`, `schema-name.ts`, `is-display-schema-object.ts` |
| api-reference | `helpers/openapi.ts` |

Presence checks such as `'$ref-value' in node` need care. On a stored node the proxy answers `true` even when the target is missing, and without the proxy they would always answer `false`. Replace each with `readInlineRef(node) !== undefined`, and check the missing-target branch by hand in `get-xml-example.ts`, `openapi.ts` and `for-each-path-item-operation.ts`.

Sets of keys to skip (such as `normalize-boolean-schemas.ts`) and the five places that write the property onto a node they build stay until stage 7.

### The refs object

New file `packages/workspace-store/src/helpers/refs.ts`. The `./helpers/*` export already covers it.

```ts
export type ReadRef = (node: object) => unknown

export type Refs = {
  readRef: ReadRef
  getResolvedRef: <Node>(node: NodeInput<Node>) => Node | undefined
  /** The target with the reference's own siblings merged over it. */
  getMergedRef: <Node>(node: NodeInput<Node>) => Node | undefined
  /** The same across a whole chain of schema references, which can end in a boolean schema. */
  getMergedSchemaRef: <Node>(node: NodeInput<Node>) => Node | boolean | undefined
  getResolvedRefDeep: typeof getResolvedRefDeep
  getResolvedAsyncApiRef: typeof getResolvedAsyncApiRef
  getResolvedSecurityScheme: typeof getResolvedSecurityScheme
  followReferenceChain: typeof followReferenceChain
  resolveSchema: typeof resolve.schema
  /** The stored object behind a node. Use it to compare identity, never to read or write. */
  getSource: <Node>(node: Node) => Node
}

export const createRefs = (readRef: ReadRef): Refs => { /* … */ }
export const inlineRefs = createRefs(readInlineRef)
```

`getMergedRef` replaces `getResolvedRef(node, mergeSiblingReferences)`, and `getMergedSchemaRef` replaces the `mergeSchemaReferenceChain` form. Those are the only two transforms passed today. `getSource` starts as `unpackProxyShallow`.

`store.refs(documentName?)` defaults to the active document, like `store.externalExamples()`. It returns `inlineRefs` until stage 5. `useRefs()` returns the injected value and falls back to `inlineRefs`, so components mounted without a store keep working.

Provide `REFS` as a getter, because the active document changes. The roots are `ApiReference.vue` next to `EXTERNAL_EXAMPLES`, `blocks/src/operation/Operation.vue`, `blocks/src/schema/mount.ts`, `blocks/src/code-example/mount.ts` and `mount-asyncapi.ts`, the API client's `Modal.vue`, `agent-chat/src/App.vue`, and the scalar-app `App.vue`.

## Pass refs through workspace-store

One PR per folder. `helpers` goes first because every other folder calls `getPathItemOperation` and `forEachPathItemOperation`.

- Functions take `refs` as an optional last argument that defaults to `inlineRefs`. Nine other packages import these functions, so a required argument would break them until stage 3 lands, and mock-server and the Markdown packages after it.
- The default can hide a forgotten call. `checked-refs` in stage 5 catches those before anything flips, and `drop-exports` in stage 7 makes the argument required.
- Where a function already takes an options object, add `refs` to it. `generateClientMutators(store)` reads it from `store.refs(name)` and passes it to each factory.
- Each PR adds its folder to a Biome `noRestrictedImports` rule that bans the module-level resolvers, so a migrated folder cannot slip back. An override replaces the options of the general `packages/*/src/**` rule, so repeat its patterns. Match the `@/`, relative and package forms of the path, and still allow type imports such as `NodeInput`.
- The bundler plugins already resolve against an explicit root in [`plugins/bundler/helpers.ts`](../../packages/workspace-store/src/plugins/bundler/helpers.ts) and need no change.

## Pass refs through the UI packages

Components call `useRefs()` once in setup and pass the result to helpers. 42 Vue files call a resolver today.

**Two stores on one page.** `ApiReference.vue` creates a `workspaceStore` for the page and a `clientStore` for the API client. `TraversedEntry.vue` passes `serverPathValue` from the client store into `OperationRenderer.vue`, which resolves it next to nodes from the page store. The injected `refs` belongs to the page store, so that prop needs its own. `$ref-value` hides this now, because each node resolves itself. Check every prop that crosses the two stores in this stage.

**Several documents at once.** The scalar-app search and collection pages read documents that are not active, so they call `store.refs(name)`, not the injected value.

## Coercion as its own step

`addInMemoryDocument` runs upgrade, bundle, security, coercion, validation, navigation and wrapping in one function. Split it so each format is a function from raw document to raw document:

```ts
type IngestContext = { name: string; source?: string; loaders: LoaderPlugin[]; coerceDocument: CoerceDocument }
export type CoerceDocument = (document: UnknownObject, format: 'openapi' | 'asyncapi') => UnknownObject
```

`documentTypes` already lets a plugin claim and ingest a format, so this follows an existing pattern.

**Why coercion is tied to references.** `recursiveRef` coerces `$ref-value` at each use, and `mergeObjects` writes the result back through the proxy onto the shared target. Coercing the plain document instead covers everything in a typed position. Only targets elsewhere are missed, meaning `x-ext` files and custom `x-` keys. `coerce-plain` therefore runs a second pass: for each reference, if its target was not already coerced, coerce it with the schema expected at the reference. [`openapi-to-markdown/src/load-document.ts`](../../packages/openapi-to-markdown/src/load-document.ts) already does this with `castFallback`.

Parity test: compare old and new output for both galaxy documents, an external file and a custom `x-` target. The only accepted difference is extra `__scalar_` markers on untyped schemas.

**Server.** For OpenAPI, `server.ts` uses the TypeBox schemas where the client uses `@scalar/validation`. For AsyncAPI both use the latter. Keep the two OpenAPI versions as separate defaults. Merging them is a separate behaviour change.

**On read.** `resolve.schema` runs a TypeBox cast for every schema it returns. Injecting that as `coerceSchema` lets a store that guarantees clean documents pass the identity function.

## Resolve without the proxy

**Index.** `createMagicProxy` builds its index with the private `indexReferences` in [`proxy.ts`](../../packages/json-magic/src/magic-proxy/proxy.ts). Export that, so both resolvers share one implementation.

**Resolve from a view.** `createDocumentRefs(view)` uses the index to find the target's path, then walks that path from `view`. The result carries the same layers as the caller's document:

- From the reactive document, the target is tracked by Vue, overrides apply, and writes are observed.
- From the view that [`unwrapForRead`](../../packages/blocks/src/schema/helpers/unwrap-for-read.ts) returns, the schema tree keeps its cheaper reads.

Cache one resolver per view, and share the index between views of the same raw document. Changed behaviour to cover with tests: overrides no longer depend on read order, and a write through a reference reports `components/schemas/B/title` instead of `components/schemas/A/properties/b/$ref-value/title`.

**Built nodes.** Some helpers create a reference and link it to an adapted target, for example `openapi-schema-view.ts` for schema dialects and `create-async-api-schema-adapter.ts`. If the raw node owns a `$ref-value`, that link wins over the path lookup. Otherwise these would resolve to the unadapted schema after the flip.

**Copies.** `getMergedRef` and `resolveSchema` return a new top-level object. Record its source node in a `WeakMap` so the resolver can look up the original location. Without this, references relative to an `$id` break.

**Edits.** Pointers from the document root read the live document and need no index. Only `$id`, `$anchor` and external files do. Rebuild the index when `getDocumentRevision` changes. That counter stays at 0 in a non-reactive store, so there `resolve()`, `replaceDocument()` and the mutators must invalidate it directly.

**Dynamic references.** `$dynamicRef` depends on the path taken to reach a node, which the proxy tracks. `createSchemaDynamicRefResolver` already resolves from an explicit scope and is used by the example builder. In the schema tree, provide the scope the way `SCHEMA_ANCESTORS_SYMBOL` is provided. This is the hardest todo in the plan, so do it on its own. The affected files are `Schema.vue`, `SchemaProperty.vue`, `SchemaObjectProperties.vue` and `helpers/dynamic-scope.ts`.

**Checking mode.** A flag set in the Vitest setup of each package does two things. `store.refs()` runs both resolvers and throws if the raw targets differ. `inlineRefs` throws when it is given a node that belongs to a stored document, which means a caller forgot to pass `refs`. Hand-written fixtures are plain objects, so they still resolve through `inlineRefs`.

## Swappable document storage

`document-view` replaces the four wrapping sites (plugin, AsyncAPI, OpenAPI and `loadWorkspace`) with one function. That function then becomes the default backend:

```ts
export type DocumentBackend = {
  /** Take ownership of a plain, coerced document. */
  createDocument: (raw: UnknownObject, options: { documentUri?: string; overrides?: unknown }) => {
    /** What consumers read and write. */
    view: WorkspaceDocument
    refs: Refs
    /** The view with write tracking removed, for rendering large schemas. */
    readView: WorkspaceDocument
    /** The plain document, for export and persistence. */
    toRaw: () => UnknownObject
  }
}
```

History, auth, persistence, rebase and save stay in the store. They use only `view` and `toRaw`.

**Loading.** Bundling, navigation, `migrateServerSelections` and `fetchNavigationChunk` read through their own magic proxies before a backend sees the document, as do `resolveLocalReferences` in `server.ts` and `resolve-security-requirements.ts`. `ingest-refs` gives them `createDocumentRefs` over the plain document. It is done when the only `createMagicProxy` call left in workspace-store is in the current backend. Without this the plain backend would pass its suite while loading still depended on the proxy.

**Unwrapping in the UI.** 13 files unwrap proxies, for three different reasons:

| Reason | Where | Replacement |
|---|---|---|
| Compare identity | `create-async-api-schema-adapter.ts`, `get-binding-entries.ts`, `has-schema-constraints.ts`, `schema-name.ts`, `get-response-link-target.ts` | `refs.getSource(node)` |
| Get a plain value to emit or assign | `RequestBlock.vue`, `RequestBody.vue`, `RequestTableRow.vue`, `multipart-body.ts`, `AuthSelector.vue`, scalar-app `Authentication.vue`, `drag-handle-factory.ts` | `toPlainValue(value)`, a new helper that must keep `File` values intact |
| Cheaper reads in the schema tree | `unwrap-for-read.ts` | `readView` from the backend |

**Direct writes.** `api-reference/src/hooks/use-configured-servers.ts`, `api-reference/src/helpers/restore-scoped-server-selections.ts`, `scalar-app/src/helpers/drag-handle-factory.ts`, `scalar-app/src/features/app/helpers/check-version-conflict.ts` and `scalar-app/src/features/app/hooks/use-document-sync.ts` assign to documents outside the mutators. There may be more. To prove the list is complete, add a test mode in which the change hook throws on a write that did not come from the store or a mutator, and run the api-reference and scalar-app suites with it.

**Hidden keys.** The magic proxy hides keys starting with `__scalar_`, including the coercion marker and the documentation base URI. A backend without it must keep those keys out of the document, or they appear in rendered schemas and exports.

**Conformance suite.** Extract the behaviour that consumers rely on from `client.test.ts`, `client.non-reactive.test.ts`, `reactivity.test.ts` and `resolve.test.ts` into `packages/workspace-store/test/`, as a function that takes a backend. Cover add, resolve, write through a reference, overrides, dirty tracking, change events, save and revert, rebase, export and load, and lazy chunks.

## Remove $ref-value from the store

- The five writers are `openapi-schema-view.ts`, `get-compositions-to-render.ts`, `create-async-api-schema-adapter.ts`, `get-async-api-schema-view.ts` and `collect-example-all-of.ts`. `linkRef(node, target)` stores the link in a `WeakMap`, next to the one that tracks copies.
- `ReferenceType` and `SchemaReferenceType` in `schemas/v3.1/strict` and `schemas/v3.2/strict` lose the optional property. 56 files use `ReferenceType`, so the compiler finds what is left.
- `snapshotSchema` exists to copy hidden links. With `refs` passed to the example generator, it becomes a plain copy.
- The packages that build their own links (mock-server, openapi-to-markdown, asyncapi-to-markdown) import `inlineRefs` explicitly.
- `inlineRefs` stays as the resolver for hand-written fixtures, so the 116 test files do not need rewriting.

## Out of scope

- Writing the new storage engine. The plain backend proves the seam works.
- Removing `createMagicProxy` from json-magic, which is a public export that other packages use.
- Changing how mock-server and the two Markdown packages resolve references. They only gain an explicit `inlineRefs` argument.
- A new `@scalar/api-reference` configuration option. The backend is an option of `createWorkspaceStore` only.
- Merging the client and server coercion schemas.

## Tests

- Stages 1 to 3 add no behaviour, so existing suites are the check. Add unit tests for `createRefs` next to `get-resolved-ref.test.ts`.
- Stage 4 adds the parity test above in `src/ingest/`.
- Stage 5 adds `document-refs.test.ts` for `$id`-relative references in copies, external files, cycles, edits that move a target, and overrides in both read orders.
- Before stages 3 and 5, and after each, record `proxy-performance.bench.ts` and `schema-tree.bench.ts` in blocks.

## Verification

Build dependencies once per fresh checkout:

```bash
pnpm turbo --filter '@scalar/api-reference^...' --filter 'scalar-app^...' --filter '@scalar/mock-server^...' build
```

Then run the checks for the packages a PR touches. Run Vitest from inside each package, because the `@/` and `@test/` aliases do not resolve from the repo root:

```bash
(cd packages/workspace-store && pnpm vitest --run)
```

```bash
(cd packages/blocks && pnpm vitest --run)
```

```bash
(cd packages/api-client && pnpm vitest --run)
```

```bash
(cd packages/api-reference && pnpm vitest --run)
```

```bash
(cd projects/scalar-app && pnpm vitest --run)
```

```bash
(cd packages/agent-chat && pnpm vitest --run)
```

```bash
pnpm --filter @scalar/workspace-store --filter @scalar/blocks --filter @scalar/api-client --filter @scalar/api-reference --filter @scalar/agent-chat --filter scalar-app types:check
```

Stages 2 and 7 change functions that these packages import, so run their tests and types too:

```bash
pnpm --filter @scalar/mock-server --filter @scalar/openapi-to-markdown --filter @scalar/asyncapi-to-markdown --filter @scalar/oas-utils types:check
```

```bash
(cd packages/mock-server && pnpm vitest --run)
```

```bash
(cd packages/openapi-to-markdown && pnpm vitest --run)
```

```bash
(cd packages/asyncapi-to-markdown && pnpm vitest --run)
```

Stages 3, 5 and 6 touch rendering, so they also need the Playwright snapshot jobs in CI (`test:e2e:storybook:ci` in blocks, `test:e2e:ci` in api-reference) and the benchmarks:

```bash
(cd packages/blocks && pnpm vitest bench --run)
```
