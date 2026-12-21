# @scalar/agent-chat

## 0.12.70

### Patch Changes

- [#11563](https://github.com/scalar/scalar/pull/11563): Use pixel units instead of rem so embedded references keep their sizes when the host page changes its root font size. Markdown headings no longer scale with the browser's default font-size setting, which keeps them in proportion with body text (browser zoom still scales everything).

## 0.12.69

No changes in this release.

## 0.12.68

No changes in this release.

## 0.12.67

No changes in this release.

## 0.12.66

### Patch Changes

- [#11488](https://github.com/scalar/scalar/pull/11488): Send questions submitted from an operation's Ask AI Agent field automatically once the agent and its API context are ready.

## 0.12.65

No changes in this release.

## 0.12.64

No changes in this release.

## 0.12.63

### Patch Changes

- [#11346](https://github.com/scalar/scalar/pull/11346): Display non-streaming `text/*` responses as text in the API Client and Agent Chat. In the API Client, large text responses use the virtualized viewer, Markdown downloads use `.md`, and downloads preserve the original bytes of live text responses.

## 0.12.62

### Patch Changes

- [#11299](https://github.com/scalar/scalar/pull/11299): Keep each server selectable when multiple entries share a URL template. Request examples and the API client use the selected entry's server variables. The server picker distinguishes entries by name or expanded URL, and the API Reference passes the resolved URL to `onServerChange` for selections with shared templates.

## 0.12.61

### Patch Changes

- [#11230](https://github.com/scalar/scalar/pull/11230): Respect document, path, and operation server scopes when selecting, editing, and resolving OpenAPI server URLs.

## 0.12.60

### Patch Changes

- [#11252](https://github.com/scalar/scalar/pull/11252): Preserve semicolons, escaped quotes, and literal percent sequences in quoted response download filenames. Support case-insensitive extended filename parameters with language tags and normalize the suggested filename in API Client and Agent Chat.

## 0.12.59

### Patch Changes

- [#11195](https://github.com/scalar/scalar/pull/11195): Update compatible dependencies for AI chat, focus management, code and Markdown rendering, HTTP requests, mock servers, and application data fetching.
- [#11165](https://github.com/scalar/scalar/pull/11165): Update compatible npm dependencies for Vue rendering, HTTP requests and serving, editor utilities, and query caching while preserving supported consumer TypeScript versions.

  Keep string target IDs valid in the production-built Floating component after the Vue update.

## 0.12.58

### Patch Changes

- [#11146](https://github.com/scalar/scalar/pull/11146): Update compatible npm dependencies for AI chat, encoding, analytics, date handling, HTTP serving, and application query caching.
- [#11145](https://github.com/scalar/scalar/pull/11145): Prevent CSP eval violation reports when loading OAuth authentication and AI Chat by configuring Zod before schemas are constructed.

  This disables JIT compilation for the shared Zod instance, so applications using that same instance may also see slower object parsing.

## 0.12.57

No changes in this release.

## 0.12.56

### Patch Changes

- [#11103](https://github.com/scalar/scalar/pull/11103): Support `x-scalar-token-prefix` on header API keys. Generated code examples and outgoing requests add the configured prefix while stored credentials remain unchanged.
- [#10854](https://github.com/scalar/scalar/pull/10854): Send the selected API source and version as structured chat request metadata, keeping user messages unchanged.

## 0.12.55

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.

## 0.12.54

### Patch Changes

- [#10816](https://github.com/scalar/scalar/pull/10816): Keep plugin document classification consistent through replacement, hydration, and rebasing. Exclude plugin documents from Ask AI and reject unsupported request, authentication, and mock-server processing even when plugin data contains OpenAPI or AsyncAPI fields.
- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.12.53

### Patch Changes

- [#11011](https://github.com/scalar/scalar/pull/11011): Make Vite configuration imports compatible with the native config loader.
- [#11035](https://github.com/scalar/scalar/pull/11035): Update the AI SDK dependencies to remove their transitive Undici dependency.

## 0.12.52

No changes in this release.

## 0.12.51

### Patch Changes

- [#10879](https://github.com/scalar/scalar/pull/10879): Omit response URLs and redact saved credentials from response headers and bodies before sending request tool output to the chat model.
- [#10876](https://github.com/scalar/scalar/pull/10876): Require approval before executing any AI-generated API request, including GET requests that can send stored credentials or data.
- [#10878](https://github.com/scalar/scalar/pull/10878): Validate AI request paths and require a usable selected server before attaching stored credentials or sending a request.

## 0.12.50

### Patch Changes

- [#10862](https://github.com/scalar/scalar/pull/10862): Show post-response scripts, the agent and request history the response headers the API sent, instead of the values the Scalar proxy sets to protect its origin.
- [#10869](https://github.com/scalar/scalar/pull/10869): Revert selected API description uploads in full mode until the backend supports them with agent-key authorization. Full mode uses the agent key's registered documents again.

## 0.12.49

## 0.12.48

## 0.12.47

## 0.12.46

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.

## 0.12.45

### Patch Changes

- [#10685](https://github.com/scalar/scalar/pull/10685): Support OpenAPI and AsyncAPI context and search results in Ask AI, preserve the selected API description when switching sources, and keep HTTP execution separate from unsupported messaging actions.

## 0.12.44

### Patch Changes

- [#10594](https://github.com/scalar/scalar/pull/10594): Update AI SDK dependencies to address GHSA-866g-f22w-33x8 in response body handling.
- [#10614](https://github.com/scalar/scalar/pull/10614): Clean up lint warnings while preserving runtime behavior, and document intentional schema and type syntax.

## 0.12.43

### Patch Changes

- [#10559](https://github.com/scalar/scalar/pull/10559): Clean up Biome warnings in package code and tests. Handle rejected debounced callbacks and await streaming writes.
- [#10506](https://github.com/scalar/scalar/pull/10506): Organize imports consistently with the checks enforced in CI.

## 0.12.42

## 0.12.41

## 0.12.40

## 0.12.39

## 0.12.38

## 0.12.37

## 0.12.36

## 0.12.35

### Patch Changes

- [#10284](https://github.com/scalar/scalar/pull/10284): Load the API client modal on its first open request instead of downloading it when the API reference or agent chat mounts. Preserve the requested operation, example, and request-body variant while loading. Show loading feedback and retry guidance if the request editor cannot be downloaded.
- [#10206](https://github.com/scalar/scalar/pull/10206): Add generic document identity hooks for bundling and an explicit root URI option for reference proxies. Honor OpenAPI 3.2 `$self` through an OpenAPI plugin in workspace-store, including external documents and partial bundles, and enable it in OpenAPI bundling callers.

  URI resolution now honors root-relative and protocol-relative URLs, query/fragment references, and trailing-slash directory bases for all bundler consumers. Absolute non-HTTP identifiers remain unchanged instead of becoming filesystem paths; loader support is unchanged. Relative HTTP references retain query strings and fragments and are emitted only when they round-trip to the original URL.

  Preserve authored reference spellings through serialized partial bundles and editable exports, while keeping older OpenAPI resolution and configured loader restrictions unchanged.

  Keep references matching authored root schema identifiers intact so schema labels and anchors retain their existing behavior.

## 0.12.34

## 0.12.33

## 0.12.32

## 0.12.31

## 0.12.30

## 0.12.29

## 0.12.28

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.12.27

### Patch Changes

- [#9872](https://github.com/scalar/scalar/pull/9872): Bump shared runtime dependencies: `js-base64` (`^3.7.8` -> `^3.9.2`) and `type-fest` (`^5.3.1` -> `^5.8.0`).

## 0.12.26

## 0.12.25

### Patch Changes

- [#9878](https://github.com/scalar/scalar/pull/9878): Do not send the chat message while an IME composition is in progress. Pressing Enter to confirm Japanese, Chinese, or Korean input used to send the message too early and drop part of the text (macOS Chrome and Safari). Enter now sends only once composition has finished.
- [#9870](https://github.com/scalar/scalar/pull/9870): Remove a stray debug console.log from the response body view.
- [#9869](https://github.com/scalar/scalar/pull/9869): Show NDJSON responses instead of "Binary file". Responses with `application/x-ndjson` or `application/ndjson` are now rendered as text, with each JSON record pretty-printed in the preview.

## 0.12.24

## 0.12.23

## 0.12.22

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.12.21

### Patch Changes

- [#9687](https://github.com/scalar/scalar/pull/9687): feat(themes): derive the border radius scale from `--scalar-radius`

  The radius tokens used to be independent, so setting `--scalar-radius: 0` still left rounded corners
  behind on anything using `--scalar-radius-lg`, `--scalar-radius-xl` or `rounded-full`. They now all
  derive from `--scalar-radius`, which means overriding that single variable rescales every corner in the
  interface, and `0` squares it off completely.

  Two new tokens fill out the scale, `--scalar-radius-2xl` (12px) and `--scalar-radius-3xl` (16px), along
  with `--scalar-radius-full` for pills and circles. The matching `rounded-2xl` and `rounded-3xl` Tailwind
  utilities now emit CSS; previously they were silently dropped.

  Every default value is unchanged, so nothing shifts unless you were relying on the old behaviour. If
  your theme sets `--scalar-radius` on its own and expects the larger radii to stay put, set those tokens
  explicitly. Override `--scalar-radius` on `:root`: a custom property substitutes `var()` at the element
  where it is declared, so setting the base further down the tree moves it without moving anything derived
  from it.

## 0.12.20

## 0.12.19

## 0.12.18

## 0.12.17

## 0.12.16

### Patch Changes

- [#9653](https://github.com/scalar/scalar/pull/9653): Remove the start panel heading tag to avoid adding an extra document heading to API reference pages.

## 0.12.15

## 0.12.14

## 0.12.13

## 0.12.12

## 0.12.11

## 0.12.10

## 0.12.9

## 0.12.8

## 0.12.7

### Patch Changes

- [#9445](https://github.com/scalar/scalar/pull/9445): Update neverpanic to 0.0.8, which drops the TypeScript peer dependency and removes the unmet peer warning on install

## 0.12.6

## 0.12.5

## 0.12.4

## 0.12.3

## 0.12.2

## 0.12.1

## 0.12.0

### Minor Changes

- [#9211](https://github.com/scalar/scalar/pull/9211): feat: make `WorkspaceDocument` an union of OpenApiDocument and AsyncApiDocument

### Patch Changes

- [#9211](https://github.com/scalar/scalar/pull/9211): chore: remove zod and use the custom validation library

## 0.11.0

### Minor Changes

- [#9018](https://github.com/scalar/scalar/pull/9018): feat: make `WorkspaceDocument` an union of OpenApiDocument and AsyncApiDocument

### Patch Changes

- [#8844](https://github.com/scalar/scalar/pull/8844): chore: remove zod and use the custom validation library

## 0.10.15

## 0.10.14

### Patch Changes

- [#9086](https://github.com/scalar/scalar/pull/9086): feat: code split tailwind CSS to reduce bundle size

## 0.10.13

## 0.10.12

## 0.10.11

## 0.10.10

### Patch Changes

- [#8999](https://github.com/scalar/scalar/pull/8999): Include platform token in doc fetch

## 0.10.9

### Patch Changes

- [#8989](https://github.com/scalar/scalar/pull/8989): fix: language around agent credits

## 0.10.8

## 0.10.7

## 0.10.6

## 0.10.5

## 0.10.4

### Patch Changes

- [#8827](https://github.com/scalar/scalar/pull/8827): chore: removed old client v1 code
- [#8735](https://github.com/scalar/scalar/pull/8735): fix: replace direct cjs mime and curl dependencies with local implementations
- [#8863](https://github.com/scalar/scalar/pull/8863): chore: updated imports to new api client version

## 0.10.3

## 0.10.2

### Patch Changes

- [#8762](https://github.com/scalar/scalar/pull/8762): fix: support new request factory api

## 0.10.1

## 0.10.0

### Minor Changes

- [#8524](https://github.com/scalar/scalar/pull/8524): feat: move request logic on the store and generate a request builder

## 0.9.17

## 0.9.16

## 0.9.15

## 0.9.14

### Patch Changes

- [#8574](https://github.com/scalar/scalar/pull/8574): feat: make external urls configurable

## 0.9.13

### Patch Changes

- [#8551](https://github.com/scalar/scalar/pull/8551): Bump neverpanic dependency
- [#8563](https://github.com/scalar/scalar/pull/8563): fix: type declarations don't use the full path for imports

## 0.9.12

### Patch Changes

- [#8529](https://github.com/scalar/scalar/pull/8529): rewrite declaration aliases in built type files

## 0.9.11

## 0.9.10

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.9.9

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.40.2**
  - [#8468](https://github.com/scalar/scalar/pull/8468): fix: ignore response examples when generating navigation

- **@scalar/api-client@2.38.1**
  - [#8468](https://github.com/scalar/scalar/pull/8468): fix: example extraction, environment navigation and general UI fixes
  - [#8451](https://github.com/scalar/scalar/pull/8451): fix(api-client): default-close auth when not required

- **@scalar/components@0.20.9**
  - [#8453](https://github.com/scalar/scalar/pull/8453): refactor: remove @ts-expect-error from ScalarTextArea

## 0.9.8

### Patch Changes

- [#8416](https://github.com/scalar/scalar/pull/8416): fix: direct css import breaks build in react, vitepress and others

#### Updated Dependencies

- **@scalar/api-client@2.38.0**
  - [#8444](https://github.com/scalar/scalar/pull/8444): feat: cache last response for an example
  - [#8424](https://github.com/scalar/scalar/pull/8424): fix(api-client): persist oauth credentials location
  - [#8428](https://github.com/scalar/scalar/pull/8428): fix: overflow issues for mac app version
  - [#8447](https://github.com/scalar/scalar/pull/8447): fix: propagate schema to request body form-data table

- **@scalar/workspace-store@0.40.1**
  - [#8424](https://github.com/scalar/scalar/pull/8424): feat: export XScalarCredentialsLocation
  - [#8445](https://github.com/scalar/scalar/pull/8445): fix: generate unique id for models

- **@scalar/components@0.20.8**

## 0.9.7

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.40.0**
  - [#8426](https://github.com/scalar/scalar/pull/8426): feat: interact with the original and intermediate documents

- **@scalar/api-client@2.37.0**
  - [#8426](https://github.com/scalar/scalar/pull/8426): feat: sync with source flow with conflict resolution

- **@scalar/components@0.20.7**

## 0.9.6

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.36.2**
  - [#8414](https://github.com/scalar/scalar/pull/8414): fix(api-client): pass example picker attributes to button component

- **@scalar/components@0.20.6**
  - [#8327](https://github.com/scalar/scalar/pull/8327): fix: markdown tables with specified width attributes in td/th break the layout

- **@scalar/helpers@0.4.1**
  - [#8420](https://github.com/scalar/scalar/pull/8420): fix TypeScript access to navigator.userAgentData in isMacOS without ts-expect-error

- **@scalar/json-magic@0.12.3**

- **@scalar/types@0.7.3**

- **@scalar/workspace-store@0.39.2**

## 0.9.5

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.39.1**
  - [#8393](https://github.com/scalar/scalar/pull/8393): fix: correctly update active tab on tab close event
  - [#8403](https://github.com/scalar/scalar/pull/8403): Persist auth url and token url in local storage

- **@scalar/api-client@2.36.1**
  - [#8403](https://github.com/scalar/scalar/pull/8403): Persist auth url and token url in local storage
  - [#8402](https://github.com/scalar/scalar/pull/8402): Fix raw binary request bodies so uploaded files are sent correctly and code samples show file references.
  - [#8398](https://github.com/scalar/scalar/pull/8398): fix code snippet HAR request URL generation to URL-encode substituted path parameter values, matching request sending behavior.
  - [#8386](https://github.com/scalar/scalar/pull/8386): feat: app drag region for macos
  - [#8408](https://github.com/scalar/scalar/pull/8408): Use the secret oauth urls before the default flow urls
  - [#8407](https://github.com/scalar/scalar/pull/8407): Fix conditional rendering for token URL

- **@scalar/components@0.20.5**

## 0.9.4

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.36.0**
  - [#8396](https://github.com/scalar/scalar/pull/8396): feat: preselect correct authentication for document and operation
  - [#8394](https://github.com/scalar/scalar/pull/8394): chore: rollback export document button

## 0.9.3

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.39.0**
  - [#8372](https://github.com/scalar/scalar/pull/8372): fix: avoid inlining $ref path parameters during path parameter sync
  - [#8349](https://github.com/scalar/scalar/pull/8349): feat: support operation example rename
  - [#8336](https://github.com/scalar/scalar/pull/8336): fix: sidebar title update and detect delete operaitons for proxy
  - [#8253](https://github.com/scalar/scalar/pull/8253): feat(api-reference): support propertyNames enum for additionalProperties

- **@scalar/api-client@2.35.0**
  - [#8349](https://github.com/scalar/scalar/pull/8349): feat: support operation example rename
  - [#8336](https://github.com/scalar/scalar/pull/8336): fix: layout with z-index and add support for mobile
  - [#8269](https://github.com/scalar/scalar/pull/8269): fix: prevent requests with empty path parameters
  - [#8262](https://github.com/scalar/scalar/pull/8262): fix: serialize array query params as repeated params
  - [#8253](https://github.com/scalar/scalar/pull/8253): feat(api-reference): support propertyNames enum for additionalProperties
  - [#8392](https://github.com/scalar/scalar/pull/8392): feat: support document download

- **@scalar/helpers@0.4.0**
  - [#8336](https://github.com/scalar/scalar/pull/8336): feat: support flushing any pending operations

- **@scalar/components@0.20.4**

- **@scalar/json-magic@0.12.2**

- **@scalar/types@0.7.2**

## 0.9.2

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.7.1**
  - [#8381](https://github.com/scalar/scalar/pull/8381): feat: add mcp config support

- **@scalar/api-client@2.34.1**

- **@scalar/workspace-store@0.38.1**

- **@scalar/components@0.20.3**

## 0.9.1

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.38.0**
  - [#8347](https://github.com/scalar/scalar/pull/8347): chore: export server workspace type
  - [#8365](https://github.com/scalar/scalar/pull/8365): feat: store oauth flow refresh tokens on the auth store

- **@scalar/api-client@2.34.0**
  - [#8365](https://github.com/scalar/scalar/pull/8365): feat: store oauth flow refresh tokens on the auth store
  - [#8356](https://github.com/scalar/scalar/pull/8356): fix: make fallback theme reactive

- **@scalar/json-magic@0.12.1**
  - [#8357](https://github.com/scalar/scalar/pull/8357): chore: improve performance and memory usage of bundler

- **@scalar/components@0.20.2**
  - [#8366](https://github.com/scalar/scalar/pull/8366): fix(components): clean up search components and add snapshots

## 0.9.0

### Minor Changes

- [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

### Patch Changes

- [#8345](https://github.com/scalar/scalar/pull/8345): feat: remove tmp document on fail

#### Updated Dependencies

- **@scalar/workspace-store@0.37.0**
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

- **@scalar/api-client@2.33.0**
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

- **@scalar/components@0.20.1**

## 0.8.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.36.0**
  - [#8340](https://github.com/scalar/scalar/pull/8340): feat: support navigation options on server store
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)
  - [#8340](https://github.com/scalar/scalar/pull/8340): chore: disable perf logs by default

- **@scalar/openapi-types@0.6.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/api-client@2.32.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/components@0.20.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/json-magic@0.12.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/use-toasts@0.10.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/helpers@0.3.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/themes@0.15.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/icons@0.6.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/types@0.7.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.7.3

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-types@0.5.4**
  - [#8275](https://github.com/scalar/scalar/pull/8275): fix(openapi-types): make the `$ref` property in the `ReferenceObject` type required

- **@scalar/components@0.19.15**
  - [#8319](https://github.com/scalar/scalar/pull/8319): fix(components): fix adjust sidebar section line height

- **@scalar/json-magic@0.11.7**
  - [#8314](https://github.com/scalar/scalar/pull/8314): chore: limit concurrent operations while migrating workspaces

- **@scalar/helpers@0.2.18**
  - [#8314](https://github.com/scalar/scalar/pull/8314): chore: limit concurrent operations while migrating workspaces

- **@scalar/api-client@2.31.3**
  - [#8313](https://github.com/scalar/scalar/pull/8313): fix: correctly cache schema examples
  - [#8254](https://github.com/scalar/scalar/pull/8254): fix: resolve OAuth2 URLs against interpolated server URL

- **@scalar/workspace-store@0.35.3**

- **@scalar/types@0.6.10**

## 0.7.2

### Patch Changes

#### Updated Dependencies

- **@scalar/themes@0.14.3**
  - [#8315](https://github.com/scalar/scalar/pull/8315): feat(theme): standardize tailwind line height behavior

- **@scalar/api-client@2.31.2**

- **@scalar/components@0.19.14**

## 0.7.1

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.35.2**
  - [#8310](https://github.com/scalar/scalar/pull/8310): refactor: move helpers to the helpers package to share primitive helpers
  - [#8294](https://github.com/scalar/scalar/pull/8294): default createAnySecurityScheme to false and fix index clamp issue
  - [#8287](https://github.com/scalar/scalar/pull/8287): consider path-level parameters in syncPathParameters instead of creating bare synthetic ones

- **@scalar/api-client@2.31.1**
  - [#8310](https://github.com/scalar/scalar/pull/8310): refactor: move helpers to the helpers package to share primitive helpers
  - [#8294](https://github.com/scalar/scalar/pull/8294): default createAnySecurityScheme to false and fix index clamp issue

- **@scalar/helpers@0.2.17**
  - [#8310](https://github.com/scalar/scalar/pull/8310): refactor: move helpers to the helpers package to share primitive helpers

- **@scalar/json-magic@0.11.6**
  - [#8310](https://github.com/scalar/scalar/pull/8310): fix: properly parse json pointers

- **@scalar/components@0.19.13**

- **@scalar/types@0.6.9**

## 0.7.0

### Minor Changes

- [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.31.0**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

- **@scalar/components@0.19.12**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

- **@scalar/themes@0.14.2**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

- **@scalar/workspace-store@0.35.1**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

## 0.6.0

### Minor Changes

- [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

### Patch Changes

- [#8203](https://github.com/scalar/scalar/pull/8203): feat: tweak the copy

#### Updated Dependencies

- **@scalar/components@0.19.11**
  - [#8276](https://github.com/scalar/scalar/pull/8276): feat(components): standardize form inputs to have a height of 40px

- **@scalar/themes@0.14.1**
  - [#8276](https://github.com/scalar/scalar/pull/8276): feat(components): standardize form inputs to have a height of 40px

- **@scalar/api-client@2.30.0**
  - [#8255](https://github.com/scalar/scalar/pull/8255): fix: correctly handle circular references when deep resolving references
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

- **@scalar/workspace-store@0.35.0**
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

## 0.5.18

### Patch Changes

- [#8274](https://github.com/scalar/scalar/pull/8274): feat(agent): add config to hide search api

#### Updated Dependencies

- **@scalar/types@0.6.8**
  - [#8274](https://github.com/scalar/scalar/pull/8274): feat(agent): add config to hide search api

- **@scalar/api-client@2.29.4**

- **@scalar/workspace-store@0.34.4**

- **@scalar/components@0.19.10**

## 0.5.17

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.34.3**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: nest description headings in the sidebar
  - [#8248](https://github.com/scalar/scalar/pull/8248): chore: map themeId to slug and add default operation to drafts

- **@scalar/helpers@0.2.16**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script

- **@scalar/components@0.19.9**
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: slugs for headings with nested content
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: add optional chevron click handler for the sidebar

- **@scalar/api-client@2.29.3**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: selecting multiply security schemes doesn't render Markdown in descriptions
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: remove unnecessary property truncation in example generation

- **@scalar/json-magic@0.11.5**

- **@scalar/types@0.6.7**

## 0.5.16

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.34.2**
  - [#8219](https://github.com/scalar/scalar/pull/8219): chore: default to proxy for web layout

- **@scalar/api-client@2.29.2**
  - [#8219](https://github.com/scalar/scalar/pull/8219): chore: default to proxy for web layout
  - [#8220](https://github.com/scalar/scalar/pull/8220): chore: add guards for team workspaces

- **@scalar/components@0.19.8**

## 0.5.15

### Patch Changes

- [#8213](https://github.com/scalar/scalar/pull/8213): Fix position of agent chat input

## 0.5.14

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.29.1**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/helpers@0.2.15**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/json-magic@0.11.4**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/types@0.6.6**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/workspace-store@0.34.1**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/components@0.19.7**

## 0.5.13

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.34.0**
  - [#8198](https://github.com/scalar/scalar/pull/8198): feat: handle workspace rename
  - [#8208](https://github.com/scalar/scalar/pull/8208): fix: unpack proxy before assigning
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/api-client@2.29.0**
  - [#8198](https://github.com/scalar/scalar/pull/8198): feat: handle workspace rename
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/helpers@0.2.14**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/json-magic@0.11.3**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/types@0.6.5**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/components@0.19.6**

## 0.5.12

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.33.0**
  - [#8162](https://github.com/scalar/scalar/pull/8162): feat: allow editing tags
  - [#8151](https://github.com/scalar/scalar/pull/8151): fix: resolve external references on windows
  - [#8191](https://github.com/scalar/scalar/pull/8191): chore: rename create document command
  - [#8199](https://github.com/scalar/scalar/pull/8199): feat: create draft example
  - [#7826](https://github.com/scalar/scalar/pull/7826): feat: added migrator for v1 local storage to v2 indexdb
  - [#8160](https://github.com/scalar/scalar/pull/8160): fix: update sidebar entry when the operation summary changes
  - [#8133](https://github.com/scalar/scalar/pull/8133): fix: allow editing content-type query parameters in the API client

- **@scalar/api-client@2.28.0**
  - [#8162](https://github.com/scalar/scalar/pull/8162): feat: allow editing tags
  - [#8167](https://github.com/scalar/scalar/pull/8167): Accept header now defaults to the response content types defined in the OpenAPI spec instead of always using _/_
  - [#8197](https://github.com/scalar/scalar/pull/8197): fix: include path in redirect uri
  - [#8132](https://github.com/scalar/scalar/pull/8132): chore: unify the app and web layout
  - [#8191](https://github.com/scalar/scalar/pull/8191): chore: rename create document command
  - [#8199](https://github.com/scalar/scalar/pull/8199): feat: create draft example
  - [#7826](https://github.com/scalar/scalar/pull/7826): feat: added migrator for v1 local storage to v2 indexdb
  - [#8194](https://github.com/scalar/scalar/pull/8194): fix: correctly display the env pill on light mode
  - [#8204](https://github.com/scalar/scalar/pull/8204): fix: remove DocumentRedirect component
  - [#8160](https://github.com/scalar/scalar/pull/8160): fix: update sidebar entry when the operation summary changes
  - [#8174](https://github.com/scalar/scalar/pull/8174): feat: add `createAnySecurityScheme` config option to control generic auth scheme creation

- **@scalar/json-magic@0.11.2**
  - [#8151](https://github.com/scalar/scalar/pull/8151): fix: resolve external references on windows

- **@scalar/helpers@0.2.13**
  - [#7826](https://github.com/scalar/scalar/pull/7826): feat: added migrator for v1 local storage to v2 indexdb

- **@scalar/types@0.6.4**
  - [#8174](https://github.com/scalar/scalar/pull/8174): feat: add `createAnySecurityScheme` config option to control generic auth scheme creation

- **@scalar/components@0.19.5**

## 0.5.11

### Patch Changes

- [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

#### Updated Dependencies

- **@scalar/workspace-store@0.32.1**
  - [#8159](https://github.com/scalar/scalar/pull/8159): fix: do not mutate document after ingress
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/api-client@2.27.1**
  - [#8159](https://github.com/scalar/scalar/pull/8159): fix: do not mutate document after ingress
  - [#8158](https://github.com/scalar/scalar/pull/8158): fix: disable all listeners when modal is closed
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/components@0.19.4**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/helpers@0.2.12**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/json-magic@0.11.1**

- **@scalar/types@0.6.3**

## 0.5.10

### Patch Changes

- [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering
- [#8148](https://github.com/scalar/scalar/pull/8148): fix: document loading states

#### Updated Dependencies

- **@scalar/workspace-store@0.32.0**
  - [#8135](https://github.com/scalar/scalar/pull/8135): feat: added support for OpenID Connect Discovery
  - [#8152](https://github.com/scalar/scalar/pull/8152): feat: support custom themes

- **@scalar/api-client@2.27.0**
  - [#8135](https://github.com/scalar/scalar/pull/8135): feat: added support for OpenID Connect Discovery
  - [#8149](https://github.com/scalar/scalar/pull/8149): fix: prefill parameter inputs from parameter-level examples
  - [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering
  - [#8138](https://github.com/scalar/scalar/pull/8138): chore: some minor style and ui updates
  - [#8152](https://github.com/scalar/scalar/pull/8152): feat: support custom themes
  - [#8157](https://github.com/scalar/scalar/pull/8157): fix: navigate to workspace settings from the menu
  - [#8154](https://github.com/scalar/scalar/pull/8154): fix: scrolling issues in client modal
  - [#8156](https://github.com/scalar/scalar/pull/8156): fix: only trigger send request when client is open

- **@scalar/components@0.19.3**
  - [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering

## 0.5.9

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.31.2**
  - [#8120](https://github.com/scalar/scalar/pull/8120): refactor: make navigation router-agnostic
  - [#8121](https://github.com/scalar/scalar/pull/8121): feat: added post response scripts/testing to api client v2

- **@scalar/api-client@2.26.2**
  - [#8120](https://github.com/scalar/scalar/pull/8120): refactor: make navigation router-agnostic
  - [#8075](https://github.com/scalar/scalar/pull/8075): Use Vue Transition for modal animation for better cross browser support.
  - [#8121](https://github.com/scalar/scalar/pull/8121): feat: added post response scripts/testing to api client v2
  - [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right

- **@scalar/components@0.19.2**
  - [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right

- **@scalar/icons@0.5.3**
  - [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right

## 0.5.8

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.31.1**
  - [#8114](https://github.com/scalar/scalar/pull/8114): feat(workspace-store): sync path variables on ingress
  - [#8094](https://github.com/scalar/scalar/pull/8094): feat: open client to the correct example name

- **@scalar/api-client@2.26.1**
  - [#8072](https://github.com/scalar/scalar/pull/8072): fix: add `ModalClientContainer` to unify logic and styles across `Modal` and `ApiClientModal`.
  - [#8094](https://github.com/scalar/scalar/pull/8094): feat: open client to the correct example name

- **@scalar/components@0.19.1**

## 0.5.7

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.26.0**
  - [#8069](https://github.com/scalar/scalar/pull/8069): Added full width and height classes to the DataTableCheckbox input so it renders correctly on Safari.
  - [#8108](https://github.com/scalar/scalar/pull/8108): feat: unify the api client desktop and web layout
  - [#8095](https://github.com/scalar/scalar/pull/8095): feat: support loading files into the store
  - [#8079](https://github.com/scalar/scalar/pull/8079): fix(api-client): handle object values for form-urlencoded body
  - [#8081](https://github.com/scalar/scalar/pull/8081): feat(components): improve ScalarCodeBlock copy UI
  - [#8086](https://github.com/scalar/scalar/pull/8086): fix(api-reference): inconsistent styles throughout api-reference
  - [#8048](https://github.com/scalar/scalar/pull/8048): chore: improve save modal
  - [#8110](https://github.com/scalar/scalar/pull/8110): feat: support file plugin on the import document palette
  - [#8111](https://github.com/scalar/scalar/pull/8111): fix: move useColorMode hook to the app component

- **@scalar/workspace-store@0.31.0**
  - [#8095](https://github.com/scalar/scalar/pull/8095): feat: support loading files into the store
  - [#8096](https://github.com/scalar/scalar/pull/8096): feat: store relative urls/paths against base under the url mappings

- **@scalar/json-magic@0.11.0**
  - [#8095](https://github.com/scalar/scalar/pull/8095): feat: support loading files into the store
  - [#8096](https://github.com/scalar/scalar/pull/8096): feat: store relative urls/paths against base under the url mappings

- **@scalar/components@0.19.0**
  - [#8081](https://github.com/scalar/scalar/pull/8081): feat(components): improve ScalarCodeBlock copy UI
  - [#8065](https://github.com/scalar/scalar/pull/8065): feat(components): add editor to ScalarMenu and optionally remove docs

## 0.5.6

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.30.0**
  - [#8077](https://github.com/scalar/scalar/pull/8077): feat: support team workspaces

- **@scalar/api-client@2.25.0**
  - [#8077](https://github.com/scalar/scalar/pull/8077): feat: support team workspaces

- **@scalar/components@0.18.0**
  - [#8077](https://github.com/scalar/scalar/pull/8077): feat: support team workspaces

## 0.5.5

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.24.0**
  - [#7989](https://github.com/scalar/scalar/pull/7989): fix: prevent API client modal from disappearing on reopen in Safari
  - [#8049](https://github.com/scalar/scalar/pull/8049): fix: gracefully handle import errors when importing from command palette
  - [#8061](https://github.com/scalar/scalar/pull/8061): fix: correctly display watch mode toggle state
  - [#8062](https://github.com/scalar/scalar/pull/8062): fix: correctly handle redirect after the document deletion
  - [#8070](https://github.com/scalar/scalar/pull/8070): chore: remove the import modal and change the workspace picker to support groups
  - [#8045](https://github.com/scalar/scalar/pull/8045): feat: manage active environments

- **@scalar/json-magic@0.10.0**
  - [#8052](https://github.com/scalar/scalar/pull/8052): feat: allow custom LoaderPlugin plugins in dereference

- **@scalar/workspace-store@0.29.0**
  - [#8061](https://github.com/scalar/scalar/pull/8061): fix: do not throw when try to update a non existent document metadata
  - [#8045](https://github.com/scalar/scalar/pull/8045): feat: manage active environments

- **@scalar/components@0.17.6**
  - [#8070](https://github.com/scalar/scalar/pull/8070): chore: remove the import modal and change the workspace picker to support groups

## 0.5.4

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.28.4**
  - [#8047](https://github.com/scalar/scalar/pull/8047): fix: unpack proxy when update an environment

- **@scalar/api-client@2.23.4**
  - [#8058](https://github.com/scalar/scalar/pull/8058): fix: correctly drop changes when modal closes
  - [#8059](https://github.com/scalar/scalar/pull/8059): fix: harden auth secret extraction plus tests

- **@scalar/components@0.17.5**

## 0.5.3

### Patch Changes

- [#8043](https://github.com/scalar/scalar/pull/8043): fix: :deep selector for bun build

#### Updated Dependencies

- **@scalar/workspace-store@0.28.3**
  - [#8035](https://github.com/scalar/scalar/pull/8035): fix: correctly resolve and validate refs
  - [#8034](https://github.com/scalar/scalar/pull/8034): fix: allow setting servers which dont exist in the document (from the config)

- **@scalar/api-client@2.23.3**
  - [#8035](https://github.com/scalar/scalar/pull/8035): fix: correctly resolve and validate refs
  - [#8033](https://github.com/scalar/scalar/pull/8033): fix: add failsafe to incorrect array parameter style
  - [#8043](https://github.com/scalar/scalar/pull/8043): fix: :deep selector for bun build

- **@scalar/components@0.17.4**

## 0.5.2

### Patch Changes

- [#8027](https://github.com/scalar/scalar/pull/8027): feat(agent): add client side request tool

#### Updated Dependencies

- **@scalar/api-client@2.23.2**
  - [#8027](https://github.com/scalar/scalar/pull/8027): feat(agent): add client side request tool

## 0.5.1

### Patch Changes

- [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store
- [#8028](https://github.com/scalar/scalar/pull/8028): feat(agent-chat): registry upload flow

#### Updated Dependencies

- **@scalar/workspace-store@0.28.2**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

- **@scalar/api-client@2.23.1**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store
  - [#7992](https://github.com/scalar/scalar/pull/7992): feat: hide code snippets without clients

- **@scalar/helpers@0.2.11**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

- **@scalar/components@0.17.3**

- **@scalar/json-magic@0.9.6**

- **@scalar/types@0.6.2**

## 0.4.8

### Patch Changes

- [#8020](https://github.com/scalar/scalar/pull/8020): chore(agent): tweak info message copy

## 0.4.7

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.23.0**
  - [#8005](https://github.com/scalar/scalar/pull/8005): feat: import modal for client v2

## 0.4.6

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.22.3**
  - [#8004](https://github.com/scalar/scalar/pull/8004): fix: do not add a content type of none
  - [#7934](https://github.com/scalar/scalar/pull/7934): fix: z-index issues in addressBar

- **@scalar/components@0.17.2**
  - [#7934](https://github.com/scalar/scalar/pull/7934): fix: z-index issues in addressBar

- **@scalar/workspace-store@0.28.1**
  - [#7823](https://github.com/scalar/scalar/pull/7823): chore: update workspace schema index to support teamUid queries and local

## 0.4.5

### Patch Changes

- [#7976](https://github.com/scalar/scalar/pull/7976): Clean-up chat form logic
- [#8002](https://github.com/scalar/scalar/pull/8002): feat(agent): add inline agent chat
- [#7995](https://github.com/scalar/scalar/pull/7995): feat: enable/disable agent scalar

#### Updated Dependencies

- **@scalar/types@0.6.1**
  - [#8000](https://github.com/scalar/scalar/pull/8000): fix(agent): change enabled flag to disabled
  - [#7995](https://github.com/scalar/scalar/pull/7995): feat: enable/disable agent scalar

- **@scalar/api-client@2.22.2**
  - [#7998](https://github.com/scalar/scalar/pull/7998): Made the inputs to useCommandPalette state reactive
  - [#7988](https://github.com/scalar/scalar/pull/7988): feat: restore old client search
  - [#8002](https://github.com/scalar/scalar/pull/8002): feat(agent): add inline agent chat
  - [#7784](https://github.com/scalar/scalar/pull/7784): fix: resolve oauth2 relative URLs against relative server URLs
  - [#7971](https://github.com/scalar/scalar/pull/7971): fix: improve sidebar click behavior

- **@scalar/workspace-store@0.28.0**
  - [#7970](https://github.com/scalar/scalar/pull/7970): feat: update sidebar when docuemnt title changes
  - [#7988](https://github.com/scalar/scalar/pull/7988): feat: restore old client search
  - [#7963](https://github.com/scalar/scalar/pull/7963): feat: unify is-object helpers

- **@scalar/json-magic@0.9.5**
  - [#7963](https://github.com/scalar/scalar/pull/7963): feat: unify is-object helpers

- **@scalar/helpers@0.2.10**
  - [#7963](https://github.com/scalar/scalar/pull/7963): feat: unify is-object helpers

- **@scalar/components@0.17.1**

## 0.4.3

### Patch Changes

- [#7974](https://github.com/scalar/scalar/pull/7974): fix(agent): change agent share to source

## 0.4.2

### Patch Changes

- [#7962](https://github.com/scalar/scalar/pull/7962): fix(agent): add flag for agent share flow

## 0.4.1

### Patch Changes

- [#7960](https://github.com/scalar/scalar/pull/7960): fix: update agent pricing per message
- [#7966](https://github.com/scalar/scalar/pull/7966): feat(agent): add remaining message information
- [#7961](https://github.com/scalar/scalar/pull/7961): fix(agent): make agent ui responsive
- [#7967](https://github.com/scalar/scalar/pull/7967): fix(agent): remove ui jump on uploading document

#### Updated Dependencies

- **@scalar/api-client@2.22.1**
  - [#7965](https://github.com/scalar/scalar/pull/7965): Adds exports for creating external actions

## 0.4.0

### Minor Changes

- [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.22.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost
  - [#7929](https://github.com/scalar/scalar/pull/7929): fix: revert changes to the document when closing the modal
  - [#7932](https://github.com/scalar/scalar/pull/7932): feat: use getExample in the references responses

- **@scalar/components@0.17.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost

- **@scalar/themes@0.14.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost

- **@scalar/types@0.6.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost

- **@scalar/workspace-store@0.27.2**
