---
name: Take the workspace store out of the UI
overview: Return the reference, the API client and the blocks to data down, events up. Components get plain data plus one function that resolves a `$ref`, and only the host knows which store holds the document. Once that is true, storage and coercion can be replaced without touching a component.
stages:
  - id: plain-security
    title: Security helpers take data
    goal: The shared security helpers take a document's secrets, so a caller does not need an auth store.
    verification: 'pnpm turbo --filter @scalar/blocks --filter @scalar/api-client --filter @scalar/api-reference --filter @scalar/agent-chat --filter scalar-app --filter @scalar/openapi-to-markdown types:check && (cd packages/workspace-store && pnpm vitest --run) && (cd packages/openapi-to-markdown && pnpm vitest --run) && test -z "$(grep -rlE ''\bAuthStore\b'' packages/workspace-store/src/request-example/context/security --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts)"'
    todos:
      - id: auth-data
        content: Add `getDocumentAuth(documentName)` to `AuthStore`, returning the reactive `Auth` entry for one document — see Security helpers take data
        status: pending
      - id: security-data
        content: Add `mergeSecuritySchemes`, which takes `secrets`, and make `mergeSecurity` a deprecated wrapper around it — see Security helpers take data
        status: pending
  - id: plain-context
    title: Request helpers take data
    goal: The request, channel and environment helpers take plain workspace and auth data.
    verification: 'pnpm turbo --filter @scalar/blocks --filter @scalar/api-client --filter @scalar/api-reference --filter @scalar/agent-chat --filter scalar-app types:check && (cd packages/workspace-store && pnpm vitest --run) && test -z "$(grep -rlE ''\b(AuthStore|WorkspaceStore)\b'' packages/workspace-store/src/request-example packages/workspace-store/src/channel-example --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts --exclude=store-adapter.ts)"'
    todos:
      - id: environment-data
        content: Add `getWorkspaceEnvironment`, which takes `workspace` data, and make `getActiveEnvironment` a deprecated wrapper — see Request helpers take data
        status: pending
      - id: context-data
        content: Add `createRequestContext` and `createChannelContext`, which take `workspace` and `auth` data, and make the two old functions deprecated wrappers — see Request helpers take data
        status: pending
  - id: selected-security
    title: Reference content without an auth store
    goal: The operation renderer and the reference content receive the document's auth entry as data.
    verification: 'pnpm turbo --filter @scalar/blocks --filter @scalar/api-reference types:check && (cd packages/blocks && pnpm vitest --run) && (cd packages/api-reference && pnpm vitest --run) && test -z "$(grep -rlE ''authStore|AuthStore'' packages/blocks/src/operation packages/api-reference/src/components/Content packages/api-reference/src/features/Operation --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts)"'
    todos:
      - id: renderer-auth
        content: Replace the `authStore` prop of `OperationRenderer.vue` with `auth` — see Reference content without an auth store
        status: pending
      - id: content-auth
        content: Replace `authStore` with `auth` in `Content.vue`, `Auth.vue`, `TraversedEntry.vue` and the reference `Operation.vue` — see Reference content without an auth store
        status: pending
      - id: selected-security-compat
        content: Export wrappers that still accept `authStore` for the public components — see Keeping the public API
        status: pending
  - id: block-mounts
    title: Blocks without a store
    goal: The Operation, Schema and Code Example blocks render from data and report selections as events, with store support in one adapter folder.
    verification: 'pnpm turbo --filter @scalar/blocks types:check && (cd packages/blocks && pnpm vitest --run) && test -z "$(grep -rlE ''\bWorkspaceStore\b|generateClientMutators'' packages/blocks/src --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts --exclude-dir=store-adapter)"'
    todos:
      - id: operation-data
        content: Give the block's `Operation.vue` data props and let its selection events reach the host — see Blocks without a store
        status: pending
      - id: mounts-data
        content: Let `createOperation`, `createSchema` and both `createCodeExample` forms accept data, and move `store` handling to `src/store-adapter/` — see Blocks without a store
        status: pending
      - id: blocks-docs
        content: Document the data form first in `documentation/guides/blocks/` and `packages/blocks/README.md` — see Blocks without a store
        status: pending
  - id: operation-page
    title: Client operation page without a store
    goal: The API client's operation page takes data props, and the exported component still accepts a store.
    verification: 'pnpm turbo --filter @scalar/api-client --filter scalar-app types:check && (cd packages/api-client && pnpm vitest --run) && (cd projects/scalar-app && pnpm vitest --run) && test -z "$(grep -rlE ''[wW]orkspaceStore'' packages/api-client/src/v2/features/operation --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts)"'
    todos:
      - id: operation-page-props
        content: Replace the `workspaceStore` prop of `features/operation/Operation.vue` with data and two read callbacks — see Client operation page without a store
        status: pending
      - id: operation-page-hosts
        content: Supply those props from `Modal.vue`, and export a wrapper that still accepts `workspaceStore` — see Client operation page without a store
        status: pending
  - id: client-modal
    title: Client modal without a store
    goal: The modal reads data and emits events, and `createApiClientModal` keeps accepting a store through an adapter.
    verification: 'pnpm turbo --filter @scalar/api-client --filter @scalar/api-reference --filter @scalar/agent-chat --filter @scalar/api-client-react types:check && (cd packages/workspace-store && pnpm vitest --run) && (cd packages/api-client && pnpm vitest --run) && test -z "$(grep -rlE ''[wW]orkspaceStore'' packages/api-client/src/v2/features/modal packages/api-client/src/v2/blocks --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts --exclude=create-api-client-modal.ts)"'
    todos:
      - id: sidebar-width-event
        content: Add a `workspace:update:sidebar-width` event with a mutator and handler, and emit it from `Modal.vue` — see Client modal without a store
        status: pending
      - id: modal-data
        content: Make `Modal.vue`, `use-modal-sidebar.ts`, `resolve-route-parameters.ts` and `modal-events.ts` read `workspace` and `auth` data — see Client modal without a store
        status: pending
      - id: modal-adapter
        content: Move the store branch of `createApiClientModal` into `src/v2/store-adapter/`, with event handlers, proxy sync and sidebar rebuild — see Client modal without a store
        status: pending
      - id: store-types
        content: Replace the `WorkspaceStore[…]` lookups used only for types in `RequestBlock.vue` and `OperationBlock.vue` — see Client modal without a store
        status: pending
  - id: reference-tools
    title: Reference toolbar and agent drawer without a store
    goal: The developer toolbar, share buttons, MCP button and agent drawer take a document and an export callback.
    verification: 'pnpm turbo --filter @scalar/api-reference types:check && (cd packages/api-reference && pnpm vitest --run) && test -z "$(grep -rlE ''\bWorkspaceStore\b'' packages/api-reference/src/features packages/api-reference/src/components/AgentScalar packages/api-reference/src/hooks/use-register-link.ts --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts)"'
    todos:
      - id: toolbar-export
        content: Replace `workspace` with `exportDocument` in the nine toolbar and explore components and in `use-register-link.ts` — see Reference toolbar and agent drawer without a store
        status: pending
      - id: agent-drawer
        content: Pass `document`, `documentName` and `exportDocument` to the agent drawer and chat interface, and `exportDocument` to `OpenMCPButton.vue` — see Reference toolbar and agent drawer without a store
        status: pending
      - id: register-link-compat
        content: Keep `useRegisterLink` accepting `workspace` through a wrapper — see Keeping the public API
        status: pending
  - id: agent-views
    title: Agent chat views without a store
    goal: Agent chat keeps its store in `state.ts`, and its views read data and emit events.
    verification: 'pnpm turbo --filter @scalar/agent-chat types:check && (cd packages/agent-chat && pnpm vitest --run) && test -z "$(grep -rlE ''workspaceStore|AuthStore'' packages/agent-chat/src/views packages/agent-chat/src/components --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts)"'
    todos:
      - id: agent-state
        content: Expose `workspace`, `auth` and `environment` data from `state/state.ts` and stop exposing the store to views — see Agent chat views without a store
        status: pending
      - id: agent-events
        content: Replace the direct `x-scalar-active-document` writes in `Settings.vue` and `Auth.vue` with the `update:active-document` event — see Agent chat views without a store
        status: pending
  - id: reference-host
    title: One file in the reference owns the store
    goal: Every store call in `ApiReference.vue` moves to one composable that returns data and commands.
    verification: 'pnpm turbo --filter @scalar/api-reference types:check && (cd packages/api-reference && pnpm vitest --run) && test -z "$(grep -E ''workspaceStore|clientStore'' packages/api-reference/src/components/ApiReference.vue)"'
    todos:
      - id: reference-workspace
        content: Add `src/workspace/use-reference-workspace.ts` that creates both stores, loads documents and handles events — see One file in the reference owns the store
        status: pending
      - id: reference-writes
        content: Move the helpers that write to a store directly into `src/workspace/` — see One file in the reference owns the store
        status: pending
  - id: store-ban
    title: Keep the store out
    goal: Lint fails when a component imports the store, the auth store or the mutators.
    verification: 'pnpm lint:check && grep -q ''workspace-store/client'' biome.json && grep -q ''workspace-store/client'' eslint.config.mjs'
    todos:
      - id: store-lint
        content: Ban the store entry points in `biome.json` and `eslint.config.mjs`, except in the adapter files — see Keep the store out
        status: pending
  - id: resolver-seam
    title: One place that reads $ref-value
    goal: Every read of `$ref-value` goes through one function that a host can replace.
    verification: 'pnpm turbo --filter @scalar/blocks --filter @scalar/api-reference types:check && (cd packages/workspace-store && pnpm vitest --run) && (cd packages/blocks && pnpm vitest --run) && (cd packages/api-reference && pnpm vitest --run) && test "$(grep -rlE "(defineProperty|Reflect.get).*ref-value|\[''.ref-value''\]" packages/{workspace-store,blocks,api-client,api-reference,agent-chat}/src --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts | sort | tr ''\n'' '' '')" = ''packages/workspace-store/src/helpers/refs.ts '''
    todos:
      - id: create-refs
        content: Add `createRefs(resolveRef)`, `inlineRefs` and `linkRef` in `helpers/refs.ts`, with the existing exports and `resolve.schema` delegating to `inlineRefs` — see One place that reads $ref-value
        status: pending
      - id: route-reads
        content: Route the direct `$ref-value` reads in ten files through it — see One place that reads $ref-value
        status: pending
      - id: link-writes
        content: Replace the seven places that write a `$ref-value` onto a node they built with `linkRef` — see One place that reads $ref-value
        status: pending
  - id: resolver-helpers
    title: Shared helpers accept the resolver
    goal: Every helper in `workspace-store/src/helpers` that resolves a reference accepts `refs`.
    verification: 'pnpm turbo --filter @scalar/workspace-store types:check && (cd packages/workspace-store && pnpm vitest --run) && test -z "$(grep -rhE ''(^|[^.[:alnum:]])(getResolved(Ref|RefDeep|AsyncApiRef|SecurityScheme)|followReferenceChain|resolve\.schema)[(<]'' packages/workspace-store/src/helpers --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts --exclude=refs.ts --exclude=get-resolved-* | grep -vE ''^ *(\*|//)'')"'
    todos:
      - id: helpers-refs
        content: Add an optional `refs` argument to the resolving functions in `src/helpers` — see Passing the resolver through the shared code
        status: pending
  - id: resolver-examples
    title: Example generation accepts the resolver
    goal: Request examples, XML, HAR and the request factory resolve through `refs`.
    verification: 'pnpm turbo --filter @scalar/workspace-store types:check && (cd packages/workspace-store && pnpm vitest --run) && test -z "$(grep -rhE ''(^|[^.[:alnum:]])(getResolved(Ref|RefDeep|AsyncApiRef|SecurityScheme)|followReferenceChain|resolve\.schema)[(<]'' packages/workspace-store/src/request-example --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts | grep -vE ''^ *(\*|//)'')"'
    todos:
      - id: examples-refs
        content: Add `refs` to the functions in `src/request-example` and pass it on — see Passing the resolver through the shared code
        status: pending
  - id: resolver-navigation
    title: Navigation and channels accept the resolver
    goal: A host can build `x-scalar-navigation` and AsyncAPI channel data with its own resolver.
    verification: 'pnpm turbo --filter @scalar/workspace-store types:check && (cd packages/workspace-store && pnpm vitest --run) && test -z "$(grep -rhE ''(^|[^.[:alnum:]])(getResolved(Ref|RefDeep|AsyncApiRef|SecurityScheme)|followReferenceChain|resolve\.schema)[(<]'' packages/workspace-store/src/navigation packages/workspace-store/src/channel-example --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts | grep -vE ''^ *(\*|//)'')"'
    todos:
      - id: navigation-refs
        content: Add `refs` to `createNavigation` and `traverseAsyncApiDocument` options, and to the functions in `src/channel-example` — see Passing the resolver through the shared code
        status: pending
  - id: resolver-schema
    title: Schema block uses the passed resolver
    goal: The Schema block takes `resolveRef` as a prop and resolves nothing any other way.
    verification: 'pnpm turbo --filter @scalar/blocks types:check && (cd packages/blocks && pnpm vitest --run) && test -z "$(grep -rhE ''(^|[^.[:alnum:]])(getResolved(Ref|RefDeep|AsyncApiRef|SecurityScheme|PathItem)|getPathItemOperation|forEachPathItemOperation|followReferenceChain|resolve\.schema)[(<]'' packages/blocks/src/schema --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts | grep -vE ''^ *(\*|//)'')"'
    todos:
      - id: schema-refs
        content: Add the `resolveRef` prop, `provideRefs` and `useRefs`, and use them in the components and helpers of `blocks/src/schema` — see Passing the resolver through the UI
        status: pending
      - id: tracked-refs
        content: Make `provideRefs` track the document on every resolve, and drop cached results when it changes — see Keeping data reactive
        status: pending
  - id: resolver-operation
    title: Operation and code example blocks use the passed resolver
    goal: The remaining blocks take `resolveRef` and pass it to every helper.
    verification: 'pnpm turbo --filter @scalar/blocks types:check && (cd packages/blocks && pnpm vitest --run) && test -z "$(grep -rhE ''(^|[^.[:alnum:]])(getResolved(Ref|RefDeep|AsyncApiRef|SecurityScheme|PathItem)|getPathItemOperation|forEachPathItemOperation|followReferenceChain|resolve\.schema)[(<]'' packages/blocks/src --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts | grep -vE ''^ *(\*|//)'')"'
    todos:
      - id: operation-refs
        content: Use `useRefs` in `blocks/src/operation`, `code-example` and `shared` — see Passing the resolver through the UI
        status: pending
  - id: resolver-client
    title: API client uses the passed resolver
    goal: The modal and the operation page take `resolveRef` and pass it down.
    verification: 'pnpm turbo --filter @scalar/api-client types:check && (cd packages/api-client && pnpm vitest --run) && test -z "$(grep -rhE ''(^|[^.[:alnum:]])(getResolved(Ref|RefDeep|AsyncApiRef|SecurityScheme|PathItem)|getPathItemOperation|forEachPathItemOperation|followReferenceChain|resolve\.schema)[(<]'' packages/api-client/src/v2 --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts | grep -vE ''^ *(\*|//)'')"'
    todos:
      - id: client-refs
        content: Use `useRefs` in the request, response, auth and search code of `api-client/src/v2` — see Passing the resolver through the UI
        status: pending
  - id: resolver-reference
    title: API reference uses the passed resolver
    goal: The reference content, models and operation layouts resolve through the function the host passes.
    verification: 'pnpm turbo --filter @scalar/api-reference --filter @scalar/agent-chat types:check && (cd packages/api-reference && pnpm vitest --run) && (cd packages/agent-chat && pnpm vitest --run) && test -z "$(grep -rhE ''(^|[^.[:alnum:]])(getResolved(Ref|RefDeep|AsyncApiRef|SecurityScheme|PathItem)|getPathItemOperation|forEachPathItemOperation|followReferenceChain|resolve\.schema)[(<]'' packages/api-reference/src/components/Content packages/api-reference/src/features/Operation packages/agent-chat/src --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts --exclude-dir=AsyncApi | grep -vE ''^ *(\*|//)'')"'
    todos:
      - id: reference-refs
        content: Provide `resolveRef` in `Content.vue` and use `useRefs` in the content, model and operation components, and in one agent-chat helper — see Passing the resolver through the UI
        status: pending
  - id: resolver-asyncapi
    title: AsyncAPI and search use the passed resolver
    goal: AsyncAPI content, the page blocks and search resolve through the function the host passes.
    verification: 'pnpm turbo --filter @scalar/api-reference types:check && (cd packages/api-reference && pnpm vitest --run) && test -z "$(grep -rhE ''(^|[^.[:alnum:]])(getResolved(Ref|RefDeep|AsyncApiRef|SecurityScheme|PathItem)|getPathItemOperation|forEachPathItemOperation|followReferenceChain|resolve\.schema)[(<]'' packages/api-reference/src --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts | grep -vE ''^ *(\*|//)'')"'
    todos:
      - id: asyncapi-refs
        content: Use `useRefs` in `components/Content/AsyncApi`, `src/blocks`, `features/Search` and `src/helpers` — see Passing the resolver through the UI
        status: pending
  - id: dynamic-refs
    title: Dynamic references without the proxy
    goal: A schema tree binds `$dynamicRef` from the path it was rendered through, not from a hidden property.
    verification: 'pnpm turbo --filter @scalar/blocks types:check && (cd packages/json-magic && pnpm vitest --run) && (cd packages/blocks && pnpm vitest --run) && (cd packages/workspace-store && pnpm vitest --run) && test -z "$(grep -rlE ''readDynamicRefTarget'' packages/blocks/src/schema --include=*.ts --include=*.vue --exclude=*.test.ts --exclude=*.bench.ts --exclude=*.stories.ts)"'
    todos:
      - id: dynamic-scope
        content: Provide the dynamic scope in `Schema.vue` and resolve from it in `dynamic-scope.ts` — see Dynamic references without the proxy
        status: pending
  - id: plain-host
    title: Prove it with a host that has no store
    goal: Every public block, the modal and the reference content render a frozen JSON document with a small resolver and no Scalar store.
    verification: 'pnpm turbo --filter @scalar/blocks --filter @scalar/api-client --filter @scalar/api-reference types:check && (cd packages/blocks && pnpm vitest --run plain-host) && (cd packages/api-client && pnpm vitest --run plain-host) && (cd packages/api-reference && pnpm vitest --run plain-host) && pnpm lint:check'
    todos:
      - id: plain-host-tests
        content: Add a `plain-host.test.ts` to each of the three packages — see Prove it with a host that has no store
        status: pending
      - id: resolver-ban
        content: Extend the lint ban to the module-level resolvers in the four UI packages — see Prove it with a host that has no store
        status: pending
      - id: reactive-tests
        content: Test that each block updates for a reactive document, a replaced document and `update()` — see Keeping data reactive
        status: pending
  - id: coercion-out
    title: Coercion leaves the components
    goal: A host that passes its own resolver decides how a document is cleaned, and components do not cast it again.
    verification: 'pnpm turbo --filter @scalar/blocks --filter @scalar/api-reference types:check && (cd packages/workspace-store && pnpm vitest --run) && (cd packages/blocks && pnpm vitest --run) && (cd packages/api-reference && pnpm vitest --run) && (cd packages/workspace-store && pnpm vitest --run coercion-parity)'
    todos:
      - id: ingest-gaps
        content: Coerce reference targets outside typed positions when a document is added — see Coercion leaves the components
        status: pending
      - id: drop-cast
        content: Skip the TypeBox cast when the host passes `resolveRef`, and keep it for callers that pass none — see Coercion leaves the components
        status: pending
---

## Context

The UI was meant to take data as props and report changes as events, so a host could keep the document in any store. Over time the workspace store was passed into components instead, and components came to rely on `$ref-value`, a property that only exists because the store wraps documents in a proxy.

This plan restores the original boundary. It does not swap the store. It makes swapping it a change to host files only.

```mermaid
flowchart LR
  Host["Host<br/>owns a store, any store"] -- "document, auth, settings" --> UI["Components"]
  Host -- "resolveRef(node)" --> UI
  UI -- "events" --> Host
```

### Are all writes already events?

Nearly. The operation, request, auth and server blocks all write through the event bus, and [`workspace-events.ts`](../../packages/api-client/src/v2/workspace-events.ts) turns 67 events into store mutations. That file is already the host-side adapter this plan needs. The exceptions in reusable UI are:

| Where | Direct write | Fixed in |
|---|---|---|
| [`Modal.vue`](../../packages/api-client/src/v2/features/modal/Modal.vue) | Sidebar width | `client-modal` |
| [`create-api-client-modal.ts`](../../packages/api-client/src/v2/features/modal/helpers/create-api-client-modal.ts) | Active proxy | `client-modal` |
| [`modal-events.ts`](../../packages/api-client/src/v2/features/modal/modal-events.ts) | Rebuilds the sidebar after a draft example is added | `client-modal` |
| [`subscribe-selections.ts`](../../packages/blocks/src/shared/subscribe-selections.ts) | Selected client and example | `block-mounts` |
| agent-chat `Settings.vue` and `Auth.vue` | Active document | `agent-views` |

The rest of the direct writes are in host code: five helpers in api-reference, and many places in scalar-app. A host may write to its own store.

### Where the store comes down today

| Package | What receives a store | What it actually needs |
|---|---|---|
| blocks | `Operation.vue`, `OperationRenderer.vue`, four mount files | Active document, selected client and example, one document's auth, external examples |
| api-client | `Operation.vue`, `Modal.vue`, four modal helpers | Documents, environments, proxy, history, auth, original request body |
| api-reference | `Content.vue`, `Auth.vue`, `TraversedEntry.vue` | One document's auth |
| api-reference | Nine toolbar and explore components, two agent components, `OpenMCPButton.vue`, `use-register-link.ts` | The active document and its JSON export |
| agent-chat | Four views and components | Documents, one document's auth, environment |

`OperationBlock.vue` and `RequestBlock.vue` already take data and callbacks. They show the target shape.

### Where references are resolved

| Area | Resolver calls | Needs the resolver? |
|---|---|---|
| blocks | 115 | Yes |
| api-reference | 54 | Yes |
| api-client | 30 | Yes |
| agent-chat | 4 | Yes |
| workspace-store helpers, examples, navigation, channels | 163 | Yes, the UI or a custom host calls them |
| workspace-store mutators | 53 | No, they belong to the Scalar store |

## Approach

**Two tracks.** The first ten stages take the store out of components. The next ten pass the resolver down. They can overlap where the **After** lines allow. The last two prove the result and move coercion out.

**One function for references.** The host passes `resolveRef(node)`, which returns the immediate target of a node with a `$ref`. Following chains, merging siblings and the AsyncAPI and security rules stay as shared code built on top of it, so a host does not reimplement them. This is the `getResolvedRef` idea, one hop at a time. A function that followed the whole chain could not support `resolve.schema`, which merges the siblings of every link.

**Rules for `resolveRef`:**

- It must resolve any node the host passed down, whichever document it came from. The reference page shows operations from its own document and servers from the client's copy, side by side.
- It is only called with nodes from the host's data. Nodes the UI builds or copies are linked with `linkRef` and never reach the host.
- It returns `undefined` when the target is missing or not loaded yet.
- It returns the same object for the same target, because the schema tree detects cycles by identity.

A prototype supports this for `$ref`. A resolver that knew only the document matched the current proxy on all 2,290 references tested. It failed only for copied nodes inside an `$id` schema, which is why copies are linked. `$dynamicRef` was not part of it.

**Prop at the edge, injection inside.** `resolveRef` is a normal prop on each public component and option on each mount function. Inside a block it is provided once and read with `useRefs()`, as external examples already are. Passing it by hand through the recursive schema tree would add a prop to about 40 components.

**Existing behaviour stays.** Until `coercion-out`, every stage is a refactor. The Scalar store keeps its proxy, and its hosts pass a `resolveRef` that reads `$ref-value`.

### Keeping the public API

Nothing public breaks. Every function and component exported today keeps its current arguments and props.

- Where the store form is exported, the data form is the implementation and the store form becomes a thin wrapper, marked `@deprecated`.
- Wrappers live in one `store-adapter` folder or file per package, the only place outside the hosts that may import a store. Package entry points export the wrapper. Code in this repo imports the inner component.
- A component wrapper is a small functional component. It turns `authStore` or `workspaceStore` into data props and forwards everything else, slots and listeners included.
- Existing tests that use a store form must pass without edits. They are the proof.

| Package | Exports that need a wrapper |
|---|---|
| workspace-store | `mergeSecurity`, `getActiveEnvironment`, `getRequestExampleContext`, `getChannelConnectionContext` |
| blocks | `Operation`, `createOperation`, `createSchema`, `createCodeExample`, `OperationRenderer` |
| api-client | `Operation`, `createApiClientModal`, `initializeModalEvents` |
| api-reference | `Content`, `ApiReferenceContent`, `Auth`, `TraversedEntry`, `Operation`, `useRegisterLink` |

`mapConfigToWorkspaceStore`, `loadAuthFromStorage` and `loadClientFromStorage` are exported too. They move to `src/workspace/` and are still exported from `./helpers`.

### Keeping data reactive

The components stay Vue components, so they update when a prop changes. The host decides what counts as a change:

| Host | What to pass | How it updates |
|---|---|---|
| A Vue store | The reactive document, or a getter for it | By itself |
| A store that replaces objects, such as Redux or Zustand | The current document, then `update(data)` from its subscription | On each `update` |
| Outside Vue with a ref | The ref or a getter | By itself |

A getter over a store that Vue does not know about never updates, so the mount functions return `update` next to `destroy`.

**The resolver can go stale separately.** If a store replaces only the schema behind a `$ref`, the node with the `$ref` is still the same object, so nothing tells the component to resolve again. A test of the common setups showed this. `provideRefs(resolveRef, () => document)` reads the document on every resolve, so replacing it always resolves again, even if the host's function reads a plain variable. The same test then updated correctly.

**Rules for hosts:**

- Replace a schema to change it. The schema tree strips Vue's reactivity for speed (`unwrapForRead`), so it does not see an edit made in place. This is true today. Other parts of a reactive document can be edited in place.
- With a Vue reactive document, `resolveRef` must read from the reactive document, not from the raw object under it.
- Keep unchanged parts as the same objects. A new document makes every part that reads it run again, so cloning everything on each change is slow.

**Caches.** `sort-property-names.ts` caches by schema node, but its result can depend on what a `$ref` points to. Key such caches by document as well. `openapi-schema-view.ts` and `get-response-link-target.ts` already do.

### What a host has to provide

| Down | Notes |
|---|---|
| Documents that match the strict OpenAPI or AsyncAPI types | Coerced by the host |
| `x-scalar-navigation` on each document | Built with the exported `createNavigation` |
| Workspace settings | Environments, proxy, cookies, selected client and example, color mode |
| Auth | One `Auth` entry per document |
| `resolveRef` | See the rules above |
| Read callbacks | History, original request body, external examples, document export |

| Up | Notes |
|---|---|
| Events in [`events/definitions`](../../packages/workspace-store/src/events/definitions) | `initializeWorkspaceEventHandlers` handles them for the Scalar store. Another host subscribes to those it supports. |

## Security helpers take data

```ts
mergeSecuritySchemes(documentSchemes, configSchemes, secrets, oauth2RedirectUri)
```

`secrets` is `auth?.secrets`, where `auth` is the `Auth | undefined` entry of one document. Callers with a store pass `store.auth.getDocumentAuth(name)?.secrets`. It must return the reactive entry, because `export()` strips reactivity. Keep the own-property checks the auth store uses today for names such as `__proto__`.

`mergeSecurity(…, authStore, documentName, …)` moves to `request-example/store-adapter.ts`. It builds `secrets` with `getAuthSecrets` for each scheme name, so it also works with an `AuthStore` that lacks the new method. `extractSecuritySchemeSecrets` is not exported from the package, so it changes directly. A codemod can update its 93 test calls.

**Owns:** `packages/workspace-store/src/request-example/context/**`, `packages/workspace-store/src/request-example/store-adapter*`, `packages/workspace-store/src/request-example/index.ts`, `packages/workspace-store/src/entities/auth/**`, `packages/workspace-store/src/helpers/auth-secret-fields.test.ts`, `packages/api-reference/src/components/Content/Content.vue`, `packages/blocks/src/operation/Operation.vue`, `packages/agent-chat/src/views/**`, `packages/agent-chat/src/helpers*`

**After:** nothing.

## Request helpers take data

`getRequestExampleContext(workspaceStore, …)` reads the documents, four settings and the auth of one document. The new functions take those instead:

```ts
export type RequestWorkspace = Pick<
  Workspace,
  'documents' | 'x-scalar-active-environment' | 'x-scalar-environments' | 'x-scalar-active-proxy' | 'x-scalar-cookies'
>

createRequestContext({ workspace, auth }, documentName, meta, options)
createChannelContext({ workspace, auth }, documentName, meta, options)
getWorkspaceEnvironment(workspace, document)
```

The old functions move to `store-adapter.ts` in `request-example` and `channel-example`, and pass `store.workspace` and the document's auth. For auth they use the two existing getters, not the new one. Their tests stay as they are. scalar-app keeps calling the old functions.

**Owns:** `packages/workspace-store/src/request-example/context/**`, `packages/workspace-store/src/request-example/store-adapter*`, `packages/workspace-store/src/request-example/index.ts`, `packages/workspace-store/src/channel-example/get-channel-connection-context*`, `packages/workspace-store/src/channel-example/store-adapter*`, `packages/workspace-store/src/channel-example/index.ts`, `packages/api-client/src/v2/features/operation/**`, `packages/api-client/src/v2/features/modal/Modal.vue`, `packages/api-reference/src/components/ApiReference.vue`, `packages/agent-chat/src/views/**`

**After:** `plain-security`.

## Reference content without an auth store

`OperationRenderer.vue` makes two lookups on `authStore`, for the document and for the operation. Both are in the document's `Auth` entry, under `selected.document` and `selected.path[path][method]`. Pass `auth?: Auth` and read them with `getOwnEntry`.

`ApiReference.vue` passes `clientStore.auth.getDocumentAuth(name)` into `Content.vue`, which hands it on. The name must be the one the auth store uses, `x-scalar-navigation.name`. The two operation layouts list `authStore` in an `Omit` type and need the new name. `TraversedEntry.vue` and `types.ts` also import `WorkspaceStore` for the type of two string props. Those become `string | undefined`.

**Owns:** `packages/blocks/src/operation/OperationRenderer*`, `packages/blocks/src/operation/Operation.vue`, `packages/blocks/src/operation/types.ts`, `packages/blocks/src/operation/layouts/**`, `packages/blocks/src/operation/reference/**`, `packages/blocks/src/store-adapter/**`, `packages/api-reference/src/components/Content/**`, `packages/api-reference/src/components/index.ts`, `packages/api-reference/src/features/Operation/**`, `packages/api-reference/src/store-adapter/**`, `packages/api-reference/src/components/ApiReference.vue`

**After:** `plain-context`.

## Blocks without a store

`Operation.vue`, `createOperation`, `createSchema` and `createCodeExample` are public and documented with a `store` option. Each gets a data form:

```ts
createOperation(el, {
  data: () => ({ document, auth, selectedClient, selectedExample }),
  eventBus,
  externalExamples,
  path,
  method,
})
```

| Block | `data` | Other options |
|---|---|---|
| `createOperation` | `document`, `auth`, `selectedClient`, `selectedExample` | `eventBus`, `externalExamples` |
| `createCodeExample` | `document`, `selectedClient`, `selectedExample` | `eventBus`, `externalExamples` |
| `createCodeExample` with `operationName` | `document`, for AsyncAPI | None |
| `createSchema` | `document` | None |

`data` is a `MaybeRefOrGetter`. Each mount function also returns `update(data)`, for stores that Vue cannot track. The host listens on `eventBus` for `workspace:update:selected-client` and `workspace:update:selected-example`.

- `store` keeps working. `src/store-adapter/` turns a store into the data form and applies the selection events. It is the only folder that imports the store or the mutators, and `subscribe-selections.ts` moves there.
- Keep the behaviour on a missing operation. A mount throws if the operation is absent at the start and keeps the last good one if the active document changes later.
- `OperationProps` becomes a union of the data and store forms.

**Owns:** `packages/blocks/src/operation/Operation*`, `packages/blocks/src/operation/mount*`, `packages/blocks/src/operation/types.ts`, `packages/blocks/src/schema/mount*`, `packages/blocks/src/code-example/mount*`, `packages/blocks/src/shared/subscribe-selections*`, `packages/blocks/src/store-adapter/**`, `packages/blocks/playground/**`, `packages/blocks/README.md`, `documentation/guides/blocks/**`

**After:** `selected-security`.

## Client operation page without a store

| Today | Becomes |
|---|---|
| `workspaceStore.workspace['x-scalar-…']` | `workspace: RequestWorkspace` and `selectedClient` |
| `workspaceStore.auth` | `auth` |
| `workspaceStore.history.getHistory(…)` | `history` |
| `workspaceStore.externalExamples(slug)` | `externalExamples` |
| `workspaceStore.getOriginalRequestBody(…)` | `getOriginalRequestBody(meta)` |

scalar-app mounts this component straight from its route table with a `workspaceStore` prop, and outside users may too. The exported `Operation` is therefore the wrapper, and scalar-app does not change. `Modal.vue` imports the inner component.

**Owns:** `packages/api-client/src/v2/features/operation/**`, `packages/api-client/src/v2/features/modal/Modal.vue`, `packages/api-client/src/v2/store-adapter/**`

**After:** `plain-context`.

## Client modal without a store

`createApiClientModal` is public in `@scalar/api-client/modal` and takes `workspaceStore`. It gets a data form with `workspace`, `getAuth(name)`, `getHistory(…)`, `getOriginalRequestBody(…)` and `externalExamples(name)`. The last four are callbacks because the modal routes between documents and operations by itself. Passing `workspaceStore` keeps working through `src/v2/store-adapter/`, and so does `initializeModalEvents({ store })`.

- **Handlers.** `initializeWorkspaceEventHandlers` moves from `modal-events.ts` to the adapter. In the data form the host registers its own.
- **Proxy.** The data form uses `options.proxyUrl` when set and falls back to the workspace value. The adapter keeps the watcher that writes it to the store.
- **Draft examples.** Today a hook rebuilds the sidebar and then selects the new entry. The adapter keeps the rebuild. The modal waits for the entry to appear in its sidebar data, then selects it. It stops waiting on the next navigation or when it closes.
- **Sidebar width.** Add the new event to the PostHog list in `sanitize-event-payload.ts`, which names every event.
- **Color mode.** `Modal.vue` reads it from `workspace`.
- **Types.** `WorkspaceStore['getOriginalRequestBody']` in the two blocks becomes `() => Promise<RequestBodyObject | undefined>`, which `RequestBody.vue` already uses.

**Owns:** `packages/api-client/src/v2/features/modal/**`, `packages/api-client/src/v2/store-adapter/**`, `packages/api-client/src/v2/workspace-events*`, `packages/api-client/src/plugins/posthog/sanitize-event-payload*`, `packages/api-client/playground/modal/**`, `packages/api-client/README.md`, `packages/api-client/src/v2/blocks/request-block/RequestBlock.vue`, `packages/api-client/src/v2/blocks/operation-block/OperationBlock.vue`, `packages/workspace-store/src/events/definitions/workspace.ts`, `packages/workspace-store/src/mutators/workspace*`

**After:** `operation-page`.

## Reference toolbar and agent drawer without a store

All nine toolbar and explore components take `workspace` only to call `exportActiveDocument('json')`, or to pass it to one that does. They take `exportDocument: () => string | undefined`. `DeveloperTools.vue` and `DeveloperToolsPanel.vue` also use its presence to decide whether to show the share tools, so `ApiReference.vue` passes `undefined` when no document is active, as now.

The agent chat interface needs the document, its name and the same callback. `OpenMCPButton.vue` only needs the callback, for `use-register-link.ts`.

**Owns:** `packages/api-reference/src/features/developer-tools/**`, `packages/api-reference/src/features/explore-scalar/**`, `packages/api-reference/src/components/AgentScalar/**`, `packages/api-reference/src/hooks/use-register-link*`, `packages/api-reference/src/hooks/index.ts`, `packages/api-reference/src/store-adapter/**`, `packages/api-reference/src/components/ApiReference.vue`

**After:** `selected-security`, because both edit `ApiReference.vue`.

## Agent chat views without a store

`state/state.ts` creates the store and hands it to every view through `useState()`. It stays the host, and its own code and `Chat.vue` import the store from there and not through `useState()`. It exposes computed data instead, plus `documentSettings` for `RequestPreview.vue`, and subscribes to `update:active-document`. That event already exists and has no handler in the shared adapter.

`Chat.vue` embeds the API client modal and stays part of the host.

**Owns:** `packages/agent-chat/src/**`

**After:** `plain-context`.

## One file in the reference owns the store

`ApiReference.vue` mentions its two stores on 78 lines. Move store creation, loading, preloading, persistence, configured servers, the environment and event handling into `src/workspace/use-reference-workspace.ts`. The component keeps layout, routing and scroll logic. Creating the API client modal moves too, as `createClient(options)`, so the composable can use the modal's store adapter.

```ts
const { documents, activeDocument, clientDocument, auth, settings, loadDocument, exportDocument, createClient } =
  useReferenceWorkspace({ configurations, eventBus })
```

These helpers write to a store directly and move with it: `use-document-environment.ts`, `map-config-to-workspace-store.ts`, `load-from-perssistance.ts`, `use-configured-servers.ts` and `restore-scoped-server-selections.ts`. `get-document-name.ts` imports the store for a type only and gets a plain one.

After this stage, trying another store in the reference means replacing one folder. Do not add an `ApiReference` option for it here, since options must be mirrored in every integration.

**Owns:** `packages/api-reference/src/components/ApiReference*`, `packages/api-reference/src/workspace/**`, `packages/api-reference/src/helpers/use-document-environment*`, `packages/api-reference/src/helpers/map-config-to-workspace-store*`, `packages/api-reference/src/helpers/load-from-perssistance*`, `packages/api-reference/src/helpers/restore-scoped-server-selections*`, `packages/api-reference/src/helpers/get-document-name*`, `packages/api-reference/src/hooks/use-configured-servers*`

`resolver-reference` later adds `resolveRef` to what it returns.

**After:** `reference-tools`, `client-modal`.

## Keep the store out

Ban `@scalar/workspace-store/client`, `/mutators` and the `AuthStore` type from the source of the four UI packages. Biome covers `.ts` and ESLint covers `.vue`, so both need the rule.

- Allowed files: `blocks/src/store-adapter/**`, `api-client/src/v2/store-adapter/**`, `api-client/src/v2/features/modal/helpers/create-api-client-modal.ts` (for the type of its `workspaceStore` option), `api-client/src/v2/workspace-events.ts`, `api-reference/src/{store-adapter,workspace}/**`, `agent-chat/src/{Chat.vue,state,registry,helpers.ts}`, tests, stories and benchmarks.
- Before merging, add a banned import to one `.ts` and one `.vue` file, see lint fail on both, and remove them.
- A Biome override replaces the options of the general `packages/*/src/**` rule, so repeat its patterns.

**Owns:** `biome.json`, `eslint.config.mjs`

**After:** `block-mounts`, `client-modal`, `reference-host`, `agent-views`.

## One place that reads $ref-value

New file `packages/workspace-store/src/helpers/refs.ts`, covered by the existing `./helpers/*` export:

```ts
/** The immediate target of a node with a `$ref`. Supplied by the host. */
export type ResolveRef = (node: object) => unknown

export type Refs = {
  getResolvedRef: <Node>(node: NodeInput<Node>) => Node | undefined
  /** The target with the reference's own siblings merged over it. */
  getMergedRef: <Node>(node: NodeInput<Node>) => Node | undefined
  getResolvedRefDeep: typeof getResolvedRefDeep
  getResolvedAsyncApiRef: typeof getResolvedAsyncApiRef
  getResolvedSecurityScheme: typeof getResolvedSecurityScheme
  followReferenceChain: typeof followReferenceChain
  resolveSchema: typeof resolve.schema
  getResolvedPathItem: typeof getResolvedPathItem
  getPathItemOperation: typeof getPathItemOperation
  forEachPathItemOperation: typeof forEachPathItemOperation
}

export const createRefs = (resolveRef: ResolveRef): Refs => { /* … */ }
/** For documents linked by the Scalar store or a static loader. */
export const inlineRefs = createRefs((node) => Reflect.get(node, '$ref-value'))
/** Link a node the UI built to its target. `undefined` marks it as already resolved. */
export const linkRef = <T extends object>(node: T, target: unknown | (() => unknown)): T => { /* … */ }
```

`createRefs` looks for a link before it calls `resolveRef`, so the host is never asked about a node the UI built.

- **Store the link as an enumerable symbol property.** Code such as `get-compositions-to-render.ts` and `apply-schema-examples.ts` spreads resolved schemas into new objects. A symbol survives the spread and stays out of JSON. A `WeakMap` would lose it.
- **Merged views** keep the author's `$ref` after it is resolved. Link each one to its next hop, or to `undefined` when it is finished. `getResolvedRef` returns `undefined` for a finished view, as it does today.
- **`resolve.schema`** can return a new object from its cast. Put the link back on the result.
- **Copies of an unresolved reference** need a link to the original's target: `linkRef(copy, () => resolveRef(original))`.

| Change | Files |
|---|---|
| Direct reads | workspace-store `helpers/get-resolved-ref.ts`, `get-resolved-async-api-ref.ts`, `get-resolved-security-scheme.ts`, `for-each-path-item-operation.ts`, `snapshot-schema.ts`, `request-example/xml/get-xml-example.ts`; blocks `schema/helpers/openapi-schema-view.ts`, `schema-name.ts`, `is-display-schema-object.ts`; api-reference `helpers/openapi.ts` |
| Built nodes | blocks `openapi-schema-view.ts`, `get-compositions-to-render.ts`; api-reference `create-async-api-schema-adapter.ts`; workspace-store `get-async-api-schema-view.ts`, `collect-example-all-of.ts`, `get-resolved-ref.ts` (`mergeReferenceSiblings`), `snapshot-schema.ts` (`copyHiddenReference`, which needs a lazy target) |
| Delegates to `refs.ts` | workspace-store `resolve/index.ts`, `get-resolved-ref-deep.ts` |
| Copies or skips the key | workspace-store `merge-object.ts`, `normalize-boolean-schemas.ts`. No change. |

Checks such as `'$ref-value' in node` need care. The proxy answers `true` even when the target is missing, and a plain document always answers `false`. Compare the resolved value to `undefined` instead, and test the missing-target branch. `hasUnfollowedRef` in `for-each-path-item-operation.ts` tests for an own property, so it must look for a link instead.

**Owns:** `packages/workspace-store/src/helpers/refs*`, `packages/workspace-store/src/helpers/get-resolved-*`, `packages/workspace-store/src/helpers/get-async-api-schema-view*`, `packages/workspace-store/src/helpers/for-each-path-item-operation*`, `packages/workspace-store/src/helpers/snapshot-schema*`, `packages/workspace-store/src/resolve/**`, `packages/workspace-store/src/request-example/xml/get-xml-example*`, `packages/workspace-store/src/request-example/builder/helpers/collect-example-all-of*`, `packages/blocks/src/schema/helpers/openapi-schema-view*`, `packages/blocks/src/schema/helpers/schema-name*`, `packages/blocks/src/schema/helpers/is-display-schema-object*`, `packages/blocks/src/schema/helpers/get-compositions-to-render*`, `packages/api-reference/src/helpers/openapi*`, `packages/api-reference/src/helpers/create-async-api-schema-adapter*`

**After:** nothing.

## Passing the resolver through the shared code

Three stages, one per area. Each function that resolves a reference takes `refs` as an optional last argument, or as a field of its options object if it has one, defaulting to `inlineRefs`. The default stays, because mock-server, the Markdown packages and scalar-app rely on it.

| Stage | Owns | After |
|---|---|---|
| `resolver-helpers` | `packages/workspace-store/src/helpers/**` | `plain-context`, `resolver-seam` |
| `resolver-examples` | `packages/workspace-store/src/request-example/**` | `resolver-helpers` |
| `resolver-navigation` | `packages/workspace-store/src/navigation/**`, `packages/workspace-store/src/channel-example/**` | `resolver-helpers` |

`get-example-from-schema.ts` keeps module-level state for dynamic references. Hold `refs` in the same per-call state instead of adding a parameter to each inner function.

Caches keyed by schema must not be shared between two resolvers. Key them by `refs` first, or keep them per call.

## Passing the resolver through the UI

`provideRefs(resolveRef, () => document)` builds `Refs` once and provides it. The second argument keeps it reactive, as described under [Keeping data reactive](#keeping-data-reactive). `useRefs()` reads it in setup and falls back to `inlineRefs`, so scalar-app, agent-chat and existing users of these components need no provider. Helpers take `refs` as an argument. Call methods on the object (`refs.getResolvedRef(node)`), because each stage's check looks for bare calls. Helpers that live in a UI package, such as `resolveDisplaySchema`, take `refs` as a required argument, so the compiler finds every caller.

| Stage | Owns | After |
|---|---|---|
| `resolver-schema` | `packages/blocks/src/schema/**`, `packages/workspace-store/src/helpers/use-refs*` | `block-mounts`, `resolver-helpers` |
| `resolver-operation` | `packages/blocks/src/operation/**`, `packages/blocks/src/code-example/**`, `packages/blocks/src/shared/**`, `packages/blocks/src/store-adapter/**` | `resolver-schema`, `resolver-examples` |
| `resolver-client` | `packages/api-client/src/v2/**` | `client-modal`, `resolver-operation`, `resolver-navigation` |
| `resolver-reference` | `packages/api-reference/src/**` except the row below, `packages/agent-chat/src/helpers/**` | `reference-host`, `agent-views`, `resolver-operation`, `resolver-navigation` |
| `resolver-asyncapi` | `packages/api-reference/src/components/Content/AsyncApi/**`, `packages/api-reference/src/blocks/**`, `packages/api-reference/src/features/Search/**`, `packages/api-reference/src/helpers/**` | `resolver-reference` |

- The modal is its own Vue app, so injection from the page does not reach it. It takes `resolveRef` as an option.
- Lazily rendered and teleported parts still inherit injection. Check the client-side search index, which runs outside setup and needs `refs` passed in.
- `serverPathValue` comes from the client document while the rest comes from the page document. The reference host's `resolveRef` must handle both, per the rules above.

## Dynamic references without the proxy

`$dynamicRef` depends on the path taken to a schema. The proxy tracks that path and exposes the result as `$dynamicRef-value`, which `dynamic-scope.ts` reads. A plain document has no such property.

`createSchemaDynamicRefResolver` already resolves from an explicit scope for the example builder. Provide the scope down the schema tree next to `SCHEMA_ANCESTORS_SYMBOL`, extend it with `pushDynamicScope` at each schema, and resolve from it. Start the scope at the media type or parameter schema.

Two things stand in the way:

- For a schema from the Scalar store, that resolver ignores the scope and reads the proxy's property. Add a way to always use the scope.
- `dereferenceSiblingRef` in json-magic's `dynamic-ref.ts` reads `$ref-value` itself, for a `$dynamicAnchor` next to a `$ref`. Let `collectDynamicAnchors`, `pushDynamicScope` and `resolveDynamicRef` accept the resolver, defaulting to the current read.

Test the shared-template case from scalar/scalar#9414, where one template binds to two different types on the same page. This is the hardest stage, so it stands alone.

**Owns:** `packages/blocks/src/schema/**`, `packages/workspace-store/src/helpers/dynamic-ref*`, `packages/workspace-store/src/resolve/**`, `packages/json-magic/src/magic-proxy/dynamic-ref*`

**After:** `resolver-operation`.

## Prove it with a host that has no store

Each test loads a deeply frozen JSON document with unresolved `$ref`s and passes a short JSON Pointer resolver. It must not import `@scalar/workspace-store/client`.

| Package | Renders | Checks |
|---|---|---|
| blocks | Operation, Schema, Code Example | Referenced parameters, bodies and nested schemas appear, and choosing a client emits an event |
| api-client | The modal in its data form | A referenced request body is filled in, and editing a parameter emits an event |
| api-reference | `Content.vue`, for OpenAPI and AsyncAPI | Operations, models and messages behind references appear |

Freezing the document also proves that no component writes to it. `unpackProxyObject` writes values back into the object it unpacks and will warn if a payload holds document nodes. Fix that at the emitting component by copying the value.

Two checks catch a call that forgot the resolver. The test document gives every node with a `$ref` a hidden `$ref-value` getter that throws, so any read that falls back to `inlineRefs` fails the test. The test's `resolveRef` throws for a node that is not in the document, so an unlinked copy fails too. Then lint bans importing the module-level resolvers in the four UI packages, while type imports such as `NodeInput` stay allowed. The fallback itself stays, so existing users are not affected.

**Owns:** `packages/{blocks,api-client,api-reference}/src/**`, `packages/workspace-store/src/**`, `biome.json`, `eslint.config.mjs`

**After:** `store-ban`, `dynamic-refs`, `resolver-client`, `resolver-asyncapi`.

## Coercion leaves the components

`resolve.schema` runs a TypeBox cast on every schema it returns, so today the UI cleans documents while rendering them. The Scalar store already coerces when a document is added, but misses reference targets outside typed positions, meaning external files and custom `x-` keys. The cast at render time hides that.

First close the gap when a document is added. For each reference whose target was not coerced, coerce it with the schema expected at the reference. [`load-document.ts`](../../packages/openapi-to-markdown/src/load-document.ts) already does this with `castFallback`. Then `createRefs(resolveRef)` returns schemas without casting them, and the Scalar hosts rely on the store.

Two callers must keep the cast, because their documents may never have been cleaned. These are the exported `resolve.schema`, and the exported `Schema` component when it gets no `resolveRef`. Both go through `inlineRefs`, so make the cast an option that `inlineRefs` turns on.

Add `coercion-parity.test.ts`. It compares cast and uncast schemas from the store for both galaxy documents, an external file and a custom `x-` target. If they cannot be made to match, the Scalar hosts keep the option on, and only other hosts skip the cast.

**Owns:** `packages/workspace-store/src/resolve/**`, `packages/workspace-store/src/client.ts`, `packages/workspace-store/src/helpers/**`, `packages/workspace-store/src/schemas/**`, `packages/blocks/src/schema/**`

**After:** `plain-host`.

## What this leaves for later

Replacing coercion and storage is then a second plan that touches host files and workspace-store only. The research for it is in the first version of this file, at commit `1b1ce47`: a plain backend with path-based resolution, the parity rules for coercion, and a conformance suite.

## Decisions

- **There is no store in the UI.** Data goes down, events go up, and the host picks the store.
- **References are resolved by a function the host passes down.**
- **No breaking changes.** Everything public keeps its current arguments and props, including the `store` options. Asked 2026-12-24: keep or remove the store option.
- **Assumed:** the store forms are marked `@deprecated` but not scheduled for removal, and the docs show the data form first.
- **Assumed:** schemas are changed by replacing them, not by editing them in place, as today.
- **Assumed:** `resolveRef` is a prop on public components and injected below them.
- **Assumed:** scalar-app is a host. It keeps passing its store to its own pages, and nothing changes there.
- **Assumed:** the new prop is called `resolveRef`, because `getResolvedRef` already names the function that follows a whole chain.
- **If dynamic references cannot be bound from the tree:** cancel that stage and leave `$dynamicRef` out of `plain-host`. The Scalar store keeps working, and a host without the hidden property shows those schemas unbound.

## Acceptance

1. No component in blocks, api-client, api-reference or agent-chat imports the workspace store, and lint fails if one does.
2. The three `plain-host` tests pass with a frozen JSON document and no Scalar store.
3. Every export listed under [Keeping the public API](#keeping-the-public-api) still works with a store, and its existing tests pass without edits.
4. The Playwright snapshots of blocks and api-reference are unchanged.
5. A block updates when its document is replaced, including when only the target of a `$ref` changed.

## Out of scope

- Replacing the storage engine or removing the proxy.
- scalar-app's own pages, sidebar and command palette.
- A new `@scalar/api-reference` option for supplying a store.
- Moving the event bus and shared helpers out of the workspace-store package.

## Tests

- Stages before `plain-host` keep behaviour the same, so the existing suites are the main check. Each data form also needs a test next to its store form.
- `createRefs` and `linkRef` get unit tests next to `get-resolved-ref.test.ts`, covering chains, cycles, missing targets and built nodes.
- Record `schema-tree.bench.ts` in blocks before and after `resolver-schema` and `coercion-out`.

## Verification

Packages use each other's built output, so types go through Turbo, which rebuilds what a package depends on. That is why each stage's command starts with `pnpm turbo … types:check`. Run Vitest from inside each package, because the `@/` and `@test/` aliases do not resolve from the repo root.

Each stage's command also searches for what the stage should have removed, so it fails until the work is done.

Each PR also needs a changeset, and the lint and format commands from [`AGENTS.md`](../../AGENTS.md). Stages that touch rendering need the Playwright snapshot jobs in CI (`test:e2e:storybook:ci` in blocks and `test:e2e:ci` in api-reference).
