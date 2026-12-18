# @scalar/mock-server

## 0.22.3

No changes in this release.

## 0.22.2

No changes in this release.

## 0.22.1

No changes in this release.

## 0.22.0

### Minor Changes

- [#11467](https://github.com/scalar/scalar/pull/11467): `createMockServer()` now returns a Hono 5 application. If you mount it into another Hono application, upgrade the host application to Hono 5 as well.

  Mock Server continues to require Node.js 22.19.0 or later.

## 0.21.14

No changes in this release.

## 0.21.13

No changes in this release.

## 0.21.12

No changes in this release.

## 0.21.11

No changes in this release.

## 0.21.10

No changes in this release.

## 0.21.9

### Patch Changes

- [#11215](https://github.com/scalar/scalar/pull/11215): Respect string length bounds when generating plain text and formatted string examples, including API reference examples and mock server responses. Preserve path parameter placeholders in code samples.

## 0.21.8

### Patch Changes

- [#11195](https://github.com/scalar/scalar/pull/11195): Update compatible dependencies for AI chat, focus management, code and Markdown rendering, HTTP requests, mock servers, and application data fetching.
- [#11192](https://github.com/scalar/scalar/pull/11192): Validate JSON and plain-text request parameters declared with `content`. Malformed JSON is rejected, and JSON values keep their original types during validation, so `?filter={"price":"5"}` is rejected when `price` is an integer.
- [#11178](https://github.com/scalar/scalar/pull/11178): Read an empty `matrix` path array (`;ids`) as an empty array during request validation instead of a one-element `['ids']` array.
- [#11207](https://github.com/scalar/scalar/pull/11207): Validate and parse request bodies sent with structured `+json` media types such as `application/vnd.api+json` and `application/merge-patch+json`, so they are checked against the schema and reach `x-handler` as `req.body`.
- [#11177](https://github.com/scalar/scalar/pull/11177): Strip the `label` and `matrix` prefixes from primitive path parameters before request validation, so `/users/.5` and `/users/;id=5` are accepted for an integer `id`.

  Preserve percent-encoded delimiters in matrix parameter names and primitive values so validation checks the complete string.
- [#11224](https://github.com/scalar/scalar/pull/11224): Send authored response header examples (`example`, `examples`, or a `content` media type) instead of values generated from the header schema.

  Emit each cookie in its own field and escape Unicode in JSON and XML header examples. Use the referenced schema’s component name as the default XML root element.

  Share HTTP quoted-string escaping and support character references for line breaks and Unicode in XML header data.
- [#11204](https://github.com/scalar/scalar/pull/11204): Serve OpenAPI operations under the base path of their servers, so `GET /v1/pets` answers when the document declares `servers: [{ url: 'https://api.example.com/v1' }]`. OpenAPI 2.0 `basePath`, relative server URLs, and every enum value of a server variable in the path are served too, and operation and path item servers take precedence over the servers of the document. Operations keep answering at their bare path keys.

  Descriptions that exceed the server URL expansion or generated route budget continue serving their bare operation routes.

## 0.21.7

### Patch Changes

- [#11146](https://github.com/scalar/scalar/pull/11146): Update compatible npm dependencies for AI chat, encoding, analytics, date handling, HTTP serving, and application query caching.

## 0.21.6

### Patch Changes

- [#11105](https://github.com/scalar/scalar/pull/11105): Finish migrating legacy `nullable` schema keywords when upgrading OpenAPI 3.0 descriptions, so downstream request validators can compile the upgraded schemas and enforce the rest of the request contract.

## 0.21.5

### Patch Changes

- [#11029](https://github.com/scalar/scalar/pull/11029): fix: respect contains match counts in simple array examples

  Generate matching and nonmatching primitive items for direct contains constraints, counting tuple prefixes and respecting item schemas, length bounds, uniqueness, and the declared dialect. Authored examples remain authoritative. Candidate generation is bounded and may return a partial example for contradictory constraints.

  Complex references and compositions, nested object or array candidate synthesis, and XML branch reconstruction retain existing best-effort behavior and are deferred to a follow-up.
- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.
- [#11108](https://github.com/scalar/scalar/pull/11108): Keep validating requests when a schema `pattern` is only valid without the unicode flag.
  A pattern such as `^\d{5}(\-\d{4})?$` that uses an escape like `\-`, `\_` or `\ ` now compiles as a plain ECMA-262 regular expression, so the body or the parameters of that operation are no longer left unchecked, and a pattern that parses with the unicode flag keeps it.
- [#11029](https://github.com/scalar/scalar/pull/11029): Preserve authored array item examples when contains constraints cannot be satisfied, and pass only dialect context to streaming example generation.

## 0.21.4

### Patch Changes

- [#10816](https://github.com/scalar/scalar/pull/10816): Keep plugin document classification consistent through replacement, hydration, and rebasing. Exclude plugin documents from Ask AI and reject unsupported request, authentication, and mock-server processing even when plugin data contains OpenAPI or AsyncAPI fields.
- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.21.3

No changes in this release.

## 0.21.2

### Patch Changes

- [#10937](https://github.com/scalar/scalar/pull/10937): fix: generate valid base64 examples for `format: byte` and `contentEncoding: base64`/`base64url` strings

## 0.21.1

### Patch Changes

- [#10951](https://github.com/scalar/scalar/pull/10951): Use shortest round-trip decimal values consistently for multipleOf checks, including large JSON integers and positive exponents. Fast-path safe integers and share keyword registration across validators.
- [#10951](https://github.com/scalar/scalar/pull/10951): Validate decimal `multipleOf` constraints with exact decimal arithmetic, accepting values such as `19.99` and `1000000.19` for `multipleOf: 0.01` while rejecting nonmultiples without a floating-point tolerance.
- [#10813](https://github.com/scalar/scalar/pull/10813): fix: keep the required properties of an object that the example depth cap truncates, so a deeply nested mock response no longer serves `{}` where its schema requires keys, including keys required through `allOf` members or the selected `oneOf`/`anyOf` variant

  Preserve explicit values equal to the depth marker and exclude requirements from unselected union branches.

  Keep required primitive compositions on the normal traversal and collect discriminator requirements from the branch rendered after depth truncation.

  Reuse evaluated discriminator values for required-property collection and keep inferred tuple arrays empty past the depth cap.

  Preserve shared requirements and required primitive values through dynamic references, including requirements declared in dynamically referenced composition members.

  Collect requirements separately when composition branches reuse a shared template under different dynamic bindings.

  Exclude requirements from composition members omitted by the request or response mode.

- [#10950](https://github.com/scalar/scalar/pull/10950): Ignore declared Content-Length, Content-Encoding, and Content-Type response headers so generated bodies remain readable and empty responses do not inherit a declared content type.

  Ignore other transport-managed headers, including Transfer-Encoding and Trailer. Skip and warn about malformed declared header names and values instead of failing the response.

- [#10938](https://github.com/scalar/scalar/pull/10938): fix: merge array items whose `allOf` describes an object without `type: object` on the first member into one example instead of one partial object per member
- [#10940](https://github.com/scalar/scalar/pull/10940): Route path segments that mix parameters with literal text, such as `{id}.json`, `{id}:cancel` and `v{version}`, only to requests that carry the literal text, and pass their parameters to request validation, `x-handler` and `x-variable`.
- [#10930](https://github.com/scalar/scalar/pull/10930): Accept request bodies that leave out required `readOnly` properties during request validation.
- [#10875](https://github.com/scalar/scalar/pull/10875): Keep mock store collections and item IDs isolated from inherited host properties, and validate keys passed through the script sandbox.

## 0.21.0

### Minor Changes

- [#10809](https://github.com/scalar/scalar/pull/10809): feat: add an `onResponse` hook to observe or replace the response for each request

### Patch Changes

- [#10808](https://github.com/scalar/scalar/pull/10808): fix: match concrete paths before templated ones, so `/pets/mine` is answered by its own operation even when the document declares `/pets/{petId}` first
- [#10810](https://github.com/scalar/scalar/pull/10810): fix: leave an object document passed to `createMockServer` unchanged instead of bundling it in place
- [#10812](https://github.com/scalar/scalar/pull/10812): fix(mock-server): include deprecated schemas in XML responses, so a response whose schema is deprecated no longer comes back with an empty XML body

## 0.20.3

## 0.20.2

## 0.20.1

## 0.20.0

### Minor Changes

- [#10696](https://github.com/scalar/scalar/pull/10696): Upgrade Undici to 8.12.3. JSON Magic, Mock Server, Workspace Store, OpenAPI to Markdown, and Scalar App now require Node.js 22.19.0 or later; Node.js 22.0 through 22.18 are no longer supported. Undici 8 enables HTTP/2 by default.

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.

## 0.19.0

### Minor Changes

- [#10683](https://github.com/scalar/scalar/pull/10683): Unify OpenAPI and AsyncAPI mocking in createMockServer, detecting the document format after loading it. The factory returns a Hono app for either format. WebSocket channels now require a runtime-specific upgradeWebSocket adapter; Node hosts create their own WebSocketServer. This replaces the exported createAsyncApiMockServer factory and its result/options types.

  Serve sample Galaxy events on connection in the existing Cloudflare Pages deployment.

  Expand AsyncAPI server pathname enums and serve deployment-specific AsyncAPI JSON and YAML documents automatically.

## 0.18.0

### Minor Changes

- [#10571](https://github.com/scalar/scalar/pull/10571): Enforce AsyncAPI WebSocket/SSE security per server and operation, accept case-insensitive HTTP authentication schemes, add Digest credential-shape checks and verified mutual TLS, and report unsupported broker schemes.
- [#10572](https://github.com/scalar/scalar/pull/10572): Add a development OpenID Connect code-flow provider with signed ID tokens, JWKS, PKCE, token expiry and refresh rotation, and scoped UserInfo.

### Patch Changes

- [#10605](https://github.com/scalar/scalar/pull/10605): Reject non-HTTP OAuth callback URLs and escape callback links in the mock authorization page.
- [#10614](https://github.com/scalar/scalar/pull/10614): Clean up lint warnings while preserving runtime behavior, and document intentional schema and type syntax.
- [#10560](https://github.com/scalar/scalar/pull/10560): Register OAuth authorization, token, and refresh endpoints for AsyncAPI mock servers and point the Galaxy AsyncAPI example at its existing token endpoint for refresh requests.

  Support OpenID Connect discovery and token routes in AsyncAPI mocks, return discovery endpoints on the mock origin, and accept form-encoded token exchanges and refresh requests.

## 0.17.6

### Patch Changes

- [#10559](https://github.com/scalar/scalar/pull/10559): Clean up Biome warnings in package code and tests. Handle rejected debounced callbacks and await streaming writes.

## 0.17.5

## 0.17.4

## 0.17.3

## 0.17.2

## 0.17.1

## 0.17.0

### Minor Changes

- [#10192](https://github.com/scalar/scalar/pull/10192): Mock-server XML response bytes now use the shared schema-aware serializer instead of `json2xml`, including attributes, namespaces, and root naming. Existing XML response snapshots may need updating. Supplied serialized XML remains unchanged.

  Generate XML examples from schema metadata, preserving attributes, namespaces, array wrappers, repeated elements, and OpenAPI 3.2 text and CDATA nodes. Use the same XML serialization for request bodies, code snippets, response examples, mock responses, and Markdown documentation. Preserve serialized media examples and escape schema string examples as element text.

  Explain XML generation failures in response example panels, including the serialized-example escape hatch for large payloads. Expose XML generation failures in mock response headers with `X-Scalar-XML-Error`, containing the first error diagnostic code. Report diagnostics to other consumers through a callback or the developer console, and format element-only descendants within mixed content without changing text values.

### Patch Changes

- [#10343](https://github.com/scalar/scalar/pull/10343): Restrict AsyncAPI external references to the source directory and public network addresses, and preserve the source location for preloaded documents.

  URL inputs to `createAsyncApiMockServer` also reject private network addresses, including localhost. Load local files or pass preloaded document content for local development. Docker documents supplied through `OPENAPI_DOCUMENT` resolve relative references from their temporary `/tmp/openapi.json` or `/tmp/openapi.yaml` file, confined to `/tmp`. Both OpenAPI and AsyncAPI Docker documents preserve the selected source origin.

- [#10192](https://github.com/scalar/scalar/pull/10192): Apply edited XML bodies instead of their original serialized or data examples, render schema-free XML examples in Markdown, and share reference decoding and response provenance selection.

## 0.16.0

### Minor Changes

- [#10189](https://github.com/scalar/scalar/pull/10189): Support OpenAPI 3.2 `in: querystring` parameters in request validation and custom handlers. Decode JSON, text, and form content from the entire query string, including inherited parameters and form property encoding.

  Treat only null or undefined as absent validator schemas, preserving boolean `false` whole-query schemas that reject every value. Empty object schemas were already compiled and continue to accept unconstrained values.

- [#10186](https://github.com/scalar/scalar/pull/10186): Support additionalOperations with case-sensitive custom HTTP methods, existing operation middleware, and CORS preflight responses.

  Preserve QUERY in the default CORS method list when adding methods declared by the API description.

## 0.15.0

### Minor Changes

- [#10290](https://github.com/scalar/scalar/pull/10290): Update Hono and its Node.js server, WebSocket, and OpenAPI integration dependencies.

  Replace the deprecated `@hono/node-ws` adapter with Node server v2 WebSocket support. `createAsyncApiMockServer()` now returns `websocket` instead of `injectWebSocket`. Start the server with `serve({ fetch: app.fetch, websocket })` instead of calling `injectWebSocket(server)`.

  AsyncAPI callers must upgrade to `@hono/node-server` v2. Node server v1 ignores the `websocket` option, so WebSocket channels will silently stop accepting connections if the server dependency is not upgraded.

- [#10286](https://github.com/scalar/scalar/pull/10286): Fix JSON and YAML exports for file and URL inputs. Add an origin option to resolve relative references in already loaded documents without fetching the root document again.
- [#10288](https://github.com/scalar/scalar/pull/10288): Upgrade documents to OpenAPI 3.2 when preparing mock responses, and use OpenAPI 3.2 for the empty-document default.
- [#10176](https://github.com/scalar/scalar/pull/10176): Generate finite SSE, JSON Lines, NDJSON, and JSON Sequence mock responses from OpenAPI 3.2 itemSchema definitions, including custom handler responses.

  Honor named examples in custom stream handlers and keep media-type recognition consistent with stream serialization.

  Use the same stream serializer as documentation examples. SSE objects without valid fields are omitted with a console warning per serialization call; other records still stream normally. The mock serializes each item separately to retain individual chunk writes.

- [#10191](https://github.com/scalar/scalar/pull/10191): Support OpenAPI 3.2 OAuth device authorization with verification codes, cancellable token polling, stored credentials, and OAuth metadata discovery. Add mock device authorization and approval endpoints with pending, denial, expiry, and polling backoff responses.

  Use consistent form-encoded Basic credentials and environment substitution across OAuth token and refresh flows. Allow HTTP metadata and verification links on local development hosts and reserved test domains, coerce discovery fields consistently, and report device-code expiry clearly.

### Patch Changes

- [#10211](https://github.com/scalar/scalar/pull/10211): Preserve literal data and tag groups when upgrading to OpenAPI 3.2, migrate XML metadata only in schemas, and remove incompatible legacy XML flags. Make 3.2 upgrades leave the input unchanged, match the complete source version, prevent previously inactive parameter settings from changing serialization, and report path-specific errors for detected compatibility issues that require an author's decision.

  Tag `kind` values may change: navigation groups are classified from actual operation-tag usage instead of name substrings. Malformed 3.1 versions now report explicit errors, and successful 3.2 upgrades clone the input only once.

  Expose `UpgradeIncompatibilityError` so Markdown generation can retain OpenAPI 3.1 for descriptions requiring author decisions instead of failing or silently changing semantics. Clone safety and malformed-version errors still propagate.

  The mock server also retains OpenAPI 3.1 when the strict 3.2 migration reports compatibility diagnostics. Existing inline XML descriptions continue loading without inventing element names.

  Read only own data properties during migration so inherited parameter lists, XML metadata, and reference targets cannot modify prototype-owned objects.

  Add `upgrade(input, '3.2', { onIncompatible: 'collect' })` to return a complete document and compatibility diagnostics. Compatible descriptions upgrade to 3.2; incompatible descriptions retain 3.1 without partial transformations. Strict mode remains the default, and malformed-version and clone-safety errors still propagate. The Markdown converter and mock server now use the shared collect mode.

- [#10203](https://github.com/scalar/scalar/pull/10203): Add a picker for generated response examples with anyOf or oneOf schema variants.

  Apply union selections to primitive and array examples in the shared generator without reusing the selection for nested unions.

  The shared generator change also affects request examples, snippets, mock responses, and AsyncAPI payloads: root primitive/array unions now generate their chosen branch before type inference from sibling properties or items. For example, a string schema with `oneOf: [{ const: "first" }, { const: "second" }]` now generates `"first"` by default, and selecting the second branch generates `"second"`. Keywords for unrelated types do not force object/array generation. Root selections are consumed once; nested unions retain their own default or path-specific choice.

  Do not show a response variant picker for an empty enum, which permits no valid alternatives.

  Preserve the generated branch shape in mock HTTP responses instead of re-wrapping selected primitive values as arrays based on root sibling `items`. Explicit authored examples retain the existing array normalization.

- [#10206](https://github.com/scalar/scalar/pull/10206): Add generic document identity hooks for bundling and an explicit root URI option for reference proxies. Honor OpenAPI 3.2 `$self` through an OpenAPI plugin in workspace-store, including external documents and partial bundles, and enable it in OpenAPI bundling callers.

  URI resolution now honors root-relative and protocol-relative URLs, query/fragment references, and trailing-slash directory bases for all bundler consumers. Absolute non-HTTP identifiers remain unchanged instead of becoming filesystem paths; loader support is unchanged. Relative HTTP references retain query strings and fragments and are emitted only when they round-trip to the original URL.

  Preserve authored reference spellings through serialized partial bundles and editable exports, while keeping older OpenAPI resolution and configured loader restrictions unchanged.

  Keep references matching authored root schema identifiers intact so schema labels and anchors retain their existing behavior.

## 0.14.4

### Patch Changes

- [#10289](https://github.com/scalar/scalar/pull/10289): Update `@faker-js/faker` from 10.4.0 to 10.6.0.

## 0.14.3

## 0.14.2

### Patch Changes

- [#10179](https://github.com/scalar/scalar/pull/10179): Serve OAuth2 authorization server metadata at the declared oauth2MetadataUrl, advertising local mock endpoints and the configured grants and scopes.

  Normalize absolute OAuth token URLs to route paths when registering mock authentication routes.

- [#10179](https://github.com/scalar/scalar/pull/10179): Warn when OAuth2 metadata routes collide with declared API paths. Keep the OAuth2 metadata field in OpenAPI 3.2 schemas and document the HTTP exception for local development.

## 0.14.1

### Patch Changes

- [#10190](https://github.com/scalar/scalar/pull/10190): Update Hono to allow HTTP QUERY requests in default CORS preflight responses.
- [#10164](https://github.com/scalar/scalar/pull/10164): Serve deprecated response schemas from the mock instead of answering a declared JSON response with an empty body, and generate a deprecated AsyncAPI message payload instead of sending `null`. `getExampleFromSchema` takes a new `includeDeprecated` option for callers that must produce a value satisfying the schema. A declared response header that generates no value is now skipped rather than clearing a header of the same name the mock already set, such as the CORS headers.
- [#10140](https://github.com/scalar/scalar/pull/10140): Replace redundant type assertions with compiler-checked annotations, typed accumulators, and existing guards across helpers, API conversion, request handling, and schema rendering.

  Narrow DOM elements and caught errors before accessing their properties. Correct header lookup to include missing values and handle them during PowerShell snippet generation.

  Validate release-note provider responses, represent unresolved references and absent groups in helper return types, and require narrowing merged object values. Preserve AsyncAPI broker credentials separately from HTTP authentication schemes.

## 0.14.0

### Minor Changes

- [#10082](https://github.com/scalar/scalar/pull/10082): Run `x-handler` and `x-seed` code in a real sandbox

  Handler and seed code used to run with the `Function` constructor, which gave it full access to the Node.js host (`process`, `require`, and more). It now runs inside a QuickJS WebAssembly sandbox with memory and time limits, so even untrusted code from a remote or `$ref`-loaded document cannot reach the host.

  The `store`, `faker`, `req`, `res`, `schema`, and `seed` APIs work as before. The one exception is faker methods that take a callback (for example `faker.helpers.multiple(fn)`), which are no longer supported because functions cannot cross the sandbox boundary.

### Patch Changes

- [#10079](https://github.com/scalar/scalar/pull/10079): Harden the mock server against SSRF and local file disclosure through OpenAPI `$ref`s. External `$ref` resolution now refuses to fetch private, loopback, link-local, and metadata addresses, and confines local file reads to the document's directory. The `fetchUrls` and `readFiles` bundling plugins gain opt-in `blockPrivateNetworks` and `basePath` options, so other callers keep their current behavior unless they opt in.

## 0.13.0

### Minor Changes

- [#10051](https://github.com/scalar/scalar/pull/10051): feat: add a `logger` option to control startup logging

  `createMockServer()` prints authentication instructions for the security schemes of the document when it starts. That is helpful in a terminal, but it is noise when the mock server runs inside a test harness or another program, which so far left callers replacing the global console.

  Pass `logger: false` to silence those instructions, or a `(line: string) => void` sink to route them elsewhere:

  ```ts
  const app = await createMockServer({ document, logger: false })
  ```

  Diagnostics are not affected: warnings and errors about security schemes the mock server cannot handle, request validator compilation errors, and `x-seed` errors are printed either way.

  `createAsyncApiMockServer()` already accepted a `logger` sink; it now takes the same `boolean | ((line: string) => void)` shape, so both factories are silenced and redirected the same way. It stays silent by default — pass `logger: true` to print its transport lifecycle lines.

  The `MockServerLogger` type is now exported as well, so a custom sink can be typed outside of the package.

- [#10037](https://github.com/scalar/scalar/pull/10037): Frame `text/event-stream` responses as Server-Sent Events instead of returning a single JSON body with an SSE content type. Each event is written as a `data:` line terminated by a blank line, then the stream closes.
  - Named `examples` are read as the sequence of events the endpoint emits, in declaration order (`Prefer: example=<name>` still pins the stream to that one example).
  - An array example is read as the event sequence too, one event per item.
  - An example that already spells out SSE framing (`data:` and `event:` lines, or a `:` comment heartbeat) is written as its own framing, with only its terminating blank line normalized, instead of being wrapped in a second `data:` line. Such examples describe a whole stream, so a map of them is read as alternatives and the first one is served.
  - With no example, the schema-generated payload is emitted three times so the stream has more than one event to iterate — unless the schema already generates a sequence (a multi-item array, or a string that spells the wire format out), which is sent once, not repeated.

- [#10038](https://github.com/scalar/scalar/pull/10038): Answer unhandled errors with a structured JSON `500` naming the operation that failed, instead of the previous plain-text `Internal Server Error`. The body reports the error `message` along with the matched operation's `method`, OpenAPI `path`, and `operationId` (when the document declares one), and the error is still logged to the console. Errors that already carry their own response keep the status and body they chose.

### Patch Changes

- [#9967](https://github.com/scalar/scalar/pull/9967): Align the `ajv` and `ajv-formats` dependencies with the shared workspace catalog (`ajv@^8.20.0`).
- [#10039](https://github.com/scalar/scalar/pull/10039): Fix request validation falling open for recursive schemas. Resolving a schema that references itself leaves a `'[circular]'` marker where the cycle was cut, which Ajv refused to compile, so the mock server logged an error and skipped validating the request body — or every parameter in that location. The recursion point now compiles as an always-valid schema, and a constraint that would flip that into a stricter one (`not`, `if`, `oneOf`, `contains`, and the keywords that only qualify them) is dropped, so the rest of the schema is enforced again without rejecting requests the document allows.
- [#10035](https://github.com/scalar/scalar/pull/10035): Fix JSON responses for primitive string bodies. A response declaring `application/json` with a `type: string` schema (or a plain string example) was written to the wire verbatim, so clients received the bare characters `string` instead of `"string"` and could not parse the payload.

  A string body is now JSON-encoded whenever the negotiated media type carries a single JSON document, which includes suffixed types such as `application/problem+json` and parameterized ones such as `application/json; charset=utf-8`. Two things keep their raw string: every other media type, where the characters are already the payload (`text/plain`, `text/event-stream`, XML, and the line-delimited JSON types), and a body that is already the value the schema describes — anything that parses when the schema declares a non-string type, or a JSON object or array when the schema says nothing, both of which are documents the author serialized by hand.

  XML is now matched on the parsed media type subtype rather than by substring, so only a genuine XML type is serialized as an XML document. A media type that merely contains `xml` somewhere, such as one carrying it in a parameter, no longer is.

- [#10044](https://github.com/scalar/scalar/pull/10044): fix: escape spec-derived path keys and route path keys that carry a query string

  Path keys such as `/v1/messages?beta=true` used to be registered verbatim as routes, where the query string was read as routing syntax. On a parameterized path that made the router compile an invalid regular expression and every single request failed with an empty `500`. The query is now peeled off and matched against the incoming request, so `/v1/messages?beta=true` answers only requests that send `beta=true` and `/v1/messages` keeps answering the rest.

  Characters that would otherwise be read as routing syntax (`:`, `*`, `|`, and braces outside a path parameter) are escaped, so a path key can no longer act as a pattern. Note that this also applies to `*`: a path key ending in `*` is now served as a literal path instead of matching everything below it.

  One limitation is worth knowing: Hono allows a single parameter per path segment, so a segment that mixes a path parameter with escaped literal text (`/v1/jobs/{jobId}:cancel`) routes to the right operation but does not bind `jobId` by name. Request validation reads it as missing, so a document describing such a path needs the server-wide `validateRequest: false` for now.

## 0.12.13

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.12.12

## 0.12.11

## 0.12.10

## 0.12.9

## 0.12.8

## 0.12.7

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.12.6

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.12.5

## 0.12.4

## 0.12.3

## 0.12.2

## 0.12.1

## 0.12.0

### Minor Changes

- [#9572](https://github.com/scalar/scalar/pull/9572): Add `createAsyncApiMockServer` to mock event-driven APIs from an AsyncAPI 3.1 document. Channels are served over WebSocket and SSE, with messages generated from each message's payload schema (the same generator the REST mocker uses). Additional protocols (e.g. SignalR) can be added through the `transports` extension point. The Docker mock server now auto-detects AsyncAPI documents.
- [#9486](https://github.com/scalar/scalar/pull/9486): Extend request validation to cover all parameter locations and serialization styles. Header (`in: header`) and cookie (`in: cookie`) parameters are now validated against their schema, with case-insensitive header matching and the `Accept`/`Content-Type`/`Authorization` headers ignored per the OpenAPI specification. Array and object parameters are deserialized by their `style`/`explode` before validation — `form`, `simple`, `spaceDelimited`, `pipeDelimited`, `deepObject`, `label`, and `matrix` — so values like `?ids=1&ids=2`, `?filter[min]=1`, or `/;point=x,1,y,2` validate against their schema instead of being rejected as a raw string. Violations are reported with a `header`, `cookie`, `path`, or `query` location.

## 0.11.1

### Patch Changes

- [#9518](https://github.com/scalar/scalar/pull/9518): fix: compact generated JSON mock responses so finite JSONL and NDJSON bodies stay valid as single-line events.
- [#9517](https://github.com/scalar/scalar/pull/9517): fix: improve default response selection when mocking operations with multiple response codes. The mock server now prefers the lowest 2xx success, then the lowest non-informational code, then the `default` catch-all, only falling back to a 1xx response when nothing else is defined. Status code range patterns like `2XX` are supported and treated as their lowest member, with explicit codes taking precedence over the range that covers them.
- [#9519](https://github.com/scalar/scalar/pull/9519): fix: wrap singular examples in arrays when the response schema is an array.

## 0.11.0

### Minor Changes

- [#9466](https://github.com/scalar/scalar/pull/9466): Validate incoming requests against the matched operation by default. Path/query parameters and the `application/json` request body are checked against their schema, and contract violations return a `422` with an `application/problem+json` body listing every violation. Set `validateRequest: false` to opt out and always return a mock response.

### Patch Changes

- [#9467](https://github.com/scalar/scalar/pull/9467): Fix security checking: evaluate `security` as OR-of-ANDs, inherit document-level security when an operation defines none, and validate credential shape (well-formed Basic and Bearer)
- [#9464](https://github.com/scalar/scalar/pull/9464): Add `Prefer` header support to control mock responses: use `code=<status>` to request a specific response status and `example=<name>` to pick a named example from the `examples` map. Also adds support for the OpenAPI `examples` map (previously only the singular `example` was used).

## 0.10.19

## 0.10.18

## 0.10.17

### Patch Changes

- [#9437](https://github.com/scalar/scalar/pull/9437): chore(mock-server): resolve OpenAPI references with `@scalar/workspace-store` instead of `@scalar/openapi-parser`

  The mock server no longer eagerly dereferences the whole document. It now keeps `$ref` nodes intact via the `@scalar/json-magic` magic proxy and resolves them lazily with `getResolvedRef`/`getResolvedRefDeep` from `@scalar/workspace-store`. The `/openapi.{json,yaml}` endpoints use `@scalar/json-magic` and `yaml` for normalization and serialization. This drops the `@scalar/openapi-parser` dependency. Behavior is unchanged.

## 0.10.16

## 0.10.15

## 0.10.14

## 0.10.13

## 0.10.12

## 0.10.11

## 0.10.10

## 0.10.9

## 0.10.8

## 0.10.7

## 0.10.6

## 0.10.5

## 0.10.4

## 0.10.3

## 0.10.2

### Patch Changes

- [#8936](https://github.com/scalar/scalar/pull/8936): feat: support oauth refreshUrl endpoints in mock server authentication routes

## 0.10.1

## 0.10.0

### Minor Changes

- [#8632](https://github.com/scalar/scalar/pull/8632): feat: support generation of random data

### Patch Changes

- [#8825](https://github.com/scalar/scalar/pull/8825): chore: moving files around in preparation for the big deletion of client v1

## 0.9.19

## 0.9.18

## 0.9.17

## 0.9.16

## 0.9.15

## 0.9.14

## 0.9.13

## 0.9.12

## 0.9.11

## 0.9.10

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.9.9

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-parser@0.25.4**
  - [#8448](https://github.com/scalar/scalar/pull/8448): fix parser validation for unused path parameters

- **@scalar/oas-utils@0.10.8**

## 0.9.8

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.10.7**

## 0.9.7

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.10.6**

## 0.9.6

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.4.1**
  - [#8420](https://github.com/scalar/scalar/pull/8420): fix TypeScript access to navigator.userAgentData in isMacOS without ts-expect-error

- **@scalar/json-magic@0.12.3**

- **@scalar/oas-utils@0.10.5**

- **@scalar/openapi-parser@0.25.3**

- **@scalar/openapi-upgrader@0.2.0**

## 0.9.5

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.10.4**

## 0.9.4

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-parser@0.25.2**
  - [#8359](https://github.com/scalar/scalar/pull/8359): fix(openapi-parser): replace $dynamicRef with $ref in v3.2 schema for AJV compatibility

- **@scalar/helpers@0.4.0**
  - [#8336](https://github.com/scalar/scalar/pull/8336): feat: support flushing any pending operations

- **@scalar/oas-utils@0.10.3**
  - [#8253](https://github.com/scalar/scalar/pull/8253): feat(api-reference): support propertyNames enum for additionalProperties

- **@scalar/json-magic@0.12.2**

- **@scalar/openapi-upgrader@0.2.0**

## 0.9.3

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.10.2**

- **@scalar/openapi-parser@0.25.1**

- **@scalar/openapi-upgrader@0.2.0**

## 0.9.2

### Patch Changes

#### Updated Dependencies

- **@scalar/json-magic@0.12.1**
  - [#8357](https://github.com/scalar/scalar/pull/8357): chore: improve performance and memory usage of bundler

- **@scalar/oas-utils@0.10.1**

- **@scalar/openapi-parser@0.25.1**

## 0.9.1

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.10.0**
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

## 0.9.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-upgrader@0.2.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/openapi-parser@0.25.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/openapi-types@0.6.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/json-magic@0.12.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/oas-utils@0.9.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/helpers@0.3.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.8.48

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-types@0.5.4**
  - [#8275](https://github.com/scalar/scalar/pull/8275): fix(openapi-types): make the `$ref` property in the `ReferenceObject` type required

- **@scalar/openapi-upgrader@0.1.11**
  - [#8326](https://github.com/scalar/scalar/pull/8326): feat: keep named request examples when upgrading from Swagger 2.0

- **@scalar/json-magic@0.11.7**
  - [#8314](https://github.com/scalar/scalar/pull/8314): chore: limit concurrent operations while migrating workspaces

- **@scalar/oas-utils@0.8.3**
  - [#8314](https://github.com/scalar/scalar/pull/8314): chore: limit concurrent operations while migrating workspaces

- **@scalar/helpers@0.2.18**
  - [#8314](https://github.com/scalar/scalar/pull/8314): chore: limit concurrent operations while migrating workspaces

- **@scalar/openapi-parser@0.24.17**

## 0.8.47

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.8.2**

## 0.8.46

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.17**
  - [#8310](https://github.com/scalar/scalar/pull/8310): refactor: move helpers to the helpers package to share primitive helpers

- **@scalar/openapi-upgrader@0.1.10**
  - [#8272](https://github.com/scalar/scalar/pull/8272): feat: migrate swagger 2.0 response examples

- **@scalar/json-magic@0.11.6**
  - [#8310](https://github.com/scalar/scalar/pull/8310): fix: properly parse json pointers

- **@scalar/oas-utils@0.8.1**
  - [#8310](https://github.com/scalar/scalar/pull/8310): fix: correctly handle circular documents during the migration to indexdb

- **@scalar/openapi-parser@0.24.16**

## 0.8.45

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.8.0**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

## 0.8.44

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.7.0**
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

## 0.8.43

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-upgrader@0.1.9**
  - [#8251](https://github.com/scalar/scalar/pull/8251): feat: migrate swagger 2.0 defaults for parameter

- **@scalar/oas-utils@0.6.48**

- **@scalar/openapi-parser@0.24.15**

## 0.8.42

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.47**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: remove unnecessary property truncation in example generation
  - [#8248](https://github.com/scalar/scalar/pull/8248): chore: map themeId to slug and add default operation to drafts

- **@scalar/helpers@0.2.16**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script

- **@scalar/json-magic@0.11.5**

- **@scalar/openapi-parser@0.24.14**

- **@scalar/openapi-upgrader@0.1.8**

## 0.8.41

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.46**

## 0.8.40

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.15**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/json-magic@0.11.4**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/oas-utils@0.6.45**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/openapi-parser@0.24.13**

- **@scalar/openapi-upgrader@0.1.8**

## 0.8.39

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.14**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/json-magic@0.11.3**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/oas-utils@0.6.44**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/openapi-parser@0.24.12**

- **@scalar/openapi-upgrader@0.1.8**

## 0.8.38

### Patch Changes

#### Updated Dependencies

- **@scalar/json-magic@0.11.2**
  - [#8151](https://github.com/scalar/scalar/pull/8151): fix: resolve external references on windows

- **@scalar/oas-utils@0.6.43**
  - [#7826](https://github.com/scalar/scalar/pull/7826): feat: added migrator for v1 local storage to v2 indexdb

- **@scalar/helpers@0.2.13**
  - [#7826](https://github.com/scalar/scalar/pull/7826): feat: added migrator for v1 local storage to v2 indexdb

- **@scalar/openapi-parser@0.24.11**

- **@scalar/openapi-upgrader@0.1.8**

## 0.8.37

### Patch Changes

- [#8146](https://github.com/scalar/scalar/pull/8146): fix: oauth2 confirmation page shows broken logo
- [#8146](https://github.com/scalar/scalar/pull/8146): feat: show requested scopes on oauth2 confirmation page

#### Updated Dependencies

- **@scalar/helpers@0.2.12**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/oas-utils@0.6.42**

- **@scalar/json-magic@0.11.1**

- **@scalar/openapi-parser@0.24.10**

- **@scalar/openapi-upgrader@0.1.8**

## 0.8.36

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.41**

## 0.8.35

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.40**
  - [#8121](https://github.com/scalar/scalar/pull/8121): chore: moved client plugin types to oas-utils so they can be shared

## 0.8.34

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.39**

## 0.8.33

### Patch Changes

#### Updated Dependencies

- **@scalar/json-magic@0.11.0**
  - [#8095](https://github.com/scalar/scalar/pull/8095): feat: support loading files into the store
  - [#8096](https://github.com/scalar/scalar/pull/8096): feat: store relative urls/paths against base under the url mappings

- **@scalar/oas-utils@0.6.38**

- **@scalar/openapi-parser@0.24.9**

## 0.8.32

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.37**

## 0.8.31

### Patch Changes

#### Updated Dependencies

- **@scalar/json-magic@0.10.0**
  - [#8052](https://github.com/scalar/scalar/pull/8052): feat: allow custom LoaderPlugin plugins in dereference

- **@scalar/oas-utils@0.6.36**
  - [#8037](https://github.com/scalar/scalar/pull/8037): Improve error message when running oas-utils tests while test-servers are not running

- **@scalar/openapi-parser@0.24.8**

## 0.8.30

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.35**

## 0.8.29

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.34**

## 0.8.28

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.11**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

- **@scalar/oas-utils@0.6.33**

- **@scalar/json-magic@0.9.6**

- **@scalar/openapi-parser@0.24.7**

- **@scalar/openapi-upgrader@0.1.8**

## 0.8.27

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.32**

## 0.8.26

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-parser@0.24.6**
  - [#7963](https://github.com/scalar/scalar/pull/7963): feat: unify is-object helpers

- **@scalar/json-magic@0.9.5**
  - [#7963](https://github.com/scalar/scalar/pull/7963): feat: unify is-object helpers

- **@scalar/helpers@0.2.10**
  - [#7963](https://github.com/scalar/scalar/pull/7963): feat: unify is-object helpers

- **@scalar/oas-utils@0.6.31**

- **@scalar/openapi-upgrader@0.1.8**

## 0.8.25

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.30**

- **@scalar/openapi-parser@0.24.5**

- **@scalar/openapi-upgrader@0.1.8**

## 0.8.24

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.29**

## 0.8.23

### Patch Changes

#### Updated Dependencies

- **@scalar/json-magic@0.9.4**
  - [#7922](https://github.com/scalar/scalar/pull/7922): fix: resolve $ref entries inside arrays (e.g. oneOf, allOf) in prefixInternalRefRecursive

- **@scalar/oas-utils@0.6.28**

- **@scalar/openapi-parser@0.24.5**

## 0.8.22

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.27**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

- **@scalar/helpers@0.2.9**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

- **@scalar/json-magic@0.9.3**

- **@scalar/openapi-parser@0.24.4**

- **@scalar/openapi-upgrader@0.1.8**

## 0.8.21

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.26**

## 0.8.20

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.25**

- **@scalar/openapi-parser@0.24.3**

- **@scalar/openapi-upgrader@0.1.8**

## 0.8.19

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.24**

## 0.8.18

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-upgrader@0.1.8**
  - [#7842](https://github.com/scalar/scalar/pull/7842): feat: migrate swagger 2.0 responses

- **@scalar/openapi-parser@0.24.3**

- **@scalar/oas-utils@0.6.23**

## 0.8.17

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.22**
  - [#7814](https://github.com/scalar/scalar/pull/7814): fix: additional properties generate invalid example

## 0.8.16

### Patch Changes

- [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

#### Updated Dependencies

- **@scalar/json-magic@0.9.2**
  - [#7763](https://github.com/scalar/scalar/pull/7763): fix: correctly execute onAfterNodeProcess for ref nodes

- **@scalar/oas-utils@0.6.21**

- **@scalar/openapi-parser@0.24.2**

## 0.8.15

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.20**

## 0.8.14

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.8**
  - [#7751](https://github.com/scalar/scalar/pull/7751): fix: auth persistence

- **@scalar/oas-utils@0.6.19**

- **@scalar/json-magic@0.9.1**

- **@scalar/openapi-parser@0.24.1**

- **@scalar/openapi-upgrader@0.1.7**

## 0.8.13

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-parser@0.24.0**
  - [#7171](https://github.com/scalar/scalar/pull/7171): refactor: new validator class

- **@scalar/oas-utils@0.6.18**

## 0.8.12

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.17**

## 0.8.11

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.7**
  - [#7720](https://github.com/scalar/scalar/pull/7720): feat: escape XML in json2xml

- **@scalar/openapi-upgrader@0.1.7**
  - [#7739](https://github.com/scalar/scalar/pull/7739): fix: upgrade form to multipart/form
  - [#7694](https://github.com/scalar/scalar/pull/7694): feat: migrate x-example and x-examples

- **@scalar/json-magic@0.9.0**
  - [#7701](https://github.com/scalar/scalar/pull/7701): Made bundle external document extensions configurable

- **@scalar/oas-utils@0.6.16**

- **@scalar/openapi-parser@0.23.13**

## 0.8.10

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-parser@0.23.12**
  - [#7719](https://github.com/scalar/scalar/pull/7719): fix: self-referencing causes infinite loop in `dereference`

- **@scalar/oas-utils@0.6.15**

## 0.8.9

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.6**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/oas-utils@0.6.14**

- **@scalar/json-magic@0.8.10**

- **@scalar/openapi-parser@0.23.11**

- **@scalar/openapi-upgrader@0.1.6**

## 0.8.8

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.5**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

- **@scalar/oas-utils@0.6.13**

- **@scalar/json-magic@0.8.9**

- **@scalar/openapi-parser@0.23.10**

- **@scalar/openapi-upgrader@0.1.6**

## 0.8.7

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.12**

## 0.8.6

### Patch Changes

- [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

#### Updated Dependencies

- **@scalar/helpers@0.2.4**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

- **@scalar/json-magic@0.8.8**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/oas-utils@0.6.11**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/openapi-parser@0.23.9**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/openapi-upgrader@0.1.6**

## 0.8.5

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.3**
  - [#7575](https://github.com/scalar/scalar/pull/7575): feat: add support for object examples + hide body when empty

- **@scalar/oas-utils@0.6.10**

- **@scalar/json-magic@0.8.7**

- **@scalar/openapi-parser@0.23.8**

## 0.8.4

### Patch Changes

- Updated dependencies []:
  - @scalar/oas-utils@0.6.9
  - @scalar/openapi-parser@0.23.7
  - @scalar/openapi-upgrader@0.1.6
  - @scalar/helpers@0.2.2
  - @scalar/json-magic@0.8.6
  - @scalar/openapi-types@0.5.3

## 0.8.3

### Patch Changes

- Updated dependencies [[`f7c24e4`](https://github.com/scalar/scalar/commit/f7c24e4995580649dbc3cb87007a683f5dd91f7c)]:
  - @scalar/helpers@0.2.2
  - @scalar/oas-utils@0.6.8
  - @scalar/json-magic@0.8.6
  - @scalar/openapi-parser@0.23.7

## 0.8.2

### Patch Changes

- Updated dependencies [[`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a), [`21aa62e`](https://github.com/scalar/scalar/commit/21aa62e2ebdd262cb5aa53658c3b659736660722), [`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a)]:
  - @scalar/json-magic@0.8.5
  - @scalar/oas-utils@0.6.7
  - @scalar/openapi-parser@0.23.6
  - @scalar/helpers@0.2.1
  - @scalar/openapi-types@0.5.3
  - @scalar/openapi-upgrader@0.1.6

## 0.8.1

### Patch Changes

- Updated dependencies [[`9ec8adf`](https://github.com/scalar/scalar/commit/9ec8adfea017333dee5bc3949104232f7dc57f4a)]:
  - @scalar/helpers@0.2.0
  - @scalar/oas-utils@0.6.6
  - @scalar/json-magic@0.8.4
  - @scalar/openapi-parser@0.23.5

## 0.8.0

### Minor Changes

- [#7298](https://github.com/scalar/scalar/pull/7298) [`663e436`](https://github.com/scalar/scalar/commit/663e4361892ec0f1f1c94e1b2fbde754bdf92cd6) Thanks [@hanspagel](https://github.com/hanspagel)! - feat: support external references

- [#7298](https://github.com/scalar/scalar/pull/7298) [`663e436`](https://github.com/scalar/scalar/commit/663e4361892ec0f1f1c94e1b2fbde754bdf92cd6) Thanks [@hanspagel](https://github.com/hanspagel)! - feat: x-seed to prefill the in-memory database

- [#7298](https://github.com/scalar/scalar/pull/7298) [`663e436`](https://github.com/scalar/scalar/commit/663e4361892ec0f1f1c94e1b2fbde754bdf92cd6) Thanks [@hanspagel](https://github.com/hanspagel)! - feat: x-handler to script responses

- [#7298](https://github.com/scalar/scalar/pull/7298) [`663e436`](https://github.com/scalar/scalar/commit/663e4361892ec0f1f1c94e1b2fbde754bdf92cd6) Thanks [@hanspagel](https://github.com/hanspagel)! - feat: upgrade all documents to OpenAPI 3.1 now

### Patch Changes

- Updated dependencies [[`e04879c`](https://github.com/scalar/scalar/commit/e04879c65602dfb65393876754f5344751b8953d), [`a164d76`](https://github.com/scalar/scalar/commit/a164d76f21437b3a35210d62a996b6c9d483e5a4), [`bfd814a`](https://github.com/scalar/scalar/commit/bfd814a4219660face190041cc4845182b56ab03), [`86f028d`](https://github.com/scalar/scalar/commit/86f028deb0b456f923edd261f5f4b0fa9b616b7d), [`af54a80`](https://github.com/scalar/scalar/commit/af54a80349269a4269a68f6a372f837177a3537c)]:
  - @scalar/json-magic@0.8.3
  - @scalar/openapi-types@0.5.2
  - @scalar/helpers@0.1.3
  - @scalar/oas-utils@0.6.5
  - @scalar/openapi-parser@0.23.4
  - @scalar/openapi-upgrader@0.1.5

## 0.7.2

### Patch Changes

- Updated dependencies [[`d86f1d6`](https://github.com/scalar/scalar/commit/d86f1d6911ecbca70b011a2a0efb6d6e0eca59bb), [`0519a33`](https://github.com/scalar/scalar/commit/0519a33c7d3f3cf65b93b37392c51d3c0586cbab), [`cded2d6`](https://github.com/scalar/scalar/commit/cded2d6c087418c3c44731d344d0827a87b78b74)]:
  - @scalar/helpers@0.1.2
  - @scalar/oas-utils@0.6.4
  - @scalar/openapi-parser@0.23.3
  - @scalar/openapi-types@0.5.1

## 0.7.1

### Patch Changes

- Updated dependencies [[`9c9dbba`](https://github.com/scalar/scalar/commit/9c9dbbaa940667303f0ace59469fd78c2a741937), [`4bec1ba`](https://github.com/scalar/scalar/commit/4bec1ba332e919c4ee32dcfbfb07bd8ee42c4d74)]:
  - @scalar/helpers@0.1.1
  - @scalar/oas-utils@0.6.3
  - @scalar/openapi-parser@0.23.2

## 0.7.0

### Minor Changes

- [#7247](https://github.com/scalar/scalar/pull/7247) [`a4f862c`](https://github.com/scalar/scalar/commit/a4f862c73ee509579c96ab86c703e8af74d8efcf) Thanks [@hanspagel](https://github.com/hanspagel)! - feat: use `document`, not `specification` for the configuration

### Patch Changes

- [#7247](https://github.com/scalar/scalar/pull/7247) [`a4f862c`](https://github.com/scalar/scalar/commit/a4f862c73ee509579c96ab86c703e8af74d8efcf) Thanks [@hanspagel](https://github.com/hanspagel)! - fix: fails on 204 No Content responses

- Updated dependencies [[`fddf294`](https://github.com/scalar/scalar/commit/fddf294b00dd8c9eb5c713c338f2ec6e3f62523d), [`c1ecd0c`](https://github.com/scalar/scalar/commit/c1ecd0c6096f3fbe2e3d8ad3794ea718bb6bce66), [`c1ecd0c`](https://github.com/scalar/scalar/commit/c1ecd0c6096f3fbe2e3d8ad3794ea718bb6bce66), [`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/helpers@0.1.0
  - @scalar/openapi-parser@0.23.1
  - @scalar/oas-utils@0.6.2

## 0.6.1

### Patch Changes

- Updated dependencies []:
  - @scalar/oas-utils@0.6.1

## 0.6.0

### Minor Changes

- [#7121](https://github.com/scalar/scalar/pull/7121) [`9661e81`](https://github.com/scalar/scalar/commit/9661e81907d1a9b74ba30f270f2d6c8e49834cd5) Thanks [@marcalexiei](https://github.com/marcalexiei)! - feat(oas-utils): make `dereference` synchronous

### Patch Changes

- [#7193](https://github.com/scalar/scalar/pull/7193) [`c277671`](https://github.com/scalar/scalar/commit/c277671e8357adccf1065f90c2194d9a0bd18452) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix(mock-server): restore `async` on `createMockServer`

- Updated dependencies [[`2239843`](https://github.com/scalar/scalar/commit/2239843150ed16d1ca35b0b1f8e90cd3e35be7ce), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`9661e81`](https://github.com/scalar/scalar/commit/9661e81907d1a9b74ba30f270f2d6c8e49834cd5), [`134ff5f`](https://github.com/scalar/scalar/commit/134ff5f32aa6842696bf146c7e0817b1662905eb), [`81b0a7a`](https://github.com/scalar/scalar/commit/81b0a7a4245619f03161eae639dc5834b77432b6), [`c84b7c5`](https://github.com/scalar/scalar/commit/c84b7c5e81be83dacbdfcbf9cb1e558dfdc3faa1), [`0319b8a`](https://github.com/scalar/scalar/commit/0319b8a8652a50667776b2e9fd27c3e15b34f765), [`134ff5f`](https://github.com/scalar/scalar/commit/134ff5f32aa6842696bf146c7e0817b1662905eb), [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461), [`a821986`](https://github.com/scalar/scalar/commit/a821986332141e69d26885b2d2b32eb0c49f416c), [`e23229d`](https://github.com/scalar/scalar/commit/e23229dfbd9613b5047b28b57901f2fc5a6e33e6)]:
  - @scalar/openapi-parser@0.23.0
  - @scalar/openapi-types@0.5.1
  - @scalar/helpers@0.0.13
  - @scalar/oas-utils@0.6.0

## 0.5.40

### Patch Changes

- Updated dependencies [3f6d0b9]
- Updated dependencies [f8efecd]
- Updated dependencies [f69e7cc]
  - @scalar/helpers@0.0.12
  - @scalar/oas-utils@0.5.2
  - @scalar/openapi-types@0.5.0
  - @scalar/openapi-parser@0.22.3

## 0.5.39

### Patch Changes

- Updated dependencies [15c4240]
- Updated dependencies [debdcf6]
  - @scalar/openapi-types@0.4.1
  - @scalar/oas-utils@0.5.1
  - @scalar/openapi-parser@0.22.2

## 0.5.38

### Patch Changes

- Updated dependencies [008a0f3]
- Updated dependencies [f833196]
  - @scalar/openapi-types@0.4.0
  - @scalar/oas-utils@0.5.0
  - @scalar/openapi-parser@0.22.1

## 0.5.37

### Patch Changes

- Updated dependencies [4951456]
  - @scalar/openapi-parser@0.22.0
  - @scalar/oas-utils@0.4.34

## 0.5.36

### Patch Changes

- @scalar/oas-utils@0.4.33

## 0.5.35

### Patch Changes

- @scalar/oas-utils@0.4.32
- @scalar/openapi-parser@0.21.2

## 0.5.34

### Patch Changes

- Updated dependencies [e1cdd00]
  - @scalar/openapi-parser@0.21.1
  - @scalar/oas-utils@0.4.31

## 0.5.33

### Patch Changes

- Updated dependencies [a1f865c]
- Updated dependencies [a1f865c]
- Updated dependencies [dcf50ef]
  - @scalar/openapi-parser@0.21.0
  - @scalar/oas-utils@0.4.30

## 0.5.32

### Patch Changes

- Updated dependencies [bff46e5]
  - @scalar/helpers@0.0.11
  - @scalar/oas-utils@0.4.29
  - @scalar/openapi-parser@0.20.6

## 0.5.31

### Patch Changes

- Updated dependencies [39bbc0e]
  - @scalar/openapi-parser@0.20.5
  - @scalar/oas-utils@0.4.28

## 0.5.30

### Patch Changes

- @scalar/oas-utils@0.4.27

## 0.5.29

### Patch Changes

- Updated dependencies [821717b]
  - @scalar/oas-utils@0.4.26
  - @scalar/helpers@0.0.10
  - @scalar/openapi-parser@0.20.4

## 0.5.28

### Patch Changes

- Updated dependencies [b8c4b61]
  - @scalar/openapi-parser@0.20.3
  - @scalar/oas-utils@0.4.25

## 0.5.27

### Patch Changes

- @scalar/oas-utils@0.4.24
- @scalar/openapi-parser@0.20.2

## 0.5.26

### Patch Changes

- 98c55d0: feat: better xml rendering
- Updated dependencies [714b197]
- Updated dependencies [98c55d0]
- Updated dependencies [cededd8]
- Updated dependencies [a6ae22a]
- Updated dependencies [0e747c7]
- Updated dependencies [976366f]
  - @scalar/oas-utils@0.4.23
  - @scalar/helpers@0.0.9
  - @scalar/openapi-parser@0.20.2

## 0.5.25

### Patch Changes

- @scalar/oas-utils@0.4.22
- @scalar/openapi-parser@0.20.1

## 0.5.24

### Patch Changes

- Updated dependencies [e2272a1]
- Updated dependencies [b6f4b60]
  - @scalar/oas-utils@0.4.21

## 0.5.23

### Patch Changes

- Updated dependencies [bbef120]
- Updated dependencies [a1429ca]
- Updated dependencies [d4adeba]
- Updated dependencies [66b18fc]
- Updated dependencies [5f022b5]
- Updated dependencies [c418e92]
  - @scalar/oas-utils@0.4.20
  - @scalar/openapi-parser@0.20.0
  - @scalar/openapi-types@0.3.7

## 0.5.22

### Patch Changes

- Updated dependencies [e203e90]
- Updated dependencies [3de82ac]
  - @scalar/openapi-parser@0.19.1
  - @scalar/oas-utils@0.4.19
  - @scalar/openapi-types@0.3.7

## 0.5.21

### Patch Changes

- Updated dependencies [46bfd2f]
  - @scalar/oas-utils@0.4.18

## 0.5.20

### Patch Changes

- Updated dependencies [952bde2]
- Updated dependencies [46ebe6e]
- Updated dependencies [2888e18]
  - @scalar/openapi-parser@0.19.0
  - @scalar/oas-utils@0.4.17

## 0.5.19

### Patch Changes

- Updated dependencies [ccf875a]
- Updated dependencies [94d6d0c]
- Updated dependencies [c345d2c]
- Updated dependencies [b957a2c]
  - @scalar/openapi-types@0.3.7
  - @scalar/oas-utils@0.4.16
  - @scalar/openapi-parser@0.18.3

## 0.5.18

### Patch Changes

- Updated dependencies [1c2b9f3]
  - @scalar/openapi-parser@0.18.2
  - @scalar/oas-utils@0.4.15

## 0.5.17

### Patch Changes

- Updated dependencies [591562f]
  - @scalar/openapi-types@0.3.6
  - @scalar/oas-utils@0.4.14
  - @scalar/openapi-parser@0.18.1

## 0.5.16

### Patch Changes

- 3e657c9: feat(mock-server): update galaxy.scalar.com to use default theme
- Updated dependencies [71958fd]
  - @scalar/oas-utils@0.4.13

## 0.5.15

### Patch Changes

- Updated dependencies [c826b3e]
- Updated dependencies [80acf84]
  - @scalar/oas-utils@0.4.12
  - @scalar/openapi-parser@0.18.1

## 0.5.14

### Patch Changes

- Updated dependencies [58287f8]
- Updated dependencies [74fdc0e]
  - @scalar/oas-utils@0.4.11
  - @scalar/openapi-parser@0.18.1

## 0.5.13

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [2d7f995]
  - @scalar/openapi-parser@0.18.1
  - @scalar/openapi-types@0.3.5
  - @scalar/oas-utils@0.4.10

## 0.5.12

### Patch Changes

- Updated dependencies [533469b]
- Updated dependencies [23b150b]
  - @scalar/openapi-types@0.3.4
  - @scalar/oas-utils@0.4.9
  - @scalar/openapi-parser@0.18.0

## 0.5.11

### Patch Changes

- @scalar/oas-utils@0.4.8
- @scalar/openapi-parser@0.18.0

## 0.5.10

### Patch Changes

- @scalar/oas-utils@0.4.7

## 0.5.9

### Patch Changes

- Updated dependencies [979139e]
- Updated dependencies [aaf90bf]
  - @scalar/oas-utils@0.4.6

## 0.5.8

### Patch Changes

- Updated dependencies [291f09d]
  - @scalar/openapi-parser@0.18.0
  - @scalar/oas-utils@0.4.5

## 0.5.7

### Patch Changes

- 4156f1d: Expand workspace store integration
- Updated dependencies [2974dd6]
- Updated dependencies [221e35f]
- Updated dependencies [166e298]
- Updated dependencies [4156f1d]
- Updated dependencies [f823d45]
- Updated dependencies [37c90b8]
  - @scalar/oas-utils@0.4.5
  - @scalar/openapi-types@0.3.3
  - @scalar/openapi-parser@0.17.0

## 0.5.6

### Patch Changes

- Updated dependencies [11fabae]
  - @scalar/openapi-parser@0.16.0
  - @scalar/oas-utils@0.4.4

## 0.5.5

### Patch Changes

- @scalar/oas-utils@0.4.4

## 0.5.4

### Patch Changes

- Updated dependencies [17bc0d8]
- Updated dependencies [b9dacba]
- Updated dependencies [a73e9be]
- Updated dependencies [8165b3b]
- Updated dependencies [49c04cf]
- Updated dependencies [f4332eb]
- Updated dependencies [05c22c7]
  - @scalar/openapi-parser@0.15.0
  - @scalar/oas-utils@0.4.3
  - @scalar/openapi-types@0.3.2

## 0.5.3

### Patch Changes

- Updated dependencies [ee3eb77]
- Updated dependencies [7ca47ab]
  - @scalar/openapi-parser@0.14.0
  - @scalar/oas-utils@0.4.2

## 0.5.2

### Patch Changes

- @scalar/oas-utils@0.4.1

## 0.5.1

### Patch Changes

- Updated dependencies [1e87feb]
- Updated dependencies [1e87feb]
- Updated dependencies [cad6277]
  - @scalar/openapi-parser@0.13.0
  - @scalar/oas-utils@0.4.0
  - @scalar/openapi-types@0.3.1

## 0.5.0

### Minor Changes

- edf694b: refactor!: use openapi-parser utils, remove the deprecated pipeline syntax

### Patch Changes

- Updated dependencies [151ef09]
- Updated dependencies [442c0a3]
- Updated dependencies [edf694b]
  - @scalar/oas-utils@0.3.2
  - @scalar/openapi-parser@0.12.0

## 0.4.2

### Patch Changes

- Updated dependencies [ea20eb4]
  - @scalar/openapi-parser@0.11.1
  - @scalar/oas-utils@0.3.1

## 0.4.1

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/oas-utils@0.3.1
  - @scalar/openapi-types@0.3.1
  - @scalar/openapi-parser@0.11.0

## 0.4.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- Updated dependencies [bd602d3]
- Updated dependencies [30bab1d]
- Updated dependencies [483ca93]
- Updated dependencies [1d1470c]
  - @scalar/openapi-parser@0.11.0
  - @scalar/oas-utils@0.3.0
  - @scalar/openapi-types@0.3.0

## 0.3.28

### Patch Changes

- @scalar/oas-utils@0.2.144
- @scalar/openapi-parser@0.10.17

## 0.3.27

### Patch Changes

- cb9428c: Support additional query parameters for the OAuth authorization request (prompt, audience, anything), and handle OAuth authorization denials
- Updated dependencies [cb9428c]
- Updated dependencies [67aa0f4]
  - @scalar/openapi-types@0.2.3
  - @scalar/oas-utils@0.2.143
  - @scalar/openapi-parser@0.10.17

## 0.3.26

### Patch Changes

- Updated dependencies [cd6cf24]
  - @scalar/oas-utils@0.2.142

## 0.3.25

### Patch Changes

- 8c7bad8: chore: move build tooling to esbuild
- Updated dependencies [8c7bad8]
  - @scalar/openapi-parser@0.10.17
  - @scalar/openapi-types@0.2.2
  - @scalar/oas-utils@0.2.141

## 0.3.24

### Patch Changes

- Updated dependencies [e8457cb]
  - @scalar/oas-utils@0.2.140
  - @scalar/openapi-parser@0.10.16

## 0.3.23

### Patch Changes

- Updated dependencies [d2f27f4]
  - @scalar/oas-utils@0.2.139

## 0.3.22

### Patch Changes

- Updated dependencies [5d24800]
  - @scalar/oas-utils@0.2.138

## 0.3.21

### Patch Changes

- @scalar/oas-utils@0.2.137
- @scalar/openapi-parser@0.10.16
- @scalar/openapi-types@0.2.1

## 0.3.20

### Patch Changes

- Updated dependencies [eb4854d]
  - @scalar/oas-utils@0.2.136
  - @scalar/openapi-parser@0.10.16

## 0.3.19

### Patch Changes

- Updated dependencies [fa8ed84]
- Updated dependencies [fa8ed84]
- Updated dependencies [8d54857]
  - @scalar/openapi-types@0.2.1
  - @scalar/oas-utils@0.2.135
  - @scalar/openapi-parser@0.10.16

## 0.3.18

### Patch Changes

- @scalar/oas-utils@0.2.134
- @scalar/openapi-parser@0.10.16

## 0.3.17

### Patch Changes

- abad2e9: feat: use `"string"` as the fallback for string examples (not `"…"`)

## 0.3.16

### Patch Changes

- Updated dependencies [e489824]
  - @scalar/oas-utils@0.2.133

## 0.3.15

### Patch Changes

- Updated dependencies [c5047ee]
  - @scalar/openapi-parser@0.10.16
  - @scalar/oas-utils@0.2.132

## 0.3.14

### Patch Changes

- Updated dependencies [4abe4f8]
- Updated dependencies [4abe4f8]
  - @scalar/openapi-parser@0.10.15
  - @scalar/oas-utils@0.2.131

## 0.3.13

### Patch Changes

- @scalar/oas-utils@0.2.130
- @scalar/openapi-parser@0.10.14

## 0.3.12

### Patch Changes

- @scalar/oas-utils@0.2.129

## 0.3.11

### Patch Changes

- Updated dependencies [18b1be9]
  - @scalar/oas-utils@0.2.128

## 0.3.10

### Patch Changes

- Updated dependencies [bf961b1]
- Updated dependencies [a176b7e]
  - @scalar/oas-utils@0.2.127

## 0.3.9

### Patch Changes

- Updated dependencies [a571d36]
- Updated dependencies [cf5bf65]
  - @scalar/oas-utils@0.2.126
  - @scalar/openapi-parser@0.10.14

## 0.3.8

### Patch Changes

- Updated dependencies [e62e677]
- Updated dependencies [d5a687f]
- Updated dependencies [e62e677]
- Updated dependencies [82f16a5]
- Updated dependencies [04e27a1]
- Updated dependencies [846d015]
  - @scalar/openapi-types@0.2.0
  - @scalar/openapi-parser@0.10.13
  - @scalar/oas-utils@0.2.125

## 0.3.7

### Patch Changes

- Updated dependencies [0de80ae]
  - @scalar/oas-utils@0.2.124

## 0.3.6

### Patch Changes

- Updated dependencies [52f6f4c]
  - @scalar/oas-utils@0.2.123
  - @scalar/openapi-parser@0.10.12

## 0.3.5

### Patch Changes

- @scalar/oas-utils@0.2.122
- @scalar/openapi-parser@0.10.12

## 0.3.4

### Patch Changes

- Updated dependencies [cbc1d08]
  - @scalar/openapi-parser@0.10.12
  - @scalar/oas-utils@0.2.121

## 0.3.3

### Patch Changes

- Updated dependencies [0f13162]
- Updated dependencies [0212daa]
  - @scalar/openapi-parser@0.10.11
  - @scalar/oas-utils@0.2.121

## 0.3.2

### Patch Changes

- Updated dependencies [cd75eeb]
  - @scalar/oas-utils@0.2.120
  - @scalar/openapi-parser@0.10.10

## 0.3.1

### Patch Changes

- @scalar/oas-utils@0.2.119

## 0.3.0

### Minor Changes

- 5f9a8a2: feat!: remove the spec prefix, make content and url top-level attributes

### Patch Changes

- @scalar/oas-utils@0.2.118
- @scalar/openapi-parser@0.10.10

## 0.2.124

### Patch Changes

- @scalar/oas-utils@0.2.117
- @scalar/openapi-parser@0.10.10

## 0.2.123

### Patch Changes

- Updated dependencies [ab98841]
- Updated dependencies [db9ebbc]
  - @scalar/oas-utils@0.2.116

## 0.2.122

### Patch Changes

- 9d552b0: feat: use stricter Node tsconfig
- Updated dependencies [0d8a24f]
  - @scalar/openapi-parser@0.10.10
  - @scalar/oas-utils@0.2.115

## 0.2.121

### Patch Changes

- Updated dependencies [fb22645]
  - @scalar/oas-utils@0.2.114

## 0.2.120

### Patch Changes

- Updated dependencies [a31973c]
  - @scalar/oas-utils@0.2.113
  - @scalar/openapi-parser@0.10.9

## 0.2.119

### Patch Changes

- @scalar/oas-utils@0.2.112
- @scalar/openapi-parser@0.10.9

## 0.2.118

### Patch Changes

- Updated dependencies [89d8b75]
- Updated dependencies [8a04b8d]
- Updated dependencies [1459ce7]
- Updated dependencies [8a04b8d]
  - @scalar/oas-utils@0.2.111
  - @scalar/openapi-parser@0.10.9
  - @scalar/openapi-types@0.1.9

## 0.2.117

### Patch Changes

- @scalar/oas-utils@0.2.110

## 0.2.116

### Patch Changes

- Updated dependencies [4db5161]
  - @scalar/oas-utils@0.2.109
  - @scalar/openapi-parser@0.10.9

## 0.2.115

### Patch Changes

- c10bbf5: chore: code style
- Updated dependencies [9fc97da]
- Updated dependencies [12088f1]
- Updated dependencies [c10bbf5]
  - @scalar/oas-utils@0.2.108
  - @scalar/openapi-parser@0.10.9
  - @scalar/openapi-types@0.1.9

## 0.2.114

### Patch Changes

- Updated dependencies [e350f23]
- Updated dependencies [738d21c]
  - @scalar/openapi-parser@0.10.8
  - @scalar/openapi-types@0.1.8
  - @scalar/oas-utils@0.2.107

## 0.2.113

### Patch Changes

- Updated dependencies [ed92564]
  - @scalar/oas-utils@0.2.106

## 0.2.112

### Patch Changes

- fa6afe8: chore: code formatting
- 1223c1f: chore: code style
- Updated dependencies [54fdfcb]
- Updated dependencies [1223c1f]
  - @scalar/oas-utils@0.2.105
  - @scalar/openapi-parser@0.10.7
  - @scalar/openapi-types@0.1.7

## 0.2.111

### Patch Changes

- Updated dependencies [4de3124]
- Updated dependencies [f500435]
- Updated dependencies [da5cf08]
- Updated dependencies [b5727ef]
- Updated dependencies [4de3124]
- Updated dependencies [34e6f52]
  - @scalar/openapi-parser@0.10.6
  - @scalar/oas-utils@0.2.104

## 0.2.110

### Patch Changes

- Updated dependencies [0f5df68]
- Updated dependencies [a30e7cc]
- Updated dependencies [937f791]
  - @scalar/oas-utils@0.2.103
  - @scalar/openapi-parser@0.10.5

## 0.2.109

### Patch Changes

- Updated dependencies [a34f834]
- Updated dependencies [ef98b9c]
- Updated dependencies [a34f834]
- Updated dependencies [ebdf762]
- Updated dependencies [f9bf5f1]
  - @scalar/oas-utils@0.2.102
  - @scalar/openapi-types@0.1.7
  - @scalar/openapi-parser@0.10.4

## 0.2.108

### Patch Changes

- Updated dependencies [be34e7d]
  - @scalar/oas-utils@0.2.101
  - @scalar/openapi-parser@0.10.4

## 0.2.107

### Patch Changes

- Updated dependencies [12e7232]
- Updated dependencies [901970f]
- Updated dependencies [f1f39b0]
  - @scalar/oas-utils@0.2.100
  - @scalar/openapi-parser@0.10.4

## 0.2.106

### Patch Changes

- Updated dependencies [c803e2d]
  - @scalar/oas-utils@0.2.99

## 0.2.105

### Patch Changes

- @scalar/oas-utils@0.2.98
- @scalar/openapi-parser@0.10.4

## 0.2.104

### Patch Changes

- c93e719: fix: returns writeOnly attributes

## 0.2.103

### Patch Changes

- Updated dependencies [7df4472]
- Updated dependencies [13333e6]
- Updated dependencies [64df4fc]
  - @scalar/oas-utils@0.2.97
  - @scalar/openapi-types@0.1.6
  - @scalar/openapi-parser@0.10.4

## 0.2.102

### Patch Changes

- Updated dependencies [cf0e7b1]
- Updated dependencies [8dce84f]
  - @scalar/oas-utils@0.2.96
  - @scalar/openapi-parser@0.10.3

## 0.2.101

### Patch Changes

- Updated dependencies [3156ecd]
  - @scalar/oas-utils@0.2.95

## 0.2.100

### Patch Changes

- Updated dependencies [a36fada]
  - @scalar/oas-utils@0.2.94

## 0.2.99

### Patch Changes

- Updated dependencies [ca2d98b]
  - @scalar/oas-utils@0.2.93

## 0.2.98

### Patch Changes

- Updated dependencies [02b4201]
  - @scalar/oas-utils@0.2.92

## 0.2.97

### Patch Changes

- Updated dependencies [3791738]
  - @scalar/openapi-parser@0.10.2
  - @scalar/oas-utils@0.2.91

## 0.2.96

### Patch Changes

- @scalar/oas-utils@0.2.91

## 0.2.95

### Patch Changes

- Updated dependencies [573d113]
- Updated dependencies [c263aaf]
  - @scalar/oas-utils@0.2.90
  - @scalar/openapi-parser@0.10.1

## 0.2.94

### Patch Changes

- @scalar/oas-utils@0.2.89

## 0.2.93

### Patch Changes

- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
  - @scalar/openapi-parser@0.10.0
  - @scalar/oas-utils@0.2.88

## 0.2.92

### Patch Changes

- Updated dependencies [8017ff9]
  - @scalar/oas-utils@0.2.87

## 0.2.91

### Patch Changes

- Updated dependencies [6fef2f3]
  - @scalar/openapi-parser@0.9.0
  - @scalar/oas-utils@0.2.86

## 0.2.90

### Patch Changes

- Updated dependencies [3eb0d11]
- Updated dependencies [b66a85c]
  - @scalar/oas-utils@0.2.86

## 0.2.89

### Patch Changes

- Updated dependencies [3b4a788]
- Updated dependencies [4c5be96]
- Updated dependencies [4c5be96]
  - @scalar/oas-utils@0.2.85

## 0.2.88

### Patch Changes

- Updated dependencies [9b4f85d]
  - @scalar/oas-utils@0.2.84

## 0.2.87

### Patch Changes

- Updated dependencies [f524411]
- Updated dependencies [10c9016]
- Updated dependencies [b11294c]
  - @scalar/oas-utils@0.2.83

## 0.2.86

### Patch Changes

- Updated dependencies [6389557]
  - @scalar/oas-utils@0.2.82

## 0.2.85

### Patch Changes

- @scalar/oas-utils@0.2.81

## 0.2.84

### Patch Changes

- 7465487: refactor: use path aliases
  - @scalar/oas-utils@0.2.80

## 0.2.83

### Patch Changes

- Updated dependencies [6dd7eda]
  - @scalar/oas-utils@0.2.79

## 0.2.82

### Patch Changes

- Updated dependencies [daa2663]
- Updated dependencies [37abd4f]
  - @scalar/oas-utils@0.2.78

## 0.2.81

### Patch Changes

- Updated dependencies [98e9cb2]
- Updated dependencies [44a7100]
  - @scalar/openapi-parser@0.8.10
  - @scalar/oas-utils@0.2.77

## 0.2.80

### Patch Changes

- Updated dependencies [6894b7d]
- Updated dependencies [c87353e]
  - @scalar/oas-utils@0.2.76

## 0.2.79

### Patch Changes

- Updated dependencies [49ccdee]
  - @scalar/oas-utils@0.2.75

## 0.2.78

### Patch Changes

- Updated dependencies [ac55d0f]
  - @scalar/oas-utils@0.2.74

## 0.2.77

### Patch Changes

- 8eddb5b: fix: openapi endpoints don’t have a YAML content type header
- Updated dependencies [82f7c35]
- Updated dependencies [3421489]
  - @scalar/oas-utils@0.2.73

## 0.2.76

### Patch Changes

- Updated dependencies [4bcaa75]
- Updated dependencies [9eb6650]
- Updated dependencies [c98a99c]
  - @scalar/oas-utils@0.2.72

## 0.2.75

### Patch Changes

- Updated dependencies [a40999d]
- Updated dependencies [b89da58]
- Updated dependencies [3300d5b]
  - @scalar/oas-utils@0.2.71
  - @scalar/openapi-parser@0.8.9
  - @scalar/openapi-types@0.1.5

## 0.2.74

### Patch Changes

- Updated dependencies [c3e76d9]
- Updated dependencies [757fade]
- Updated dependencies [a607115]
  - @scalar/oas-utils@0.2.70
  - @scalar/openapi-parser@0.8.9
  - @scalar/openapi-types@0.1.5

## 0.2.73

### Patch Changes

- b28c70f: feat: add openIdConnect support
- Updated dependencies [8c5d767]
- Updated dependencies [359ee2d]
  - @scalar/oas-utils@0.2.69

## 0.2.72

### Patch Changes

- Updated dependencies [dab543e]
  - @scalar/oas-utils@0.2.68

## 0.2.71

### Patch Changes

- Updated dependencies [823c14d]
- Updated dependencies [997cd35]
  - @scalar/oas-utils@0.2.67

## 0.2.70

### Patch Changes

- Updated dependencies [c929284]
- Updated dependencies [2275977]
- Updated dependencies [3a0c367]
- Updated dependencies [89a2cc7]
  - @scalar/oas-utils@0.2.66

## 0.2.69

### Patch Changes

- Updated dependencies [3bec045]
- Updated dependencies [743474e]
- Updated dependencies [cfe9b85]
- Updated dependencies [4d45f7b]
- Updated dependencies [6599473]
- Updated dependencies [0e19781]
  - @scalar/oas-utils@0.2.65

## 0.2.68

### Patch Changes

- Updated dependencies [931106f]
  - @scalar/oas-utils@0.2.64

## 0.2.67

### Patch Changes

- Updated dependencies [ada8545]
  - @scalar/oas-utils@0.2.63

## 0.2.66

### Patch Changes

- Updated dependencies [097ab40]
  - @scalar/oas-utils@0.2.62

## 0.2.65

### Patch Changes

- 4cf8c52: feat: mock the OAuth code flow
- Updated dependencies [7323370]
- Updated dependencies [d7a6c55]
- Updated dependencies [69bda25]
  - @scalar/openapi-parser@0.8.8
  - @scalar/oas-utils@0.2.61

## 0.2.64

### Patch Changes

- Updated dependencies [2b540b9]
  - @scalar/openapi-types@0.1.4
  - @scalar/oas-utils@0.2.60
  - @scalar/openapi-parser@0.8.7

## 0.2.63

### Patch Changes

- Updated dependencies [4e50d65]
  - @scalar/oas-utils@0.2.59

## 0.2.62

### Patch Changes

- @scalar/oas-utils@0.2.58

## 0.2.61

### Patch Changes

- Updated dependencies [6394a5d]
- Updated dependencies [4738228]
  - @scalar/openapi-parser@0.8.7
  - @scalar/oas-utils@0.2.57

## 0.2.60

### Patch Changes

- Updated dependencies [b8f9a95]
- Updated dependencies [8759e7f]
  - @scalar/oas-utils@0.2.56
  - @scalar/openapi-types@0.1.3
  - @scalar/openapi-parser@0.8.6

## 0.2.59

### Patch Changes

- Updated dependencies [0ddd4f3]
  - @scalar/oas-utils@0.2.55

## 0.2.58

### Patch Changes

- e911047: Add default exports
- Updated dependencies [d064a78]
- Updated dependencies [3db9355]
- Updated dependencies [2ff5905]
- Updated dependencies [9a2d5ca]
- Updated dependencies [e911047]
  - @scalar/openapi-parser@0.8.6
  - @scalar/oas-utils@0.2.54
  - @scalar/openapi-types@0.1.2

## 0.2.57

### Patch Changes

- Updated dependencies [46a55ae]
  - @scalar/oas-utils@0.2.53

## 0.2.56

### Patch Changes

- @scalar/oas-utils@0.2.52

## 0.2.55

### Patch Changes

- Updated dependencies [983a5e4]
- Updated dependencies [aee166c]
- Updated dependencies [ef49617]
  - @scalar/openapi-parser@0.8.5
  - @scalar/oas-utils@0.2.51

## 0.2.54

### Patch Changes

- Updated dependencies [9057781]
  - @scalar/oas-utils@0.2.50

## 0.2.53

### Patch Changes

- Updated dependencies [cd8ba1c]
  - @scalar/oas-utils@0.2.49

## 0.2.52

### Patch Changes

- Updated dependencies [dc20180]
  - @scalar/oas-utils@0.2.48

## 0.2.51

### Patch Changes

- Updated dependencies [96c921c]
  - @scalar/openapi-parser@0.8.4
  - @scalar/oas-utils@0.2.47

## 0.2.50

### Patch Changes

- Updated dependencies [2b8ce6c]
- Updated dependencies [9aa4562]
  - @scalar/oas-utils@0.2.47

## 0.2.49

### Patch Changes

- Updated dependencies [2b75354]
- Updated dependencies [437d54d]
  - @scalar/oas-utils@0.2.46

## 0.2.48

### Patch Changes

- Updated dependencies [ddeaada]
- Updated dependencies [71278e1]
  - @scalar/oas-utils@0.2.45

## 0.2.47

### Patch Changes

- Updated dependencies [7e5dfbb]
- Updated dependencies [9d88423]
- Updated dependencies [674922f]
- Updated dependencies [e15b021]
- Updated dependencies [73f728e]
- Updated dependencies [9cd23e3]
  - @scalar/oas-utils@0.2.44
  - @scalar/openapi-parser@0.8.3

## 0.2.46

### Patch Changes

- Updated dependencies [dc9aff2]
- Updated dependencies [6bb85a5]
  - @scalar/openapi-types@0.1.1
  - @scalar/openapi-parser@0.8.2
  - @scalar/oas-utils@0.2.43

## 0.2.45

### Patch Changes

- Updated dependencies [5483fc3]
  - @scalar/oas-utils@0.2.42

## 0.2.44

### Patch Changes

- Updated dependencies [5bd8337]
- Updated dependencies [f931ac7]
  - @scalar/openapi-parser@0.8.1
  - @scalar/oas-utils@0.2.41

## 0.2.43

### Patch Changes

- Updated dependencies [b4f9f97]
- Updated dependencies [0afb293]
- Updated dependencies [b4f9f97]
- Updated dependencies [e67f5a8]
- Updated dependencies [b4f9f97]
- Updated dependencies [b4f9f97]
- Updated dependencies [b63be39]
- Updated dependencies [b231e7d]
- Updated dependencies [152c016]
- Updated dependencies [b4f9f97]
  - @scalar/openapi-parser@0.8.0
  - @scalar/oas-utils@0.2.40
  - @scalar/openapi-types@0.1.0

## 0.2.42

### Patch Changes

- @scalar/oas-utils@0.2.39

## 0.2.41

### Patch Changes

- 7a6783e: feat(galaxy): migrate galaxy to monorepo
  - @scalar/oas-utils@0.2.38

## 0.2.40

### Patch Changes

- @scalar/oas-utils@0.2.37

## 0.2.39

### Patch Changes

- Updated dependencies [af75550]
  - @scalar/oas-utils@0.2.36

## 0.2.38

### Patch Changes

- @scalar/oas-utils@0.2.35

## 0.2.37

### Patch Changes

- Updated dependencies [78db8f5]
- Updated dependencies [7f11bc6]
  - @scalar/oas-utils@0.2.34

## 0.2.36

### Patch Changes

- @scalar/oas-utils@0.2.33

## 0.2.35

### Patch Changes

- Updated dependencies [1c81549]
  - @scalar/oas-utils@0.2.32

## 0.2.34

### Patch Changes

- Updated dependencies [c220358]
- Updated dependencies [7ec175b]
  - @scalar/oas-utils@0.2.31

## 0.2.33

### Patch Changes

- @scalar/oas-utils@0.2.30

## 0.2.32

### Patch Changes

- Updated dependencies [8672a78]
- Updated dependencies [078ca72]
- Updated dependencies [520caff]
  - @scalar/oas-utils@0.2.29

## 0.2.31

### Patch Changes

- Updated dependencies [dba83e4]
  - @scalar/oas-utils@0.2.28

## 0.2.30

### Patch Changes

- Updated dependencies [17e06de]
  - @scalar/oas-utils@0.2.27

## 0.2.29

### Patch Changes

- @scalar/oas-utils@0.2.26

## 0.2.28

### Patch Changes

- Updated dependencies [9cc6311]
  - @scalar/oas-utils@0.2.25

## 0.2.27

### Patch Changes

- @scalar/oas-utils@0.2.24

## 0.2.26

### Patch Changes

- Updated dependencies [8eec1b7]
  - @scalar/oas-utils@0.2.23

## 0.2.25

### Patch Changes

- @scalar/oas-utils@0.2.22

## 0.2.24

### Patch Changes

- Updated dependencies [e18029f]
  - @scalar/oas-utils@0.2.21

## 0.2.23

### Patch Changes

- @scalar/oas-utils@0.2.20

## 0.2.22

### Patch Changes

- Updated dependencies [bf2895e]
  - @scalar/oas-utils@0.2.19

## 0.2.21

### Patch Changes

- Updated dependencies [9815191]
- Updated dependencies [869d255]
  - @scalar/oas-utils@0.2.18

## 0.2.20

### Patch Changes

- ad002b9: feat: add headers to mocked responses
- f4e0edc: fix: imports cause a circular reference
- ad002b9: feat: support redirects
- ad002b9: feat: support all content types

## 0.2.19

### Patch Changes

- @scalar/oas-utils@0.2.17

## 0.2.18

### Patch Changes

- de9e775: fix: tries to register non-http methods as routes

## 0.2.17

### Patch Changes

- Updated dependencies [7761630]
  - @scalar/oas-utils@0.2.16

## 0.2.16

### Patch Changes

- Updated dependencies [1dab515]
  - @scalar/oas-utils@0.2.15

## 0.2.15

### Patch Changes

- 6d2cfe8: chore: update build setup
- 3f219f4: feat: add OpenAuth2 token endpoint
- 3f219f4: feat: check whether OpenAuth2 password grant authentication is required

## 0.2.14

### Patch Changes

- @scalar/oas-utils@0.2.14

## 0.2.13

### Patch Changes

- Updated dependencies [1a675be]
  - @scalar/oas-utils@0.2.13

## 0.2.12

### Patch Changes

- Updated dependencies [618285e]
  - @scalar/oas-utils@0.2.12

## 0.2.11

### Patch Changes

- Updated dependencies [ad7fd7e]
  - @scalar/oas-utils@0.2.11

## 0.2.10

### Patch Changes

- Updated dependencies [d58841b]
  - @scalar/oas-utils@0.2.10

## 0.2.9

### Patch Changes

- Updated dependencies [d6a2a4d]
- Updated dependencies [632d6f7]
  - @scalar/oas-utils@0.2.9

## 0.2.8

### Patch Changes

- Updated dependencies [a01df62]
  - @scalar/oas-utils@0.2.8

## 0.2.7

### Patch Changes

- Updated dependencies [7f4d22e]
  - @scalar/oas-utils@0.2.7

## 0.2.6

### Patch Changes

- Updated dependencies [cefe804]
- Updated dependencies [fec6f8e]
- Updated dependencies [d0aec62]
  - @scalar/oas-utils@0.2.6

## 0.2.5

### Patch Changes

- 94e68ab: chore: upgrade typescript to 5.5
- Updated dependencies [a298195]
- Updated dependencies [326bd3d]
- Updated dependencies [94e68ab]
  - @scalar/oas-utils@0.2.5

## 0.2.4

### Patch Changes

- Updated dependencies [c20c7d0]
  - @scalar/oas-utils@0.2.4

## 0.2.3

### Patch Changes

- Updated dependencies [362d47a]
  - @scalar/oas-utils@0.2.3

## 0.2.2

### Patch Changes

- Updated dependencies [a2cb3c3]
  - @scalar/oas-utils@0.2.2

## 0.2.1

### Patch Changes

- e0fc110: chore: patch bump all package
- f0acc89: chore: upgrade to new @scalar/openapi-parser version
- Updated dependencies [e0fc110]
- Updated dependencies [f0acc89]
  - @scalar/oas-utils@0.2.1

## 0.2.0

### Minor Changes

- 7f8ef74: chore: remove aliasing

### Patch Changes

- b38c7ed: Update build configs to a standardized format
- 6fbb57e: feat: release all the packages
- Updated dependencies [7f8ef74]
- Updated dependencies [96347a1]
- Updated dependencies [8494349]
- Updated dependencies [6fbb57e]
  - @scalar/oas-utils@0.2.0

## 0.1.72

### Patch Changes

- Updated dependencies [c951512]
  - @scalar/oas-utils@0.1.17

## 0.1.71

### Patch Changes

- Updated dependencies [cc5402c]
  - @scalar/oas-utils@0.1.16

## 0.1.70

### Patch Changes

- 32b08ad: feat: http basic auth middleware

## 0.1.69

### Patch Changes

- Updated dependencies [f472998]
  - @scalar/oas-utils@0.1.15

## 0.1.68

### Patch Changes

- Updated dependencies [7205137]
- Updated dependencies [d369ac4]
  - @scalar/oas-utils@0.1.14

## 0.1.67

### Patch Changes

- Updated dependencies [5aa656f]
  - @scalar/oas-utils@0.1.13

## 0.1.66

### Patch Changes

- 165b901: feat: dynamic values for generated examples
- Updated dependencies [61b8ddc]
- Updated dependencies [165b901]
  - @scalar/oas-utils@0.1.12

## 0.1.65

### Patch Changes

- 742ef52: feat: add wildcard CORS headers
- 46a3a94: feat: return responses other than 200

## 0.1.64

### Patch Changes

- Updated dependencies [624604e]
  - @scalar/oas-utils@0.1.11

## 0.1.63

### Patch Changes

- 670156e: chore: bump packages

## 0.1.62

### Patch Changes

- 09b38c4: fix: openapi.json returns yaml string
- ea0eed3: fix: types not available

## 0.1.61

### Patch Changes

- 5a2f0c9: fix: release workflow fails

## 0.1.60

### Patch Changes

- 17841a8: fix: wrong repository URL in the package.json

## 0.1.59

### Patch Changes

- 45dc04b: fix: can’t release packages
- Updated dependencies [9ba838b]
- Updated dependencies [45dc04b]
  - @scalar/api-reference@1.22.24
  - @scalar/oas-utils@0.1.10
  - @scalar/galaxy@0.1.2

## 0.1.58

### Patch Changes

- 05e2e27: chore: add provenance statement
- Updated dependencies [05e2e27]
  - @scalar/api-reference@1.22.23
  - @scalar/galaxy@0.1.1
  - @scalar/oas-utils@0.1.9

## 0.1.57

### Patch Changes

- Updated dependencies [f1bf5bc]
- Updated dependencies [085a0c2]
- Updated dependencies [fa10d45]
  - @scalar/api-reference@1.22.22
  - @scalar/oas-utils@0.1.8

## 0.1.56

### Patch Changes

- Updated dependencies [07211ad]
- Updated dependencies [801ad65]
- Updated dependencies [d4fa19b]
- Updated dependencies [b234d1d]
  - @scalar/api-reference@1.22.21
  - @scalar/oas-utils@0.1.7

## 0.1.55

### Patch Changes

- Updated dependencies [a8c3045]
- Updated dependencies [1324378]
- Updated dependencies [9201802]
  - @scalar/api-reference@1.22.20

## 0.1.54

### Patch Changes

- @scalar/api-reference@1.22.19

## 0.1.53

### Patch Changes

- Updated dependencies [45dccb0]
- Updated dependencies [abff1f4]
  - @scalar/api-reference@1.22.18

## 0.1.52

### Patch Changes

- Updated dependencies [53ba90d]
- Updated dependencies [b42479c]
- Updated dependencies [4c38ac1]
  - @scalar/galaxy@0.1.0
  - @scalar/api-reference@1.22.17

## 0.1.51

### Patch Changes

- Updated dependencies [7e1d318]
  - @scalar/api-reference@1.22.16

## 0.1.50

### Patch Changes

- Updated dependencies [fc2c90f]
  - @scalar/api-reference@1.22.15

## 0.1.49

### Patch Changes

- Updated dependencies [b8e3f09]
  - @scalar/api-reference@1.22.14

## 0.1.48

### Patch Changes

- Updated dependencies [c05c90e]
- Updated dependencies [2700c5c]
  - @scalar/api-reference@1.22.13

## 0.1.47

### Patch Changes

- Updated dependencies [55398db]
  - @scalar/api-reference@1.22.12

## 0.1.46

### Patch Changes

- Updated dependencies [b24b455]
- Updated dependencies [43e1217]
  - @scalar/api-reference@1.22.11

## 0.1.45

### Patch Changes

- @scalar/api-reference@1.22.10

## 0.1.44

### Patch Changes

- Updated dependencies [6f68b40]
- Updated dependencies [4d31b19]
  - @scalar/api-reference@1.22.9

## 0.1.43

### Patch Changes

- Updated dependencies [24662c3]
  - @scalar/api-reference@1.22.8

## 0.1.42

### Patch Changes

- Updated dependencies [c408cf5]
  - @scalar/api-reference@1.22.7

## 0.1.41

### Patch Changes

- Updated dependencies [cf12a95]
- Updated dependencies [7b37c63]
  - @scalar/api-reference@1.22.6

## 0.1.40

### Patch Changes

- Updated dependencies [d03ab0f]
  - @scalar/api-reference@1.22.5

## 0.1.39

### Patch Changes

- Updated dependencies [adc0693]
  - @scalar/api-reference@1.22.4

## 0.1.38

### Patch Changes

- @scalar/api-reference@1.22.3

## 0.1.37

### Patch Changes

- @scalar/api-reference@1.22.2

## 0.1.36

### Patch Changes

- Updated dependencies [8dc1640]
  - @scalar/api-reference@1.22.1

## 0.1.35

### Patch Changes

- 22f2858: chore: ran syncpack to update packages
- Updated dependencies [22f2858]
- Updated dependencies [ced76e5]
- Updated dependencies [0e64a36]
- Updated dependencies [3afec45]
  - @scalar/api-reference@1.22.0
  - @scalar/oas-utils@0.1.6

## 0.1.34

### Patch Changes

- Updated dependencies [851017a]
  - @scalar/api-reference@1.21.2

## 0.1.33

### Patch Changes

- Updated dependencies [b4abb34]
  - @scalar/api-reference@1.21.1

## 0.1.32

### Patch Changes

- Updated dependencies [51d4997]
  - @scalar/api-reference@1.20.32

## 0.1.31

### Patch Changes

- Updated dependencies [b903a2f]
  - @scalar/api-reference@1.20.31

## 0.1.30

### Patch Changes

- Updated dependencies [deabe4c]
- Updated dependencies [3ba9774]
- Updated dependencies [a14fc32]
- Updated dependencies [3d4d83e]
  - @scalar/api-reference@1.20.30
  - @scalar/oas-utils@0.1.5

## 0.1.29

### Patch Changes

- Updated dependencies [24b3c2a]
  - @scalar/oas-utils@0.1.4
  - @scalar/api-reference@1.20.29

## 0.1.28

### Patch Changes

- Updated dependencies [622f31b]
- Updated dependencies [f2c2ce8]
  - @scalar/api-reference@1.20.28

## 0.1.27

### Patch Changes

- Updated dependencies [605f522]
  - @scalar/api-reference@1.20.27

## 0.1.26

### Patch Changes

- Updated dependencies [050410a]
  - @scalar/api-reference@1.20.26

## 0.1.25

### Patch Changes

- Updated dependencies [1504d3b]
  - @scalar/api-reference@1.20.25

## 0.1.24

### Patch Changes

- Updated dependencies [ab58747]
  - @scalar/api-reference@1.20.24

## 0.1.23

### Patch Changes

- @scalar/api-reference@1.20.23

## 0.1.22

### Patch Changes

- Updated dependencies [4089634]
  - @scalar/api-reference@1.20.22

## 0.1.21

### Patch Changes

- @scalar/api-reference@1.20.21

## 0.1.20

### Patch Changes

- Updated dependencies [c14568f]
  - @scalar/oas-utils@0.1.3
  - @scalar/api-reference@1.20.20

## 0.1.19

### Patch Changes

- Updated dependencies [c99f6ff]
  - @scalar/api-reference@1.20.18

## 0.1.18

### Patch Changes

- Updated dependencies [5b4c8a5]
  - @scalar/api-reference@1.20.17

## 0.1.17

### Patch Changes

- Updated dependencies [5232eab]
  - @scalar/api-reference@1.20.16

## 0.1.16

### Patch Changes

- Updated dependencies [8f03345]
  - @scalar/api-reference@1.20.15

## 0.1.15

### Patch Changes

- Updated dependencies [78f2ab3]
  - @scalar/api-reference@1.20.14

## 0.1.14

### Patch Changes

- Updated dependencies [8b0691b]
  - @scalar/api-reference@1.20.13
  - @scalar/oas-utils@0.1.2

## 0.1.13

### Patch Changes

- Updated dependencies [999dfc9]
  - @scalar/api-reference@1.20.12

## 0.1.12

### Patch Changes

- Updated dependencies [d70bda7]
  - @scalar/api-reference@1.20.11

## 0.1.11

### Patch Changes

- Updated dependencies [ae193a8]
- Updated dependencies [bec8e52]
  - @scalar/api-reference@1.20.10

## 0.1.10

### Patch Changes

- Updated dependencies [5260d07]
- Updated dependencies [f861efa]
  - @scalar/api-reference@1.20.9

## 0.1.9

### Patch Changes

- @scalar/api-reference@1.20.8

## 0.1.8

### Patch Changes

- Updated dependencies [1e658b0]
- Updated dependencies [06c57ca]
  - @scalar/api-reference@1.20.7

## 0.1.7

### Patch Changes

- @scalar/api-reference@1.20.6

## 0.1.6

### Patch Changes

- Updated dependencies [0c5e22c]
  - @scalar/api-reference@1.20.5

## 0.1.5

### Patch Changes

- @scalar/api-reference@1.20.4

## 0.1.4

### Patch Changes

- Updated dependencies [61a97e2]
  - @scalar/api-reference@1.20.3

## 0.1.3

### Patch Changes

- Updated dependencies [9fe930c]
  - @scalar/api-reference@1.20.2

## 0.1.2

### Patch Changes

- Updated dependencies [4b5a136]
- Updated dependencies [1fb2eac]
- Updated dependencies [01476a9]
- Updated dependencies [083e0a1]
  - @scalar/api-reference@1.20.1

## 0.1.1

### Patch Changes

- 31aae5e: chore: moved shared types and methods into oas-utils
- Updated dependencies [6dc67c1]
- Updated dependencies [c4500f6]
- Updated dependencies [41f0d86]
- Updated dependencies [31aae5e]
  - @scalar/api-reference@1.20.0
  - @scalar/oas-utils@0.1.1

## 0.1.0

### Minor Changes

- a866e91: refactor: switch to @scalar/openapi-parser

### Patch Changes

- 0399390: chore: update dependencies

## 0.0.2

### Patch Changes

- 96b85ef: feat: new @scalar/mock-server package
