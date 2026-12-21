# @scalar/api-reference

## 1.90.0

### Minor Changes

- [#10589](https://github.com/scalar/scalar/pull/10589): Add a `component.js` bundle registering `<scalar-api-reference>` with shadow-root styles and navigation.

  Share the embedded reference’s saved color mode with its host and support a reactive forced theme, including in Ask AI settings.

  Keep request editor padding and focus styles consistent inside the embedded API Client.

  Scope the Search shortcut to the embedded reference. Move focus into the embedded API Client when it opens and restore focus to Test Request when it closes.

### Patch Changes

- [#11563](https://github.com/scalar/scalar/pull/11563): Use pixel units instead of rem so embedded references keep their sizes when the host page changes its root font size. Markdown headings no longer scale with the browser's default font-size setting, which keeps them in proportion with body text (browser zoom still scales everything).

## 1.89.0

### Minor Changes

- [#11569](https://github.com/scalar/scalar/pull/11569): Add `hideOpenInAiLinks` to hide third-party AI links in the API Reference operation menu. When only MCP installation is available, the button reads **Connect MCP** and shows the Cursor and VS Code icons.

### Patch Changes

- [#11567](https://github.com/scalar/scalar/pull/11567): Include SDK installation instructions from `info.x-scalar-sdk-installation` in full Markdown exports and introduction pages. Single-operation pages include instructions only for languages used in their displayed custom request examples. The API Reference and Markdown exports now trim SDK language names and skip blank ones consistently.
- [#11564](https://github.com/scalar/scalar/pull/11564): feat: show the selected request body example's description in the request card, and collapse request and response descriptions to one line
- [#11559](https://github.com/scalar/scalar/pull/11559): fix: CMD/CTRL + k no longer opens an invisible search modal on narrow screens

## 1.88.2

### Patch Changes

- [#11503](https://github.com/scalar/scalar/pull/11503): OpenAPI response links use workspace navigation events. Standalone Operation blocks can send the target operation's navigation ID to a host event bus.

  Hosts that supplied `NAVIGATION_HREF` can handle response-link actions through the existing `scroll-to:nav-item` workspace event. Hosts rendering `Content` directly can pass `navigationHref` to preserve native URLs for operation lists and AsyncAPI replies.
- [#11538](https://github.com/scalar/scalar/pull/11538): Reuse schema reads across OpenAPI search entries to speed up the first search on documents with shared references.
- [#11538](https://github.com/scalar/scalar/pull/11538): Keep the search dialog responsive on first open by building its index in small batches. Announce longer indexing waits to screen readers.

## 1.88.1

### Patch Changes

- [#11501](https://github.com/scalar/scalar/pull/11501): Remove the dot before request body schema names and style model links consistently with links in schema fields. Use plain text styling when the model cannot be opened.
- [#11502](https://github.com/scalar/scalar/pull/11502): Keep response example pickers compact so short descriptions remain fully visible when the footer wraps.
- [#11524](https://github.com/scalar/scalar/pull/11524): Stop the first tag from shifting down while the reference loads: description entries no longer leave an empty placeholder above it.
- [#10657](https://github.com/scalar/scalar/pull/10657): Render conditional schemas, array contains constraints, and dependencies in AsyncAPI and OpenAPI 3.1+ schemas, respecting declared JSON Schema dialects.
- [#11526](https://github.com/scalar/scalar/pull/11526): Defer building the API reference search index until the search dialog opens so that loading a large document does less work up front.
- [#11495](https://github.com/scalar/scalar/pull/11495): Make overflowing request paths reachable with Tab and scrollable with the arrow keys in Safari. Tab skips paths that fit.
- [#11518](https://github.com/scalar/scalar/pull/11518): Allow keyboard users to focus and scroll a server URL when it does not fit in the API Reference.
- [#11534](https://github.com/scalar/scalar/pull/11534): Declare the API Reference page language from its configured locale so assistive technology can use it from the initial HTML. Default to English when no usable language is configured.

## 1.88.0

### Minor Changes

- [#11472](https://github.com/scalar/scalar/pull/11472): Add an option to treat double-brace variables as literal text when editing and sending requests.

  Fix a request editor save race so reverting a pending edit restores the original value.
- [#11454](https://github.com/scalar/scalar/pull/11454): Move an operation's row of actions beside its request bar in the modern layout, with the request example under it. The row stays in view with the bar while the operation scrolls. It reads: the author badges, a line, then Open in and the rest of the actions as icons with tooltips. What the request needs to authenticate moves into the header of the request example card, where its label ends in an ellipsis when the header runs short of room. A request without an example keeps it in the row, as tall as the icons, lighting up under the pointer as they do, with the same room on both sides of the line. Badges that do not fit wrap under the actions, which stay level with the bar. In one column the row sits above the title, and on a phone Open in leaves the row so it keeps to one line.

  - **Open in** opens the operation in ChatGPT, Claude, Perplexity, Grok or Cursor, with a prompt that points the app at the OpenAPI document. It shows when the document was loaded from an address those apps can reach, so not for inline content, a document on localhost or a private network, or an address that carries a user name, a password or a secret in its query, such as an API key, a token or the signature of a presigned URL. Its menu takes the language and direction of the reference.
  - With `mcp.url` configured, a button copies the URL of the MCP server and says so when the copy fails, and the Open in menu installs the server in Cursor or VS Code.
  - Ask AI is an icon that opens a field across the whole row.
  - Copy as Markdown is an icon. Its accessible name stays "Copy as Markdown", and "Copied" is announced beside it. A copy that takes a moment shows a spinner and says "Preparing Markdown…" before the check, in the tooltip and to a screen reader. The labelled button of the classic layout and of AsyncAPI pages shows the same wait.

  The request example starts a little higher, so the title of its card lines up with the first line of the description beside it. Content that scrolls under the bar and the row fades out on an eased curve, and the bar writes its path with the spacing of the API Client's address bar, so the path no longer shifts as the bar grows into the client. A menu that opens in place in the row, such as the authentication details of a request without an example or a host's own menu in one of the row's slots, opens in full over the title and the bar from a row that wraps or sits above the title.

  The `actions` slot of an operation still replaces the copy control, and with it Open in and the MCP button. A host that publishes Markdown of its own keeps the row as designed instead: the `Operation` of `@scalar/api-reference` takes `getMarkdown`, a function whose Markdown Copy as Markdown copies in place of the Markdown it makes from the document, and `openInPrompt`, the prompt Open in hands the apps in place of one that points them at the document. With a prompt, Open in shows for any document, including one passed in inline. `Content` takes `openInPrompt` too, as a function that makes the prompt for each operation and webhook it renders, so a host that renders on the server can show Open in there as it does in the browser. The shared renderer in `@scalar/blocks` takes Open in, Ask AI and the MCP button from its host through the `openIn`, `askAgent` and `copyMcpUrl` slots, so the Operation block on its own offers Copy as Markdown. New optional translation keys: `actions.openIn`, `actions.openInApp`, `actions.preparingMarkdown`, `mcp.copyUrl`, `mcp.copyUrlFailed` and `mcp.installIn`.

  Selecting an operation under a bar registered by the host page no longer leaves a sliver of its heading under that bar when the page falls between two pixels.
- [#11469](https://github.com/scalar/scalar/pull/11469): Show OpenAPI response links and their parameter mappings in the response details. Open linked operations directly in API Reference when their targets are available.
- [#11454](https://github.com/scalar/scalar/pull/11454): Show an operation's method, path and Test Request button in a request bar under its title in the modern layout. The bar stays in view 12px below the top of the window while the operation scrolls. A long path stays on one line and runs on to the Test button, scrolling sideways without a scrollbar and fading out at the end that has more to show, as in the API Client's address bar. Its path can be copied with a button that comes over the end of the path on hover, names itself in a tooltip and, in an API reference, says when the copy fails. The bar has the height and the corners of the API Client's address bar, grows into it when the client opens, stays off the page while the client is open, and takes it back when the client closes. Its button reads "Test" and keeps "Test Request" as the start of its accessible name. A translation that changes `operation.testRequest` but not `operation.test` keeps showing its own label, so the visible label stays part of the accessible name. A label too long to fit beside the path puts the button on a line of its own under it, as wide as the bar.

  The request example card is titled "Request" with the example picker beside the title, Ask AI sits beside Copy as Markdown, and the Test Request button shows the download of the API Client in place of the toast. In the classic layout, a collapsed operation keeps that button in its header until the download is over. An operation's external docs link moves below its examples.

  The Operation block of `@scalar/blocks` shares this layout, request bar included. Its Test button shows when `onTestRequest` is set, as Test Request did. Set `--scalar-custom-header-height` to the height of a fixed or sticky page header to keep the bar, the row of actions and the examples below it.

  `useLazyApiClient` accepts an optional `present` hook around the delayed opening, and `createApiClientModal` an optional `dismiss` hook around closing, which decides when the modal closes. `modalState.hide()` closes the modal without it. New optional translation keys: `operation.request`, `operation.test`, `operation.testRequestLoading`, `operation.testRequestLoadFailed`, `actions.copyEndpointUrlFailed` and `agent.send`.

### Patch Changes

- [#11488](https://github.com/scalar/scalar/pull/11488): Send questions submitted from an operation's Ask AI Agent field automatically once the agent and its API context are ready.
- [#11466](https://github.com/scalar/scalar/pull/11466): Add built-in Japanese (`ja`) translations across API Reference, API Client, and schema blocks.
- [#11460](https://github.com/scalar/scalar/pull/11460): Speed up AsyncAPI model and message schema adaptation by indexing component names.
- [#11487](https://github.com/scalar/scalar/pull/11487): Include the HTTP method and path, or webhook name, when asking Agent Scalar a question from an operation. Localize the context and shorten exceptionally long paths and webhook names.
- [#11454](https://github.com/scalar/scalar/pull/11454): Move keyboard focus into the API Client when it opens with reduced motion turned on. The remaining motion is so short that a switch of visibility became a transition of its own, so the dialog was still hidden while it looked for something to focus. Every remaining transition now jumps to its end at once and still reports that it ended.
- [#11486](https://github.com/scalar/scalar/pull/11486): Restore the previous request and response example sizing while keeping Markdown rendering for response descriptions.
- [#11454](https://github.com/scalar/scalar/pull/11454): The MCP rows in the sidebar now render when `mcp.name` or `mcp.url` has characters outside Latin-1, such as `銀河 API`. Their Cursor and VS Code links are now built by the same helper as an operation's Open in menu, so the Cursor link percent-encodes its Base64 configuration and a `+` in it is no longer read as a space.
- [#11468](https://github.com/scalar/scalar/pull/11468): Add Angular HttpClient request examples. Select `angular/httpclient` to generate an injectable Angular service that sends the request.
  Java integrations can select it with `ScalarTarget.ANGULAR` and `ScalarClient.HTTP_CLIENT`.

## 1.87.1

### Patch Changes

- [#11278](https://github.com/scalar/scalar/pull/11278): Render read-only API Client responses with ScalarCodeBlock and keep the CodeMirror CSS and HTML modes out of the API Reference bundles.

  Render long responses in a viewport and progressively highlight their source, including long multiline tokens. Use the same language highlighting in short and virtualized code blocks. Apply JSON Preview formatting edits in one pass.

  Use one Tab stop for code folds and move between them with the Up and Down arrow keys. Fold buttons use the shared keyboard focus color.

  Use ScalarCodeBlock with `maxHeight` for bounded API Reference examples and API Client Raw and JSON Preview. Replace imports of ScalarVirtualCodeBlock with ScalarCodeBlock and pass a CSS height limit such as `100vh`.

  Use the same code inset and themed line spacing for short and virtualized API Reference examples.

  Browser Find and native selection are limited to mounted lines in virtualized code blocks. Use Copy for the complete source.
- [#11459](https://github.com/scalar/scalar/pull/11459): Add an Operation block for embedding an OpenAPI operation with its parameters, request body, responses, and interactive examples. API Reference shares the block's renderer so both views stay in sync.

## 1.87.0

### Minor Changes

- [#11352](https://github.com/scalar/scalar/pull/11352): Plugins can add named themes to the list of available themes with a new `themes` slot. Select one with `theme: '<slug>'`; it renders on top of the default theme in the same layer as the built-in themes, so `customCss` still overrides it, and the developer tools theme picker lists it first. Built-in theme names are reserved, and an unknown `theme` now renders the default theme with a warning instead of being rewritten to `'default'` when the configuration is parsed. `ScalarThemeSwatches` takes an optional `baseCss` for the colors a partial theme leaves out.

  Nuxt's bundled palette uses the same theme registry, so a theme selected in `ScalarApiReference` can supply its own colors.

  Docusaurus uses its bundled palette by default. A selected plugin theme follows the site's light and dark setting. In Hono, Next.js, SvelteKit, FastAPI, Django Ninja, and NestJS, plugin themes selected in the developer tools also apply to cards and sidebars.

### Patch Changes

- [#11379](https://github.com/scalar/scalar/pull/11379): Display the original name of referenced models whose names contain URL-escaped characters.
- [#11383](https://github.com/scalar/scalar/pull/11383): Fix API Reference links that sent readers to the wrong endpoint when slugs collided. Every colliding operation or webhook gets a stable suffix, so update bookmarks that used the shared anchor.

  An empty custom tag slug now falls back to the tag name. Every tagged endpoint URL in that configuration includes the tag segment, even when the endpoint slug is unique. Update existing bookmarks, for example from `#tag/list` to `#tag/accounts/list`.

  Schemas whose `x-tags` name an undeclared navigation tag now appear in the sidebar under that tag, even when the tag contains only models.
- [#11387](https://github.com/scalar/scalar/pull/11387): Apply the color mode inside the shadow root when the API reference is embedded in one, instead of on the host page's body. Popups render inside the themed element too. The Explore Scalar booking calendar no longer turns dark on a light page with code samples.
- [#11380](https://github.com/scalar/scalar/pull/11380): fix: include Scalar’s MIT license in the npm package and standalone scripts
- [#11367](https://github.com/scalar/scalar/pull/11367): Wrap the links below the API title to keep labels visible on narrow pages. In wide layouts, preserve plain-text labels and hide trailing dividers when links wrap, including on touch devices. Preserve the width of pages with a stable scrollbar gutter when opening a dialog, including API Reference Search.
- [#11351](https://github.com/scalar/scalar/pull/11351): Keep response descriptions and media type selectors in place when opening an accordion, with full Markdown in the panel for descriptions that need it.
- [#11381](https://github.com/scalar/scalar/pull/11381): Give long response descriptions more room in the example card. Share the available height between the request and response cards on wide screens, and let descriptions flow with the page in the single-column layout.
- [#11381](https://github.com/scalar/scalar/pull/11381): Show readable plain text in response status labels and collapsed response rows. Preserve spaces at line breaks, omit code blocks from labels, and keep Markdown formatting in full descriptions.
- [#11394](https://github.com/scalar/scalar/pull/11394): Add a build plugin that enables Tailwind CSS defaults inside the API Reference shadow root and reports missing fallback styles.

## 1.86.2

### Patch Changes

- [#11317](https://github.com/scalar/scalar/pull/11317): Resolve relative OpenAPI documentation links against the document or schema that declares them.

  With a known document or schema base, a fragment-only link such as `#section` points into that resource.
  In browser embeds, relative description URLs such as `/openapi.json` use the page's base URI. Server-side processing needs an absolute HTTP(S) retrieval URL or a document or schema that declares an absolute HTTP(S) base.
- [#11350](https://github.com/scalar/scalar/pull/11350): Keep generated request samples and Test Request in sync with matching named response examples, including parameter examples and changes to the response status or media type.
- [#11325](https://github.com/scalar/scalar/pull/11325): Keep the API Reference sidebar Search button, mobile menu, sticky breadcrumbs, and code examples accessible below registered host headers.
- [#11347](https://github.com/scalar/scalar/pull/11347): Fix Markdown links to headings in the same operation or introduction description.
- [#11321](https://github.com/scalar/scalar/pull/11321): Make OpenAPI 3.2 response examples searchable by `dataValue` and `serializedValue`.
- [#11339](https://github.com/scalar/scalar/pull/11339): Open AsyncAPI channels in the sidebar when `defaultOpenAllTags` is enabled.
- [#11340](https://github.com/scalar/scalar/pull/11340): Resolve relative `pluginUrls` against the page instead of the API reference bundle. With the bundle on a CDN, a URL like `/plugins/my-plugin.js` used to point at the CDN, or fail to resolve at all, so the plugin never loaded. If you self-host the bundle in a different folder from the page and load a plugin from beside it with a URL like `./my-plugin.js`, use an absolute path or full URL instead.

  Unprefixed `.js` and `.mjs` paths also resolve against the page. If an import map uses a bare key like `my-plugin.js`, update the key to `./my-plugin.js` to redirect that page-relative URL.
- [#11348](https://github.com/scalar/scalar/pull/11348): Stabilize the registered-header browser test by waiting for setup scroll and observer work to finish.
- [#11322](https://github.com/scalar/scalar/pull/11322): Restore keyboard navigation after an empty search and clear the active selection when API Reference search results change.
- [#11334](https://github.com/scalar/scalar/pull/11334): Add a stable `parameter-item-content-type` class to the response media type picker, so custom CSS can keep it visible on collapsed responses.
- [#11355](https://github.com/scalar/scalar/pull/11355): Fix the date picker crashing in the standalone bundle.

## 1.86.1

### Patch Changes

- [#11311](https://github.com/scalar/scalar/pull/11311): Keep media-type selections in sync with schemas and examples when an API description changes.
- [#11310](https://github.com/scalar/scalar/pull/11310): Keep the selected response tab, example, schema, and description in sync when the API description adds or removes responses.
- [#11302](https://github.com/scalar/scalar/pull/11302): Localize external example loading, error, and retry messages in API Reference and API Client.
- [#11306](https://github.com/scalar/scalar/pull/11306): Show response media-type pickers on hover or focus again on collapsed responses, keeping the room reserved beside response summaries on narrow screens.
- [#11313](https://github.com/scalar/scalar/pull/11313): Add spacing between the Responses heading and the media-type picker in expanded response rows.
- [#11299](https://github.com/scalar/scalar/pull/11299): Keep each server selectable when multiple entries share a URL template. Request examples and the API client use the selected entry's server variables. The server picker distinguishes entries by name or expanded URL, and the API Reference passes the resolved URL to `onServerChange` for selections with shared templates.

## 1.86.0

### Minor Changes

- [#11272](https://github.com/scalar/scalar/pull/11272): Add `trustedLocalOrigins` so explicitly configured development origins can use HTTP for OAuth authorization and bypass remote proxies for API and OAuth requests.

### Patch Changes

- [#11291](https://github.com/scalar/scalar/pull/11291): Show `x-badges` that come after the operation title in the modern layout beside the authentication badge, separated by a divider, instead of alone in a row above the title.
- [#11253](https://github.com/scalar/scalar/pull/11253): Preserve the selected media type when copying a link to a response schema property.
- [#11235](https://github.com/scalar/scalar/pull/11235): Resolve JSON Schema dynamic references using their lexical resource, and use the same dynamic bindings and static targets for schema rendering and JSON and XML examples.

  - Bundling loads URI-qualified `$dynamicRef` targets through configured loader plugins, including externally referenced meta-schemas. Relative references under an opaque schema identifier stay unresolved. Full bundles retain `x-ext-urls` entries for loaded targets when no URL map is supplied.
  - Media type `schema` and `itemSchema` use the shared schema validator. They preserve chained `$ref-value` links during coercion and retain their existing public TypeScript types.
- [#11236](https://github.com/scalar/scalar/pull/11236): Resolve literal and templated relative OpenAPI server URLs against the configured base server URL or the API description's HTTP(S) location. With either base, `api.example.com/v1`, `api.example.com:8080/v1`, and `myhost:8080/v1` resolve as paths, including when produced by server variables. Use an explicit URL such as `https://api.example.com:8080/v1` or `//api.example.com:8080/v1` to target that host.

  Use path-item servers in Try It and code samples, including selections and server variable edits made in Try It.
- [#11275](https://github.com/scalar/scalar/pull/11275): Replace the AsyncAPI Protobuf parser with pbkit and include its Apache-2.0 license in the package and standalone bundles.
- [#11230](https://github.com/scalar/scalar/pull/11230): Respect document, path, and operation server scopes when selecting, editing, and resolving OpenAPI server URLs.
- [#11296](https://github.com/scalar/scalar/pull/11296): Show the search modal on wide screens when `showSidebar` is false.
- [#11268](https://github.com/scalar/scalar/pull/11268): Generate a standalone ESM build manifest for CI to measure the published UMD and ESM files independently.

## 1.85.0

### Minor Changes

- [#11234](https://github.com/scalar/scalar/pull/11234): Configure available API Reference HTTP clients with `httpClients`. Use exact client IDs or target wildcards such as `shell/*`. The `defaultHttpClient` option also accepts a client ID string.

  When all available clients are under **More**, such as with `featuredClients: []`, the Client Libraries block omits the empty tab list.
- [#11175](https://github.com/scalar/scalar/pull/11175): Use the system font stack and stop loading web fonts. `--scalar-font` and `--scalar-font-code` now default to the platform's own UI and monospace fonts, and the Inter and JetBrains Mono files from fonts.scalar.com are no longer requested. `defaultFonts`, `@scalar/themes/fonts.css` and the `fonts` option of `getThemeStyles` are deprecated and do nothing. A custom theme that names Inter or JetBrains Mono now needs to load that font itself.

### Patch Changes

- [#11232](https://github.com/scalar/scalar/pull/11232): Support custom `x-badges` on OpenAPI schema properties so API references can highlight details like expandable fields. Property rows use the badges declared on the property, including when the property references a model or is an array of models.
- [#11223](https://github.com/scalar/scalar/pull/11223): Name the Explore Scalar dialog with a plain heading instead of Headless UI's `DialogTitle`, now that `ScalarModal` renders a native dialog.
- [#11251](https://github.com/scalar/scalar/pull/11251): Find OpenAPI operations and webhooks by text in their response descriptions.
- [#11215](https://github.com/scalar/scalar/pull/11215): Respect string length bounds when generating plain text and formatted string examples, including API reference examples and mock server responses. Preserve path parameter placeholders in code samples.

## 1.84.0

### Minor Changes

- [#11180](https://github.com/scalar/scalar/pull/11180): Render reusable AsyncAPI messages in a searchable **Messages** section above **Models**. The section lists visible messages from `components.messages` with their headers, payload, examples, and applied traits. Set `hideModels` to hide the section.

### Patch Changes

- [#11222](https://github.com/scalar/scalar/pull/11222): Keep response media-type pickers visible when multiple media types are available and reserve room for them beside response summaries on narrow screens.
- [#11165](https://github.com/scalar/scalar/pull/11165): Update compatible npm dependencies for Vue rendering, HTTP requests and serving, editor utilities, and query caching while preserving supported consumer TypeScript versions.

  Keep string target IDs valid in the production-built Floating component after the Vue update.
- [#11208](https://github.com/scalar/scalar/pull/11208): Keep syntax highlighting in fenced code blocks inside request body and property descriptions.
- [#11169](https://github.com/scalar/scalar/pull/11169): Look up elements and focus through the provided document root instead of `document`. Nothing provides one yet, so behavior is unchanged until shadow-root mounts wire it up
- [#11160](https://github.com/scalar/scalar/pull/11160): Simplify API Reference browser test configuration.
- [#11221](https://github.com/scalar/scalar/pull/11221): Display explicit zero bounds for string lengths and array item counts in schema details.

## 1.83.0

### Minor Changes

- [#11137](https://github.com/scalar/scalar/pull/11137): Add an opt-in ASP.NET Core form naming mode through the API Reference configuration option `multipartNaming: "indexed-dot"`. The body editor, sent requests, and code samples use indexed dotted names such as `Certificates[0].name` for nested fields in multipart and URL-encoded request bodies.

### Patch Changes

- [#11176](https://github.com/scalar/scalar/pull/11176): feat(api-reference): invite developers to the API Hosting beta from the localhost reference

  The localhost reference now shows the Deploy panel's waitlist card in a popup once, shortly after it loads (with several API descriptions, once all of them have loaded), if nobody has started reading yet, as the API client invites its users. It only ever appears when a development server on the developer's own machine serves the page (`localhost`, `*.localhost`, `127.0.0.1`, `[::1]`, on an explicit port), never in automated browsers or jsdom. It is remembered across every port on the same host, and opening the Deploy panel counts too. Hosted references never show it, and `showDeveloperTools: 'never'` turns it off. The localhost toolbar's Deploy button now uses the gradient style.
- [#11146](https://github.com/scalar/scalar/pull/11146): Update compatible npm dependencies for AI chat, encoding, analytics, date handling, HTTP serving, and application query caching.
- [#11145](https://github.com/scalar/scalar/pull/11145): Prevent CSP eval violation reports when loading OAuth authentication and AI Chat by configuring Zod before schemas are constructed.

  This disables JIT compilation for the shared Zod instance, so applications using that same instance may also see slower object parsing.
- [#11130](https://github.com/scalar/scalar/pull/11130): Update nanoid to version 6 for faster identifier generation while preserving existing identifier formats.

## 1.82.1

No changes in this release.

## 1.82.0

### Minor Changes

- [#11020](https://github.com/scalar/scalar/pull/11020): feat: show `x-badges` in the sidebar with the new `showBadgesInSidebar` option

  The option is off by default, so the sidebar looks the same as before. When it is on, the sidebar shows the `x-badges` of operations, webhooks, tags (including nested OpenAPI 3.2 tags), `x-tagGroups` entries and models next to their titles. Navigation entries of these types get an optional `badges` field.

### Patch Changes

- [#11123](https://github.com/scalar/scalar/pull/11123): Fix the API reference freezing on schemas with several recursive or cross-referencing `$ref`s. Generated examples that are too large to render at full depth are now rendered at the deepest depth that fits.
- [#11113](https://github.com/scalar/scalar/pull/11113): Load native AsyncAPI RAML and Protobuf dependencies when their message or model is expanded, sharing authenticated downloads until the document changes and preserving source fallback and prebuilt server resources.

  Use the containing document location for deferred dependencies and prevent remote schemas from invoking a filesystem loader.
- [#11124](https://github.com/scalar/scalar/pull/11124): Render Markdown through `@scalar/markdown` instead of `@scalar/code-highlight`

  None of them pull in lowlight or highlight.js any more: code blocks in descriptions are highlighted by `@scalar/highlight`, the same highlighter `ScalarCodeBlock` uses. A fenced code block without a language is no longer auto-detected and renders as plain text. In `@scalar/openapi-to-markdown` this shows up in descriptions that contain HTML or alerts: an unlabeled fence used to come out labeled with highlight.js's guess (often wrong, such as `properties` for JSON), and now stays unlabeled.
- [#10854](https://github.com/scalar/scalar/pull/10854): Send the selected API source and version as structured chat request metadata, keeping user messages unchanged.

## 1.81.0

### Minor Changes

- [#11089](https://github.com/scalar/scalar/pull/11089): Resolve external RAML and Protobuf dependencies for structured AsyncAPI schema documentation, preserving source fallback when dependencies cannot be fully resolved.

  Show RAML named types in schema headings instead of adding a "RAML type:" line to the description.

  Show inline object item titles in array type signatures across all `@scalar/blocks` consumers, including OpenAPI documentation: an array with `items: { type: 'object', title: 'Pet' }` now displays `array of Pet` instead of `array of object`.
- [#10895](https://github.com/scalar/scalar/pull/10895): Substitute declared credential placeholders in SDK installation text using the selected document authentication, with masked display and real code copy values.

### Patch Changes

- [#11029](https://github.com/scalar/scalar/pull/11029): fix: respect contains match counts in simple array examples

  Generate matching and nonmatching primitive items for direct contains constraints, counting tuple prefixes and respecting item schemas, length bounds, uniqueness, and the declared dialect. Authored examples remain authoritative. Candidate generation is bounded and may return a partial example for contradictory constraints.

  Complex references and compositions, nested object or array candidate synthesis, and XML branch reconstruction retain existing best-effort behavior and are deferred to a follow-up.
- [#11098](https://github.com/scalar/scalar/pull/11098): Select response example labels and syntax highlighting from the media type instead of treating non-XML responses as JSON.
- [#11100](https://github.com/scalar/scalar/pull/11100): Prefer explicit parameter and media type examples over schema examples, avoiding duplicate examples and preserving schema examples as a fallback.
- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.
- [#11094](https://github.com/scalar/scalar/pull/11094): Keep deep-link targets aligned while lazy content and collapsing sections finish changing height.
- [#11111](https://github.com/scalar/scalar/pull/11111): fix: the theme picked in the developer tools now applies on pages where an integration injects its own default theme CSS

## 1.80.0

### Minor Changes

- [#10816](https://github.com/scalar/scalar/pull/10816): Add `documentTypes` to the API Reference plugin API, so a plugin can teach API Reference a document format it does not support natively. The plugin detects its documents, builds their sidebar entries and renders them with its own component, while API Reference handles loading, the document selector, routing and the sidebar.

### Patch Changes

- [#11079](https://github.com/scalar/scalar/pull/11079): Collapse the Ask AI Agent field in the request example footer when focus leaves it, even with a question typed. The expanded field is drawn over the whole footer, so moving focus on to the example picker or Test Request used to land on a control hidden underneath it, with no visible focus ring. The typed question is kept and comes back when the field is focused again, and pressing the field or its send button no longer takes focus from the input, so a click still sends in Safari.
- [#10816](https://github.com/scalar/scalar/pull/10816): Keep plugin document classification consistent through replacement, hydration, and rebasing. Exclude plugin documents from Ask AI and reject unsupported request, authentication, and mock-server processing even when plugin data contains OpenAPI or AsyncAPI fields.
- [#11078](https://github.com/scalar/scalar/pull/11078): Center card headers and footers between the card's edge and the surface beside them. They sat on the card's 4px padding on one side only, so their contents were 2px off center toward the surface: the request example's buttons, for example, were 6px under the code but 10px above the card's edge. Cards keep their height, and a card given `p-0` is unchanged.
- [#11084](https://github.com/scalar/scalar/pull/11084): fix: keep the lazy-load placeholder until mount, so a reference mounted again in the same document hydrates without a mismatch
- [#11004](https://github.com/scalar/scalar/pull/11004): Support TypeScript 6 builds and compiler API consumers while preserving runtime output and public handler types. Keep Nuxt build tooling on its supported TypeScript 5 compiler.
- [#11060](https://github.com/scalar/scalar/pull/11060): Apply saved color-mode preferences after hydrating server-rendered controls.

## 1.79.0

### Minor Changes

- [#10980](https://github.com/scalar/scalar/pull/10980): feat: redesign code cards as a padded shell with the code on a lifted surface

  This changes the default look of every `ScalarCard`, not only the cards in the API reference. `ScalarCard` drops its border and dividers for a 12px shell with 4px of padding, and each plain `ScalarCardSection` becomes an 8px surface lifted off it. If you use these components in your own app, check your cards after this bump:

  - A card recolored to match its page (for example `bg-b-1` on a `bg-b-1` page) no longer has an edge. Pass `border` to bring it back, or give the card a fill that differs from the page.
  - Two plain sections in a row are two surfaces with a 4px gap, where they were one box with a divider.
  - Content placed straight in `ScalarCard` without a section sits inside the 4px padding. Pass `p-0` to remove it.

  In the API reference, the request example, example responses, operations list and AsyncAPI cards all pick this up. The surface color is derived from `--scalar-background-2`, and its outline from `--scalar-shadow-1` and `--scalar-border-color`. A copy button on a surface sits one step above it, toward the text color. Set `--scalar-card-surface`, `--scalar-card-surface-raised` or `--scalar-card-surface-shadow` on `.scalar-card` to change them. Every class name is unchanged, and the new rules are single-class selectors, so existing theme and `customCss` rules keep winning.
- [#11036](https://github.com/scalar/scalar/pull/11036): Add `showDefaultClientsWithSdkInstallation` to show SDK installation tabs alongside built-in HTTP clients in the introduction.
- [#11033](https://github.com/scalar/scalar/pull/11033): Add `persistSelectedClient` to disable saving and restoring the selected code sample client in local storage.

### Patch Changes

- [#11041](https://github.com/scalar/scalar/pull/11041): fix: keep the copy link out of the tag accordion button in the classic layout, so server-rendered markup hydrates
- [#11011](https://github.com/scalar/scalar/pull/11011): Make Vite configuration imports compatible with the native config loader.
- [#11041](https://github.com/scalar/scalar/pull/11041): fix: keep the first tag open while hydrating a server-rendered reference
- [#10996](https://github.com/scalar/scalar/pull/10996): Include operation tag names and their displayed titles (`x-displayName` or `summary`) in API reference search results.
- [#10989](https://github.com/scalar/scalar/pull/10989): Remove the unused inline editor placeholder template and slot declaration.
- [#11027](https://github.com/scalar/scalar/pull/11027): fix: render server-rendered teleports in place until they are mounted, so hydrating the API reference no longer replaces elements of the host page or breaks its dropdowns
- [#10961](https://github.com/scalar/scalar/pull/10961): Preserve named example summaries and names in header, parameter, and body example lists as muted labels above the value boxes while copying only their values. Keep schema example objects intact when their payload contains fields named `value` or `summary`.

  Retain raw object examples in legacy schema example maps.

## 1.78.1

### Patch Changes

- [#10967](https://github.com/scalar/scalar/pull/10967): Use the shared YAML alias limit when rendering RAML and Avro schemas.
- [#10967](https://github.com/scalar/scalar/pull/10967): fix: parse YAML documents that merge shared anchors into many operations

  Since yaml 2.9.1, merge keys (`<<: *anchor`) count toward the alias limit, so large API Gateway exports failed with "Excessive alias count indicates a resource exhaustion attack". The limit is now 100,000 and shared through `YAML_MAX_ALIAS_COUNT` from `@scalar/helpers`.

## 1.78.0

### Minor Changes

- [#10892](https://github.com/scalar/scalar/pull/10892): Allow defaultHttpClient to select custom code samples with targetKey: 'custom'.
- [#10891](https://github.com/scalar/scalar/pull/10891): Support optional display labels for SDK installation tabs while retaining language-based selection and icons.
- [#10902](https://github.com/scalar/scalar/pull/10902): Render self-contained Avro, RAML, and Protobuf schemas as native field and type documentation, retaining copyable source for unsupported schemas.

### Patch Changes

- [#10890](https://github.com/scalar/scalar/pull/10890): Add an Elixir language icon and show it on Elixir SDK installation tabs.
- [#10936](https://github.com/scalar/scalar/pull/10936): Mark hosting waitlist sign-ups from the developer tools Deploy card with an `oss` contact property.
- [#10898](https://github.com/scalar/scalar/pull/10898): Preserve browser-native plugin URL imports when bundling API Reference with Next.js Turbopack.
- [#10908](https://github.com/scalar/scalar/pull/10908): Expose `Scalar.releaseUnusedStyles()` in the standalone bundle to release orphaned CSS without mounting a temporary reference or changing body theme classes. Preserve styles owned by active references and restore detached styles on the next mount.
- [#10873](https://github.com/scalar/scalar/pull/10873): Display the API description version verbatim without adding a `v` prefix, so commit hashes and other version identifiers remain accurate.
- [#10874](https://github.com/scalar/scalar/pull/10874): Automatically group deep-object query parameters with expandable fields in a collapsed row.

  Keep expanded fields open during navigation within a group, and mark flattened fields as required only when every ancestor is required.

- [#10949](https://github.com/scalar/scalar/pull/10949): Show response header examples, including media type examples and OpenAPI 3.2 cookie examples, with explicit examples taking precedence over schema examples. Preserve this precedence through composed schemas and fall back to media type examples when header examples have no usable values.

  Keep external example URLs visible and preserve line breaks in displayed string examples. Across all schemas, array-level examples take precedence over item examples.

  Preserve `x-example` and `x-examples` on OpenAPI 2.0 response headers during upgrades.

## 1.77.0

### Minor Changes

- [#10728](https://github.com/scalar/scalar/pull/10728): Add per-document authentication overrides merged with global defaults and an optional security scheme allowlist for the authentication UI.
- [#10732](https://github.com/scalar/scalar/pull/10732): Render Paths Object and Path Item extensions alongside operation extensions within each operation in both layouts. Preserve arbitrary Paths Object extension values during browser loading and server preprocessing, and exclude them from operation navigation and tag/auth edits.
- [#10662](https://github.com/scalar/scalar/pull/10662): Supply the plugin-aware specification extension renderer by default in API reference components while preserving custom renderer overrides. Export scrollTargetId from the helpers entry point for custom layouts.
- [#10733](https://github.com/scalar/scalar/pull/10733): Render configured and plugin extensions on AsyncAPI channels, operations, messages, servers, and replies.

### Patch Changes

- [#10841](https://github.com/scalar/scalar/pull/10841): Fix the "Auth Required" badge panel briefly overflowing the viewport on hover by mounting the floating panel together with its content, so Floating UI positions it at its real width on first render.
- [#10755](https://github.com/scalar/scalar/pull/10755): fix: add space below section dividers and between the last untagged operation and the next section in the classic layout
- [#10733](https://github.com/scalar/scalar/pull/10733): Align AsyncAPI message and server extensions with their surrounding content and reduce excess spacing.
- [#10734](https://github.com/scalar/scalar/pull/10734): Select an available server when a live API description update removes the previously selected server URL.
- [#10805](https://github.com/scalar/scalar/pull/10805): fix: keep the page on the newest navigation target while an earlier target is still rendering
- [#10771](https://github.com/scalar/scalar/pull/10771): Wrap operation titles without spaces, such as webhook names, on narrow screens instead of pushing the page wider than the viewport.
- [#10732](https://github.com/scalar/scalar/pull/10732): Keep Paths extensions out of request-body snapshots, resets, default routing, and path parameter synchronization. Hide unselected Paths and Path Item extension sections in the classic layout.
- [#10735](https://github.com/scalar/scalar/pull/10735): Preserve server-rendered API content during hydration by restoring the preloaded document state before the first browser render.
- [#10869](https://github.com/scalar/scalar/pull/10869): Revert selected API description uploads in full mode until the backend supports them with agent-key authorization. Full mode uses the agent key's registered documents again.
- [#10818](https://github.com/scalar/scalar/pull/10818): Open search much faster for API descriptions whose models reference each other by expanding each schema only once while building the search index. Preserve property descriptions through shared reference aliases and stop reading wide compositions at the traversal budget.
- [#10820](https://github.com/scalar/scalar/pull/10820): Keep search responsive for API descriptions whose models reference each other by indexing schema fields up to 6 edges deep instead of 64. Fields nested more deeply no longer match their operations in search.
- [#10819](https://github.com/scalar/scalar/pull/10819): Open search faster by reading each schema once per search index build, however many operations reference it.
- [#10735](https://github.com/scalar/scalar/pull/10735): Reduce embedded hydration state, recover from damaged state, and preserve the client button during server rendering.
- [#10771](https://github.com/scalar/scalar/pull/10771): Place request actions below the method and path in narrow fallback cards, keeping button labels readable without clipping.
- [#10845](https://github.com/scalar/scalar/pull/10845): Prevent custom CSS and themes from closing style elements in generated HTML.

## 1.76.4

### Patch Changes

- [#10796](https://github.com/scalar/scalar/pull/10796): feat: send the server framework with hosting waitlist sign-ups

## 1.76.3

### Patch Changes

- [#10775](https://github.com/scalar/scalar/pull/10775): fix: name downloaded documents after the document title when no slug is configured

## 1.76.2

### Patch Changes

- [#10740](https://github.com/scalar/scalar/pull/10740): Detect schemas in custom AsyncAPI binding fields, including WebSocket operation headers and message schemas, and render their properties instead of expandable raw JSON.
- [#10763](https://github.com/scalar/scalar/pull/10763): feat(api-reference): give the localhost playground a developer toolbar with a side panel for its tools

  On localhost, the developer toolbar becomes a sticky bar above the reference, which renders as a bordered card. Configure, Share, Deploy and Generate SDK open in a side panel beside the card; Deploy is now a waitlist sign-up for hosting on Scalar. The Generate SDK buttons in the client libraries card and the request examples, and the sidebar's "Generate SDKs & MCP" card and API client button, no longer show on localhost. Hosted references are unchanged.

- [#10740](https://github.com/scalar/scalar/pull/10740): Match the AsyncAPI application identifier heading to channel metadata headings with a full-column divider.

## 1.76.1

### Patch Changes

- [#10761](https://github.com/scalar/scalar/pull/10761): feat(api-reference): give the localhost playground a developer toolbar with a side panel for its tools

  On localhost, the developer toolbar becomes a sticky bar above the reference, which renders as a bordered card. Configure, Share, Deploy and Generate SDK open in a side panel beside the card; Deploy is now a waitlist sign-up for hosting on Scalar. The Generate SDK buttons in the client libraries card and the request examples, and the sidebar's "Generate SDKs & MCP" card and API client button, no longer show on localhost. Hosted references are unchanged.

## 1.76.0

### Minor Changes

- [#10658](https://github.com/scalar/scalar/pull/10658): Add Copy as Markdown buttons for AsyncAPI channels and operations, with customizable action slots for these sections, tags, and introduction.
- [#10687](https://github.com/scalar/scalar/pull/10687): Display operation-level AsyncAPI message payload examples in a dark code card with message and example selection, plus selectable reply payload examples below it. Keep message and reply schemas in the left column.

  Preserve declared AsyncAPI message order in the documentation and example picker.

- [#10697](https://github.com/scalar/scalar/pull/10697): Add `urlRouting: false` to keep API reference navigation in internal state without reading or changing the host page URL.

### Patch Changes

- [#10711](https://github.com/scalar/scalar/pull/10711): fix: keep the response copy button in view when the code scrolls
- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.
- [#10718](https://github.com/scalar/scalar/pull/10718): Hide SDK generation buttons and the local sidebar promotion when developer tools are disabled, and expose the generate-sdk-button CSS class on the client libraries button.
- [#10652](https://github.com/scalar/scalar/pull/10652): Display authored AsyncAPI server-variable examples in the shared Example/Examples popup with copy support, including examples from referenced variables.

  Keep the shared examples popup label clickable when hovered and align server-variable popups with their labels to avoid overlapping the sidebar.

- [#10709](https://github.com/scalar/scalar/pull/10709): Move AsyncAPI navigation cards from tags to channel sections, listing each channel's operations beside its details.
- [#10723](https://github.com/scalar/scalar/pull/10723): List AsyncAPI reply messages that live on the operation's own channel only under Replies, instead of repeating them under Messages or Other Channel Messages.
- [#10705](https://github.com/scalar/scalar/pull/10705): Remove the duplicate standalone OAuth scope list from operation details. Required scopes remain available in the authentication badge popover.
- [#10707](https://github.com/scalar/scalar/pull/10707): Match AsyncAPI channel badge placement and spacing to the OpenAPI modern and classic layouts. Use the shared badge component for Send/Receive while preserving their arrows and colors.

## 1.75.1

### Patch Changes

- [#10669](https://github.com/scalar/scalar/pull/10669): fix: wrap long operation paths in request example cards instead of truncating them, and move the client picker below the path when it does not fit
- [#10685](https://github.com/scalar/scalar/pull/10685): Support OpenAPI and AsyncAPI context and search results in Ask AI, preserve the selected API description when switching sources, and keep HTTP execution separate from unsupported messaging actions.
- [#10647](https://github.com/scalar/scalar/pull/10647): Wrap the operation header actions (authentication badge and Markdown copy button) on narrow screens instead of pushing them past the page edge.
- [#10646](https://github.com/scalar/scalar/pull/10646): Give the endpoint links in the tag operations list an `href`, so keyboard users can reach them and modified clicks open the operation in a new tab.
- [#10672](https://github.com/scalar/scalar/pull/10672): Give the endpoint links in the tag operations list a 24px minimum height, so they meet the WCAG 2.5.8 target size.
- [#10661](https://github.com/scalar/scalar/pull/10661): Align AsyncAPI operation spacing, headings, responsive authentication placement, and schema/example columns with OpenAPI. Simplify message and reply rendering, collapse messages by default, and remove redundant tags.

  Render supported binding schema fields with the shared schema renderer and configured schema options. Unify address typography, example cards, and introduction metadata.

- [#10689](https://github.com/scalar/scalar/pull/10689): fix: name the tag "Show More" button by its visible text and describe it with the tag title
- [#10656](https://github.com/scalar/scalar/pull/10656): Use AsyncAPI summaries as heading and description fallbacks without repeating introductory text.

## 1.75.0

### Minor Changes

- [#10616](https://github.com/scalar/scalar/pull/10616): Render AsyncAPI operation replies with expandable message schemas, channel links, static addresses, and dynamic reply address expressions.
- [#10600](https://github.com/scalar/scalar/pull/10600): Display AsyncAPI application, server, operation, and message tags, including trait tags, and filter navigation by tags while preserving channel grouping.
- [#10604](https://github.com/scalar/scalar/pull/10604): Display AsyncAPI server, channel, operation, and message binding details, including versions, referenced bindings, and unfamiliar fields.
- [#10213](https://github.com/scalar/scalar/pull/10213): Add per-reference Markdown rendering hooks and an explicitly loaded Mermaid plugin with interactive diagrams, keyboard panning, and zoom controls.

  Provide Markdown hooks before mounting the embedded client modal so its initial render receives the configured hooks. The Mermaid viewer uses customizable Scalar theme styles and an intentional light drawing surface.

  Isolate Markdown plugin cleanup failures so other plugins still release their resources when content changes or unmounts.

### Patch Changes

- [#10597](https://github.com/scalar/scalar/pull/10597): Render AsyncAPI string discriminators with inherited schema variants and effective discriminator values.
- [#10530](https://github.com/scalar/scalar/pull/10530): Render AsyncAPI external documentation on servers, channels, operations, messages, tags, and schemas, with referenced objects and descriptions, using the existing OpenAPI link presentation.

  Keep AsyncAPI messages searchable when navigation renders them beneath operations.

- [#10599](https://github.com/scalar/scalar/pull/10599): Preserve recursive schemas when generating request bodies, code samples, and response examples instead of replacing recursion points with null or empty arrays.
- [#10608](https://github.com/scalar/scalar/pull/10608): Keep shared component styles from overriding host page body backgrounds and margins, including hosts using CSS layers. Keep full-page body styling in the standalone bundles.
- [#10594](https://github.com/scalar/scalar/pull/10594): Update AI SDK dependencies to address GHSA-866g-f22w-33x8 in response body handling.
- [#10365](https://github.com/scalar/scalar/pull/10365): Preserve document-backed API key name edits for export, allow clearing configured names, and release configured overrides when their default name is restored.
- [#10628](https://github.com/scalar/scalar/pull/10628): Add developer-tools controls for parameter and schema expansion, model names, required properties, and schema property ordering. Preserve explicit toggle overrides of supplied configuration.
- [#10588](https://github.com/scalar/scalar/pull/10588): Ignore sibling properties on AsyncAPI Reference Objects when rendering content, navigation, search, and schemas.
- [#10587](https://github.com/scalar/scalar/pull/10587): Display AsyncAPI channel parameter locations alongside their descriptions, examples, and constraints.
- [#10595](https://github.com/scalar/scalar/pull/10595): Display AsyncAPI channel summaries and addresses separately, and label missing or null addresses as unknown in channel content and search results.
- [#10603](https://github.com/scalar/scalar/pull/10603): Display AsyncAPI message content types, inherit document defaults, and format examples for their effective media type.
- [#10615](https://github.com/scalar/scalar/pull/10615): Render AsyncAPI Avro, Protobuf, and other schema formats as labeled, copyable source instead of dropping them or treating them as JSON Schema.
- [#10617](https://github.com/scalar/scalar/pull/10617): Index response schema fields on operations and webhook request/response fields. Search nested objects, arrays, compositions, and resolved references with bounded, cycle-safe traversal while keeping field names ranked above descriptive prose.
- [#10614](https://github.com/scalar/scalar/pull/10614): Clean up API reference lint warnings while preserving existing behavior.

## 1.74.0

### Minor Changes

- [#10536](https://github.com/scalar/scalar/pull/10536): feat(api-reference): show an "Explore Scalar" call to action in the sidebar footer on localhost instead of the "Generate MCP" fan-out. The button expands on hover or focus into a card with the Scalar stickers and opens a dialog (morphing into it where the View Transitions API is available) with "Sign up for Scalar" and "Book a demo" actions. Public hosts, configured MCP servers and `mcp.disabled` keep their current footer. Adds `exploreScalar` translations to `ApiReferenceTranslations` and a `startViewTransition` helper to `@scalar/helpers/dom`.
- [#10567](https://github.com/scalar/scalar/pull/10567): Search AsyncAPI channels, operations, messages, channel parameters, and nested payload and header fields.
- [#10570](https://github.com/scalar/scalar/pull/10570): Make modern sidebar tag groups and nested parent tags collapsible by default, using the same controls as ordinary tags. Reveal ancestor tags when scrolling to a different operation.

### Patch Changes

- [#10554](https://github.com/scalar/scalar/pull/10554): Render AsyncAPI boolean schemas with explanations in message payloads, headers, and reusable models.
- [#10570](https://github.com/scalar/scalar/pull/10570): Keep AsyncAPI messages searchable when their rendered anchors belong to operations, while deduplicating messages referenced by multiple operations.
- [#10527](https://github.com/scalar/scalar/pull/10527): Document every visible AsyncAPI channel message in a channel catalog while preserving operation-specific message subsets, links, and server/protocol filtering.
- [#10565](https://github.com/scalar/scalar/pull/10565): Inherit AsyncAPI operation metadata and replies from traits using recursive merge rules, and use inherited titles in navigation.
- [#10545](https://github.com/scalar/scalar/pull/10545): Convert flow-style YAML documents to valid JSON when downloading in JSON format.
- [#10509](https://github.com/scalar/scalar/pull/10509): Remove a redundant assignment in SDK installation tab keyboard navigation.
- [#10529](https://github.com/scalar/scalar/pull/10529): Display AsyncAPI server titles, summaries, and protocol versions while preserving server map keys for selection.
- [#10550](https://github.com/scalar/scalar/pull/10550): Display AsyncAPI message correlation ID descriptions and runtime expressions, with links to identifiable header and payload fields.
- [#10513](https://github.com/scalar/scalar/pull/10513): Document browser-loaded plugins with NestJS and add a custom extension example.
- [#10534](https://github.com/scalar/scalar/pull/10534): feat(api-reference): add Generate SDK buttons to the developer tools, client libraries and request examples that open the Explore Scalar dialog when running locally and the document does not list its own SDKs
- [#10506](https://github.com/scalar/scalar/pull/10506): Organize imports consistently with the checks enforced in CI.
- [#10558](https://github.com/scalar/scalar/pull/10558): Fix AsyncAPI example cards to use the full available width, keep only the code block copy button, and pad and align the example name and summary.
- [#10525](https://github.com/scalar/scalar/pull/10525): Display the AsyncAPI application identifier in the introduction when present.
- [#10566](https://github.com/scalar/scalar/pull/10566): Render inline AsyncAPI security schemes and scopes, keeping server authentication separate from operation security.
- [#10573](https://github.com/scalar/scalar/pull/10573): Hide the empty Operations card for parent tags that only contain nested tags. Tags with their own operations or webhooks still show their endpoint list.
- [#10528](https://github.com/scalar/scalar/pull/10528): Render AsyncAPI channels and their messages when no operations reference them, including server and protocol filtering.
- [#10561](https://github.com/scalar/scalar/pull/10561): Clarify AsyncAPI operation and message sections, align message card spacing, and keep schema controls inside lighter expanded cards.

  Show channel messages only when they are not used by an operation, and keep the sidebar in sync.

- [#10511](https://github.com/scalar/scalar/pull/10511): Expose an actions slot on Tag to add custom header controls in modern and classic layouts.
- [#10508](https://github.com/scalar/scalar/pull/10508): Add built-in Traditional Chinese (Taiwan) translations for `zh-TW`, including case and underscore variants, across API Reference, API Client, and schema blocks.

## 1.73.1

### Patch Changes

- [#10481](https://github.com/scalar/scalar/pull/10481): Show AsyncAPI external documentation links in introductions, including references, and preserve root external documentation when upgrading AsyncAPI 2.x.
- [#10491](https://github.com/scalar/scalar/pull/10491): Use OpenAPI 3.2 tag categories to keep badges and audience labels out of navigation groups and display them on operations.
- [#10493](https://github.com/scalar/scalar/pull/10493): Floating surfaces now paint their own background, border, and shadow instead of using an absolutely positioned backdrop layer. The `#backdrop` slot on `ScalarDropdown`, `ScalarPopover`, `ScalarListbox`, and `ScalarCombobox` is removed; style the floating element with `class` instead. `ScalarFloatingBackdrop`, `--scalar-lifted-brightness`, and the `brightness-lifted` utility are deprecated in favor of `bg-b-1 dark:bg-b-1.5`. `ScalarFloatingBackdrop` itself now uses the same surface styles, so it no longer clips its slot or draws a real border. A new `inset-shadow-border` utility draws the hairline border so it can stack with `shadow-*` without taking up layout space; Tailwind's default `inset-shadow-*` sizes are reset, matching the other theme namespaces.

## 1.73.0

### Minor Changes

- [#10473](https://github.com/scalar/scalar/pull/10473): Add `featuredClients` to choose which clients are shown as tabs in the "Client Libraries" block, and in which order.
- [#10449](https://github.com/scalar/scalar/pull/10449): Add `hideModelNames` to show structural types instead of model names in schema type labels and operation headings.
- [#10443](https://github.com/scalar/scalar/pull/10443): Add a showExtensions allowlist to display OpenAPI extensions on operations, parameters, response headers, and schema fields without a custom plugin, with a schema-style value tree from the blocks package.
- [#10420](https://github.com/scalar/scalar/pull/10420): Add `maxVisibleRequestBodyProperties` to control the initial request body property limit (default 12, or 0 for unlimited) independently of nested schema expansion. Show the number of hidden properties in the overflow control.

### Patch Changes

- [#10462](https://github.com/scalar/scalar/pull/10462): Keep nested allOf object fields and choice groups inside their named property. Recursive references render as leaves without repeating composition choices.
- [#10452](https://github.com/scalar/scalar/pull/10452): Autofill the OAuth2 redirect URL on initial load when configured authentication flows have no scopes.
- [#10468](https://github.com/scalar/scalar/pull/10468): Stop the schema property copy-link button from taking width from a collapsed preview such as `{ compound, percentage }`. Its 24px hit box now overhangs the end of the line, so the row gives up only the icon and its gap, however the consuming app orders its stylesheets.
- [#10397](https://github.com/scalar/scalar/pull/10397): Extract the schema renderer into @scalar/blocks so other Scalar surfaces can reuse the schema tree while preserving API Reference behavior.

  Keep the public API Reference Schema and SchemaProperty exports connected to extension plugins and deep-link navigation when mounted outside ApiReference.

  Expose shared presentation components through @scalar/blocks/shared, group host integration APIs under schema/helpers and schema/expansion, and keep schema stories and visual regression coverage with Blocks.

  Preserve literal toolbar icon types so Storybook previews can be type checked.

  Pass schema navigation, extension rendering, and shared expansion state explicitly through props instead of providing or injecting host context.

- [#10448](https://github.com/scalar/scalar/pull/10448): Expose an actions slot on the Operation component to replace its default copy control in embedded layouts.
- [#10441](https://github.com/scalar/scalar/pull/10441): Truncate long composition picker labels while keeping the full text available on hover and in the dropdown.
- [#10467](https://github.com/scalar/scalar/pull/10467): Use the design system border, shadow, and extra-large radius for all floating surfaces. Backdrops now inherit their radius from the floating element, and the lifted brightness no longer brightens the border.

## 1.72.4

### Patch Changes

- [#10372](https://github.com/scalar/scalar/pull/10372): fix: improve keyboard and screen reader access to code blocks and multiselect comboboxes
  - The code block scroller is exposed as a named group ("Code sample: Shell cURL" in the API Reference, localizable via `operation.codeSample`) so screen readers announce it when it receives focus
  - The code block copy button now has a stable accessible name ("Copy Shell code") in every state, including while its visible label is hidden
  - In multiselect comboboxes such as the auth scheme picker, Space toggles the active option while the search query is empty instead of hiding the whole list

- [#10437](https://github.com/scalar/scalar/pull/10437): Stop a discriminator `oneOf` variant that composes its base with `allOf` from rendering a second selector, its fields twice, or a repeated variant description.
- [#10439](https://github.com/scalar/scalar/pull/10439): Fix missing chunks after a release when a cached ESM entry point is loaded from an unversioned npm CDN URL. The generated loader selects its own exact release using a relative package URL, preserving the CDN hostname and path prefix. This supports jsDelivr, UNPKG, and other hosts with versioned npm package paths while keeping latest as the default. Custom self-hosted paths continue loading the bundle next to the entry point.

## 1.72.3

### Patch Changes

- [#10421](https://github.com/scalar/scalar/pull/10421): Collect schema search fields in one traversal and reuse extraction within each search index build.
- [#10422](https://github.com/scalar/scalar/pull/10422): Avoid computing unused character match ranges when searching API references.
- [#10381](https://github.com/scalar/scalar/pull/10381): Restore indentation for nested properties of expanded object and array query parameters.
- [#10400](https://github.com/scalar/scalar/pull/10400): Hide the authentication dropdown in the API Reference when only one required option is active, while retaining authentication and deletion controls in the API Client.
- [#10416](https://github.com/scalar/scalar/pull/10416): Skip unchanged document subtrees when checking configuration updates for content changes.
- [#10403](https://github.com/scalar/scalar/pull/10403): Correct MIME type normalization return types and accept optional content types without unsafe casts. Remove original keys after normalization and preserve distinct response examples when selecting media types.

## 1.72.2

### Patch Changes

- [#10369](https://github.com/scalar/scalar/pull/10369): fix: correct the semantics of the authentication card and of nested schema lists

  Two findings from an accessibility audit, both programmatic only with no change
  to how anything renders:
  - The reference's Authentication card announced its title as a level two
    heading, which put a card of controls in the document outline next to the
    real tag and operation headings. The title is now plain text and the card is
    exposed as a named group instead, so it stays findable without claiming to
    open a passage of the page. Collapsible sections in the API client are
    unaffected and keep their headings.
  - A schema panel whose root is a composition, a primitive or an array wraps a
    single nameless row that carries the real property list, so assistive tech
    announced "list with 1 item" before the list the reader wanted. That wrapper
    is now presentational and only the real property list is announced.

- [#10364](https://github.com/scalar/scalar/pull/10364): Prevent repeated introduction fragments when reopening API descriptions that start with a Markdown heading.
- [#10375](https://github.com/scalar/scalar/pull/10375): Raise muted text, code-string blue and the deprecated schema row to the 4.5:1 text contrast minimum across the shipped themes

  An accessibility audit turned up text that is legible in the default theme but not in several of the presets, which pair the default greys and blues with an off-white page background. Nine presets and four integration themes get a hue-preserving nudge:
  - Light `--scalar-color-2` now clears 4.5:1 on both the page background and the grey card background in every preset. That covers `alternate`, `bluePlanet`, `mars` and `saturn`, which paired the default grey with an off-white page, and `custom-theme-starter`, `deepSpace`, `elysiajs`, `fastify`, `kepler` and `purple`, which copied the default grey and were left behind when the default moved.
  - Light `--scalar-color-blue`, which colours code strings, now clears 4.5:1 on the grey example background in `alternate`, `bluePlanet`, `deepSpace`, `elysiajs`, `fastify`, `kepler` and `moon`, and in the Docusaurus, NestJS, Next.js and SvelteKit themes.
  - Dark `--scalar-color-blue` now clears 4.5:1 in `purple` and `saturn`, and in the Hono and Docusaurus dark themes.
  - Deprecated schema rows no longer fade their contents to 75% opacity, which had dropped their muted text to 3.0:1. The diagonal stripes, the strikethrough on the property name and the Deprecated badge still mark the row.
  - The AsyncAPI send and receive pills blend their label further toward the body text colour, so they read against the tinted fill in every preset but `laserwave`.
  - `--scalar-focus-color` sits further from the accent so a keyboard focus ring clears 3:1 on `--scalar-background-3` as well, which some presets use for the selected sidebar item.

  `laserwave` still misses in light mode, where it reuses its dark accents unchanged; bringing it up is a redesign of the preset rather than a nudge.

- [#10385](https://github.com/scalar/scalar/pull/10385): feat: add UTM parameters identifying the integration to the "Powered by Scalar" link
- [#10375](https://github.com/scalar/scalar/pull/10375): fix: raise text and focus ring contrast flagged by an accessibility audit

  The default light blue is a touch deeper so code strings and read-only labels meet 4.5:1, the required label darkens in light mode, keyboard focus rings now draw from a new `--scalar-focus-color` token that meets 3:1 against hovered and selected surfaces, and the schema union pipe, Default, Example and Pattern labels use the regular muted text colour.

- [#10373](https://github.com/scalar/scalar/pull/10373): fix(api-reference): correct selected state, focus ring, target size and reflow of reference controls
  - Client library tabs no longer announce a featured tab as selected while a client picked from "More" is active
  - The response card "Copy example value" button shows a keyboard focus ring again
  - The schema tree toggle keeps its 24px hit box in narrow layouts
  - The schema property copy-link button gets a 24px hit box without changing its layout
  - Heading copy-link buttons no longer widen the page in narrow layouts

  Rename the always-present layout container class and CSS container name from `narrow-references-container` to `references-container`.

- [#10369](https://github.com/scalar/scalar/pull/10369): fix: address a batch of screen reader and keyboard accessibility findings

  Corrects programmatic semantics only, with no change to how anything renders:
  the current sidebar item now reports `aria-current`, the single content type
  readout leaves the tab order, collapsible sections no longer announce their
  title twice, the password toggle reports its state through `aria-pressed`, the
  two document download buttons get distinct accessible names, response status
  tabs announce what each code means, and the client picker and its search field
  get accessible names.

- [#10379](https://github.com/scalar/scalar/pull/10379): fix: remove the duplicate copy button from the example response header

  The response card carried its own copy button in the tab strip, added in 2023 when the card had no other copy affordance. The code block inside it later gained a built-in copy button of its own, which left every response card showing two buttons that copy the same content. Only the code block's button remains.

- [#10388](https://github.com/scalar/scalar/pull/10388): Prevent Safari from outlining an entire operation section after sidebar navigation while preserving focus on the navigation target.

## 1.72.1

### Patch Changes

- [#10192](https://github.com/scalar/scalar/pull/10192): Mock-server XML response bytes now use the shared schema-aware serializer instead of `json2xml`, including attributes, namespaces, and root naming. Existing XML response snapshots may need updating. Supplied serialized XML remains unchanged.

  Generate XML examples from schema metadata, preserving attributes, namespaces, array wrappers, repeated elements, and OpenAPI 3.2 text and CDATA nodes. Use the same XML serialization for request bodies, code snippets, response examples, mock responses, and Markdown documentation. Preserve serialized media examples and escape schema string examples as element text.

  Explain XML generation failures in response example panels, including the serialized-example escape hatch for large payloads. Expose XML generation failures in mock response headers with `X-Scalar-XML-Error`, containing the first error diagnostic code. Report diagnostics to other consumers through a callback or the developer console, and format element-only descendants within mixed content without changing text values.

- [#10335](https://github.com/scalar/scalar/pull/10335): Clarify operation authentication tooltips with separate headings, readable scheme types, API key locations and names, and formatted descriptions.
- [#10336](https://github.com/scalar/scalar/pull/10336): Preserve nested object boundaries for properties composed from multiple allOf schemas.
- [#10333](https://github.com/scalar/scalar/pull/10333): Fix sidebar navigation scrolling past operations and models in themes with decorative backgrounds.

  Measure only headers registered with `data-scalar-scroll-header` when scrolling to content. Scalar registers its mobile header and sticky breadcrumb bar automatically; embedding sites can register their own fixed or sticky headers with the same attribute.

  Host headers are no longer discovered automatically. Register fixed or sticky host headers with `data-scalar-scroll-header`, or reserve their height with `--scalar-custom-header-height`. Registered Scalar breadcrumbs are counted below that reserved space.

## 1.72.0

### Minor Changes

- [#10189](https://github.com/scalar/scalar/pull/10189): Support OpenAPI 3.2 `in: querystring` parameters, including content-based serialization, editing the entire query string, schema rendering, and generated request URLs.

  Non-form whole-query content, including JSON delimiters, is percent-encoded in request URLs and code samples. Use an example with `serializedValue` on the parameter itself for URI-ready query content that must retain its existing encoding.

  Preserve the encoding of named query values when they coexist with whole-query content in generated code samples, while encoding query authentication values once.

  Explain why the whole-query editor disables adding named parameters. Existing named parameters follow the whole-query value, preserving duplicate keys for the server to interpret.

- [#10186](https://github.com/scalar/scalar/pull/10186): Support OpenAPI 3.2 additionalOperations in operation storage, navigation, documentation, callbacks, and the API client. Preserve custom HTTP method spelling when displaying and sending requests and generating code samples.

  Traversed operation and webhook methods now use the exported `OperationMethod` type, which accepts custom strings while retaining known-method editor completion. Consumers must handle unknown methods; this open type cannot provide exhaustive checking over the fixed HTTP method set. Unknown method presentation uses `colorClass` and `colorVar`, matching known methods. Preserve uppercase and mixed-case additional operation names consistently.

### Patch Changes

- [#10313](https://github.com/scalar/scalar/pull/10313): Render the accordion header's title and actions beside the toggle button instead of inside it. A `button` start tag inside an open `button` implies the end tag for the outer one, so the copy-link button in an AsyncAPI message heading (and the controls in an operation's header) were re-parented by the HTML parser and server-rendered sections could never hydrate. Clicking the header text or caret still toggles the section, while the copy-link and action buttons keep their own behavior.
- [#10186](https://github.com/scalar/scalar/pull/10186): Preserve authored method variants in request data and navigation links. Generate custom-method requests with generic client APIs, and explain when RestSharp cannot represent a method.
- [#10186](https://github.com/scalar/scalar/pull/10186): Support document-defined additional operations in Markdown operation, webhook, and tag selections. Preserve custom method spelling and inherited parameters, servers, and security when copying an operation as Markdown.
- [#10322](https://github.com/scalar/scalar/pull/10322): Use OpenAPI 3.2 dataValue and serializedValue examples for named parameters in the editor, outgoing requests, and code samples. Preserve already serialized values without encoding them twice.

  Optional parameters with `dataValue` or `serializedValue` examples are now enabled by default, matching legacy `value` examples. Explicitly disabled examples remain disabled.

  Parameter-level `serializedValue` examples remain editable as raw wire text, including parameter names and percent encoding (for example, `term=hello` rather than `hello`). Media-level cookie examples are percent-encoded when sent, matching generated snippets. Generating snippets no longer modifies the input cookies.

- [#10317](https://github.com/scalar/scalar/pull/10317): Show discriminator mapping values beside schema names in oneOf and anyOf selectors.
- [#10313](https://github.com/scalar/scalar/pull/10313): Keep the introduction selected in the sidebar while the top of the document is in view. The sentinel at the start of the document and every description heading observe their own intersections, and the browser delivers those first records in no fixed order, so a server-rendered page could settle on whichever heading arrived last. The selection is now resolved from the sentinel's position instead of the order the events arrive in.
- [#10310](https://github.com/scalar/scalar/pull/10310): Connect SDK code samples to named request body examples using optional example and contentType fields. Keep the example switcher available for static samples and use the selected request example in API client snippets. Display unavailable linked samples as a localized status message in all supported languages.

## 1.71.0

### Minor Changes

- [#10222](https://github.com/scalar/scalar/pull/10222): Add a Copy as Markdown button to operations and webhooks in both API Reference layouts. Add a browser entry point for converting resolved OpenAPI documents to Markdown.
- [#10283](https://github.com/scalar/scalar/pull/10283): Add `expandAllParameters`, defaulting to `true`. Set it to `false` to start operation parameters collapsed and expand each parameter on click.
- [#10178](https://github.com/scalar/scalar/pull/10178): Support OpenAPI 3.2 streaming item schemas in the workspace store, request body examples, and API reference schema views. Frame generated and structured examples as JSON Lines, JSON Sequence, or server-sent events while preserving explicit wire-format strings.

  Preserve generated falsy request examples (`0`, `false`, and empty strings) for non-streaming bodies as well.

  Use cURL `--data-binary` for supported streaming media types, making framed body handling explicit. Authored arrays and objects are framed as stream records; authored wire-format strings remain unchanged. SSE records with no valid fields are safely omitted with one console warning per serialization call reporting the omitted count, including when all records are omitted.

### Patch Changes

- [#10300](https://github.com/scalar/scalar/pull/10300): fix(api-reference): pick badge text color from the background's lightness

  A colored `x-badges` entry used a darker shade of its own background as text, which is muddy on mid-tone colors and only mid-gray on pale ones. The text is now black on light backgrounds and white on dark ones, derived in CSS from the background's lightness, so every color format works. Browsers without relative color syntax keep the previous shading.

- [#10177](https://github.com/scalar/scalar/pull/10177): Use OpenAPI 3.2 schemas throughout workspace-store consumers, stories, tests, and type generation. Update the app editor to offer OpenAPI 3.2 validation and completion while continuing to accept existing 3.1 documents.

  Preserve OpenAPI 3.2 fields in the loose workspace schema, including tag hierarchy, streaming media types, nested encoding, additional operations, and OAuth device authorization.

  The editor intentionally offers the 3.2 field set to documents declaring 3.1 as well; it does not flag 3.2-only fields solely because the declared version is 3.1. This does not certify conformance to the declared version or automatically update it. Before using 3.2-only fields, migrate and explicitly declare OpenAPI 3.2, and verify support in other validators and generators. Remove the unused 3.1 loose-schema generator to prevent schema drift.

  Migration: the OpenAPI 3.1 loose-schema generator (`@scalar/workspace-store/schemas/v3.1/openapi`, published through the wildcard as `@scalar/workspace-store/schemas/v3.1/openapi/index`) and its `@scalar/workspace-store/schemas/v3.1/openapi/reference` helpers have been removed. Import the generator from `@scalar/workspace-store/schemas/v3.2/openapi/index` and the reference helpers from `@scalar/workspace-store/schemas/v3.2/openapi/reference` instead. The `./schemas/*` wildcard and the 3.1 strict-schema exports remain available; the explicit 3.2 strict-schema exports are additive. Locally generated types now use the `OpenAPIV3_2` namespace instead of `OpenAPIV3_1`.

  Inline the editor path-extension reference so Monaco retains the leading-slash path pattern and does not report valid paths as unknown properties.

  Document ingestion continues to upgrade only to OpenAPI 3.1, so existing inline XML bodies without `xml.name` remain loadable. This schema migration does not opt consumers into the stricter OpenAPI 3.2 XML upgrade.

- [#10203](https://github.com/scalar/scalar/pull/10203): Add a picker for generated response examples with anyOf or oneOf schema variants.

  Apply union selections to primitive and array examples in the shared generator without reusing the selection for nested unions.

  The shared generator change also affects request examples, snippets, mock responses, and AsyncAPI payloads: root primitive/array unions now generate their chosen branch before type inference from sibling properties or items. For example, a string schema with `oneOf: [{ const: "first" }, { const: "second" }]` now generates `"first"` by default, and selecting the second branch generates `"second"`. Keywords for unrelated types do not force object/array generation. Root selections are consumed once; nested unions retain their own default or path-specific choice.

  Do not show a response variant picker for an empty enum, which permits no valid alternatives.

  Preserve the generated branch shape in mock HTTP responses instead of re-wrapping selected primitive values as arrays based on root sibling `items`. Explicit authored examples retain the existing array normalization.

- [#10287](https://github.com/scalar/scalar/pull/10287): Load the agent drawer and chat when first opened instead of when the agent is enabled. Keep the conversation mounted when closing and reopening.
- [#10284](https://github.com/scalar/scalar/pull/10284): Load the API client modal on its first open request instead of downloading it when the API reference or agent chat mounts. Preserve the requested operation, example, and request-body variant while loading. Show loading feedback and retry guidance if the request editor cannot be downloaded.
- [#10175](https://github.com/scalar/scalar/pull/10175): Support API Client UI translations through `localization.translations.apiClient`, including the client embedded in API Reference. Ship client translations for English, Russian, Spanish, French, German, Simplified Chinese, Arabic, and Portuguese to match API Reference. Preserve English fallbacks across package providers and react to locale, direction, and translation updates.
- [#10212](https://github.com/scalar/scalar/pull/10212): Improve type safety for schema display metadata, schema property merging, deprecated configuration migration, and cyclic test fixtures. Load Vite declarations for raw playground imports.
- [#10208](https://github.com/scalar/scalar/pull/10208): Share OpenAPI 3.2 example-value selection across request bodies, response examples, and code snippets. Preserve serialized payloads verbatim, serialize structured JSON strings correctly, retain falsy values, and replace original example sources after body edits. Keep dataValue and serializedValue during document ingestion.

  Editing a request body, including form fields, discards its authored `externalValue` URL and replaces it with the edited inline value in the workspace and exported API description. Rendering or focusing a form field preserves the external source.

  Form editors prefer structured `dataValue` when both example fields exist, while raw editors, requests, and code snippets preserve `serializedValue` as wire text. Structured examples now affect generated request payloads and snippets; XML remains raw-only in the request editor.

## 1.70.0

### Minor Changes

- [#10269](https://github.com/scalar/scalar/pull/10269): Add title filtering and keyboard-friendly search to the multi-document API selector.

### Patch Changes

- [#10217](https://github.com/scalar/scalar/pull/10217): Generate AsyncAPI payload examples from JSON Schema when no explicit payload example is provided. Preserve literal **proto** keys when cloning example data.
- [#10253](https://github.com/scalar/scalar/pull/10253): Keep deep-linked headings visible below sticky or fixed headers, including stacked navigation bars. Preserve scrolling inside embedded containers and existing scroll margins, and exclude sidebars beside the target from the header offset.
- [#10240](https://github.com/scalar/scalar/pull/10240): Load external examples on demand when their selected preview is visible or Test Request opens, instead of downloading every payload while loading the API description. Share and cache downloads, preserve relative URL origins, and show loading and retry states while preventing incomplete requests from being sent.
- [#10249](https://github.com/scalar/scalar/pull/10249): Show response example summaries and descriptions alongside their payloads.
- [#10232](https://github.com/scalar/scalar/pull/10232): Intersect enum values when merging allOf schemas so inherited properties show only allowed values.

  Preserve sibling keywords when merging nested allOf properties. Display an explanation when enum constraints allow no values, and omit empty enum annotations.

## 1.69.2

## 1.69.1

### Patch Changes

- [#10229](https://github.com/scalar/scalar/pull/10229): Fix the API client modal getting stuck on "Select an operation to view details" for a document's first operation after its active document re-syncs. The reference used to hand the modal a route to a nonexistent path and method during that re-sync; the modal now leaves the current operation in place instead.
- [#10237](https://github.com/scalar/scalar/pull/10237): Use document environment defaults in API references and the Test Request client so template variables resolve correctly.
- [#10179](https://github.com/scalar/scalar/pull/10179): Support OpenAPI 3.2 OAuth2 metadata URLs in workspace schemas and the shared authentication UI. Fetch HTTPS authorization server metadata or HTTP metadata from local development URLs to discover flows or fill missing endpoints while preserving explicit configuration.

  For local development, Scalar deliberately relaxes the OpenAPI 3.2 TLS requirement: metadata URLs and discovered endpoints may use HTTP for local development URLs recognized by the shared `isLocalUrl` helper, including loopback hosts, `0.0.0.0`, and reserved development domains such as `*.test` and `*.example`. Other hosts require HTTPS.

  Discovery leaves `refreshUrl` unchanged. Token refresh already falls back to the flow's token URL when no refresh URL is configured, so a discovered token endpoint also supports refresh without overriding an explicit refresh URL.

- [#9852](https://github.com/scalar/scalar/pull/9852): Render OpenAPI 3.2 response summaries, server names in the server selectors, and a strikethrough on deprecated security schemes.

## 1.69.0

### Minor Changes

- [#9675](https://github.com/scalar/scalar/pull/9675): feat: move schema-vocabulary translation keys from `common.*` into `schema.*` and drive localization through the new shared `@scalar/localization` engine.

  If you customize `localization.translations`, schema-related keys have moved namespace — for example `common.nullable` is now `schema.nullable` and `common.required` is now `schema.required`. Only `description`, `httpMethod`, and `path` remain under `common`.

- [#10126](https://github.com/scalar/scalar/pull/10126): refactor(api-reference): remove the legacy schema layout and the `schemaLayout` option

  The legacy schema layout — a bordered card per nesting level behind a "Show Child Attributes" pill — is deleted, together with the `schemaLayout` configuration option that selected it. The tree layout is the only schema renderer.

  The `schemaLayout` option never shipped in a release, so there is no `schemaLayout` value to remove from your configuration. Five translation keys the deleted markup owned are removed from `ApiReferenceTranslations`, and therefore from the `ApiReferenceTranslationKey` union: `schema.childAttributes`, `schema.hideChildAttributes`, `schema.showChildAttributes`, `operation.hideHeaders` and `operation.showHeaders`. They labelled the "Show Child Attributes" pill and the headers disclosure toggle, neither of which renders any more. If you override any of them in `localization.translations`, delete those entries — TypeScript will otherwise report an unknown-property error on the object literal.

  The class names the tree already carried (`.schema-card`, `.property`, `.property--level-N` and their family) are unchanged, so `customCss` keeps working.

- [#10074](https://github.com/scalar/scalar/pull/10074): feat(api-reference)!: the tree layout is the schema renderer

  The tree layout is the schema renderer, so every visual baseline that renders a schema changes with this release and is regenerated per suite.

- [#10074](https://github.com/scalar/scalar/pull/10074): feat(api-reference): lift schema expansion into a store so deep links and expand-all work at runtime

  Expansion state used to live inside Headless UI's `<Disclosure>`, which reads `defaultOpen` once at mount and offers no controlled mode. That single fact is why a second deep link into an already-rendered operation silently did nothing, why a runtime expand-all could not exist, and why switching a `oneOf` variant threw away everything the reader had opened.

  The schema tree now owns its own disclosure and resolves each node against a per-reference store: an explicit choice by the reader wins, then the nearest expand-all or collapse-all, then the standing baseline, then a live deep link, then whatever the node would have done on its own. Bulk actions clear the overrides beneath their own root first, so "Expand all" no longer skips every node the reader has touched. Cyclic nodes opt out of bulk expansion and the baseline, which is what stops a self-referential schema expanding forever.

  Following a deep link now moves focus to the target as well as scrolling to it, and writes the path it opened into the store, so the expansion is permanent and collapsible rather than evaporating when the scroll target clears. Collapsing a subtree that contains the focused element moves focus up to that row's toggle instead of dropping it to the document body.

  Model properties gain anchors: the models layout now passes a breadcrumb, which it never did while the operation layout always has.

  Response header anchors no longer carry a doubled `headers.headers` path segment, and are now qualified by status code so each response's headers are addressable on their own. An anchor of the old shape carried no status code, so it cannot be translated; following one now scrolls to the operation it belongs to instead of failing silently.

  The store is created per `<ApiReference>` rather than module-global, so two references on one page do not share expansion. Markup, class names and layout are unchanged; the generated `id` and `aria-controls` values on schema disclosures differ, since they no longer come from Headless UI.

- [#10074](https://github.com/scalar/scalar/pull/10074): feat(api-reference): the tree schema layout

  The tree layout replaces the bordered card per nesting level and the "Show Child Attributes" pill with the visual grammar of a tree: a continuous rail per depth that hangs from the parent property's text column, and a discrete disclosure control in each expandable property's own gutter. The control is a real button whose accessible name is the property name alone and whose child count rides `aria-describedby`; property descriptions stay visible instead of being swallowed into a button label. Types render as token runs — `array of Planet` instead of `array Planet[]`, with a `$ref` link as the type itself — collapsed objects show a preview of what they hold, short enums render inline in the type position or wrap as chips instead of a row per value, and a `$ref` cycle says `recursive` in its own signature line instead of offering a toggle that descends forever. Rails fade with depth, capped so the deepest ones never wash out into the page. In a narrow container — the same `max-width: 900px` query the sections already use — the indent tightens and the controls shrink, so a deep tree still fits and the outermost control clears the page edge instead of being clipped by it. Collapsed subtrees that were opened once stay reachable with find-in-page via `hidden="until-found"` where the engine supports it, against a budget shared by every tree in the reference, with Safari falling back to unmounting exactly as before.

  Printing temporarily expands the whole tree and restores the reader's expansion state afterwards.

- [#10074](https://github.com/scalar/scalar/pull/10074): feat(api-reference): one disclosure grammar across every surface in the tree layout

  The tree layout now reaches the surfaces the schema renderer never covered. Response headers fold into the tree as a child group named Headers, keyed into the expansion store so expand-all and deep links finally reach them — and the headers card's long-standing CSS syntax error is fixed along the way. Callbacks trade their native `details`/`summary` for the gutter control, and gain breadcrumbs, so a property inside a callback body is addressable for the first time. AsyncAPI message headers and payloads gain breadcrumbs the same way. Parameter rows keep rendering their type, required marker and description inline: a disclosure may hide child elements, never child information, and the classic layout starts passing `collapsableItems` — previously omitted, which silently made `expandAllResponses` a no-op there. Model properties in the classic layout gain anchors.

  Group titles — Body, Responses, Query Parameters, Callbacks — become real headings through the document outline (`operationSection`, level 4), never hardcoded tags.

  One flagged feature ships with this: `schemaKeyboardNav` (default off) adds APG-tree arrow-key navigation over the gutter toggles.

- [#10102](https://github.com/scalar/scalar/pull/10102): Allow response hooks to return a replacement Response before the client processes its body, status, and headers. Add the onResponseReceived configuration callback for API References. Existing hooks can still read responses and return nothing.

### Patch Changes

- [#10171](https://github.com/scalar/scalar/pull/10171): Show AsyncAPI message examples with a picker and copy button. Disambiguate generated labels that collide with authored example names.
- [#10157](https://github.com/scalar/scalar/pull/10157): Match SDK installation code blocks to the default client library rendering
- [#10125](https://github.com/scalar/scalar/pull/10125): Preserve multiple sources supplied through the standalone data-configuration attribute
- [#10143](https://github.com/scalar/scalar/pull/10143): Stop rendering a discriminator base property twice. When a property's schema is a bare `discriminator.mapping` base (an object with `properties` and a `discriminator` but no explicit `oneOf`/`anyOf`), the inferred variant selector already shows those properties inside each variant, because the variants `allOf` back to the base. The base object block is no longer rendered alongside the selector, so properties like the discriminator field are shown once instead of twice.
- [#10146](https://github.com/scalar/scalar/pull/10146): Render a body-level discriminator `oneOf` flush under its selector. When a `oneOf`/`anyOf` variant `allOf`s back to a shared base — the shape a `discriminator.mapping` infers, and the one a request body most often carries — the merged variant renders one level deeper than a plain object variant and picked up an extra row of padding, so its first field sat detached below the selector instead of flush under it like a plain `oneOf`.
- [#9886](https://github.com/scalar/scalar/pull/9886): Fix empty `$dynamicRef` array items in the Models section. A model that binds a
  generic template's item type through a `$ref` sibling `$defs` (a named
  `Paginated<User>`) lost that binding while resolving the schema for display, so
  the item rendered empty. The model now keeps the binding and shows the bound type.
- [#10096](https://github.com/scalar/scalar/pull/10096): Only show the "one of" hint above required OAuth scopes when there is more than one alternative scope group to choose between. A single group of required scopes is now listed plainly, even when a scope-free alternative (like an API key) also satisfies auth, since those scopes are required together rather than being a choice.
- [#9677](https://github.com/scalar/scalar/pull/9677): fix: render the variant selector for discriminator-only schemas used as array items without infinite recursion

  A polymorphic base that declares only a `discriminator.mapping` (no explicit `oneOf`) and whose subtypes inherit through `allOf: [$ref base, …]` now renders its "One of" variant selector consistently, whether the base is used directly as an object property or as array `items`. Previously the merged subtype re-surfaced the base's discriminator, which made it look like the base again and drove the selector inference into infinite recursion.

- [#10197](https://github.com/scalar/scalar/pull/10197): Preserve host-app hash prefixes when copying section links or navigating in embedded API references. Detect the prefix from the loaded navigation once and use it consistently when writing links, reopening them, and restoring browser history. Explicit `pathRouting.basePath` configuration takes precedence and is recommended when host routes overlap with Scalar section IDs.
- [#10154](https://github.com/scalar/scalar/pull/10154): Fix recursive variant selectors for schemas whose `oneOf` or `anyOf` variants inherit their base through `allOf`. Keep inherited fields and independent choices without showing sibling variant fields or overflowing the stack when all schema properties are expanded.
- [#10159](https://github.com/scalar/scalar/pull/10159): Add test coverage for nested schema selector titles and selections.
- [#9851](https://github.com/scalar/scalar/pull/9851): Preserve mutualTLS security schemes and the default request body view extension in OpenAPI 3.2 document schemas and types.

  Render OpenAPI 3.2 querystring parameters in the query parameters section.

- [#10131](https://github.com/scalar/scalar/pull/10131): Copy the example shown in the response card, including named, generated, referenced, and falsy values.
- [#10074](https://github.com/scalar/scalar/pull/10074): perf(api-reference): make the schema renderer cheaper to mount and expand

  A profiling pass over the schema renderer, measured against a controlled mount benchmark and a real browser on a large OpenAPI document. Rendered output is unchanged: the previous schema layout is byte-identical across 332 comparisons on 78 real operations, and the tree layout differs only by a scoped-style attribute that no rule selects.

  The tree's hover affordances no longer anchor on `:has(:hover)`. Those selectors made every row inserted into an open tree invalidate style across the surrounding subtree, so expanding one schema restyled 9,592 elements. The same states are now written as data attributes from `pointerenter` and `pointerleave`, derived from the same DOM adjacency, which takes that to 142 elements and cuts style recalculation on a pointer sweep across an open tree by roughly 85%.

  Rows also do less work: the type signature renders inline instead of through a child component, `SpecificationExtension` and `WithBreadcrumb` are no longer mounted on rows where they render nothing, property names are sorted from a single read per name and memoised per `properties` object, a collapsed row counts its children from the key list, and an open row no longer sorts twice. The localization fallback resolves lazily rather than allocating per component instance.

  Two changes affect the public `Schema` and `SchemaProperty` exports:
  - Schema subtrees are read through the magic and overrides proxies only, so Vue no longer tracks reads below a `Schema` root. Documents are added and replaced whole, so this is invisible in normal use, but a consumer that mutates a schema object in place will no longer trigger a re-render. Lazy `$ref` bundling through the store's `resolve` API is incompatible for the same reason.
  - `sortPropertyNames` returns a frozen, shared array. A consumer that sorted the result in place will now throw instead of silently reordering a list other readers depend on.

- [#10074](https://github.com/scalar/scalar/pull/10074): fix(api-reference): accessibility pass over the schema tree and parameter rows

  Restores list semantics on the four lists the theme reset strips, which Safari and VoiceOver otherwise drop entirely. Gives the parameter row trigger a real focus indicator instead of drawing one on its 12px caret. Makes the Default and Examples popovers dismissible with Escape and openable by click or tap, with `aria-expanded` on their triggers — previously they revealed on hover and focus through CSS alone, so Enter did nothing and touch could not reach them at all. Names the copy buttons that previously announced as their bare value, adding `common.copyDefault` and `common.copyExample` across all eight locales. Gives the single content type readout a role, and honours `prefers-reduced-motion`.

  The collapsible section trigger no longer nests the copy-link button inside the toggle button. Nested buttons are invalid, and the parser hoisted the inner one out, so the copy-link sat outside the control it appeared to belong to. The toggle moved inside the anchor instead, where it has to stay inline so the copy-link keeps aligning to the last line of a wrapped heading; it stretches its own hit area back across the full row, so the click target is the whole section row exactly as before.

  `ScreenReader` moves off the deprecated `clip` property to `clip-path` and adds `white-space: nowrap`, so multi-word announcements are no longer split at wrapped word boundaries. Its visually-hidden style is now a shared `.screenreader-only` class rather than a scoped one, so other components can hide text without wrapping it in the component.

  No visual change: every fix above is either invisible, or applies only to focus, hover, or an explicit reduced-motion preference.

- [#10136](https://github.com/scalar/scalar/pull/10136): Restore modal and single-file reference tests, update layout selectors, and remove stale comments. Named-resource resolution remains unsupported and is tested explicitly.
- [#10194](https://github.com/scalar/scalar/pull/10194): Fix editing server variables supplied through the configuration.
- [#10140](https://github.com/scalar/scalar/pull/10140): Replace redundant type assertions with compiler-checked annotations, typed accumulators, and existing guards across helpers, API conversion, request handling, and schema rendering.

  Narrow DOM elements and caught errors before accessing their properties. Correct header lookup to include missing values and handle them during PowerShell snippet generation.

  Validate release-note provider responses, represent unresolved references and absent groups in helper return types, and require narrowing merged object values. Preserve AsyncAPI broker credentials separately from HTTP authentication schemes.

- [#10168](https://github.com/scalar/scalar/pull/10168): Render AsyncAPI message traits, including inherited headers, while preserving message-level overrides.

## 1.68.0

### Minor Changes

- [#9937](https://github.com/scalar/scalar/pull/9937): Add a way to open the request body editor in the Form view by default. Set the `defaultRequestBodyView: 'form'` config option, or the `x-scalar-default-request-body-view` extension in your OpenAPI document (which also works per source). Defaults to `raw`, and falls back to `raw` when a body cannot be shown as a form.

### Patch Changes

- [#10066](https://github.com/scalar/scalar/pull/10066): Show referenced model names for array branches in schema composition selectors.
- [#10058](https://github.com/scalar/scalar/pull/10058): chore: upgrade to Storybook 10.5.10 and drop the third-party dark mode addon

## 1.67.0

### Minor Changes

- [#10043](https://github.com/scalar/scalar/pull/10043): Resolve heading levels from a block's place in the page outline instead of hardcoding them, so a block rendered on its own starts at `h1`.

  A block now assumes it is the top of the page: rendered alone, an operation's title is the `h1` and everything it contains follows beneath it. A component that renders several blocks alongside each other owns the relationship between them and anchors the outline — `Content` renders the info block above the tags and operations, so it declares `document` and the rest resolve against it. Composed into a full reference, every heading renders at the level it always has.

  Also fixes two headings that never went through the heading components: the classic-layout operation title was a raw `h3`, and the classic-layout Models section label passed a `level` prop to a component that does not accept one, so it rendered no heading element at all.

- feat: test OpenAPI webhooks from the API reference and API client

### Patch Changes

- [#9983](https://github.com/scalar/scalar/pull/9983): Bump the `zod` catalog to `^4.4.3` so the standalone bundle ships a single `zod` instead of two (`4.3.5` from `@scalar/types` plus `4.4.3` from the `ai` / `@ai-sdk` peer). This makes `standalone.js` ~68KB raw / ~18KB gzip smaller.
- [#9965](https://github.com/scalar/scalar/pull/9965): Fix oneOf selector labels showing the shared allOf base name instead of the variant's own name. When a oneOf branch extended a common base through a single-`$ref` allOf (a common inheritance pattern), flattening that allOf for display left the base schema's own identity (`$ref`, `title`, or `name`) on the flattened variant, so the selector picked up the base's name for every branch instead of each branch's own name.
- [#9973](https://github.com/scalar/scalar/pull/9973): Fix the "OAuth scopes" section rendering for any security scheme with a non-empty scope array, including `http` and `apiKey` schemes. Scopes are only meaningful for `oauth2` and `openIdConnect` schemes, so the section is now skipped when the resolved scheme is of a different type.
- [#9289](https://github.com/scalar/scalar/pull/9289): fix response example panel to reflect selected content type from the response dropdown
- [#9968](https://github.com/scalar/scalar/pull/9968): Move the schema `Pattern` hover chip next to the `Example` chip so it no longer collides with the preceding constraint (for example `max length: 26Pattern`). Real constraints like length and `nullable` now stay together in the dotted list.

## 1.66.1

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 1.66.0

### Minor Changes

- [#9917](https://github.com/scalar/scalar/pull/9917): Expose every sidebar URL to crawlers in server-rendered HTML. The interactive sidebar keeps the children of collapsed groups out of the DOM, so links to operations and models inside collapsed tags were missing from server-rendered output unless `defaultOpenAllTags` was enabled. The server-rendered HTML now includes a hidden, flat list of plain anchors for every navigation entry, so crawlers can discover all deep links without executing JavaScript. The list is dropped right after hydration and never affects the interactive experience.
- [#9918](https://github.com/scalar/scalar/pull/9918): Render sidebar navigation as anchor links instead of buttons.
  - `@scalar/sidebar`: `ScalarSidebar` and `SidebarItem` accept a new `getHref` callback. When it returns a URL for an item, that item renders as a real link — this covers every entry except tag-group headings, which are section labels rather than navigation targets. Plain left clicks on the link still emit `selectItem` for in-app navigation (with the default navigation prevented), modified clicks are left to the browser so links can be opened in a new tab, and clicks on decorator content outside the link keep their native behavior. Items are built with the existing `button` slot on `ScalarSidebarItem` and `ScalarSidebarGroup`, so `@scalar/components` needs no new API to support this.
  - `@scalar/api-reference`: the sidebar now passes `getHref` using the new SSR-safe `makeHrefFromId` helper, so the rendered sidebar contains real anchor tags whose paths match the URLs pushed to history (the hrefs are relative, so they do not carry the current query string). With path routing this makes the navigation crawlable and indexable by search engines; with hash routing and hash-base-path routing the fragment hrefs improve link semantics and open-in-new-tab behavior, but search engines do not treat fragments as separate URLs — configure `pathRouting` if URL discovery is the goal. Note that sidebar entries now follow standard link keyboard semantics (Enter activates them, Space scrolls the page), and links inside collapsed groups are only present in server-rendered HTML for groups that are expanded during SSR (for example via `defaultOpenAllTags`).
  - `@scalar/helpers`: new `isPlainLeftClick` helper in `dom/is-plain-left-click` for deciding when a click should be hijacked for client-side navigation.

### Patch Changes

- [#9927](https://github.com/scalar/scalar/pull/9927): Show a composed schema's own description when it has no properties of its own. A schema that only carries `allOf` plus a top-level `description` dropped that description and rendered the first `allOf` member's description instead, which was visible when browsing the schema standalone in the Models section.
- [#9936](https://github.com/scalar/scalar/pull/9936): Add bottom padding to the classic layout so the last section is no longer glued to the bottom edge of the screen
- [#9406](https://github.com/scalar/scalar/pull/9406): feat: support OpenAPI 3.2 nested tags

  The navigation tree now nests tags via the OpenAPI 3.2 `tag.parent` field, building an arbitrary-depth hierarchy. A parent tag with no operations of its own is treated as a section; a tag that has both operations and children renders as both. Native `parent` nesting takes precedence over `x-tagGroups`, which stays as the fallback for older documents. The `summary` field is used as the tag title (after `x-displayName`), and the new `parent`, `kind` and `summary` fields are recognized on the Tag Object (both in `@scalar/workspace-store` and `@scalar/schemas`). In the modern layout, operation-less parent tags now render their own summary and description header instead of being flattened like a legacy `x-tagGroups` wrapper.

- [#9893](https://github.com/scalar/scalar/pull/9893): Show schema `pattern` as a hover dropdown in the API reference, similar to examples. Long regex patterns are now revealed on hover instead of being truncated inline.
- [#9871](https://github.com/scalar/scalar/pull/9871): Add a short CDN URL for the ESM standalone build: `https://cdn.jsdelivr.net/npm/@scalar/api-reference/esm.js`
- [#9865](https://github.com/scalar/scalar/pull/9865): Ship source maps with the standalone browser build (`dist/browser`) so config errors are easier to debug

## 1.65.1

## 1.65.0

### Minor Changes

- [#9884](https://github.com/scalar/scalar/pull/9884): Export the AsyncAPI content components (AsyncApiChannel, AsyncApiOperation, AsyncApiMessage, AsyncApiTraversedEntry) from `@scalar/api-reference/components` so downstream renderers can render an individual channel/operation/message on its own page.

### Patch Changes

- [#9856](https://github.com/scalar/scalar/pull/9856): Render model names as plain text when there is no models section to link to. The names next to types and on the request body heading used to be links even when the whole models section was hidden via `hideModels`, or when the referenced model itself was hidden via `x-internal` / `x-scalar-ignore`. There was nothing to scroll to, so clicking them did nothing. They now render as plain text in both cases.
- [#9858](https://github.com/scalar/scalar/pull/9858): Only render a clickable model name link when the `$ref` actually targets `#/components/schemas/`. Refs into other component buckets (parameters, responses, ...) or external files now show the name as plain text instead of a dead link that scrolls nowhere.
- [#9857](https://github.com/scalar/scalar/pull/9857): Fix dead model-name links for schemas grouped under a tag via `x-tags`. The models index now collects model entries from the whole navigation tree, so clicking a model name that lives under a tag group scrolls to the model instead of doing nothing.
- [#9859](https://github.com/scalar/scalar/pull/9859): Fix empty popup when hovering the "Generate MCP" button without an MCP config
- [#9862](https://github.com/scalar/scalar/pull/9862): Use the webhook icon for webhooks in search results so they are easy to tell apart from operations

## 1.64.1

### Patch Changes

- [#9828](https://github.com/scalar/scalar/pull/9828): Bump shared build and runtime dependencies to their latest compatible versions
  (fuse.js, vite, vitest, tailwindcss, @vitejs/plugin-vue, @vue/test-utils,
  posthog-js, yaml, and the CSS injection plugin). The fuse.js 7.5.0 upgrade
  tightened generic inference, so the empty `new Fuse([])` search instances now
  pass an explicit `FuseData` type argument.
- [#9837](https://github.com/scalar/scalar/pull/9837): Keep the selected server when the configuration is updated. Pushing a config update to a mounted reference (for example a refreshed auth token via `updateConfiguration`) rebases the document in the store, which previously reset the server selector back to the first server. The user's selected server is now preserved across configuration updates.
- [#9783](https://github.com/scalar/scalar/pull/9783): fix: resolve axe-core ARIA violations in the API reference sidebar and client tabs

  Sidebar items used `aria-selected` on links/buttons (invalid for those roles) and the search trigger used `role="search"` on a button. Selected items now use `aria-current="page"`, the search control is a plain named button, and the sidebar no longer sets an invalid `role="navigation"` on `<aside>` (it keeps the default complementary landmark).

  Client library and SDK installation "More" comboboxes sat inside `role="tablist"`, which fails `aria-required-children`. They now sit beside the tablist. MCP install controls without a target URL render as buttons instead of empty `a[href=""]` links.

- [#9791](https://github.com/scalar/scalar/pull/9791): Stop recursive schema rendering when a discriminator variant `allOf`s back to its base type. The selected child now inherits the parent's discriminator context so the mapping is not re-inferred on every nest.
- [#9830](https://github.com/scalar/scalar/pull/9830): Stop listing enum values twice for an array parameter whose `items` is a `$ref`
  to an enum schema. The values are now listed only in the array items card, which
  also shows the item schema's title and description.
- [#9839](https://github.com/scalar/scalar/pull/9839): Harden the API reference against untrusted OpenAPI documents:
  - Link targets taken from the document (`info.license.url`, `info.termsOfService`,
    `info.contact.url`, `externalDocs.url`, `x-scalar-links`) and the direct download link are now
    checked against an allow list of protocols, so a document can no longer render a `javascript:`
    link that runs script when a reader clicks it. Unsafe values fall back to plain text.
  - `deepMerge` (used by the exported `createEmptySpecification`) no longer writes through the
    prototype chain, so a document can no longer add properties to `Object.prototype` via `__proto__`,
    `constructor`, or `prototype`. Keys with those names are kept as plain data instead of being
    dropped, so a schema is still free to describe a property named `constructor`.
  - `customCss` can no longer close the injected `<style>` tag, which mattered during server
    rendering where the value lands in the HTML stream verbatim.
  - Added `rel="noopener noreferrer"` to the remaining `target="_blank"` links.

  Adds `isSafeUrl` and `sanitizeUrl` to `@scalar/helpers/url/is-safe-url`.

- [#9829](https://github.com/scalar/scalar/pull/9829): Update Vue to 3.5.40. Vue 3.5.36 tightened `defineModel` default validation, so
  models with array or object defaults now use the factory form
  (`defineModel<T[]>({ default: () => [] })`) as Vue already requires for regular
  props. Behaviour is unchanged.
- [#9790](https://github.com/scalar/scalar/pull/9790): fix: keep dots in webhook navigation deep links

  Webhook event names that use dots (for example `account_holder.created`) had the
  dot dropped when building the navigation id, joining adjacent words into
  `account-holdercreated`. Dots are now kept, producing `account-holder.created`.

  Old deep links using the dropped-dot slug are redirected to the new slug, so
  existing bookmarks keep resolving.

## 1.64.0

### Minor Changes

- [#9683](https://github.com/scalar/scalar/pull/9683): Surface the required OAuth scopes for an operation as a dedicated "OAuth scopes" section below the description (above parameters), instead of only inside the "Auth Required" badge popover. Scopes are de-duplicated across security alternatives and shown in both the modern and classic layouts, as well as on AsyncAPI operations.
- [#9711](https://github.com/scalar/scalar/pull/9711): feat: add `pluginUrls` configuration option to load API Reference plugins from URLs

  Each entry must point to an ESM module that exports a plugin (the same shape as the `plugins` entries) as its default export. The standalone build (`Scalar.createApiReference`) imports the modules before the API reference mounts and registers their default exports alongside the plugins passed directly. Unlike `plugins`, the new option is JSON-serializable, so integrations that pass their configuration as JSON (for example the Docker container or Scalar for Aspire) can load plugins without replacing the whole bundle.

### Patch Changes

- [#9732](https://github.com/scalar/scalar/pull/9732): Render every `oneOf`/`anyOf` group of an `allOf` in place. Previously, when one object composed several mutually-exclusive choices as sibling `oneOf`/`anyOf` under `allOf`, only the first group was shown and the rest were silently dropped. Each choice group now renders its own selector in the position it was declared, and the generated request example stays in sync per group.
- [#9794](https://github.com/scalar/scalar/pull/9794): Keep sibling `properties` when flattening a single-member `allOf`. Previously, a schema declaring its own `properties` next to an `allOf` holding a single `$ref` lost those sibling properties: the referenced schema's `properties` overwrote them instead of being combined, and the referenced schema's `title`/`description` replaced the parent's. Sibling and inherited properties now render together, `required` lists are unioned, and the parent schema's own annotations win over the base it extends.
- [#9757](https://github.com/scalar/scalar/pull/9757): fix: read enum metadata from array items

  When an enum is defined inside an array schema's `items`, the enum values were resolved from `items` but their `x-enum-varnames`, `x-enumNames`, and `x-enumDescriptions` were still read from the outer schema, so the metadata was dropped. Both the values and their metadata are now read from the same schema.

- [#9681](https://github.com/scalar/scalar/pull/9681): The "Auth Required" / "Auth Optional" badge on operations now opens on hover, not just on click
- [#9753](https://github.com/scalar/scalar/pull/9753): fix: badge base styles no longer rely on zero specificity

  The badge base rule was written with `:where(.badge)`, which the scoped-style compiler collapsed to zero specificity, letting any late-loading reset clobber the badge font size, padding, and colors. The base styles now carry real specificity, and consumers that intentionally override them (the download-link json/yaml badges and the webhook badge) keep winning through tailwind-merge and higher-specificity variant rules.

- [#9766](https://github.com/scalar/scalar/pull/9766): fix: give the collapsible section trigger an accessible name and a valid `aria-controls` target

  The trigger button rendered by `CompactSection` carried `aria-controls` set to its own `id`, so it declared that it controls itself, and it exposed no accessible name of its own. Screen reader users heard an unnamed button, and axe-core reported `button-name` and `aria-allowed-attr` on every model section.

  The trigger now points `aria-controls` at the collapsible region, which carries its own id. While the section is collapsed the attribute is dropped entirely rather than left pointing at an element that is not rendered.

  The accessible name now comes from `aria-labelledby` pointing at the heading the trigger already renders, so the name is always the visible text. Referencing the heading rather than copying it into an `aria-label` means the name cannot drift out of sync with what is on screen, which is the WCAG 2.5.3 (Label in Name) failure a duplicated string would risk.

- [#9754](https://github.com/scalar/scalar/pull/9754): fix: adapt the info links to the rendered width of the reference instead of the viewport

  The introduction's info links (contact, license, terms of service, external docs, and `x-scalar-links`), the section header grid, and the classic-layout selector cards switched their layout based on viewport media queries, while the rest of the reference adapts to the rendered width of the reference through the `narrow-references-container` container query. They now restyle based on the container as well, through a new `narrow:` Tailwind variant.

- [#9751](https://github.com/scalar/scalar/pull/9751): fix: keep even heading-to-description spacing on the operation title in narrow layouts

  The narrow (single-column) operation layout bumped the operation title's bottom margin to 24px, so the gap between the heading and its description no longer matched the 12px used on wider screens. The override is removed so the title keeps the shared 12px spacing at every width.

- [#9676](https://github.com/scalar/scalar/pull/9676): Preload additional documents in a multi-document setup while the browser is idle, so switching between them is instant.
- [#9788](https://github.com/scalar/scalar/pull/9788): Add print styles so printing (or saving to PDF) no longer renders expanded content over the text that follows it. The reference lays itself out as a fixed-viewport application, and its sticky columns were pinned to a screen measurement that is meaningless on paper. Printing now flattens that shell into ordinary document flow: navigation and floating chrome are hidden, sticky positioning and viewport-derived height caps are dropped so long examples are no longer truncated, and small units such as properties and cards avoid breaking across pages.
- [#9691](https://github.com/scalar/scalar/pull/9691): Show the `format` of primitive array items (e.g. an array of `uuid` strings) in the schema property heading

## 1.63.0

### Minor Changes

- [#9728](https://github.com/scalar/scalar/pull/9728): feat: export `SdkInstallationInstructions` and `getRenderableSdks` from `@scalar/api-reference/blocks`, so consumers that compose their own reference layout can render `x-scalar-sdk-installation` again

## 1.62.9

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 1.62.8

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

## 1.62.7

## 1.62.6

### Patch Changes

- [#9618](https://github.com/scalar/scalar/pull/9618): Render document-wide authentication for AsyncAPI documents. The introduction now shows the same Authentication selector used for OpenAPI, populated from `components.securitySchemes`, with requirements derived from the union of every server's `security` (AsyncAPI has no root-level `security`). When some servers require auth and others accept unauthenticated connections, a no-auth option is offered too. Schemes shared with OpenAPI (`http`, `oauth2`, `openIdConnect`, `apiKey`) get full input UI, and AsyncAPI OAuth2 `availableScopes` are mapped onto OpenAPI `scopes` so the scope list renders. Broker-specific types still appear in the selector but have no dedicated input yet. The selector is now fully interactive for AsyncAPI (selecting schemes, entering credentials, editing scopes) because the auth mutators accept AsyncAPI documents. Operation/channel-level auth is intentionally left for a follow-up.
- [#9618](https://github.com/scalar/scalar/pull/9618): Name the actual document type in the "security scheme is missing a type" warning. When a scheme has no recognizable type, the auth selector previously always told users to check their "OpenAPI document", even for AsyncAPI documents. The warning now reflects the document it belongs to (e.g. "AsyncAPI") via a new optional `documentType` prop on the auth selector block, defaulting to `openapi`. Schemes that carry a valid but unsupported type (such as AsyncAPI broker types like `userPassword` or `scramSha256`) now show a dedicated "not supported yet" message naming the type, instead of the misleading "missing a type" warning.
- [#9679](https://github.com/scalar/scalar/pull/9679): Fix the plugin `auth` accessor reading from the wrong store. It now reads from the client store — the same store the reference-side Authentication panel writes credentials into — so plugins see the secrets and selected security schemes the user actually entered instead of an empty state.

## 1.62.5

### Patch Changes

- [#9671](https://github.com/scalar/scalar/pull/9671): Add a `canDeleteSchemes` prop to the auth selector so the delete (trash) affordance can be hidden. It defaults to `true` (unchanged for the API client, where schemes are editable) and the API reference now passes `false`, since its schemes come from the rendered document and cannot be removed there.
- [#9646](https://github.com/scalar/scalar/pull/9646): Fix deep links to response properties. Response property anchors now carry a `responses` marker so the target operation is found and scrolled to on a fresh load, and response properties are linkable even when `expandAllResponses` is off (a deep link expands the collapsed response and scrolls the property into view).
- [#9631](https://github.com/scalar/scalar/pull/9631): Hide the protocol and server filters in the classic layout for AsyncAPI documents
- [#9639](https://github.com/scalar/scalar/pull/9639): Add a read-only accessor for the global authentication state to the plugin API. Plugin lifecycle hooks (`onInit`, `onConfigChange`) now receive an `auth` accessor alongside `config`, and the plugin manager exposes `getAuthState()` for view components. Plugins can read stored secrets and the selected security schemes via `auth.export()`, `auth.getAuthSecrets(documentName, schemeName)`, and `auth.getAuthSelectedSchemas(payload)` without being able to mutate auth.
- [#9664](https://github.com/scalar/scalar/pull/9664): fix: keep base allOf properties when merging oneOf/anyOf branches

  When a schema used `allOf` to factor out shared object properties next to a `oneOf`/`anyOf`, each branch's own `properties`/`required` overwrote the shared base fields instead of being combined with them. The base fields now stay visible alongside each branch's own fields.

## 1.62.4

## 1.62.3

## 1.62.2

### Patch Changes

- [#9630](https://github.com/scalar/scalar/pull/9630): Render AsyncAPI tags without the extra horizontal indentation on nested channels, and replace the empty "Operations" card in an AsyncAPI tag header with a "Channels" card that lists the channels in the tag.
- [#9541](https://github.com/scalar/scalar/pull/9541): Fix an SSR hydration mismatch on the root element: the obtrusive-scrollbar class is now resolved after mount so the first client render matches the server.

## 1.62.1

### Patch Changes

- [#9575](https://github.com/scalar/scalar/pull/9575): Render the discriminator variant dropdown for object schemas that only declare a `discriminator.mapping` (no explicit `oneOf`/`anyOf`), which is the shape NSwag emits for polymorphic types
- [#9483](https://github.com/scalar/scalar/pull/9483): Render JSON Schema 2020-12 `$dynamicRef` in schemas, so generic patterns like `PaginatedResponse<T>` show their concrete bound item type (for example `User[]`) instead of an empty shape. The reference threads the active dynamic scope through the schema tree and binds each `$dynamicRef` to the matching `$dynamicAnchor`.
- [#9587](https://github.com/scalar/scalar/pull/9587): Fix `Maximum call stack size exceeded` crash when rendering a schema whose self-reference is reached through an `allOf` branch

## 1.62.0

### Minor Changes

- [#9597](https://github.com/scalar/scalar/pull/9597): Add API Reference UI localization configuration with built-in English, Russian, Spanish, French, German, Simplified Chinese and Arabic translations, including automatic RTL direction for Arabic locales.

  Update the shared theme reset so text inputs align to the logical start by default for RTL documents.

  Add a `mergeObjects` deep-merge helper to `@scalar/helpers`, used by the localization layer to merge translation overrides onto the built-in locale.

- [#9568](https://github.com/scalar/scalar/pull/9568): Add AsyncAPI protocol and server pickers to the sidebar (like the multi-document picker) that filter the navigation down to the operations reachable over the selected protocol/server
- [#9543](https://github.com/scalar/scalar/pull/9543): Add the `x-scalar-links` OpenAPI extension to render extra named links (like a privacy policy or imprint) next to the contact, license and terms of service links in the introduction.

### Patch Changes

- [#9545](https://github.com/scalar/scalar/pull/9545): Render the divider between the contact email and url links in the introduction, so they are separated like the other info links.
- [#8519](https://github.com/scalar/scalar/pull/8519): refactor: extract the code example block into `@scalar/blocks/code-example`. `api-client`, `api-client-react`, and `api-reference` now import `CodeExample`, `findClient`, `generateClientOptions`, and the related helpers from the new package. `workspace-store` exports `isParamDisabled` with an optional `defaultDisabled` argument.

  **Breaking (`@scalar/api-client`):** the `@scalar/api-client/blocks/operation-code-sample` and `@scalar/api-client/v2/blocks/operation-code-sample` export paths have been removed. Import from `@scalar/blocks/code-example` instead, and use the renamed `CodeExample` / `CodeExampleProps` (previously `OperationCodeSample` / `OperationCodeSampleProps`).

- [#9578](https://github.com/scalar/scalar/pull/9578): Show the `propertyNames` type and format (e.g. `string · uuid`) for a map of additional properties, so key constraints are no longer dropped from the rendered schema
- [#9548](https://github.com/scalar/scalar/pull/9548): Keep request and response example pickers in sync across operations. Selecting an example (e.g. "Use case 1") now selects the example with the same key on every other operation that defines it, mirroring how the programming-language selection already syncs. Operations that do not have a matching example keep their current selection.

## 1.61.0

### Minor Changes

- [#9520](https://github.com/scalar/scalar/pull/9520): Render AsyncAPI operations and their messages (with payload and header schemas) nested inside each channel, in both the modern and classic layouts
- [#9569](https://github.com/scalar/scalar/pull/9569): Show server and protocol labels when rendering AsyncAPI channels and messages: each channel header lists the servers it's available on and their protocols, and each message surfaces every protocol it's carried over (its channel's server protocols unioned with its own binding protocols)
- [#9515](https://github.com/scalar/scalar/pull/9515): feat: add `requestBuilt` client plugin hook and `onRequestBuilt` configuration callback that receive the exact fetch `Request` that is sent over the wire

  The hook runs after the request has been built, right before it is sent. Header mutations apply to the outgoing request and the body bytes match what the server receives, which makes request signing possible: hashing the body of a rebuilt `multipart/form-data` request would produce a different multipart boundary than the request that is actually sent.

### Patch Changes

- [#9559](https://github.com/scalar/scalar/pull/9559): Render an object's own properties when they are factored out alongside a composition keyword (`anyOf`/`oneOf`/`allOf`/`not`)
- [#9542](https://github.com/scalar/scalar/pull/9542): Fix an SSR hydration mismatch in the injected `<style>` tag: the CSS is now rendered verbatim instead of being HTML-escaped on the server (`"` became `&quot;`), which broke font styles and caused a hydration mismatch.
- [#9546](https://github.com/scalar/scalar/pull/9546): fix: let a later `allOf` member override the `description` and `title` of an earlier one
- [#9557](https://github.com/scalar/scalar/pull/9557): Fix `oneOf`/`anyOf` being dropped when nested inside an `allOf`. The composition is now preserved so its variants keep rendering alongside the merged base properties, instead of only the first `allOf` member showing up.

## 1.60.0

### Minor Changes

- [#9478](https://github.com/scalar/scalar/pull/9478): Add `content.start` plugin view slot and `sidebar` visibility option for plugin view components.
  - **`content.start`**: A new view slot that renders custom plugin components **before** the Introduction/Info section (at the top of the content area).
  - **`sidebar` option on `ViewComponent`**: Plugins can now opt-in to display a sidebar entry for their custom views by providing `sidebar: { show: true, label: 'My Page' }`. Omitting `sidebar` or setting `show: false` hides the entry from the sidebar. The entry hooks into the existing navigation, so clicking it scrolls to the plugin view and it highlights as it scrolls into view.

### Patch Changes

- [#9504](https://github.com/scalar/scalar/pull/9504): Fix extra nesting and duplicated description when array items are wrapped in a single-item composition (`allOf`, `oneOf`, or `anyOf`)
- [#9526](https://github.com/scalar/scalar/pull/9526): Fix anchor links to schema properties that are hidden inside collapsed sections. Deep links now expand the disclosures on the path to the target property and scroll to it, so links work without enabling `expandAllSchemaProperties`.
- [#9484](https://github.com/scalar/scalar/pull/9484): Fix the schema description being hidden for responses when `expandAllResponses` is enabled. A response's own description and its content schema's description are now both shown.
- [#9531](https://github.com/scalar/scalar/pull/9531): fix: the introduction loading skeleton now mirrors the actual layout (badges, title, links, description and selector cards) instead of generic stacked bars, so the page no longer jumps once the document loads
- [#9524](https://github.com/scalar/scalar/pull/9524): Fix sidebar overlapping the content at exactly 1000px wide. The layout grid switched to the mobile (stacked) layout at `max-width: 1000px` while the sidebar visibility is driven by Tailwind's `lg:` variant (`min-width: 1000px`), so both fired at 1000px. The mobile breakpoint now uses `width < 1000px`, the exact complement of `lg:`, so 1000px is treated as desktop.

## 1.59.3

### Patch Changes

- [#9396](https://github.com/scalar/scalar/pull/9396): Refactor URL redirects into a routing-agnostic, list-driven engine. Redirects now operate on the bare navigation id, so each rule works across hash, hash-base-path, and path routing automatically. Also redirect old `models/<name>` bookmarks to the configured models section slug when the section label is customized (e.g. `schemas/`).
- [#9489](https://github.com/scalar/scalar/pull/9489): Do not render the info link list when no links are available.
- [#9342](https://github.com/scalar/scalar/pull/9342): fix: resolve operations when OpenAPI path items use `$ref`

  Path entries and webhooks can reference `components.pathItems` instead of inlining operations. Navigation, mutators, search, and markdown export now resolve path-item references before reading HTTP methods and path-level parameters.

- [#9498](https://github.com/scalar/scalar/pull/9498): Sync the SDK installation tabs with the operation code examples: picking a language under "Client Libraries" now switches every operation's code sample to that language's custom example

## 1.59.2

### Patch Changes

- [#9471](https://github.com/scalar/scalar/pull/9471): Restore support for the deprecated `source` install command on `x-scalar-sdk-installation`. When set, it is appended to `description` as a fenced code block (or used on its own when there is no `description`). `description` remains the promoted field.

## 1.59.1

### Patch Changes

- [#9462](https://github.com/scalar/scalar/pull/9462): fix(api-reference): align examples panel and disable sticky when narrow

## 1.59.0

### Minor Changes

- [#9435](https://github.com/scalar/scalar/pull/9435): feat(api-reference): render AsyncAPI channel parameters

  Channel address parameters (the `{param}` placeholders in a channel address) are now shown in the API reference, reusing the same parameter list component as OpenAPI operations. Their `enum`, `default`, and `examples` are displayed on a string schema.

- [#9438](https://github.com/scalar/scalar/pull/9438): feat(api-reference): add an AsyncAPI server selector

  Adds a server selector for AsyncAPI documents in the API reference introduction. It mirrors the OpenAPI server selector but works with the AsyncAPI server shape (a named map of `host`/`protocol`/`pathname`), labelling each server with its constructed connection URL.

  Server selection and variable changes are now persisted to the workspace store via new `asyncapi-server:update:selected` and `asyncapi-server:update:variables` events and their mutators, mirroring the OpenAPI wiring.

- [#9422](https://github.com/scalar/scalar/pull/9422): Add a `nonce` option for Content Security Policy support.

  When you pass a `nonce`, the rendered HTML stamps it onto the inline `<script>` and the CDN `<script>` tag (and Scalar's own `<style>` tags, plus a matching `<meta property="csp-nonce">`). This lets the API Reference run under a strict `script-src` with no `unsafe-inline` and no `unsafe-eval`.

  ```ts
  ApiReference({
    url: '/openapi.json',
    // Match this value in your `script-src` CSP directive.
    nonce: 'r4nd0m',
  })
  ```

  Note: `style-src` still needs `'unsafe-inline'`. The reference renders inline `style="…"` attributes, which a CSP nonce can never authorize (nonces only apply to `<script>`, `<style>` and `<link>` elements), so a nonce-only `style-src` is not possible. The win is a fully strict `script-src`.

- [#9400](https://github.com/scalar/scalar/pull/9400): feat(api-reference): add `expandAllSchemaProperties` config option.

  When enabled, nested schema properties are expanded by default while keeping the
  "Show/Hide Child Attributes" button available for manual collapsing. Expansion
  is cycle-safe: every finite branch is expanded fully, and self-referential
  ($ref or inline) schemas stop at the point they would otherwise recurse forever.

- [#9399](https://github.com/scalar/scalar/pull/9399): Show custom SDK installation instructions from `x-scalar-sdk-installation` in the introduction card, falling back to the client selector when there are none. Each entry takes a `lang` and a Markdown `description`, so a single tab can render rich instructions with syntax-highlighted code blocks (for example Maven and Gradle for Java)

### Patch Changes

- [#9388](https://github.com/scalar/scalar/pull/9388): Add `ScalarVirtualCodeBlock` component with copy button support for virtualized code blocks
- [#9436](https://github.com/scalar/scalar/pull/9436): Hide the client selector for AsyncAPI documents
- [#9398](https://github.com/scalar/scalar/pull/9398): feat: read code samples from x-readme, x-stainless and x-scalar extensions

  In addition to `x-codeSamples`, the code sample picker now reads custom samples from `x-scalar-examples`, `x-stainless-snippets`, `x-stainless-examples`, and `x-readme.code-samples`. When more than one is present on an operation, the highest-priority source is used (x-scalar-examples > x-stainless-snippets > x-stainless-examples > x-readme > x-codeSamples).

- [#9426](https://github.com/scalar/scalar/pull/9426): feat(api-reference): render the contact URL from `info.contact.url`
- [#8573](https://github.com/scalar/scalar/pull/8573): fix(api-reference): infer discriminator variants from mapping
- [#9131](https://github.com/scalar/scalar/pull/9131): fix(api-reference): preserve OAuth redirect URI when switching OpenAPI documents

  When using multiple OpenAPI documents with OAuth configured via `oauth2RedirectUri`,
  switching to another document no longer clears the Redirect URL in the Authentication
  section.

  The fix threads `oauth2RedirectUri` from the top-level configuration into the security
  scheme merge chain so that each newly loaded document's OAuth flows are pre-populated
  with the configured redirect URI, rather than relying solely on a component-level watcher
  that would skip re-population when the same OAuth flow identity was detected across
  documents.

- [#9391](https://github.com/scalar/scalar/pull/9391): fix: stabilize the tab title at the top of the document

  The document-start sentinel and the Introduction section both fire an intersection event at scroll-top. They resolved to different entries, so the tab title raced between the section title and the document title. The sentinel now emits the Introduction entry, so both agree.

- [#9370](https://github.com/scalar/scalar/pull/9370): fix(api-reference): rework the modern operation layout with CSS grid so the request example sits directly under the description on narrow screens, and move the operation title and auth badge into the same grid
- [#9421](https://github.com/scalar/scalar/pull/9421): fix(api-reference): avoid SSR hydration mismatch from the search shortcut and teleport ids

  The macOS search shortcut symbol was derived from `navigator` during render, so a Mac client hydrated `⌘` where the server sent `⌃`. The platform is now resolved after mount. Teleport target ids and the search modal ids also switched from `nanoid()` to Vue's SSR-stable `useId()`.

- [#9392](https://github.com/scalar/scalar/pull/9392): Clean up the standalone build's injected `<head>` styles on `destroy()` so they no longer linger after SPA-style navigation (Turbo Drive, htmx). The styles are re-attached when a new instance mounts.
- [#9420](https://github.com/scalar/scalar/pull/9420): fix(api-reference): make x-tagGroups titles navigable from search

  Tag group titles appeared as search results but clicking them did nothing,
  because the flattened modern layout rendered no element carrying the tag
  group id to scroll to. The group now exposes its id as a scroll anchor.

## 1.58.0

### Minor Changes

- [#9372](https://github.com/scalar/scalar/pull/9372): Render AsyncAPI `components.schemas` as Models, listed in the sidebar and content just like OpenAPI schemas
- [#7618](https://github.com/scalar/scalar/pull/7618): feat(api-reference): add `setPageTitle` to customize the browser tab title

  Pass a `setPageTitle` function to control the browser tab title. It is called whenever the section in view changes — on sidebar clicks, on scroll, and when switching documents — and receives the section title and the active OpenAPI document:

  ```js
  setPageTitle: ({ title, document }) => `${document.title} – ${title}`
  ```

### Patch Changes

- [#9348](https://github.com/scalar/scalar/pull/9348): Render AsyncAPI channels as sections in the content area, with the channel address as the heading and the channel description below. Channels are grouped under tags when the navigation tree groups them. Operations and messages are not rendered yet.
- [#9255](https://github.com/scalar/scalar/pull/9255): Surface the Introduction entry and any headings extracted from `info.description` of AsyncAPI documents in the sidebar, mirroring how OpenAPI documents are handled.
- [#9347](https://github.com/scalar/scalar/pull/9347): Surface AsyncAPI `info.description` headings in the search modal, mirroring the sidebar behaviour. AsyncAPI channels, operations, and messages are not indexed yet.
- [#9350](https://github.com/scalar/scalar/pull/9350): feat(api-reference): list Ask AI and MCP Servers as Scalar Docs features in the Deploy popover
- [#9310](https://github.com/scalar/scalar/pull/9310): Add an ESM standalone build (`dist/browser/standalone.esm.js`) alongside the existing UMD bundle. The new bundle works as a side-effect script (registers `window.Scalar.createApiReference` and reads `data-*` configuration) and exports `createApiReference` for direct ESM consumers. It is fully minified through Rolldown's native minifier and uses code splitting so heavy features load asynchronously after first paint:
  - The API client modal (request editor, response viewer, CodeMirror) is now `await import`'d inside `onMounted` instead of statically imported, moving ~265 KB into a `chunks/modal-*.js` chunk that loads in the background.
  - The Agent Scalar chat interface (already wrapped in `defineAsyncComponent`) becomes a real `chunks/AgentScalarChatInterface-*.js` chunk (~200 KB), loaded only when the agent is enabled.
  - The 84 per-icon dynamic imports from `@scalar/icons/library` are coalesced into a single `chunks/icons-*.js`.

  Net effect: initial sync load drops from ~3.32 MB (UMD) to ~2.73 MB (ESM) — a ~570 KB improvement — while total bundle size shrinks by ~140 KB.

  Also adds an `@scalar/api-client/modal/map-hidden-clients-config` deep export so consumers that only need the lightweight client-list helper don't pull the full modal barrel into their static graph.

- [#9139](https://github.com/scalar/scalar/pull/9139): fix(api-reference): preserve OAuth redirect URL when switching between OpenAPI documents

  Auth changes were being persisted under the wrong document slug and shared a single debounce queue across all documents. When switching documents quickly, the pending save for the first document could be overwritten or dropped by a save for the second document, causing the redirect URL (and other auth secrets) to appear cleared after switching back.

  The fix uses `event.documentName` as both the debounce key and the storage key, giving each document its own independent debounce queue.

- [#9194](https://github.com/scalar/scalar/pull/9194): fix(api-reference): break cycles in `mergeAllOfSchemas` for self-referencing schemas (whether they `$ref` back to themselves through array items or through a plain object property), which previously crashed the docs preview with "too much recursion"
- [#9309](https://github.com/scalar/scalar/pull/9309): feat: add `modelsSectionLabel` configuration (`'Models' | 'Schemas' | string`) to use OpenAPI-style Schemas terminology in the sidebar, content, and search.

## 1.57.5

### Patch Changes

- [#9318](https://github.com/scalar/scalar/pull/9318): fix: restore response content type selector when expandAllResponses is enabled

  Move the content type picker after the disclosure panel so it stacks above expanded response content and remains clickable when `expandAllResponses` is true.

## 1.57.4

## 1.57.3

### Patch Changes

- [#9169](https://github.com/scalar/scalar/pull/9169): feat: add `customFetch` to the api-reference configuration and forward it to the API client so requests (including "Test Request" calls) use the custom fetch — enabling things like `credentials: 'include'`. The previous `fetch` option is deprecated and migrated automatically with a console warning.
- [#9273](https://github.com/scalar/scalar/pull/9273): fix: render `null`, whitespace-only, and `value`/`externalValue`-shaped schema examples correctly

## 1.57.2

### Patch Changes

- [#9234](https://github.com/scalar/scalar/pull/9234): fix(api-reference): prevent security badge from shrinking

## 1.57.1

## 1.57.0

### Minor Changes

- [#9211](https://github.com/scalar/scalar/pull/9211): feat: make `WorkspaceDocument` an union of OpenApiDocument and AsyncApiDocument

### Patch Changes

- [#9211](https://github.com/scalar/scalar/pull/9211): fix(api-reference): clean up deprecated document listeners on destroy

  `createApiReference()` registered three document-level listeners
  (`scalar:reload-references`, `scalar:destroy-references`,
  `scalar:update-references-config`) but `destroy()` only unmounted the
  Vue app — the listeners stayed attached forever. In environments that
  mount and destroy instances repeatedly (notably the Astro integration's
  `renderMode="client"` with view transitions), each navigation leaked
  three permanent listeners on `document`.

  Tie the listeners to an `AbortController` and abort it from `destroy()`
  so they all come off in one shot.

- [#9211](https://github.com/scalar/scalar/pull/9211): fix: show "Download AsyncAPI Document" label for AsyncAPI documents
- [#9211](https://github.com/scalar/scalar/pull/9211): fix: rename the "OAS" version badge to "OpenAPI" and show an "AsyncAPI" badge for AsyncAPI documents
- [#9211](https://github.com/scalar/scalar/pull/9211): fix(api-client): block invalid request URLs before send and surface `buildRequest` failures as results

  Request construction now treats a bad merged URL as a first-class failure instead of throwing deep inside helpers. After `mergeUrls`, `resolveRequestFactoryUrl` rejects incomplete targets when strict mode applies: relative URLs, an empty server base, or path strings that still contain unresolved `{{variable}}` placeholders. Callers may set `allowMissingRequestServerBase` where a full absolute URL is intentionally optional (for example the embedded modal layout in `OperationBlock`, or API Reference `onBeforeRequest` hooks that build against the document origin).

  `buildRequest` returns a `Result` (`ok` / `err`) with stable error codes such as `MISSING_REQUEST_SERVER_BASE`, `INVALID_REQUEST_FACTORY_URL`, and `BUILD_REQUEST_FAILED` for unexpected synchronous failures. Those failures are wrapped with `safeRun` from `@scalar/helpers`, which logs to `console.error` and maps throws to a string message on the result. The API Reference plugin path logs and skips `onBeforeRequest` when a preview request cannot be built, so user hooks never run against a half-built fetch payload.

  Downstream packages (`api-client`, `api-reference`, `scalar-app` where applicable) unwrap the result, show toasts or logs, and avoid calling `sendRequest` until the URL is valid.

- [#9211](https://github.com/scalar/scalar/pull/9211): fix(api-reference): improve search ranking for parameter, request-body, and model field names, including polymorphic (oneOf/anyOf/allOf) schemas
- [#9211](https://github.com/scalar/scalar/pull/9211): fix: resolve $ref in additionalProperties before rendering schema
- [#9211](https://github.com/scalar/scalar/pull/9211): chore: use the new schemas
- [#9211](https://github.com/scalar/scalar/pull/9211): Fix mobile sidebar z-index to ensure it appears above all content when open
- [#9211](https://github.com/scalar/scalar/pull/9211): Avoid repeating request body schema descriptions above collapsed overflow properties.
- [#9211](https://github.com/scalar/scalar/pull/9211): feat: add more analytics events
- [#9211](https://github.com/scalar/scalar/pull/9211): fix: agent scalar warnings
- [#9211](https://github.com/scalar/scalar/pull/9211): fix(api-reference): lower badge style specificity
- [#9211](https://github.com/scalar/scalar/pull/9211): fix: posthog stream warning

## 1.56.0

### Minor Changes

- [#9018](https://github.com/scalar/scalar/pull/9018): feat: make `WorkspaceDocument` an union of OpenApiDocument and AsyncApiDocument

### Patch Changes

- [#9164](https://github.com/scalar/scalar/pull/9164): fix(api-reference): clean up deprecated document listeners on destroy

  `createApiReference()` registered three document-level listeners
  (`scalar:reload-references`, `scalar:destroy-references`,
  `scalar:update-references-config`) but `destroy()` only unmounted the
  Vue app — the listeners stayed attached forever. In environments that
  mount and destroy instances repeatedly (notably the Astro integration's
  `renderMode="client"` with view transitions), each navigation leaked
  three permanent listeners on `document`.

  Tie the listeners to an `AbortController` and abort it from `destroy()`
  so they all come off in one shot.

- [#9158](https://github.com/scalar/scalar/pull/9158): fix: show "Download AsyncAPI Document" label for AsyncAPI documents
- [#9159](https://github.com/scalar/scalar/pull/9159): fix: rename the "OAS" version badge to "OpenAPI" and show an "AsyncAPI" badge for AsyncAPI documents
- [#9184](https://github.com/scalar/scalar/pull/9184): fix(api-client): block invalid request URLs before send and surface `buildRequest` failures as results

  Request construction now treats a bad merged URL as a first-class failure instead of throwing deep inside helpers. After `mergeUrls`, `resolveRequestFactoryUrl` rejects incomplete targets when strict mode applies: relative URLs, an empty server base, or path strings that still contain unresolved `{{variable}}` placeholders. Callers may set `allowMissingRequestServerBase` where a full absolute URL is intentionally optional (for example the embedded modal layout in `OperationBlock`, or API Reference `onBeforeRequest` hooks that build against the document origin).

  `buildRequest` returns a `Result` (`ok` / `err`) with stable error codes such as `MISSING_REQUEST_SERVER_BASE`, `INVALID_REQUEST_FACTORY_URL`, and `BUILD_REQUEST_FAILED` for unexpected synchronous failures. Those failures are wrapped with `safeRun` from `@scalar/helpers`, which logs to `console.error` and maps throws to a string message on the result. The API Reference plugin path logs and skips `onBeforeRequest` when a preview request cannot be built, so user hooks never run against a half-built fetch payload.

  Downstream packages (`api-client`, `api-reference`, `scalar-app` where applicable) unwrap the result, show toasts or logs, and avoid calling `sendRequest` until the URL is valid.

- [#9144](https://github.com/scalar/scalar/pull/9144): fix(api-reference): improve search ranking for parameter, request-body, and model field names, including polymorphic (oneOf/anyOf/allOf) schemas
- [#9192](https://github.com/scalar/scalar/pull/9192): fix: resolve $ref in additionalProperties before rendering schema
- [#8844](https://github.com/scalar/scalar/pull/8844): chore: use the new schemas
- [#9170](https://github.com/scalar/scalar/pull/9170): Fix mobile sidebar z-index to ensure it appears above all content when open
- [#9136](https://github.com/scalar/scalar/pull/9136): Avoid repeating request body schema descriptions above collapsed overflow properties.
- [#9125](https://github.com/scalar/scalar/pull/9125): feat: add more analytics events
- [#9120](https://github.com/scalar/scalar/pull/9120): fix: agent scalar warnings
- [#9111](https://github.com/scalar/scalar/pull/9111): fix(api-reference): lower badge style specificity
- [#9124](https://github.com/scalar/scalar/pull/9124): fix: posthog stream warning

## 1.55.3

### Patch Changes

- [#9095](https://github.com/scalar/scalar/pull/9095): fix(api-reference): use overflow-wrap break-word for tag labels

## 1.55.2

### Patch Changes

- [#9076](https://github.com/scalar/scalar/pull/9076): fix(api-reference): improve rendering of virtualized code blocks
- [#9086](https://github.com/scalar/scalar/pull/9086): feat: code split tailwind CSS to reduce bundle size

## 1.55.1

### Patch Changes

- [#9023](https://github.com/scalar/scalar/pull/9023): chore: use homemade slugger

## 1.55.0

### Minor Changes

- [#9045](https://github.com/scalar/scalar/pull/9045): feat(api-reference): show an "auth required" / "auth optional" badge next to each operation's path. Requirements are resolved via `operation.security ?? document.security`; hover reveals the scheme names, types, and any required scopes.

### Patch Changes

- [#9045](https://github.com/scalar/scalar/pull/9045): fix(api-reference): flatten deepObject query parameter display in parameter rendering
- [#9045](https://github.com/scalar/scalar/pull/9045): fix inline composed schema descriptions in api-reference
- [#9045](https://github.com/scalar/scalar/pull/9045): fix(api-reference): ignore undefined examples on flattened deepObject parameters
- [#9045](https://github.com/scalar/scalar/pull/9045): fix: remove extraneous eventBus prop from AgentScalarDrawer to eliminate Vue warning
- [#9043](https://github.com/scalar/scalar/pull/9043): chore: move test documents to cdn
- [#9045](https://github.com/scalar/scalar/pull/9045): chore: move scalar version logs

## 1.54.0

### Minor Changes

- [#8970](https://github.com/scalar/scalar/pull/8970): feat(api-reference): show an "auth required" / "auth optional" badge next to each operation's path. Requirements are resolved via `operation.security ?? document.security`; hover reveals the scheme names, types, and any required scopes.

### Patch Changes

- [#8963](https://github.com/scalar/scalar/pull/8963): fix(api-reference): flatten deepObject query parameter display in parameter rendering
- [#8906](https://github.com/scalar/scalar/pull/8906): fix inline composed schema descriptions in api-reference
- [#8963](https://github.com/scalar/scalar/pull/8963): fix(api-reference): ignore undefined examples on flattened deepObject parameters
- [#9003](https://github.com/scalar/scalar/pull/9003): fix: remove extraneous eventBus prop from AgentScalarDrawer to eliminate Vue warning
- [#8987](https://github.com/scalar/scalar/pull/8987): chore: move scalar version logs

## 1.53.1

## 1.53.0

### Minor Changes

- [#8772](https://github.com/scalar/scalar/pull/8772): feat: link to model from endpoints

## 1.52.6

## 1.52.5

## 1.52.4

### Patch Changes

- [#8884](https://github.com/scalar/scalar/pull/8884): fix: restore `position: fixed` on `.section-flare` so the decorative hero flare stops reserving 100vh of empty space at the top of the documentation (affects the `kepler`, `bluePlanet`, and `mars` themes, which declare `height: 100vh` on the flare but rely on the framework to position it)
- [#8907](https://github.com/scalar/scalar/pull/8907): Fix code sample missing body content type update
- [#8925](https://github.com/scalar/scalar/pull/8925): chore: source vite-plugin-css-injected-by-js from the shared pnpm catalog
- [#8944](https://github.com/scalar/scalar/pull/8944): feat(api-reference): add anchors and copy link buttons to allOf body parameters

## 1.52.3

### Patch Changes

- [#8810](https://github.com/scalar/scalar/pull/8810): refactor: move telemetry to an optional plugin
- [#8911](https://github.com/scalar/scalar/pull/8911): feat: switch from Request to RequestPayload to support body with GET
- [#8859](https://github.com/scalar/scalar/pull/8859): refactor api-reference exports and enforce strict Vite entrypoint resolution from package exports

## 1.52.2

### Patch Changes

- [#8827](https://github.com/scalar/scalar/pull/8827): chore: removed old client v1 code
- [#8791](https://github.com/scalar/scalar/pull/8791): fix test requests so exploded array query parameters keep all values instead of collapsing to the last one
- [#8863](https://github.com/scalar/scalar/pull/8863): chore: updated imports to new api client version
- [#8780](https://github.com/scalar/scalar/pull/8780): fix: run intersect for the top of the document
- [#8825](https://github.com/scalar/scalar/pull/8825): chore: moving files around in preparation for the big deletion of client v1
- [#8831](https://github.com/scalar/scalar/pull/8831): refactor(api-reference): remove search index ts-expect-error by using typed collection access
- [#8784](https://github.com/scalar/scalar/pull/8784): fix: correctly display schema names

## 1.52.1

### Patch Changes

- [#8769](https://github.com/scalar/scalar/pull/8769): feat(themes): add Tailwind v3 transform reset
- [#8767](https://github.com/scalar/scalar/pull/8767): feat(api-reference): collapse truncated descriptions
- [#8776](https://github.com/scalar/scalar/pull/8776): fix: hide content type switch when there is no content
- [#8777](https://github.com/scalar/scalar/pull/8777): fix(api-reference): set example z-index to context layer
- [#8770](https://github.com/scalar/scalar/pull/8770): fix: generate the response examples by removing the priority order

## 1.52.0

### Minor Changes

- [#8750](https://github.com/scalar/scalar/pull/8750): feat: display model name for body section
- [#8695](https://github.com/scalar/scalar/pull/8695): feat: suport pre/post request scripts

### Patch Changes

- [#8431](https://github.com/scalar/scalar/pull/8431): fix: SSR breaks
- [#8431](https://github.com/scalar/scalar/pull/8431): fix(api-reference): avoid duplicate app creation during hydration
- [#8747](https://github.com/scalar/scalar/pull/8747): fix: extract request body from all content types in search index

## 1.51.0

### Minor Changes

- [#8712](https://github.com/scalar/scalar/pull/8712): feat: use separate stores for client and shared state on the reference

### Patch Changes

- [#8728](https://github.com/scalar/scalar/pull/8728): fix: correctly merge security schemes with the config security

## 1.50.0

### Minor Changes

- [#8524](https://github.com/scalar/scalar/pull/8524): feat: move request logic on the store and generate a request builder
- [#8609](https://github.com/scalar/scalar/pull/8609): feat: display tag groups for classic layout

### Patch Changes

- [#8657](https://github.com/scalar/scalar/pull/8657): test(api-reference): add regression coverage for hiddenClients source switching
- [#8642](https://github.com/scalar/scalar/pull/8642): refactor(api-reference): remove openapi-types dependency and align with workspace-store types
- [#8659](https://github.com/scalar/scalar/pull/8659): fix search indexing to include path-level parameters and response examples for operations
- [#8650](https://github.com/scalar/scalar/pull/8650): fix: ensure we have a introduction entry on the sidear by default

## 1.49.8

### Patch Changes

- [#8628](https://github.com/scalar/scalar/pull/8628): chore: remove unused playgrounds

## 1.49.7

### Patch Changes

- [#8612](https://github.com/scalar/scalar/pull/8612): fix: intersection observer for scroll-spy and tall sections

## 1.49.6

### Patch Changes

- [#8599](https://github.com/scalar/scalar/pull/8599): fix(api-client): truncate long table tooltip content
- [#8595](https://github.com/scalar/scalar/pull/8595): fix: deep resolve when generating examples from schema

## 1.49.5

### Patch Changes

- [#8574](https://github.com/scalar/scalar/pull/8574): feat: make external urls configurable
- [#8557](https://github.com/scalar/scalar/pull/8557): feat(api-reference): switch standalone build from terser to OXC minifier for faster builds
- [#8473](https://github.com/scalar/scalar/pull/8473): fix: request body code samples when switching anyOf or oneOf schemas

## 1.49.4

### Patch Changes

- [#8513](https://github.com/scalar/scalar/pull/8513): fix(api-reference): make responsive header rendering SSR-safe
- [#8526](https://github.com/scalar/scalar/pull/8526): feat: improve filtering of client selector
- [#8571](https://github.com/scalar/scalar/pull/8571): fix: [ERR_UNKNOWN_FILE_EXTENSION]: Unknown file extension ".css" for
- [#8563](https://github.com/scalar/scalar/pull/8563): fix: type declarations don't use the full path for imports

## 1.49.3

### Patch Changes

- [#8529](https://github.com/scalar/scalar/pull/8529): rewrite declaration aliases in built type files

## 1.49.2

### Patch Changes

- [#8509](https://github.com/scalar/scalar/pull/8509): fix: show falsy example values (false, 0) in schema property headings
- [#8514](https://github.com/scalar/scalar/pull/8514): fix: invalid markup breaks ssr

## 1.49.1

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline
- [#8479](https://github.com/scalar/scalar/pull/8479): fix: render schema property examples when values are falsy

## 1.49.0

### Minor Changes

- [#8409](https://github.com/scalar/scalar/pull/8409): feat: lazy rendering

### Patch Changes

- [#8443](https://github.com/scalar/scalar/pull/8443): fix hash-prefixed basePath routing
- [#8467](https://github.com/scalar/scalar/pull/8467): feat(api-reference): improve Ask AI button consistency and a11y
- [#8442](https://github.com/scalar/scalar/pull/8442): fix object schema descriptions in parameter rendering

#### Updated Dependencies

- **@scalar/workspace-store@0.40.2**
  - [#8468](https://github.com/scalar/scalar/pull/8468): fix: ignore response examples when generating navigation

- **@scalar/api-client@2.38.1**
  - [#8468](https://github.com/scalar/scalar/pull/8468): fix: example extraction, environment navigation and general UI fixes
  - [#8451](https://github.com/scalar/scalar/pull/8451): fix(api-client): default-close auth when not required

- **@scalar/openapi-parser@0.25.4**
  - [#8448](https://github.com/scalar/scalar/pull/8448): fix parser validation for unused path parameters

- **@scalar/components@0.20.9**
  - [#8453](https://github.com/scalar/scalar/pull/8453): refactor: remove @ts-expect-error from ScalarTextArea

- **@scalar/agent-chat@0.9.9**

- **@scalar/oas-utils@0.10.8**

- **@scalar/sidebar@0.8.9**

## 1.48.8

### Patch Changes

- [#8425](https://github.com/scalar/scalar/pull/8425): fix auth default OAuth scope fallback
- [#8416](https://github.com/scalar/scalar/pull/8416): fix: direct css import breaks build in react, vitepress and others
- [#8417](https://github.com/scalar/scalar/pull/8417): fix: document not defined in SSR environments

#### Updated Dependencies

- **@scalar/api-client@2.38.0**
  - [#8444](https://github.com/scalar/scalar/pull/8444): feat: cache last response for an example
  - [#8424](https://github.com/scalar/scalar/pull/8424): fix(api-client): persist oauth credentials location
  - [#8428](https://github.com/scalar/scalar/pull/8428): fix: overflow issues for mac app version
  - [#8447](https://github.com/scalar/scalar/pull/8447): fix: propagate schema to request body form-data table

- **@scalar/agent-chat@0.9.8**
  - [#8416](https://github.com/scalar/scalar/pull/8416): fix: direct css import breaks build in react, vitepress and others

- **@scalar/workspace-store@0.40.1**
  - [#8424](https://github.com/scalar/scalar/pull/8424): feat: export XScalarCredentialsLocation
  - [#8445](https://github.com/scalar/scalar/pull/8445): fix: generate unique id for models

- **@scalar/oas-utils@0.10.7**

- **@scalar/sidebar@0.8.8**

- **@scalar/components@0.20.8**

## 1.48.7

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.40.0**
  - [#8426](https://github.com/scalar/scalar/pull/8426): feat: interact with the original and intermediate documents

- **@scalar/api-client@2.37.0**
  - [#8426](https://github.com/scalar/scalar/pull/8426): feat: sync with source flow with conflict resolution

- **@scalar/agent-chat@0.9.7**

- **@scalar/oas-utils@0.10.6**

- **@scalar/sidebar@0.8.7**

- **@scalar/components@0.20.7**

## 1.48.6

### Patch Changes

- [#8414](https://github.com/scalar/scalar/pull/8414): fix(api-reference): limit height of example response descriptions

#### Updated Dependencies

- **@scalar/api-client@2.36.2**
  - [#8414](https://github.com/scalar/scalar/pull/8414): fix(api-client): pass example picker attributes to button component

- **@scalar/components@0.20.6**
  - [#8327](https://github.com/scalar/scalar/pull/8327): fix: markdown tables with specified width attributes in td/th break the layout

- **@scalar/helpers@0.4.1**
  - [#8420](https://github.com/scalar/scalar/pull/8420): fix TypeScript access to navigator.userAgentData in isMacOS without ts-expect-error

- **@scalar/agent-chat@0.9.6**

- **@scalar/sidebar@0.8.6**

- **@scalar/oas-utils@0.10.5**

- **@scalar/openapi-parser@0.25.3**

- **@scalar/types@0.7.3**

- **@scalar/workspace-store@0.39.2**

- **@scalar/snippetz@0.7.4**

## 1.48.5

### Patch Changes

- [#8406](https://github.com/scalar/scalar/pull/8406): feat: x-order
- [#8097](https://github.com/scalar/scalar/pull/8097): fix: lazy load compositions
- [#8380](https://github.com/scalar/scalar/pull/8380): feat(api-reference): render `<a>` HTML tag for `documentDownloadType: direct`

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

- **@scalar/snippetz@0.7.3**
  - [#8404](https://github.com/scalar/scalar/pull/8404): Preserve duplicate query parameters in generated code snippets. php/guzzle: preserve duplicate query parameters as arrays.

- **@scalar/sidebar@0.8.5**
  - [#8386](https://github.com/scalar/scalar/pull/8386): feat: add spacer slot to sidebar

- **@scalar/agent-chat@0.9.5**

- **@scalar/oas-utils@0.10.4**

- **@scalar/components@0.20.5**

## 1.48.4

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.36.0**
  - [#8396](https://github.com/scalar/scalar/pull/8396): feat: preselect correct authentication for document and operation
  - [#8394](https://github.com/scalar/scalar/pull/8394): chore: rollback export document button

- **@scalar/agent-chat@0.9.4**

## 1.48.3

### Patch Changes

- [#8257](https://github.com/scalar/scalar/pull/8257): fix: display the referenced name
- [#8253](https://github.com/scalar/scalar/pull/8253): feat(api-reference): support propertyNames enum for additionalProperties
- [#8385](https://github.com/scalar/scalar/pull/8385): fix: relative / invalid URLs being passed to open MCP registration flow
- [#8391](https://github.com/scalar/scalar/pull/8391): Create instant MCP in the dashboard in localhost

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

- **@scalar/openapi-parser@0.25.2**
  - [#8359](https://github.com/scalar/scalar/pull/8359): fix(openapi-parser): replace $dynamicRef with $ref in v3.2 schema for AJV compatibility

- **@scalar/helpers@0.4.0**
  - [#8336](https://github.com/scalar/scalar/pull/8336): feat: support flushing any pending operations

- **@scalar/oas-utils@0.10.3**
  - [#8253](https://github.com/scalar/scalar/pull/8253): feat(api-reference): support propertyNames enum for additionalProperties

- **@scalar/agent-chat@0.9.3**

- **@scalar/sidebar@0.8.4**

- **@scalar/components@0.20.4**

- **@scalar/types@0.7.2**

- **@scalar/snippetz@0.7.2**

## 1.48.2

### Patch Changes

- [#8381](https://github.com/scalar/scalar/pull/8381): feat: add mcp config support
- [#8375](https://github.com/scalar/scalar/pull/8375): feat(api-reference): export lazy bus queue helper
- [#8370](https://github.com/scalar/scalar/pull/8370): fix: hide the authentication panel when test requests are disabled

#### Updated Dependencies

- **@scalar/types@0.7.1**
  - [#8381](https://github.com/scalar/scalar/pull/8381): feat: add mcp config support

- **@scalar/agent-chat@0.9.2**

- **@scalar/api-client@2.34.1**

- **@scalar/oas-utils@0.10.2**

- **@scalar/openapi-parser@0.25.1**

- **@scalar/snippetz@0.7.1**

- **@scalar/workspace-store@0.38.1**

- **@scalar/components@0.20.3**

- **@scalar/sidebar@0.8.3**

## 1.48.1

### Patch Changes

- [#8288](https://github.com/scalar/scalar/pull/8288): fix: add consistent border to schema composition components
- [#8348](https://github.com/scalar/scalar/pull/8348): fix(api-reference): bump dev tools z index for themes
- [#8366](https://github.com/scalar/scalar/pull/8366): fix(components): clean up search components and add snapshots

#### Updated Dependencies

- **@scalar/workspace-store@0.38.0**
  - [#8347](https://github.com/scalar/scalar/pull/8347): chore: export server workspace type
  - [#8365](https://github.com/scalar/scalar/pull/8365): feat: store oauth flow refresh tokens on the auth store

- **@scalar/api-client@2.34.0**
  - [#8365](https://github.com/scalar/scalar/pull/8365): feat: store oauth flow refresh tokens on the auth store
  - [#8356](https://github.com/scalar/scalar/pull/8356): fix: make fallback theme reactive

- **@scalar/components@0.20.2**
  - [#8366](https://github.com/scalar/scalar/pull/8366): fix(components): clean up search components and add snapshots

- **@scalar/agent-chat@0.9.1**

- **@scalar/oas-utils@0.10.1**

- **@scalar/sidebar@0.8.2**

- **@scalar/openapi-parser@0.25.1**

## 1.48.0

### Minor Changes

- [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

### Patch Changes

#### Updated Dependencies

- **@scalar/agent-chat@0.9.0**
  - [#8345](https://github.com/scalar/scalar/pull/8345): feat: remove tmp document on fail
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

- **@scalar/workspace-store@0.37.0**
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

- **@scalar/api-client@2.33.0**
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

- **@scalar/oas-utils@0.10.0**
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

- **@scalar/sidebar@0.8.1**

- **@scalar/components@0.20.1**

## 1.47.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

- [#8340](https://github.com/scalar/scalar/pull/8340): fix: delay when clicking "show more" button
- [#8340](https://github.com/scalar/scalar/pull/8340): refactor(api-reference): update AgentScalarDrawer
- [#8340](https://github.com/scalar/scalar/pull/8340): chore: enable perf logs only for dev environment

#### Updated Dependencies

- **@scalar/workspace-store@0.36.0**
  - [#8340](https://github.com/scalar/scalar/pull/8340): feat: support navigation options on server store
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)
  - [#8340](https://github.com/scalar/scalar/pull/8340): chore: disable perf logs by default

- **@scalar/code-highlight@0.3.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/openapi-parser@0.25.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/openapi-types@0.6.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/agent-chat@0.8.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/api-client@2.32.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/components@0.20.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/use-toasts@0.10.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/oas-utils@0.9.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/use-hooks@0.4.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/snippetz@0.7.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/helpers@0.3.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/sidebar@0.8.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/themes@0.15.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/icons@0.6.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/types@0.7.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 1.46.4

### Patch Changes

- [#8330](https://github.com/scalar/scalar/pull/8330): fix: use ref name only as a fallback

## 1.46.3

### Patch Changes

- [#8298](https://github.com/scalar/scalar/pull/8298): feat(api-reference): show explicit no-content response tabs for defined response keys
- [#8313](https://github.com/scalar/scalar/pull/8313): chore: resolve schemas on demand

#### Updated Dependencies

- **@scalar/openapi-types@0.5.4**
  - [#8275](https://github.com/scalar/scalar/pull/8275): fix(openapi-types): make the `$ref` property in the `ReferenceObject` type required

- **@scalar/components@0.19.15**
  - [#8319](https://github.com/scalar/scalar/pull/8319): fix(components): fix adjust sidebar section line height

- **@scalar/oas-utils@0.8.3**
  - [#8314](https://github.com/scalar/scalar/pull/8314): chore: limit concurrent operations while migrating workspaces

- **@scalar/helpers@0.2.18**
  - [#8314](https://github.com/scalar/scalar/pull/8314): chore: limit concurrent operations while migrating workspaces

- **@scalar/api-client@2.31.3**
  - [#8313](https://github.com/scalar/scalar/pull/8313): fix: correctly cache schema examples
  - [#8254](https://github.com/scalar/scalar/pull/8254): fix: resolve OAuth2 URLs against interpolated server URL

- **@scalar/agent-chat@0.7.3**

- **@scalar/openapi-parser@0.24.17**

- **@scalar/sidebar@0.7.46**

- **@scalar/workspace-store@0.35.3**

- **@scalar/types@0.6.10**

- **@scalar/snippetz@0.6.19**

## 1.46.2

### Patch Changes

#### Updated Dependencies

- **@scalar/themes@0.14.3**
  - [#8315](https://github.com/scalar/scalar/pull/8315): feat(theme): standardize tailwind line height behavior

- **@scalar/agent-chat@0.7.2**

- **@scalar/api-client@2.31.2**

- **@scalar/code-highlight@0.2.4**

- **@scalar/components@0.19.14**

- **@scalar/oas-utils@0.8.2**

- **@scalar/sidebar@0.7.45**

## 1.46.1

### Patch Changes

- [#8294](https://github.com/scalar/scalar/pull/8294): default createAnySecurityScheme to false and fix index clamp issue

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

- **@scalar/oas-utils@0.8.1**
  - [#8310](https://github.com/scalar/scalar/pull/8310): fix: correctly handle circular documents during the migration to indexdb

- **@scalar/agent-chat@0.7.1**

- **@scalar/sidebar@0.7.44**

- **@scalar/components@0.19.13**

- **@scalar/openapi-parser@0.24.16**

- **@scalar/types@0.6.9**

- **@scalar/snippetz@0.6.18**

## 1.46.0

### Minor Changes

- [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

### Patch Changes

- [#8283](https://github.com/scalar/scalar/pull/8283): fix: scrollToLazy can not find id when the browser is busy

#### Updated Dependencies

- **@scalar/agent-chat@0.7.0**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

- **@scalar/api-client@2.31.0**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

- **@scalar/oas-utils@0.8.0**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

- **@scalar/components@0.19.12**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

- **@scalar/themes@0.14.2**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

- **@scalar/workspace-store@0.35.1**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

- **@scalar/sidebar@0.7.43**

- **@scalar/code-highlight@0.2.4**

## 1.45.0

### Minor Changes

- [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

### Patch Changes

- [#8255](https://github.com/scalar/scalar/pull/8255): fix: correctly handle circular references when deep resolving references
- [#8279](https://github.com/scalar/scalar/pull/8279): fix(api-references): css collision on ask ai input

#### Updated Dependencies

- **@scalar/agent-chat@0.6.0**
  - [#8203](https://github.com/scalar/scalar/pull/8203): feat: tweak the copy
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

- **@scalar/components@0.19.11**
  - [#8276](https://github.com/scalar/scalar/pull/8276): feat(components): standardize form inputs to have a height of 40px

- **@scalar/themes@0.14.1**
  - [#8276](https://github.com/scalar/scalar/pull/8276): feat(components): standardize form inputs to have a height of 40px

- **@scalar/api-client@2.30.0**
  - [#8255](https://github.com/scalar/scalar/pull/8255): fix: correctly handle circular references when deep resolving references
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

- **@scalar/workspace-store@0.35.0**
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

- **@scalar/oas-utils@0.7.0**
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

- **@scalar/sidebar@0.7.42**

- **@scalar/code-highlight@0.2.4**

## 1.44.27

### Patch Changes

- [#8274](https://github.com/scalar/scalar/pull/8274): feat(agent): add config to hide search api
- [#8260](https://github.com/scalar/scalar/pull/8260): feat: update developer tools

#### Updated Dependencies

- **@scalar/agent-chat@0.5.18**
  - [#8274](https://github.com/scalar/scalar/pull/8274): feat(agent): add config to hide search api

- **@scalar/types@0.6.8**
  - [#8274](https://github.com/scalar/scalar/pull/8274): feat(agent): add config to hide search api

- **@scalar/api-client@2.29.4**

- **@scalar/oas-utils@0.6.48**

- **@scalar/openapi-parser@0.24.15**

- **@scalar/snippetz@0.6.17**

- **@scalar/workspace-store@0.34.4**

- **@scalar/components@0.19.10**

- **@scalar/sidebar@0.7.41**

## 1.44.26

### Patch Changes

- [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script
- [#8248](https://github.com/scalar/scalar/pull/8248): feat: slugs for headings with nested content
- [#8248](https://github.com/scalar/scalar/pull/8248): chore: correctly display header in classic layout
- [#8248](https://github.com/scalar/scalar/pull/8248): feat: always show the schema type
- [#8248](https://github.com/scalar/scalar/pull/8248): feat: nest description headings in the sidebar
- [#8248](https://github.com/scalar/scalar/pull/8248): feat: add option to open first tag by default

#### Updated Dependencies

- **@scalar/workspace-store@0.34.3**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: nest description headings in the sidebar
  - [#8248](https://github.com/scalar/scalar/pull/8248): chore: map themeId to slug and add default operation to drafts

- **@scalar/oas-utils@0.6.47**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: remove unnecessary property truncation in example generation
  - [#8248](https://github.com/scalar/scalar/pull/8248): chore: map themeId to slug and add default operation to drafts

- **@scalar/helpers@0.2.16**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script

- **@scalar/code-highlight@0.2.4**
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: slugs for headings with nested content

- **@scalar/components@0.19.9**
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: slugs for headings with nested content
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: add optional chevron click handler for the sidebar

- **@scalar/api-client@2.29.3**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: selecting multiply security schemes doesn't render Markdown in descriptions
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: remove unnecessary property truncation in example generation

- **@scalar/sidebar@0.7.40**
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: add optional chevron click handler for the sidebar

- **@scalar/snippetz@0.6.16**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: duplicate http headers for PHP CURL

- **@scalar/agent-chat@0.5.17**

- **@scalar/openapi-parser@0.24.14**

- **@scalar/types@0.6.7**

## 1.44.25

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.34.2**
  - [#8219](https://github.com/scalar/scalar/pull/8219): chore: default to proxy for web layout

- **@scalar/api-client@2.29.2**
  - [#8219](https://github.com/scalar/scalar/pull/8219): chore: default to proxy for web layout
  - [#8220](https://github.com/scalar/scalar/pull/8220): chore: add guards for team workspaces

- **@scalar/agent-chat@0.5.16**

- **@scalar/oas-utils@0.6.46**

- **@scalar/sidebar@0.7.39**

- **@scalar/components@0.19.8**

## 1.44.24

### Patch Changes

#### Updated Dependencies

- **@scalar/agent-chat@0.5.15**
  - [#8213](https://github.com/scalar/scalar/pull/8213): Fix position of agent chat input

## 1.44.23

### Patch Changes

- [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

#### Updated Dependencies

- **@scalar/api-client@2.29.1**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/helpers@0.2.15**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/oas-utils@0.6.45**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/sidebar@0.7.38**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/types@0.6.6**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/workspace-store@0.34.1**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/agent-chat@0.5.14**

- **@scalar/components@0.19.7**

- **@scalar/openapi-parser@0.24.13**

- **@scalar/snippetz@0.6.15**

## 1.44.22

### Patch Changes

- [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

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

- **@scalar/oas-utils@0.6.44**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/sidebar@0.7.37**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/types@0.6.5**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/agent-chat@0.5.13**

- **@scalar/components@0.19.6**

- **@scalar/openapi-parser@0.24.12**

- **@scalar/snippetz@0.6.14**

## 1.44.21

### Patch Changes

- [#8164](https://github.com/scalar/scalar/pull/8164): fix: remove duplicate examples
- [#8186](https://github.com/scalar/scalar/pull/8186): feat(api-reference): export new helpers
- [#8174](https://github.com/scalar/scalar/pull/8174): feat: add `createAnySecurityScheme` config option to control generic auth scheme creation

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

- **@scalar/sidebar@0.7.36**
  - [#8162](https://github.com/scalar/scalar/pull/8162): feat: allow editing tags
  - [#8190](https://github.com/scalar/scalar/pull/8190): fix: align HttpMethod badge positioning for folders

- **@scalar/oas-utils@0.6.43**
  - [#7826](https://github.com/scalar/scalar/pull/7826): feat: added migrator for v1 local storage to v2 indexdb

- **@scalar/helpers@0.2.13**
  - [#7826](https://github.com/scalar/scalar/pull/7826): feat: added migrator for v1 local storage to v2 indexdb

- **@scalar/types@0.6.4**
  - [#8174](https://github.com/scalar/scalar/pull/8174): feat: add `createAnySecurityScheme` config option to control generic auth scheme creation

- **@scalar/agent-chat@0.5.12**

- **@scalar/openapi-parser@0.24.11**

- **@scalar/components@0.19.5**

- **@scalar/snippetz@0.6.13**

## 1.44.20

### Patch Changes

- [#8159](https://github.com/scalar/scalar/pull/8159): fix: do not mutate document after ingress
- [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

#### Updated Dependencies

- **@scalar/workspace-store@0.32.1**
  - [#8159](https://github.com/scalar/scalar/pull/8159): fix: do not mutate document after ingress
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/api-client@2.27.1**
  - [#8159](https://github.com/scalar/scalar/pull/8159): fix: do not mutate document after ingress
  - [#8158](https://github.com/scalar/scalar/pull/8158): fix: disable all listeners when modal is closed
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/agent-chat@0.5.11**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/components@0.19.4**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/helpers@0.2.12**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/sidebar@0.7.35**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/oas-utils@0.6.42**

- **@scalar/openapi-parser@0.24.10**

- **@scalar/types@0.6.3**

- **@scalar/snippetz@0.6.12**

## 1.44.19

### Patch Changes

- [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering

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

- **@scalar/agent-chat@0.5.10**
  - [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering
  - [#8148](https://github.com/scalar/scalar/pull/8148): fix: document loading states

- **@scalar/components@0.19.3**
  - [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering

- **@scalar/oas-utils@0.6.41**

- **@scalar/sidebar@0.7.34**

## 1.44.18

### Patch Changes

- [#8109](https://github.com/scalar/scalar/pull/8109): feat: keep the sidebar scrolled near the top
- [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right
- [#8121](https://github.com/scalar/scalar/pull/8121): chore: moved client plugin types to oas-utils so they can be shared

#### Updated Dependencies

- **@scalar/sidebar@0.7.33**
  - [#8109](https://github.com/scalar/scalar/pull/8109): feat: keep the sidebar scrolled near the top
  - [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right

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

- **@scalar/oas-utils@0.6.40**
  - [#8121](https://github.com/scalar/scalar/pull/8121): chore: moved client plugin types to oas-utils so they can be shared

- **@scalar/agent-chat@0.5.9**

## 1.44.17

### Patch Changes

- [#8094](https://github.com/scalar/scalar/pull/8094): feat: open client to the correct example name

#### Updated Dependencies

- **@scalar/workspace-store@0.31.1**
  - [#8114](https://github.com/scalar/scalar/pull/8114): feat(workspace-store): sync path variables on ingress
  - [#8094](https://github.com/scalar/scalar/pull/8094): feat: open client to the correct example name

- **@scalar/api-client@2.26.1**
  - [#8072](https://github.com/scalar/scalar/pull/8072): fix: add `ModalClientContainer` to unify logic and styles across `Modal` and `ApiClientModal`.
  - [#8094](https://github.com/scalar/scalar/pull/8094): feat: open client to the correct example name

- **@scalar/agent-chat@0.5.8**

- **@scalar/oas-utils@0.6.39**

- **@scalar/sidebar@0.7.32**

- **@scalar/components@0.19.1**

## 1.44.16

### Patch Changes

- [#8081](https://github.com/scalar/scalar/pull/8081): feat(components): improve ScalarCodeBlock copy UI
- [#8098](https://github.com/scalar/scalar/pull/8098): fix(api-reference): revert stacking context for toolbar
- [#8086](https://github.com/scalar/scalar/pull/8086): fix(api-reference): inconsistent styles throughout api-reference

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

- **@scalar/code-highlight@0.2.3**
  - [#8081](https://github.com/scalar/scalar/pull/8081): feat(components): improve ScalarCodeBlock copy UI

- **@scalar/components@0.19.0**
  - [#8081](https://github.com/scalar/scalar/pull/8081): feat(components): improve ScalarCodeBlock copy UI
  - [#8065](https://github.com/scalar/scalar/pull/8065): feat(components): add editor to ScalarMenu and optionally remove docs

- **@scalar/agent-chat@0.5.7**

- **@scalar/oas-utils@0.6.38**

- **@scalar/sidebar@0.7.31**

- **@scalar/openapi-parser@0.24.9**

## 1.44.15

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.30.0**
  - [#8077](https://github.com/scalar/scalar/pull/8077): feat: support team workspaces

- **@scalar/api-client@2.25.0**
  - [#8077](https://github.com/scalar/scalar/pull/8077): feat: support team workspaces

- **@scalar/components@0.18.0**
  - [#8077](https://github.com/scalar/scalar/pull/8077): feat: support team workspaces

- **@scalar/agent-chat@0.5.6**

- **@scalar/oas-utils@0.6.37**

- **@scalar/sidebar@0.7.30**

## 1.44.14

### Patch Changes

- [#8025](https://github.com/scalar/scalar/pull/8025): fix: use flex-start instead of start for better browser support
- [#8056](https://github.com/scalar/scalar/pull/8056): fix: hideModels not applying correctly

#### Updated Dependencies

- **@scalar/api-client@2.24.0**
  - [#7989](https://github.com/scalar/scalar/pull/7989): fix: prevent API client modal from disappearing on reopen in Safari
  - [#8049](https://github.com/scalar/scalar/pull/8049): fix: gracefully handle import errors when importing from command palette
  - [#8061](https://github.com/scalar/scalar/pull/8061): fix: correctly display watch mode toggle state
  - [#8062](https://github.com/scalar/scalar/pull/8062): fix: correctly handle redirect after the document deletion
  - [#8070](https://github.com/scalar/scalar/pull/8070): chore: remove the import modal and change the workspace picker to support groups
  - [#8045](https://github.com/scalar/scalar/pull/8045): feat: manage active environments

- **@scalar/workspace-store@0.29.0**
  - [#8061](https://github.com/scalar/scalar/pull/8061): fix: do not throw when try to update a non existent document metadata
  - [#8045](https://github.com/scalar/scalar/pull/8045): feat: manage active environments

- **@scalar/oas-utils@0.6.36**
  - [#8037](https://github.com/scalar/scalar/pull/8037): Improve error message when running oas-utils tests while test-servers are not running

- **@scalar/components@0.17.6**
  - [#8070](https://github.com/scalar/scalar/pull/8070): chore: remove the import modal and change the workspace picker to support groups

- **@scalar/agent-chat@0.5.5**

- **@scalar/openapi-parser@0.24.8**

- **@scalar/sidebar@0.7.29**

## 1.44.13

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.28.4**
  - [#8047](https://github.com/scalar/scalar/pull/8047): fix: unpack proxy when update an environment

- **@scalar/api-client@2.23.4**
  - [#8058](https://github.com/scalar/scalar/pull/8058): fix: correctly drop changes when modal closes
  - [#8059](https://github.com/scalar/scalar/pull/8059): fix: harden auth secret extraction plus tests

- **@scalar/agent-chat@0.5.4**

- **@scalar/oas-utils@0.6.35**

- **@scalar/sidebar@0.7.28**

- **@scalar/components@0.17.5**

## 1.44.12

### Patch Changes

- [#8035](https://github.com/scalar/scalar/pull/8035): fix: correctly resolve and validate refs

#### Updated Dependencies

- **@scalar/workspace-store@0.28.3**
  - [#8035](https://github.com/scalar/scalar/pull/8035): fix: correctly resolve and validate refs
  - [#8034](https://github.com/scalar/scalar/pull/8034): fix: allow setting servers which dont exist in the document (from the config)

- **@scalar/api-client@2.23.3**
  - [#8035](https://github.com/scalar/scalar/pull/8035): fix: correctly resolve and validate refs
  - [#8033](https://github.com/scalar/scalar/pull/8033): fix: add failsafe to incorrect array parameter style
  - [#8043](https://github.com/scalar/scalar/pull/8043): fix: :deep selector for bun build

- **@scalar/agent-chat@0.5.3**
  - [#8043](https://github.com/scalar/scalar/pull/8043): fix: :deep selector for bun build

- **@scalar/oas-utils@0.6.34**

- **@scalar/sidebar@0.7.27**

- **@scalar/components@0.17.4**

## 1.44.11

### Patch Changes

#### Updated Dependencies

- **@scalar/agent-chat@0.5.2**
  - [#8027](https://github.com/scalar/scalar/pull/8027): feat(agent): add client side request tool

- **@scalar/api-client@2.23.2**
  - [#8027](https://github.com/scalar/scalar/pull/8027): feat(agent): add client side request tool

## 1.44.10

### Patch Changes

- [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

#### Updated Dependencies

- **@scalar/workspace-store@0.28.2**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

- **@scalar/agent-chat@0.5.1**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store
  - [#8028](https://github.com/scalar/scalar/pull/8028): feat(agent-chat): registry upload flow

- **@scalar/api-client@2.23.1**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store
  - [#7992](https://github.com/scalar/scalar/pull/7992): feat: hide code snippets without clients

- **@scalar/helpers@0.2.11**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

- **@scalar/oas-utils@0.6.33**

- **@scalar/sidebar@0.7.26**

- **@scalar/components@0.17.3**

- **@scalar/openapi-parser@0.24.7**

- **@scalar/types@0.6.2**

- **@scalar/snippetz@0.6.11**

## 1.44.9

### Patch Changes

#### Updated Dependencies

- **@scalar/agent-chat@0.4.8**
  - [#8020](https://github.com/scalar/scalar/pull/8020): chore(agent): tweak info message copy

## 1.44.8

### Patch Changes

- [#8018](https://github.com/scalar/scalar/pull/8018): fix(agent): clickout close events

## 1.44.7

### Patch Changes

- [#8017](https://github.com/scalar/scalar/pull/8017): fix: remove agent tooltip

#### Updated Dependencies

- **@scalar/api-client@2.23.0**
  - [#8005](https://github.com/scalar/scalar/pull/8005): feat: import modal for client v2

- **@scalar/agent-chat@0.4.7**

## 1.44.6

### Patch Changes

- [#8010](https://github.com/scalar/scalar/pull/8010): fix: use proper computed property

## 1.44.5

### Patch Changes

- [#8007](https://github.com/scalar/scalar/pull/8007): fix: use correct composition data for oneOf property
- [#8006](https://github.com/scalar/scalar/pull/8006): fix(agent): safari fieldsizing fallback

#### Updated Dependencies

- **@scalar/api-client@2.22.3**
  - [#8004](https://github.com/scalar/scalar/pull/8004): fix: do not add a content type of none
  - [#7934](https://github.com/scalar/scalar/pull/7934): fix: z-index issues in addressBar

- **@scalar/components@0.17.2**
  - [#7934](https://github.com/scalar/scalar/pull/7934): fix: z-index issues in addressBar

- **@scalar/workspace-store@0.28.1**
  - [#7823](https://github.com/scalar/scalar/pull/7823): chore: update workspace schema index to support teamUid queries and local

- **@scalar/agent-chat@0.4.6**

- **@scalar/sidebar@0.7.25**

- **@scalar/oas-utils@0.6.32**

## 1.44.4

### Patch Changes

- [#8000](https://github.com/scalar/scalar/pull/8000): fix(agent): change enabled flag to disabled
- [#7979](https://github.com/scalar/scalar/pull/7979): fix: prevent re-rendering of already-ready items in lazy-bus queue

  Restores the readyQueue guard in addToPendingQueue to prevent items that are
  already rendered from being re-added to the pending queue. This fixes a
  performance regression introduced in #7497 where large API specs would
  experience severe slowdowns due to items being reprocessed on every scroll
  or interaction.

  The fix maintains the callback functionality from #7497 by still allowing
  items to be added to the priority queue (for callback triggering), but
  processQueue now skips adding items that are already in readyQueue.

- [#8002](https://github.com/scalar/scalar/pull/8002): feat(agent): add inline agent chat
- [#7985](https://github.com/scalar/scalar/pull/7985): fix(api-reference): set fallback for mobile header sticky offset
- [#7784](https://github.com/scalar/scalar/pull/7784): fix: resolve oauth2 relative URLs against relative server URLs
- [#7995](https://github.com/scalar/scalar/pull/7995): feat: enable/disable agent scalar
- [#7977](https://github.com/scalar/scalar/pull/7977): fix(api-reference): apply sidebar width variable

#### Updated Dependencies

- **@scalar/types@0.6.1**
  - [#8000](https://github.com/scalar/scalar/pull/8000): fix(agent): change enabled flag to disabled
  - [#7995](https://github.com/scalar/scalar/pull/7995): feat: enable/disable agent scalar

- **@scalar/agent-chat@0.4.5**
  - [#7976](https://github.com/scalar/scalar/pull/7976): Clean-up chat form logic
  - [#8002](https://github.com/scalar/scalar/pull/8002): feat(agent): add inline agent chat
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

- **@scalar/sidebar@0.7.24**
  - [#7988](https://github.com/scalar/scalar/pull/7988): feat: restore old client search

- **@scalar/use-hooks@0.3.7**
  - [#7977](https://github.com/scalar/scalar/pull/7977): chore(use-hooks): update tailwind merge to v3.4.0

- **@scalar/openapi-parser@0.24.6**
  - [#7963](https://github.com/scalar/scalar/pull/7963): feat: unify is-object helpers

- **@scalar/helpers@0.2.10**
  - [#7963](https://github.com/scalar/scalar/pull/7963): feat: unify is-object helpers

- **@scalar/oas-utils@0.6.31**

- **@scalar/snippetz@0.6.10**

- **@scalar/components@0.17.1**

## 1.44.3

### Patch Changes

#### Updated Dependencies

- **@scalar/agent-chat@0.4.3**
  - [#7974](https://github.com/scalar/scalar/pull/7974): fix(agent): change agent share to source

## 1.44.2

### Patch Changes

#### Updated Dependencies

- **@scalar/agent-chat@0.4.2**
  - [#7962](https://github.com/scalar/scalar/pull/7962): fix(agent): add flag for agent share flow

## 1.44.1

### Patch Changes

- [#7961](https://github.com/scalar/scalar/pull/7961): fix(agent): make agent ui responsive
- [#7967](https://github.com/scalar/scalar/pull/7967): fix(agent): remove ui jump on uploading document

#### Updated Dependencies

- **@scalar/agent-chat@0.4.1**
  - [#7960](https://github.com/scalar/scalar/pull/7960): fix: update agent pricing per message
  - [#7966](https://github.com/scalar/scalar/pull/7966): feat(agent): add remaining message information
  - [#7961](https://github.com/scalar/scalar/pull/7961): fix(agent): make agent ui responsive
  - [#7967](https://github.com/scalar/scalar/pull/7967): fix(agent): remove ui jump on uploading document

- **@scalar/api-client@2.22.1**
  - [#7965](https://github.com/scalar/scalar/pull/7965): Adds exports for creating external actions

## 1.44.0

### Minor Changes

- [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost

### Patch Changes

- [#7932](https://github.com/scalar/scalar/pull/7932): feat: use getExample in the references responses
- [#7931](https://github.com/scalar/scalar/pull/7931): fix(api-reference): account for custom header and sidebar

#### Updated Dependencies

- **@scalar/agent-chat@0.4.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost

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

- **@scalar/sidebar@0.7.23**

- **@scalar/code-highlight@0.2.2**

- **@scalar/oas-utils@0.6.30**

- **@scalar/workspace-store@0.27.2**

- **@scalar/openapi-parser@0.24.5**

- **@scalar/snippetz@0.6.9**

## 1.43.17

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.21.1**
  - [#7925](https://github.com/scalar/scalar/pull/7925): fix: allow collapsing documents
  - [#7926](https://github.com/scalar/scalar/pull/7926): Make V2 command palette extensible and improve types

- **@scalar/workspace-store@0.27.1**
  - [#7926](https://github.com/scalar/scalar/pull/7926): Make V2 command palette extensible and improve types

- **@scalar/oas-utils@0.6.29**

- **@scalar/sidebar@0.7.22**

- **@scalar/components@0.16.32**

## 1.43.16

### Patch Changes

- [#7901](https://github.com/scalar/scalar/pull/7901): fix(api-reference): don't flex schema enum label

#### Updated Dependencies

- **@scalar/workspace-store@0.27.0**
  - [#7906](https://github.com/scalar/scalar/pull/7906): feat: remove parsing from codeinput and move to getExample
  - [#7905](https://github.com/scalar/scalar/pull/7905): feat: support loading files on the store

- **@scalar/api-client@2.21.0**
  - [#7906](https://github.com/scalar/scalar/pull/7906): feat: remove parsing from codeinput and move to getExample
  - [#7897](https://github.com/scalar/scalar/pull/7897): feat: cancel request and stop streaming responses

- **@scalar/oas-utils@0.6.28**

- **@scalar/sidebar@0.7.21**

- **@scalar/openapi-parser@0.24.5**

- **@scalar/components@0.16.31**

## 1.43.15

### Patch Changes

- [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

#### Updated Dependencies

- **@scalar/api-client@2.20.2**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

- **@scalar/oas-utils@0.6.27**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

- **@scalar/helpers@0.2.9**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

- **@scalar/workspace-store@0.26.2**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

- **@scalar/components@0.16.30**

- **@scalar/sidebar@0.7.20**

- **@scalar/types@0.5.10**

- **@scalar/openapi-parser@0.24.4**

- **@scalar/snippetz@0.6.8**

## 1.43.14

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.26.1**
  - [#7888](https://github.com/scalar/scalar/pull/7888): fix: more robust parameter upsert and deletion

- **@scalar/api-client@2.20.1**
  - [#7888](https://github.com/scalar/scalar/pull/7888): fix: more robust parameter upsert and deletion
  - [#7889](https://github.com/scalar/scalar/pull/7889): fix: only attach the body to methods that allow

- **@scalar/oas-utils@0.6.26**

- **@scalar/sidebar@0.7.19**

- **@scalar/components@0.16.29**

## 1.43.13

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.20.0**
  - [#7886](https://github.com/scalar/scalar/pull/7886): fix: cancel request when navigating away from operation page
  - [#7866](https://github.com/scalar/scalar/pull/7866): feat: save, revert and history support
  - [#7884](https://github.com/scalar/scalar/pull/7884): fix: sync state when rebuilding sidebar

- **@scalar/sidebar@0.7.18**
  - [#7866](https://github.com/scalar/scalar/pull/7866): feat: support custom icon per entry

- **@scalar/workspace-store@0.26.0**
  - [#7866](https://github.com/scalar/scalar/pull/7866): feat: history per operation support
  - [#7886](https://github.com/scalar/scalar/pull/7886): fix: unpack proxy when we pop history items

- **@scalar/snippetz@0.6.7**
  - [#7866](https://github.com/scalar/scalar/pull/7866): chore: expose har types

- **@scalar/types@0.5.9**
  - [#7866](https://github.com/scalar/scalar/pull/7866): chore: expose har types

- **@scalar/oas-utils@0.6.25**

- **@scalar/openapi-parser@0.24.3**

- **@scalar/components@0.16.28**

## 1.43.12

### Patch Changes

- [#7850](https://github.com/scalar/scalar/pull/7850): fix: remove unused workspace config
- [#7819](https://github.com/scalar/scalar/pull/7819): feat: hide responses without content

#### Updated Dependencies

- **@scalar/workspace-store@0.25.3**
  - [#7850](https://github.com/scalar/scalar/pull/7850): fix: remove unused workspace config
  - [#7868](https://github.com/scalar/scalar/pull/7868): fix: updating path with a variable in it

- **@scalar/api-client@2.19.3**
  - [#7850](https://github.com/scalar/scalar/pull/7850): fix: remove unused workspace config
  - [#7865](https://github.com/scalar/scalar/pull/7865): fix: added contentType serialization support for params

- **@scalar/oas-utils@0.6.24**

- **@scalar/sidebar@0.7.17**

- **@scalar/components@0.16.27**

## 1.43.11

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.19.2**
  - [#7848](https://github.com/scalar/scalar/pull/7848): fix: allow multiple security requirements with different scopes
  - [#7852](https://github.com/scalar/scalar/pull/7852): fix: enable form rows by default

- **@scalar/snippetz@0.6.6**
  - [#7859](https://github.com/scalar/scalar/pull/7859): fix the use of httpx.AsyncClient async context manager

- **@scalar/components@0.16.26**
  - [#7846](https://github.com/scalar/scalar/pull/7846): Fix dev dep issue

- **@scalar/workspace-store@0.25.2**

- **@scalar/openapi-parser@0.24.3**

- **@scalar/sidebar@0.7.16**

- **@scalar/oas-utils@0.6.23**

## 1.43.10

### Patch Changes

- [#7820](https://github.com/scalar/scalar/pull/7820): fix: correctly restore the auth from persistance
- [#7814](https://github.com/scalar/scalar/pull/7814): fix: additional properties generate invalid example

#### Updated Dependencies

- **@scalar/workspace-store@0.25.1**
  - [#7828](https://github.com/scalar/scalar/pull/7828): fix: switch to upsert params due to race condition

- **@scalar/api-client@2.19.1**
  - [#7828](https://github.com/scalar/scalar/pull/7828): fix: switch to upsert params due to race condition
  - [#7814](https://github.com/scalar/scalar/pull/7814): fix: additional properties generate invalid example

- **@scalar/oas-utils@0.6.22**
  - [#7814](https://github.com/scalar/scalar/pull/7814): fix: additional properties generate invalid example

- **@scalar/sidebar@0.7.15**

- **@scalar/components@0.16.25**

## 1.43.9

### Patch Changes

- [#7781](https://github.com/scalar/scalar/pull/7781): fix: remove unused dependencies
  - `@floating-ui/vue`
  - `@scalar/json-magic`
  - `@scalar/object-utils`
  - `@scalar/openapi-upgrader`
  - `js-base64`
  - `type-fest`
  - `zod`

- [#7778](https://github.com/scalar/scalar/pull/7778): fix: do not persist auth when the option is off
- [#7802](https://github.com/scalar/scalar/pull/7802): fix: can not search in classic layout
- [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

#### Updated Dependencies

- **@scalar/api-client@2.19.0**
  - [#7821](https://github.com/scalar/scalar/pull/7821): Fix slot name for menu items
  - [#7786](https://github.com/scalar/scalar/pull/7786): chore: refactor mutators in workspace store
  - [#7753](https://github.com/scalar/scalar/pull/7753): feat: default headers and global cookies
  - [#7806](https://github.com/scalar/scalar/pull/7806): fix: replace star with named exports
  - [#7762](https://github.com/scalar/scalar/pull/7762): fix: only enable required parameters by default

- **@scalar/workspace-store@0.25.0**
  - [#7786](https://github.com/scalar/scalar/pull/7786): chore: refactor mutators in workspace store
  - [#7753](https://github.com/scalar/scalar/pull/7753): feat: default headers and global cookies
  - [#7763](https://github.com/scalar/scalar/pull/7763): fix: normalize securitySchemes 'scheme'

- **@scalar/components@0.16.24**
  - [#7802](https://github.com/scalar/scalar/pull/7802): fix: Vue warning because of deprecated icon syntax

- **@scalar/oas-utils@0.6.21**

- **@scalar/sidebar@0.7.14**

- **@scalar/openapi-parser@0.24.2**

## 1.43.8

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.24.10**
  - [#7774](https://github.com/scalar/scalar/pull/7774): Adds exports to V2 client.

- **@scalar/api-client@2.18.4**
  - [#7774](https://github.com/scalar/scalar/pull/7774): Adds exports to V2 client.

- **@scalar/oas-utils@0.6.20**

- **@scalar/sidebar@0.7.13**

- **@scalar/components@0.16.23**

## 1.43.7

### Patch Changes

- [#7751](https://github.com/scalar/scalar/pull/7751): fix: auth persistence

#### Updated Dependencies

- **@scalar/workspace-store@0.24.9**
  - [#7751](https://github.com/scalar/scalar/pull/7751): fix: auth persistence

- **@scalar/helpers@0.2.8**
  - [#7751](https://github.com/scalar/scalar/pull/7751): fix: auth persistence

- **@scalar/api-client@2.18.3**

- **@scalar/oas-utils@0.6.19**

- **@scalar/sidebar@0.7.12**

- **@scalar/components@0.16.22**

- **@scalar/json-magic@0.9.1**

- **@scalar/object-utils@1.2.22**

- **@scalar/types@0.5.8**

- **@scalar/openapi-parser@0.24.1**

- **@scalar/openapi-upgrader@0.1.7**

- **@scalar/snippetz@0.6.5**

## 1.43.6

### Patch Changes

- [#7761](https://github.com/scalar/scalar/pull/7761): fix: update the hooks when the configuration changes

#### Updated Dependencies

- **@scalar/api-client@2.18.2**
  - [#7765](https://github.com/scalar/scalar/pull/7765): fix: remove unneeded export from internal types and values
  - [#7728](https://github.com/scalar/scalar/pull/7728): fix: formBody handling in api client
  - [#7765](https://github.com/scalar/scalar/pull/7765): fix: remove unused files

- **@scalar/workspace-store@0.24.8**
  - [#7728](https://github.com/scalar/scalar/pull/7728): fix: formBody handling in api client

- **@scalar/openapi-parser@0.24.0**
  - [#7171](https://github.com/scalar/scalar/pull/7171): refactor: new validator class

- **@scalar/oas-utils@0.6.18**

- **@scalar/sidebar@0.7.11**

- **@scalar/components@0.16.21**

## 1.43.5

### Patch Changes

- [#7745](https://github.com/scalar/scalar/pull/7745): fix: add nested array support to references
- [#7752](https://github.com/scalar/scalar/pull/7752): Export Auth component
- [#7746](https://github.com/scalar/scalar/pull/7746): fix: allow trailing slashes in path
- [#7742](https://github.com/scalar/scalar/pull/7742): feat: export auth component + proxy fix

#### Updated Dependencies

- **@scalar/workspace-store@0.24.7**
  - [#7745](https://github.com/scalar/scalar/pull/7745): fix: add nested array support to references

- **@scalar/api-client@2.18.1**
  - [#7744](https://github.com/scalar/scalar/pull/7744): fix: pass hideClientButton config into client modal
  - [#7743](https://github.com/scalar/scalar/pull/7743): fix: complex auth
  - [#7740](https://github.com/scalar/scalar/pull/7740): fix: filter out readonly properties from requestBody
  - [#7742](https://github.com/scalar/scalar/pull/7742): feat: export auth component + proxy fix

- **@scalar/oas-utils@0.6.17**

- **@scalar/sidebar@0.7.10**

- **@scalar/components@0.16.20**

## 1.43.4

### Patch Changes

- [#7678](https://github.com/scalar/scalar/pull/7678): chore: add test for tagSorter
- [#7693](https://github.com/scalar/scalar/pull/7693): feat: markdown default line height
- [#7730](https://github.com/scalar/scalar/pull/7730): fix: ensure path params work on the client

#### Updated Dependencies

- **@scalar/api-client@2.18.0**
  - [#7686](https://github.com/scalar/scalar/pull/7686): feat: add array + object functionality to code input
  - [#7585](https://github.com/scalar/scalar/pull/7585): feat: add copy url button on the addressbar
  - [#7713](https://github.com/scalar/scalar/pull/7713): fix: grab deprecated schema.example value
  - [#7723](https://github.com/scalar/scalar/pull/7723): fix: remove use-color-mode hook from modal
  - [#7730](https://github.com/scalar/scalar/pull/7730): fix: ensure path params work on the client

- **@scalar/components@0.16.19**
  - [#7725](https://github.com/scalar/scalar/pull/7725): fix(components): support slot for nested items icon
  - [#7693](https://github.com/scalar/scalar/pull/7693): feat: markdown default line height

- **@scalar/helpers@0.2.7**
  - [#7720](https://github.com/scalar/scalar/pull/7720): feat: escape XML in json2xml

- **@scalar/openapi-upgrader@0.1.7**
  - [#7739](https://github.com/scalar/scalar/pull/7739): fix: upgrade form to multipart/form
  - [#7694](https://github.com/scalar/scalar/pull/7694): feat: migrate x-example and x-examples

- **@scalar/json-magic@0.9.0**
  - [#7701](https://github.com/scalar/scalar/pull/7701): Made bundle external document extensions configurable

- **@scalar/sidebar@0.7.9**
  - [#7678](https://github.com/scalar/scalar/pull/7678): fix: added deprecated sidebar support

- **@scalar/use-hooks@0.3.6**
  - [#7678](https://github.com/scalar/scalar/pull/7678): feat: added object stringification to useClipboard

- **@scalar/oas-utils@0.6.16**

- **@scalar/object-utils@1.2.21**

- **@scalar/types@0.5.7**

- **@scalar/workspace-store@0.24.6**

- **@scalar/openapi-parser@0.23.13**

- **@scalar/snippetz@0.6.4**

## 1.43.3

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.24.5**
  - [#7699](https://github.com/scalar/scalar/pull/7699): feat: added ui for oauth2 credentials location

- **@scalar/api-client@2.17.8**
  - [#7699](https://github.com/scalar/scalar/pull/7699): feat: added ui for oauth2 credentials location
  - [#7715](https://github.com/scalar/scalar/pull/7715): fix: remove scrollbar from buttons

- **@scalar/openapi-parser@0.23.12**
  - [#7719](https://github.com/scalar/scalar/pull/7719): fix: self-referencing causes infinite loop in `dereference`

- **@scalar/oas-utils@0.6.15**

- **@scalar/sidebar@0.7.8**

- **@scalar/components@0.16.18**

## 1.43.2

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.17**
  - [#7680](https://github.com/scalar/scalar/pull/7680): feat(components): simplify nested sidebar items styles

- **@scalar/api-client@2.17.7**
  - [#7675](https://github.com/scalar/scalar/pull/7675): fix: ensure patch is uppercased

- **@scalar/sidebar@0.7.7**

## 1.43.1

### Patch Changes

- [#7673](https://github.com/scalar/scalar/pull/7673): fix: pass in reactive auth config to client

#### Updated Dependencies

- **@scalar/api-client@2.17.6**
  - [#7630](https://github.com/scalar/scalar/pull/7630): feat: add clear button to password field
  - [#7673](https://github.com/scalar/scalar/pull/7673): fix: pass in reactive auth config to client
  - [#7664](https://github.com/scalar/scalar/pull/7664): fix: example resolution in request body

## 1.43.0

### Minor Changes

- [#7661](https://github.com/scalar/scalar/pull/7661): feat: api client v2 integration

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.24.4**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/api-client@2.17.5**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/use-hooks@0.3.5**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/helpers@0.2.6**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/types@0.5.6**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/oas-utils@0.6.14**

- **@scalar/sidebar@0.7.6**

- **@scalar/components@0.16.16**

- **@scalar/json-magic@0.8.10**

- **@scalar/object-utils@1.2.20**

- **@scalar/openapi-parser@0.23.11**

- **@scalar/openapi-upgrader@0.1.6**

- **@scalar/snippetz@0.6.3**

## 1.42.0

### Minor Changes

- [#7605](https://github.com/scalar/scalar/pull/7605): feat: api client v2 integration

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.24.3**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

- **@scalar/api-client@2.17.4**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

- **@scalar/use-hooks@0.3.4**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

- **@scalar/helpers@0.2.5**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

- **@scalar/types@0.5.5**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

- **@scalar/oas-utils@0.6.13**

- **@scalar/sidebar@0.7.5**

- **@scalar/components@0.16.15**

- **@scalar/json-magic@0.8.9**

- **@scalar/object-utils@1.2.19**

- **@scalar/openapi-parser@0.23.10**

- **@scalar/openapi-upgrader@0.1.6**

- **@scalar/snippetz@0.6.2**

## 1.41.1

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.14**
  - [#7654](https://github.com/scalar/scalar/pull/7654): fix(components): explicitly set line height for buttons and sections

- **@scalar/api-client@2.17.3**

- **@scalar/code-highlight@0.2.2**

- **@scalar/helpers@0.2.4**

- **@scalar/icons@0.5.2**

- **@scalar/json-magic@0.8.8**

- **@scalar/oas-utils@0.6.12**

- **@scalar/object-utils@1.2.18**

- **@scalar/openapi-parser@0.23.9**

- **@scalar/openapi-types@0.5.3**

- **@scalar/openapi-upgrader@0.1.6**

- **@scalar/sidebar@0.7.4**

- **@scalar/snippetz@0.6.1**

- **@scalar/themes@0.13.26**

- **@scalar/types@0.5.4**

- **@scalar/use-hooks@0.3.3**

- **@scalar/use-toasts@0.9.1**

- **@scalar/workspace-store@0.24.2**

## 1.41.0

### Minor Changes

- [#7633](https://github.com/scalar/scalar/pull/7633): feat(api-reference): support rendering custom components for paths
- [#7583](https://github.com/scalar/scalar/pull/7583): feat: show empty schema message for object with no properties

### Patch Changes

- [#7597](https://github.com/scalar/scalar/pull/7597): fix: show more button appears even if tags don't have any children

#### Updated Dependencies

- **@scalar/components@0.16.13**
  - [#7584](https://github.com/scalar/scalar/pull/7584): fix: remove internal unused export
    - `CARD_Heading_SYMBOL`
    - `FORM_GROUP_SYMBOL`
    - `formatHotKey#isDefault`
    - `LoadingCompletionOptions`
    - `MaybeElement`
    - `ScalarComboBox#isGroup`

  - [#7584](https://github.com/scalar/scalar/pull/7584): fix: remove unused `@scalar/use-toasts` dependency
  - [#7604](https://github.com/scalar/scalar/pull/7604): fix(components): improve sidebar groups
  - [#7589](https://github.com/scalar/scalar/pull/7589): chore(components): upgrade to Storybook 10

- **@scalar/workspace-store@0.24.2**
  - [#7643](https://github.com/scalar/scalar/pull/7643): chore: update typebox

- **@scalar/api-client@2.17.2**

- **@scalar/sidebar@0.7.3**

- **@scalar/oas-utils@0.6.12**

## 1.40.9

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.17.1**
  - [#7562](https://github.com/scalar/scalar/pull/7562): feat(components): remove headless ui from dropdown component

- **@scalar/components@0.16.12**
  - [#7562](https://github.com/scalar/scalar/pull/7562): feat(components): remove headless ui from dropdown component

- **@scalar/sidebar@0.7.2**
  - [#7562](https://github.com/scalar/scalar/pull/7562): feat(components): remove headless ui from dropdown component

## 1.40.8

### Patch Changes

- [#7577](https://github.com/scalar/scalar/pull/7577): fix(api-reference): add padding to card intro in callbacks
- [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

#### Updated Dependencies

- **@scalar/workspace-store@0.24.1**
  - [#7580](https://github.com/scalar/scalar/pull/7580): feat: added default auth on client v2
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2
  - [#7568](https://github.com/scalar/scalar/pull/7568): fix: object merge replacing arrays

- **@scalar/api-client@2.17.0**
  - [#7580](https://github.com/scalar/scalar/pull/7580): feat: added default auth on client v2
  - [#7578](https://github.com/scalar/scalar/pull/7578): fix: ensure get schema examples are cached via options
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2
  - [#7565](https://github.com/scalar/scalar/pull/7565): feat: support markdown on parameter tooltip

- **@scalar/components@0.16.11**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/helpers@0.2.4**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

- **@scalar/icons@0.5.2**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/json-magic@0.8.8**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/oas-utils@0.6.11**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/object-utils@1.2.18**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/openapi-parser@0.23.9**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/sidebar@0.7.1**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job
  - [#7576](https://github.com/scalar/scalar/pull/7576): fix: remove cjs file from index export

- **@scalar/snippetz@0.6.1**
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

- **@scalar/types@0.5.4**
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

- **@scalar/openapi-upgrader@0.1.6**

## 1.40.7

### Patch Changes

- [#7575](https://github.com/scalar/scalar/pull/7575): feat: add support for object examples + hide body when empty
- [#7550](https://github.com/scalar/scalar/pull/7550): Fix content width in mobile layout

#### Updated Dependencies

- **@scalar/workspace-store@0.24.0**
  - [#7564](https://github.com/scalar/scalar/pull/7564): feat: restore cursor position after path/method update
  - [#7530](https://github.com/scalar/scalar/pull/7530): fix: handle operation level servers when adding a new operation
  - [#7559](https://github.com/scalar/scalar/pull/7559): feat: set the content-type header when switching body content-type
  - [#7549](https://github.com/scalar/scalar/pull/7549): feat: send request animation
  - [#7575](https://github.com/scalar/scalar/pull/7575): feat: add support for object examples + hide body when empty

- **@scalar/api-client@2.16.0**
  - [#7564](https://github.com/scalar/scalar/pull/7564): feat: restore cursor position after path/method update
  - [#7528](https://github.com/scalar/scalar/pull/7528): feat: empty sidebar folders state
  - [#7561](https://github.com/scalar/scalar/pull/7561): feat: add accept header by default on the operation paramters
  - [#7549](https://github.com/scalar/scalar/pull/7549): feat: send request animation
  - [#7573](https://github.com/scalar/scalar/pull/7573): fix: ensure paths always start with a leading slash
  - [#7563](https://github.com/scalar/scalar/pull/7563): fix: propagate client plugins to operation view
  - [#7535](https://github.com/scalar/scalar/pull/7535): fix: display the parameter description on the tooltip
  - [#7572](https://github.com/scalar/scalar/pull/7572): feat: clear request and response state when switching operations or examples

- **@scalar/sidebar@0.7.0**
  - [#7528](https://github.com/scalar/scalar/pull/7528): feat: empty sidebar folders state

- **@scalar/icons@0.5.1**
  - [#7542](https://github.com/scalar/scalar/pull/7542): fix: move `generate-icons` script outside of src folder

No need to include it in published packages

- [#7542](https://github.com/scalar/scalar/pull/7542): fix: use named instead of star exports

- **@scalar/helpers@0.2.3**
  - [#7575](https://github.com/scalar/scalar/pull/7575): feat: add support for object examples + hide body when empty

- **@scalar/components@0.16.10**
  - [#7531](https://github.com/scalar/scalar/pull/7531): feat(components): add discrete sidebar group buttons

- **@scalar/oas-utils@0.6.10**

- **@scalar/json-magic@0.8.7**

- **@scalar/object-utils@1.2.17**

- **@scalar/openapi-parser@0.23.8**

## 1.40.6

### Patch Changes

- Updated dependencies [[`93ffb63`](https://github.com/scalar/scalar/commit/93ffb63e9d97c7a4ea810d9eeb95cc416c368806), [`099237a`](https://github.com/scalar/scalar/commit/099237ad9cba4d29dcc5e742e39c3e42429a5817), [`2658415`](https://github.com/scalar/scalar/commit/2658415511787dd4554f6d6b47342bdf76d2cca8), [`bb52d9a`](https://github.com/scalar/scalar/commit/bb52d9a21e53628270bab93c0f03b5731c9c97c6), [`bb52d9a`](https://github.com/scalar/scalar/commit/bb52d9a21e53628270bab93c0f03b5731c9c97c6), [`2f3a5bf`](https://github.com/scalar/scalar/commit/2f3a5bf26a16bf0733a9eb8bf0f47e2db161414f), [`a06c824`](https://github.com/scalar/scalar/commit/a06c824653af58839d897e9495f7489d6b5d12b9)]:
  - @scalar/code-highlight@0.2.2
  - @scalar/workspace-store@0.23.1
  - @scalar/api-client@2.15.1
  - @scalar/types@0.5.3
  - @scalar/snippetz@0.6.0
  - @scalar/components@0.16.9
  - @scalar/oas-utils@0.6.9
  - @scalar/sidebar@0.6.1
  - @scalar/openapi-parser@0.23.7
  - @scalar/openapi-upgrader@0.1.6
  - @scalar/helpers@0.2.2
  - @scalar/icons@0.5.0
  - @scalar/json-magic@0.8.6
  - @scalar/object-utils@1.2.16
  - @scalar/openapi-types@0.5.3
  - @scalar/themes@0.13.26
  - @scalar/use-hooks@0.3.3
  - @scalar/use-toasts@0.9.1

## 1.40.5

### Patch Changes

- Updated dependencies [[`f7c24e4`](https://github.com/scalar/scalar/commit/f7c24e4995580649dbc3cb87007a683f5dd91f7c), [`4ac6227`](https://github.com/scalar/scalar/commit/4ac62278d4205c34a1a302b756ef3632185876cf), [`10318b6`](https://github.com/scalar/scalar/commit/10318b6a59df49905225bdbd9e19044521cd4581), [`4ac6227`](https://github.com/scalar/scalar/commit/4ac62278d4205c34a1a302b756ef3632185876cf), [`3f797b6`](https://github.com/scalar/scalar/commit/3f797b67489e07c4f3bf34a39b2175ed2d6f1465)]:
  - @scalar/workspace-store@0.23.0
  - @scalar/api-client@2.15.0
  - @scalar/helpers@0.2.2
  - @scalar/themes@0.13.26
  - @scalar/sidebar@0.6.0
  - @scalar/components@0.16.8
  - @scalar/oas-utils@0.6.8
  - @scalar/json-magic@0.8.6
  - @scalar/object-utils@1.2.16
  - @scalar/code-highlight@0.2.1
  - @scalar/openapi-parser@0.23.7

## 1.40.4

### Patch Changes

- [#7513](https://github.com/scalar/scalar/pull/7513) [`2b46ee2`](https://github.com/scalar/scalar/commit/2b46ee2773023ca348e8691e1123970ca58090e5) Thanks [@bgrcs](https://github.com/bgrcs)! - clean-up exports

## 1.40.3

### Patch Changes

- [#7506](https://github.com/scalar/scalar/pull/7506) [`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix: use caret version for `zod`

- Updated dependencies [[`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a), [`21aa62e`](https://github.com/scalar/scalar/commit/21aa62e2ebdd262cb5aa53658c3b659736660722), [`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a)]:
  - @scalar/api-client@2.14.1
  - @scalar/json-magic@0.8.5
  - @scalar/oas-utils@0.6.7
  - @scalar/openapi-parser@0.23.6
  - @scalar/workspace-store@0.22.2
  - @scalar/helpers@0.2.1
  - @scalar/openapi-types@0.5.3
  - @scalar/types@0.5.2
  - @scalar/use-hooks@0.3.3
  - @scalar/components@0.16.7
  - @scalar/sidebar@0.5.2
  - @scalar/object-utils@1.2.15
  - @scalar/openapi-upgrader@0.1.6
  - @scalar/snippetz@0.5.5

## 1.40.2

### Patch Changes

- [#7496](https://github.com/scalar/scalar/pull/7496) [`08d137a`](https://github.com/scalar/scalar/commit/08d137a1d9172bd51a9a401fb0101ddf90d3b1a8) Thanks [@amritk](https://github.com/amritk)! - fix: disable intersection observer when opening tag

- [#7483](https://github.com/scalar/scalar/pull/7483) [`f446bbc`](https://github.com/scalar/scalar/commit/f446bbc0b8aec7fa7314603fd48471f06c1318d5) Thanks [@hanspagel](https://github.com/hanspagel)! - fix: can not use relative URLs in oauth security schemes

- [#7497](https://github.com/scalar/scalar/pull/7497) [`b77fa53`](https://github.com/scalar/scalar/commit/b77fa5356a1ad51766b6dd6b20e10c408924a8ff) Thanks [@geoffgscott](https://github.com/geoffgscott)! - Fix queue change logic

- Updated dependencies [[`8842799`](https://github.com/scalar/scalar/commit/884279984b144082e85b699014e77ed71e9ae6a5), [`9ec8adf`](https://github.com/scalar/scalar/commit/9ec8adfea017333dee5bc3949104232f7dc57f4a), [`cc4de25`](https://github.com/scalar/scalar/commit/cc4de2587b36f0d169b01c1bf312ba91b67e3e0c), [`f446bbc`](https://github.com/scalar/scalar/commit/f446bbc0b8aec7fa7314603fd48471f06c1318d5)]:
  - @scalar/workspace-store@0.22.1
  - @scalar/api-client@2.14.0
  - @scalar/helpers@0.2.0
  - @scalar/use-hooks@0.3.2
  - @scalar/oas-utils@0.6.6
  - @scalar/sidebar@0.5.1
  - @scalar/components@0.16.6
  - @scalar/json-magic@0.8.4
  - @scalar/object-utils@1.2.14
  - @scalar/openapi-parser@0.23.5

## 1.40.1

### Patch Changes

- [#7465](https://github.com/scalar/scalar/pull/7465) [`9342adc`](https://github.com/scalar/scalar/commit/9342adcd76e26a8e5eff75c1a2abee2c207b1487) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix: ensure `@scalar/workspace-store` consumers rely only on public exports

- [#7460](https://github.com/scalar/scalar/pull/7460) [`62b5210`](https://github.com/scalar/scalar/commit/62b521092bafeb8e83e79222e13378c4a19defc8) Thanks [@hwkr](https://github.com/hwkr)! - feat(components): update and polish ScalarLoading

- [#7459](https://github.com/scalar/scalar/pull/7459) [`425d8e1`](https://github.com/scalar/scalar/commit/425d8e1aaac26a6ec9a781431e1076ee4db3d027) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix: `onDocumentSelect` is not firing

- [#7414](https://github.com/scalar/scalar/pull/7414) [`294f9fc`](https://github.com/scalar/scalar/commit/294f9fc6cfd43cdab110deb1c851883509bc2b84) Thanks [@hanspagel](https://github.com/hanspagel)! - feat: show tags without operations

- Updated dependencies [[`5aa0380`](https://github.com/scalar/scalar/commit/5aa0380adfcd173e58659fb5dd57df363d985583), [`61c980c`](https://github.com/scalar/scalar/commit/61c980cebef219685a05f3a4cb1e379984922cd4), [`781f264`](https://github.com/scalar/scalar/commit/781f2648bc758a251435c3a1e2b126a37f20e44f), [`1bc2b45`](https://github.com/scalar/scalar/commit/1bc2b45b6eabd5c5045e77d67f59d202ab04d3fb), [`9342adc`](https://github.com/scalar/scalar/commit/9342adcd76e26a8e5eff75c1a2abee2c207b1487), [`fa361d2`](https://github.com/scalar/scalar/commit/fa361d2799e358d582fbb224a7b93d5b6e832c0e), [`62b5210`](https://github.com/scalar/scalar/commit/62b521092bafeb8e83e79222e13378c4a19defc8), [`e04879c`](https://github.com/scalar/scalar/commit/e04879c65602dfb65393876754f5344751b8953d), [`a164d76`](https://github.com/scalar/scalar/commit/a164d76f21437b3a35210d62a996b6c9d483e5a4), [`dd8e9dc`](https://github.com/scalar/scalar/commit/dd8e9dc118d3ae98180e2a93bd6ba11e982abbf8), [`ea13cd2`](https://github.com/scalar/scalar/commit/ea13cd2a44ff1ba7f19abcfcad1e51c9e7a0b75d), [`bfd814a`](https://github.com/scalar/scalar/commit/bfd814a4219660face190041cc4845182b56ab03), [`ea13cd2`](https://github.com/scalar/scalar/commit/ea13cd2a44ff1ba7f19abcfcad1e51c9e7a0b75d), [`781f264`](https://github.com/scalar/scalar/commit/781f2648bc758a251435c3a1e2b126a37f20e44f), [`1eafcbe`](https://github.com/scalar/scalar/commit/1eafcbeeaad3e611b9c8f365ce2961772b8e9494), [`35af6bf`](https://github.com/scalar/scalar/commit/35af6bfce4bc4ae3d0fc5783ea36e0165e964361), [`86f028d`](https://github.com/scalar/scalar/commit/86f028deb0b456f923edd261f5f4b0fa9b616b7d), [`294f9fc`](https://github.com/scalar/scalar/commit/294f9fc6cfd43cdab110deb1c851883509bc2b84), [`af54a80`](https://github.com/scalar/scalar/commit/af54a80349269a4269a68f6a372f837177a3537c)]:
  - @scalar/components@0.16.5
  - @scalar/sidebar@0.5.0
  - @scalar/workspace-store@0.22.0
  - @scalar/api-client@2.13.0
  - @scalar/code-highlight@0.2.1
  - @scalar/snippetz@0.5.4
  - @scalar/json-magic@0.8.3
  - @scalar/openapi-types@0.5.2
  - @scalar/use-toasts@0.9.1
  - @scalar/helpers@0.1.3
  - @scalar/types@0.5.1
  - @scalar/themes@0.13.25
  - @scalar/oas-utils@0.6.5
  - @scalar/icons@0.5.0
  - @scalar/object-utils@1.2.13
  - @scalar/openapi-parser@0.23.4
  - @scalar/openapi-upgrader@0.1.5
  - @scalar/use-hooks@0.3.1

## 1.40.0

### Minor Changes

- [#7384](https://github.com/scalar/scalar/pull/7384) [`3ebff92`](https://github.com/scalar/scalar/commit/3ebff92f29d8d03d626d4000e8323528e794e755) Thanks [@DemonHa](https://github.com/DemonHa)! - feat: collection and document settings and cookies page

### Patch Changes

- [#7320](https://github.com/scalar/scalar/pull/7320) [`44aeef0`](https://github.com/scalar/scalar/commit/44aeef01073801165e339163462378b7b62ff68d) Thanks [@hanspagel](https://github.com/hanspagel)! - feat: rename showToolbar to showDeveloperTools

- [#7306](https://github.com/scalar/scalar/pull/7306) [`5a108fc`](https://github.com/scalar/scalar/commit/5a108fcbc52ae7957731c23689896ba353b83d3b) Thanks [@hwkr](https://github.com/hwkr)! - feat(components): add ScalarThemeSwatches component

- [#7348](https://github.com/scalar/scalar/pull/7348) [`cded2d6`](https://github.com/scalar/scalar/commit/cded2d6c087418c3c44731d344d0827a87b78b74) Thanks [@hwkr](https://github.com/hwkr)! - feat(components): add ScalarWrappingText component

- Updated dependencies [[`d86f1d6`](https://github.com/scalar/scalar/commit/d86f1d6911ecbca70b011a2a0efb6d6e0eca59bb), [`6e1cb89`](https://github.com/scalar/scalar/commit/6e1cb89f71770601a5059449d68b409ffc87d332), [`1fbd809`](https://github.com/scalar/scalar/commit/1fbd809197bfaef77d7d3cb8cf7b657f397232a7), [`44aeef0`](https://github.com/scalar/scalar/commit/44aeef01073801165e339163462378b7b62ff68d), [`dd5c518`](https://github.com/scalar/scalar/commit/dd5c518a422dddc7948c0253861101cf741b6af0), [`0519a33`](https://github.com/scalar/scalar/commit/0519a33c7d3f3cf65b93b37392c51d3c0586cbab), [`a68b1af`](https://github.com/scalar/scalar/commit/a68b1afc54b2aa95a224fee89c3266bffed57215), [`cbedfab`](https://github.com/scalar/scalar/commit/cbedfab576502069be27ceacbea145a917214e47), [`a68b1af`](https://github.com/scalar/scalar/commit/a68b1afc54b2aa95a224fee89c3266bffed57215), [`1fbd809`](https://github.com/scalar/scalar/commit/1fbd809197bfaef77d7d3cb8cf7b657f397232a7), [`5a108fc`](https://github.com/scalar/scalar/commit/5a108fcbc52ae7957731c23689896ba353b83d3b), [`4cda566`](https://github.com/scalar/scalar/commit/4cda566c2dc2cf306e4e3597e292ae1c2dadd78c), [`1fbd809`](https://github.com/scalar/scalar/commit/1fbd809197bfaef77d7d3cb8cf7b657f397232a7), [`cded2d6`](https://github.com/scalar/scalar/commit/cded2d6c087418c3c44731d344d0827a87b78b74), [`cbedfab`](https://github.com/scalar/scalar/commit/cbedfab576502069be27ceacbea145a917214e47), [`a35f5cf`](https://github.com/scalar/scalar/commit/a35f5cf3bce49b0ffda758e95bd31c77109e3c5b), [`3ebff92`](https://github.com/scalar/scalar/commit/3ebff92f29d8d03d626d4000e8323528e794e755), [`4059e68`](https://github.com/scalar/scalar/commit/4059e68375d31ec0142a8019b385bc3ac82055fc), [`0486728`](https://github.com/scalar/scalar/commit/04867286af9156c4d8ffb688c2d200f1b5a7d752), [`cc9d90b`](https://github.com/scalar/scalar/commit/cc9d90b1a268a6c294adcb32f7ae8559c1dcc77e)]:
  - @scalar/workspace-store@0.21.0
  - @scalar/json-magic@0.8.2
  - @scalar/helpers@0.1.2
  - @scalar/api-client@2.12.0
  - @scalar/sidebar@0.4.0
  - @scalar/types@0.5.0
  - @scalar/oas-utils@0.6.4
  - @scalar/object-utils@1.2.12
  - @scalar/components@0.16.4
  - @scalar/themes@0.13.24
  - @scalar/openapi-parser@0.23.3
  - @scalar/openapi-upgrader@0.1.4
  - @scalar/snippetz@0.5.3
  - @scalar/code-highlight@0.2.0
  - @scalar/icons@0.5.0
  - @scalar/openapi-types@0.5.1
  - @scalar/use-hooks@0.3.0
  - @scalar/use-toasts@0.9.0

## 1.39.3

### Patch Changes

- [#7252](https://github.com/scalar/scalar/pull/7252) [`4bec1ba`](https://github.com/scalar/scalar/commit/4bec1ba332e919c4ee32dcfbfb07bd8ee42c4d74) Thanks [@hwkr](https://github.com/hwkr)! - fix(api-reference): improve wrapping of long strings

- [#7265](https://github.com/scalar/scalar/pull/7265) [`7859105`](https://github.com/scalar/scalar/commit/7859105f857633c8f3c945d67a21f7225844ed12) Thanks [@hwkr](https://github.com/hwkr)! - fix(api-reference): teleport example picker to avoid occlusion

- Updated dependencies [[`c7a4690`](https://github.com/scalar/scalar/commit/c7a4690cec484ee16cee8dcba7ef5cb0fbb98133), [`9c9dbba`](https://github.com/scalar/scalar/commit/9c9dbbaa940667303f0ace59469fd78c2a741937), [`4bec1ba`](https://github.com/scalar/scalar/commit/4bec1ba332e919c4ee32dcfbfb07bd8ee42c4d74), [`7859105`](https://github.com/scalar/scalar/commit/7859105f857633c8f3c945d67a21f7225844ed12), [`7ccd035`](https://github.com/scalar/scalar/commit/7ccd0351de104f78ef9c6e16538753d302c50d47)]:
  - @scalar/workspace-store@0.20.0
  - @scalar/api-client@2.11.0
  - @scalar/helpers@0.1.1
  - @scalar/object-utils@1.2.11
  - @scalar/components@0.16.3
  - @scalar/sidebar@0.3.0
  - @scalar/oas-utils@0.6.3
  - @scalar/json-magic@0.8.1
  - @scalar/openapi-parser@0.23.2

## 1.39.2

### Patch Changes

- [#7241](https://github.com/scalar/scalar/pull/7241) [`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d) Thanks [@hanspagel](https://github.com/hanspagel)! - chore: use "current" not "latest" scalar registry url

- Updated dependencies [[`c1ecd0c`](https://github.com/scalar/scalar/commit/c1ecd0c6096f3fbe2e3d8ad3794ea718bb6bce66), [`fddf294`](https://github.com/scalar/scalar/commit/fddf294b00dd8c9eb5c713c338f2ec6e3f62523d), [`d6154a2`](https://github.com/scalar/scalar/commit/d6154a24d97fc28977def486f99b2eeee52d268c), [`c1ecd0c`](https://github.com/scalar/scalar/commit/c1ecd0c6096f3fbe2e3d8ad3794ea718bb6bce66), [`c1ecd0c`](https://github.com/scalar/scalar/commit/c1ecd0c6096f3fbe2e3d8ad3794ea718bb6bce66), [`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/json-magic@0.8.0
  - @scalar/workspace-store@0.19.0
  - @scalar/api-client@2.10.0
  - @scalar/helpers@0.1.0
  - @scalar/openapi-parser@0.23.1
  - @scalar/oas-utils@0.6.2
  - @scalar/sidebar@0.2.2
  - @scalar/components@0.16.2
  - @scalar/object-utils@1.2.10

## 1.39.1

### Patch Changes

- [#7262](https://github.com/scalar/scalar/pull/7262) [`1d987e9`](https://github.com/scalar/scalar/commit/1d987e9977b145b2657bc5f8d6a67d2add958826) Thanks [@amritk](https://github.com/amritk)! - fix: do not set proxy by default

- [#7253](https://github.com/scalar/scalar/pull/7253) [`eb96d5c`](https://github.com/scalar/scalar/commit/eb96d5c1dfabde0681552ffc6ab77952c47775bb) Thanks [@hwkr](https://github.com/hwkr)! - fix(api-reference): upgrade document for client store

- Updated dependencies [[`bffef40`](https://github.com/scalar/scalar/commit/bffef4092e40d12052f8538267af71bc99b7172f)]:
  - @scalar/workspace-store@0.18.1
  - @scalar/api-client@2.9.1
  - @scalar/oas-utils@0.6.1
  - @scalar/sidebar@0.2.1
  - @scalar/components@0.16.1

## 1.39.0

### Minor Changes

- [#7129](https://github.com/scalar/scalar/pull/7129) [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a) Thanks [@geoffgscott](https://github.com/geoffgscott)! - Simplify ApiReferences state management and migrate to new shared sidebar component. Eliminates the useSidebar and useNav hooks in favour of event bubbling and centralized state management in ApiReference.vue

- [#7094](https://github.com/scalar/scalar/pull/7094) [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461) Thanks [@geoffgscott](https://github.com/geoffgscott)! - Migrate to workspace store as primary source of truth.

- [#7199](https://github.com/scalar/scalar/pull/7199) [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0) Thanks [@marcalexiei](https://github.com/marcalexiei)! - feat: update vue to 3.5.21

### Patch Changes

- [#7212](https://github.com/scalar/scalar/pull/7212) [`3ecf139`](https://github.com/scalar/scalar/commit/3ecf139d1a8e7a4dd49d471fa5f74c572442ae35) Thanks [@geoffgscott](https://github.com/geoffgscott)! - Correct dependency triggers for lazy bus running

- [#7086](https://github.com/scalar/scalar/pull/7086) [`eb022f2`](https://github.com/scalar/scalar/commit/eb022f2c8f93c84a04c0093fefe8a1e05d6ec80d) Thanks [@hanspagel](https://github.com/hanspagel)! - feat: new `content.end` slot for the plugin API

- [#7245](https://github.com/scalar/scalar/pull/7245) [`6f60b8d`](https://github.com/scalar/scalar/commit/6f60b8dd1cf17185ea56b1f3bcbe811acc14010b) Thanks [@hanspagel](https://github.com/hanspagel)! - fix: info.description does not show images

- [#7177](https://github.com/scalar/scalar/pull/7177) [`23a5628`](https://github.com/scalar/scalar/commit/23a5628e73d43739e3786703c0fe539c19697733) Thanks [@hwkr](https://github.com/hwkr)! - fix(api-reference): add better descriptions to search entry headings

- [#7135](https://github.com/scalar/scalar/pull/7135) [`6aa06b0`](https://github.com/scalar/scalar/commit/6aa06b0f843ae3d8e6771e3c02ac11ee0043a4b1) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix: "Test request" button doesn't open the correct API request panel

- [#7180](https://github.com/scalar/scalar/pull/7180) [`a796162`](https://github.com/scalar/scalar/commit/a79616220d5deb0117c2d6d191b465b36ba6ccd0) Thanks [@geoffgscott](https://github.com/geoffgscott)! - Add addtional export entry points for api-referenc. Patch types on build-tooling

- [#7199](https://github.com/scalar/scalar/pull/7199) [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix(api-reference): remove `flatted` dependency

- [#7195](https://github.com/scalar/scalar/pull/7195) [`d9e911a`](https://github.com/scalar/scalar/commit/d9e911aad3a7fe25cc173bfc7865d990f30880c6) Thanks [@DemonHa](https://github.com/DemonHa)! - fix: selected auth schemes problems

- [#7143](https://github.com/scalar/scalar/pull/7143) [`81b0a7a`](https://github.com/scalar/scalar/commit/81b0a7a4245619f03161eae639dc5834b77432b6) Thanks [@amritk](https://github.com/amritk)! - fix: remove ignored parameters

- [#7162](https://github.com/scalar/scalar/pull/7162) [`8a5a6a0`](https://github.com/scalar/scalar/commit/8a5a6a052cc05b0902b05052c80cc429ebc5a730) Thanks [@hwkr](https://github.com/hwkr)! - test(api-reference): add visual regression testing

- [#7184](https://github.com/scalar/scalar/pull/7184) [`33edbf2`](https://github.com/scalar/scalar/commit/33edbf2a2648eb72ae49e36dfd289d4d57dc18e0) Thanks [@geoffgscott](https://github.com/geoffgscott)! - move to event bus for internal events

- Updated dependencies [[`0319b8a`](https://github.com/scalar/scalar/commit/0319b8a8652a50667776b2e9fd27c3e15b34f765), [`eb022f2`](https://github.com/scalar/scalar/commit/eb022f2c8f93c84a04c0093fefe8a1e05d6ec80d), [`729ad06`](https://github.com/scalar/scalar/commit/729ad06027c91abcc39866f39319f053d286b995), [`913607c`](https://github.com/scalar/scalar/commit/913607c7d67236f08f5369408f304440c6c42b22), [`348f8f6`](https://github.com/scalar/scalar/commit/348f8f6292ef41844fda1fdd3089a55d97adbc0e), [`17817ad`](https://github.com/scalar/scalar/commit/17817addbca916c8d625a03335ae58be3a1c4e4b), [`11a6e64`](https://github.com/scalar/scalar/commit/11a6e6405d4f30f001a16d6afda4d2b759c0ed09), [`c22fc4e`](https://github.com/scalar/scalar/commit/c22fc4e5acb49d648014a6100c724a5b33c59cde), [`2239843`](https://github.com/scalar/scalar/commit/2239843150ed16d1ca35b0b1f8e90cd3e35be7ce), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`9661e81`](https://github.com/scalar/scalar/commit/9661e81907d1a9b74ba30f270f2d6c8e49834cd5), [`d34f31e`](https://github.com/scalar/scalar/commit/d34f31ee9e3ff360869c52f383b14431af520201), [`134ff5f`](https://github.com/scalar/scalar/commit/134ff5f32aa6842696bf146c7e0817b1662905eb), [`c162bb6`](https://github.com/scalar/scalar/commit/c162bb64b86e698427c1fce36f6d8a2b789e094a), [`b64265b`](https://github.com/scalar/scalar/commit/b64265b3e8b447a4d1c6dafaca8135ef69545d98), [`6ca835e`](https://github.com/scalar/scalar/commit/6ca835e5afd3e8c603e073e7c83f2cdd961a0f69), [`134ff5f`](https://github.com/scalar/scalar/commit/134ff5f32aa6842696bf146c7e0817b1662905eb), [`6aa06b0`](https://github.com/scalar/scalar/commit/6aa06b0f843ae3d8e6771e3c02ac11ee0043a4b1), [`81b0a7a`](https://github.com/scalar/scalar/commit/81b0a7a4245619f03161eae639dc5834b77432b6), [`7cda4c5`](https://github.com/scalar/scalar/commit/7cda4c5ecf237e17193391e223f9503c9f37f574), [`8a5a6a0`](https://github.com/scalar/scalar/commit/8a5a6a052cc05b0902b05052c80cc429ebc5a730), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`704fa30`](https://github.com/scalar/scalar/commit/704fa302b2cdbb17b19ca2d742537ca163d58c1c), [`c84b7c5`](https://github.com/scalar/scalar/commit/c84b7c5e81be83dacbdfcbf9cb1e558dfdc3faa1), [`573c5a6`](https://github.com/scalar/scalar/commit/573c5a6c5d71ecfda262532aa32dad382f9f71e4), [`0319b8a`](https://github.com/scalar/scalar/commit/0319b8a8652a50667776b2e9fd27c3e15b34f765), [`da7ab2f`](https://github.com/scalar/scalar/commit/da7ab2fb2e422b9cec2de5faba58ea83dd774808), [`a26ced6`](https://github.com/scalar/scalar/commit/a26ced6f2897074f0c102d5ccbff55c6fd520e12), [`134ff5f`](https://github.com/scalar/scalar/commit/134ff5f32aa6842696bf146c7e0817b1662905eb), [`33edbf2`](https://github.com/scalar/scalar/commit/33edbf2a2648eb72ae49e36dfd289d4d57dc18e0), [`6a090a2`](https://github.com/scalar/scalar/commit/6a090a2e07ef961c56041c85ee9786180437593a), [`4fe1643`](https://github.com/scalar/scalar/commit/4fe1643be51f76a8ebdfd75f5675337b8d43418e), [`0865e66`](https://github.com/scalar/scalar/commit/0865e662092f8521bf69b69d82486ec0cc6030dd), [`5db92db`](https://github.com/scalar/scalar/commit/5db92db78e5b11bb052307bc10c1be4eb7a3f164), [`592533f`](https://github.com/scalar/scalar/commit/592533faf60b6a5ba27909a4ca0847ca9f04a96d), [`75ad74c`](https://github.com/scalar/scalar/commit/75ad74c0eee10103b966ce4707e4823d819456a8), [`7c1e09e`](https://github.com/scalar/scalar/commit/7c1e09e86ce128adeefd209284a2ba49917adf2c), [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461), [`a821986`](https://github.com/scalar/scalar/commit/a821986332141e69d26885b2d2b32eb0c49f416c), [`c72a2c5`](https://github.com/scalar/scalar/commit/c72a2c59eb80e1f5e216c687229ff90bea88f554), [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0), [`43bc5e8`](https://github.com/scalar/scalar/commit/43bc5e8b90dc0edf7176d0ddfc64bf3212494458), [`e23229d`](https://github.com/scalar/scalar/commit/e23229dfbd9613b5047b28b57901f2fc5a6e33e6), [`f612140`](https://github.com/scalar/scalar/commit/f612140491d4e5088757ea5a3fef65ccd2785f08), [`d386ae2`](https://github.com/scalar/scalar/commit/d386ae2a7c9288c8e5c4750ab57920ab955cae06)]:
  - @scalar/api-client@2.9.0
  - @scalar/types@0.4.0
  - @scalar/workspace-store@0.18.0
  - @scalar/components@0.16.0
  - @scalar/sidebar@0.2.0
  - @scalar/openapi-upgrader@0.1.4
  - @scalar/openapi-parser@0.23.0
  - @scalar/openapi-types@0.5.1
  - @scalar/helpers@0.0.13
  - @scalar/oas-utils@0.6.0
  - @scalar/json-magic@0.7.0
  - @scalar/snippetz@0.5.2
  - @scalar/use-hooks@0.3.0
  - @scalar/use-toasts@0.9.0
  - @scalar/icons@0.5.0
  - @scalar/themes@0.13.23
  - @scalar/code-highlight@0.2.0
  - @scalar/object-utils@1.2.9

## 1.38.1

### Patch Changes

- ef98f35: fix: make onServerChange callback work with new store events
- f8efecd: feat: use new schema example generation in the response
- 9c65f51: fix: only freeze document when required
- Updated dependencies [f8efecd]
- Updated dependencies [3f6d0b9]
- Updated dependencies [577150c]
- Updated dependencies [f3e17d8]
- Updated dependencies [2089748]
- Updated dependencies [f3e17d8]
- Updated dependencies [8e4c8c0]
- Updated dependencies [f8efecd]
- Updated dependencies [8a7fb2a]
- Updated dependencies [1335923]
- Updated dependencies [07397c8]
- Updated dependencies [f69e7cc]
  - @scalar/components@0.15.1
  - @scalar/helpers@0.0.12
  - @scalar/api-client@2.8.1
  - @scalar/json-magic@0.6.1
  - @scalar/types@0.3.2
  - @scalar/oas-utils@0.5.2
  - @scalar/workspace-store@0.17.1
  - @scalar/openapi-types@0.5.0
  - @scalar/object-utils@1.2.8
  - @scalar/openapi-parser@0.22.3
  - @scalar/openapi-upgrader@0.1.3
  - @scalar/snippetz@0.5.1
  - @scalar/themes@0.13.22
  - @scalar/code-highlight@0.2.0

## 1.38.0

### Minor Changes

- 1e01464: Adds a new ApiReferenceConfigWithSource type and make the base ApiReferenceConfig type agnostic of any document sources.

### Patch Changes

- debdcf6: Correctly handle additionalProperties when set to false
- a747da6: feat(components): overhaul and polish ScalarButton ✨
- 90d54b6: fix(components): use border to table instead of box shadow
- Updated dependencies [15c4240]
- Updated dependencies [debdcf6]
- Updated dependencies [13dcd89]
- Updated dependencies [63ff417]
- Updated dependencies [5d99cad]
- Updated dependencies [e0cdd9a]
- Updated dependencies [a747da6]
- Updated dependencies [1e01464]
- Updated dependencies [c69cb71]
- Updated dependencies [90d54b6]
- Updated dependencies [b998d57]
  - @scalar/openapi-types@0.4.1
  - @scalar/api-client@2.8.0
  - @scalar/oas-utils@0.5.1
  - @scalar/themes@0.13.21
  - @scalar/workspace-store@0.17.0
  - @scalar/components@0.15.0
  - @scalar/snippetz@0.5.0
  - @scalar/types@0.3.1
  - @scalar/openapi-parser@0.22.2
  - @scalar/openapi-upgrader@0.1.2
  - @scalar/code-highlight@0.2.0

## 1.37.0

### Minor Changes

- 008a0f3: feat: migrate to Zod 4

### Patch Changes

- f833196: fix: performance issues on references
- Updated dependencies [008a0f3]
- Updated dependencies [f833196]
- Updated dependencies [a9f8d56]
  - @scalar/openapi-types@0.4.0
  - @scalar/api-client@2.7.0
  - @scalar/oas-utils@0.5.0
  - @scalar/types@0.3.0
  - @scalar/components@0.14.40
  - @scalar/openapi-parser@0.22.1
  - @scalar/openapi-upgrader@0.1.1
  - @scalar/snippetz@0.4.11
  - @scalar/themes@0.13.20
  - @scalar/workspace-store@0.16.2
  - @scalar/code-highlight@0.2.0

## 1.36.3

### Patch Changes

- 894343a: feat: show operationId
- 9b7f5e4: chore: wording configuration toolbar
- 8ad6af0: feat: integrate new code sample block
- 395e822: chore: rename configuration tools to developer tools
- 2b98503: fix: configuration handling and server list reset on document replacement
- c6736fd: chore: hard code openapi types
- 5e268a4: fix: typo and whitespace in toolbar
- e8915c6: feat: support relative URLs
- a46a700: Export API reference content and simplify child components of layout
- Updated dependencies [8ad6af0]
- Updated dependencies [2b98503]
- Updated dependencies [c6736fd]
- Updated dependencies [4951456]
- Updated dependencies [a46a700]
  - @scalar/api-client@2.6.2
  - @scalar/workspace-store@0.16.1
  - @scalar/openapi-parser@0.22.0
  - @scalar/json-magic@0.6.0
  - @scalar/oas-utils@0.4.34
  - @scalar/components@0.14.39

## 1.36.2

### Patch Changes

- 0b3c6fa: feat(api-reference): localhost development toolbar
- Updated dependencies [0b3c6fa]
- Updated dependencies [bbceb27]
- Updated dependencies [eadd229]
  - @scalar/components@0.14.38
  - @scalar/themes@0.13.19
  - @scalar/api-client@2.6.1
  - @scalar/code-highlight@0.2.0
  - @scalar/oas-utils@0.4.33

## 1.36.1

### Patch Changes

- 77337d3: fix: propogate property sorting into schema
- Updated dependencies [6462733]
- Updated dependencies [b858566]
- Updated dependencies [170b890]
- Updated dependencies [db5b649]
  - @scalar/json-magic@0.5.2
  - @scalar/workspace-store@0.16.0
  - @scalar/api-client@2.6.0
  - @scalar/components@0.14.37
  - @scalar/oas-utils@0.4.32
  - @scalar/openapi-parser@0.21.2

## 1.36.0

### Minor Changes

- 003bb98: Fix server selection for examples/snippets in Operation: prefer operation-level servers, then path-level servers, then provided server prop.

### Patch Changes

- 2362df9: fix: add property name sorting to the request body before splitting additional properties
- f0f28a9: feat: migrate sidebar to consume from the new store
- dd98fdc: fix: remove asterisk from additionalProperties
- Updated dependencies [7be091c]
- Updated dependencies [e1cdd00]
- Updated dependencies [f0f28a9]
- Updated dependencies [41d8600]
- Updated dependencies [db966b4]
  - @scalar/workspace-store@0.15.8
  - @scalar/openapi-parser@0.21.1
  - @scalar/json-magic@0.5.1
  - @scalar/api-client@2.5.35
  - @scalar/oas-utils@0.4.31
  - @scalar/components@0.14.36

## 1.35.7

### Patch Changes

- 6e92423: feat: do not show example picker for one example
- 005fba9: feat: documentDownloadType: 'direct'
- 724052c: fix: darkMode setting does not do anything for `false`
- a1f865c: refactor: use @scalar/openapi-upgrader
- 6ee88cd: feat: show webhook id in payload example
- b5321f1: feat: copy webhook as cURL
- dcf50ef: refactor: move escapeJsonPointer to @scalar/json-magic
- Updated dependencies [6221e4a]
- Updated dependencies [005fba9]
- Updated dependencies [fe46413]
- Updated dependencies [0aa6d26]
- Updated dependencies [a1f865c]
- Updated dependencies [a1f865c]
- Updated dependencies [2d612e4]
- Updated dependencies [dcf50ef]
- Updated dependencies [02085ef]
  - @scalar/openapi-upgrader@0.1.0
  - @scalar/types@0.2.16
  - @scalar/json-magic@0.5.0
  - @scalar/code-highlight@0.2.0
  - @scalar/workspace-store@0.15.7
  - @scalar/openapi-parser@0.21.0
  - @scalar/api-client@2.5.34
  - @scalar/oas-utils@0.4.30
  - @scalar/snippetz@0.4.10
  - @scalar/themes@0.13.18
  - @scalar/components@0.14.35

## 1.35.6

### Patch Changes

- b6a59bd: fix(api-reference): webhook request example display
- 8f2a2f2: Bump some dependencies to latest
- Updated dependencies [498f771]
- Updated dependencies [bff46e5]
- Updated dependencies [8f2a2f2]
  - @scalar/components@0.14.34
  - @scalar/helpers@0.0.11
  - @scalar/api-client@2.5.33
  - @scalar/use-hooks@0.2.5
  - @scalar/themes@0.13.17
  - @scalar/json-magic@0.4.3
  - @scalar/oas-utils@0.4.29
  - @scalar/object-utils@1.2.7
  - @scalar/workspace-store@0.15.6
  - @scalar/code-highlight@0.1.9
  - @scalar/openapi-parser@0.20.6

## 1.35.5

### Patch Changes

- 4e7e8a9: fix: safely check for readonly/writeonly properties
- Updated dependencies [3bd1209]
- Updated dependencies [39bbc0e]
- Updated dependencies [1943b99]
  - @scalar/json-magic@0.4.2
  - @scalar/openapi-parser@0.20.5
  - @scalar/oas-utils@0.4.28
  - @scalar/workspace-store@0.15.5
  - @scalar/api-client@2.5.32
  - @scalar/components@0.14.33

## 1.35.4

### Patch Changes

- Updated dependencies [019a22a]
- Updated dependencies [f8fc81c]
  - @scalar/workspace-store@0.15.4
  - @scalar/api-client@2.5.31
  - @scalar/oas-utils@0.4.27
  - @scalar/components@0.14.32

## 1.35.3

### Patch Changes

- 821717b: refactor: schema rendering
- 821717b: fix: deep resolve response examples
- 425a954: fix(api-reference): render proper slots
- Updated dependencies [821717b]
- Updated dependencies [c173063]
- Updated dependencies [c173063]
- Updated dependencies [2249fe3]
  - @scalar/workspace-store@0.15.3
  - @scalar/oas-utils@0.4.26
  - @scalar/helpers@0.0.10
  - @scalar/api-client@2.5.30
  - @scalar/components@0.14.31
  - @scalar/json-magic@0.4.1
  - @scalar/object-utils@1.2.6
  - @scalar/openapi-parser@0.20.4

## 1.35.2

### Patch Changes

- Updated dependencies [b8c4b61]
- Updated dependencies [5eedb97]
  - @scalar/openapi-parser@0.20.3
  - @scalar/api-client@2.5.29
  - @scalar/oas-utils@0.4.25
  - @scalar/workspace-store@0.15.2
  - @scalar/components@0.14.30

## 1.35.1

### Patch Changes

- Updated dependencies [c470c60]
- Updated dependencies [abe3842]
- Updated dependencies [5a7d388]
  - @scalar/api-client@2.5.28
  - @scalar/components@0.14.29
  - @scalar/types@0.2.15
  - @scalar/oas-utils@0.4.24
  - @scalar/openapi-parser@0.20.2
  - @scalar/snippetz@0.4.9
  - @scalar/themes@0.13.16
  - @scalar/workspace-store@0.15.1
  - @scalar/code-highlight@0.1.9

## 1.35.0

### Minor Changes

- 697f1d0: feat(api-reference): info block
- 5ad329e: feat: openapi auth selector block

### Patch Changes

- 714b197: feat: support base64 unicode characters
- 792c937: Configurable option for sidebar to show method path instead of method summary.
- f918582: feat(api-reference, components): update scalar floating components contraints
- 549eb02: feat(api-reference): export workspace store hooks
- 3473e08: fix: performance issues on script load
- a6ae22a: feat: change the way we declare schemas
- 94e4762: fix: padding on intro block
- d5c1d0c: feat(api-reference): custom display for webhook request examples
- 2077f01: fix: open first tag when not defined in document
- 0e747c7: fix: initial scroll to id lands in random positions
- Updated dependencies [ba27329]
- Updated dependencies [714b197]
- Updated dependencies [40e79b9]
- Updated dependencies [06a46f0]
- Updated dependencies [98c55d0]
- Updated dependencies [792c937]
- Updated dependencies [f918582]
- Updated dependencies [cededd8]
- Updated dependencies [3473e08]
- Updated dependencies [a6ae22a]
- Updated dependencies [422cb2b]
- Updated dependencies [63283aa]
- Updated dependencies [8680da6]
- Updated dependencies [ee605d8]
- Updated dependencies [2b22eab]
- Updated dependencies [0e747c7]
- Updated dependencies [976366f]
- Updated dependencies [99894bc]
- Updated dependencies [5ad329e]
  - @scalar/workspace-store@0.15.0
  - @scalar/api-client@2.5.27
  - @scalar/oas-utils@0.4.23
  - @scalar/snippetz@0.4.8
  - @scalar/json-magic@0.4.0
  - @scalar/helpers@0.0.9
  - @scalar/types@0.2.14
  - @scalar/components@0.14.28
  - @scalar/themes@0.13.15
  - @scalar/openapi-parser@0.20.2
  - @scalar/object-utils@1.2.5
  - @scalar/code-highlight@0.1.9

## 1.34.6

### Patch Changes

- 50032be: feat: added config options for sorting schema properties
- 88385b1: chore: added circular ref to sources for testing
- Updated dependencies [443c507]
- Updated dependencies [88385b1]
- Updated dependencies [50032be]
  - @scalar/workspace-store@0.14.2
  - @scalar/json-magic@0.3.1
  - @scalar/types@0.2.13
  - @scalar/oas-utils@0.4.22
  - @scalar/openapi-parser@0.20.1
  - @scalar/api-client@2.5.26
  - @scalar/snippetz@0.4.7
  - @scalar/themes@0.13.14
  - @scalar/components@0.14.27
  - @scalar/code-highlight@0.1.9

## 1.34.5

### Patch Changes

- 86d29c1: feat(snippetz): improve indentation handling in objectToString
- Updated dependencies [86d29c1]
- Updated dependencies [e2272a1]
- Updated dependencies [b6f4b60]
- Updated dependencies [b8776fc]
  - @scalar/snippetz@0.4.6
  - @scalar/oas-utils@0.4.21
  - @scalar/workspace-store@0.14.1
  - @scalar/api-client@2.5.25
  - @scalar/components@0.14.26

## 1.34.4

### Patch Changes

- bbef120: fix: remove extra coerces and cleanUp plugin from bundler
- 24883ab: feat(api-reference): map reference configuration to the new store configuration
- a1429ca: chore: move to new extensions system for better type safety
- e499aee: fix: typo in model opening
- 845e850: fix: deep resolve response examples
- 66b18fc: feat: update the references to handle $refs from the magic proxy
- 6eb7c4f: fix: search does not match when the query has a single character word
- 4e06829: fix: horizontal scrollbars in a VS Code webview
- 5f022b5: feat: use registry.scalar.com URLs as example
- 2b89e6f: feat: x-badges
- 6a88108: feat: add option to expandAllResponses and expandAllModelSections
- c838a3f: chore: added measurements to workspace store
- 75d84ed: fix: does not load document when the url/content stays the same
- 929df42: fix: sidebar links are prefixed with the path
- 0804cfc: eat(components): Add ScalarMarkdown summary component
- Updated dependencies [bbef120]
- Updated dependencies [b93e1fe]
- Updated dependencies [a1429ca]
- Updated dependencies [d4adeba]
- Updated dependencies [5208f06]
- Updated dependencies [172e397]
- Updated dependencies [4d509fb]
- Updated dependencies [66b18fc]
- Updated dependencies [5f022b5]
- Updated dependencies [0fcd446]
- Updated dependencies [d8b8a5b]
- Updated dependencies [6c24be9]
- Updated dependencies [6a88108]
- Updated dependencies [c838a3f]
- Updated dependencies [c418e92]
- Updated dependencies [9be6eec]
- Updated dependencies [c4bf497]
- Updated dependencies [638120c]
- Updated dependencies [d8adbed]
- Updated dependencies [0804cfc]
- Updated dependencies [0c80ef0]
  - @scalar/workspace-store@0.14.0
  - @scalar/oas-utils@0.4.20
  - @scalar/json-magic@0.3.0
  - @scalar/openapi-parser@0.20.0
  - @scalar/api-client@2.5.24
  - @scalar/components@0.14.25
  - @scalar/helpers@0.0.8
  - @scalar/themes@0.13.13
  - @scalar/types@0.2.12
  - @scalar/code-highlight@0.1.9
  - @scalar/icons@0.4.7
  - @scalar/object-utils@1.2.4
  - @scalar/openapi-types@0.3.7
  - @scalar/snippetz@0.4.5
  - @scalar/use-hooks@0.2.4
  - @scalar/use-toasts@0.8.0

## 1.34.3

### Patch Changes

- 97f199a: fix(api-reference): path parameters not showing in request example code
- 0d502cb: chore(workspace-store): clean up client store
- 3de82ac: fix: uses document url even if it's relative
- 58b9321: feat: adds scalar code block copy component
- 2c74892: fix: x-scalar-ignore models schema displayed
- Updated dependencies [b235392]
- Updated dependencies [0d502cb]
- Updated dependencies [e203e90]
- Updated dependencies [3de82ac]
- Updated dependencies [58b9321]
- Updated dependencies [68e4631]
- Updated dependencies [b1ceaab]
- Updated dependencies [fbafeab]
- Updated dependencies [0afc40c]
- Updated dependencies [128af48]
- Updated dependencies [376739d]
  - @scalar/api-client@2.5.23
  - @scalar/workspace-store@0.13.0
  - @scalar/openapi-parser@0.19.1
  - @scalar/oas-utils@0.4.19
  - @scalar/components@0.14.24
  - @scalar/icons@0.4.7
  - @scalar/code-highlight@0.1.9
  - @scalar/helpers@0.0.7
  - @scalar/object-utils@1.2.3
  - @scalar/openapi-types@0.3.7
  - @scalar/snippetz@0.4.4
  - @scalar/themes@0.13.12
  - @scalar/types@0.2.11
  - @scalar/use-hooks@0.2.4
  - @scalar/use-toasts@0.8.0

## 1.34.2

### Patch Changes

- 83625c6: fix: cyclic error in client store watcher

## 1.34.1

### Patch Changes

- 4d05839: fix: empty test request modal
- Updated dependencies [46bfd2f]
  - @scalar/oas-utils@0.4.18
  - @scalar/api-client@2.5.22
  - @scalar/components@0.14.23

## 1.34.0

### Minor Changes

- 2888e18: feat(openapi-parser): partial bundle to a depth

### Patch Changes

- f838a47: feat: link to parameters
- 94b5d0a: fix: show description when merging allOf properties
- 0f4a784: fix(api-references): constrain specificity for top level schema properties
- 5301a80: feat: make content reactive and update workspace store
- 8113963: refactor: use new data structure for the search
- fb0c254: fix: lazy loading for maximum loading performance
- Updated dependencies [952bde2]
- Updated dependencies [46ebe6e]
- Updated dependencies [5301a80]
- Updated dependencies [c02c1c8]
- Updated dependencies [ae8d1b9]
- Updated dependencies [b551707]
- Updated dependencies [8199955]
- Updated dependencies [dd00357]
- Updated dependencies [2888e18]
  - @scalar/workspace-store@0.12.0
  - @scalar/openapi-parser@0.19.0
  - @scalar/oas-utils@0.4.17
  - @scalar/api-client@2.5.21
  - @scalar/components@0.14.22

## 1.33.0

### Minor Changes

- 2e2f50a: refactor: new main content rendering

### Patch Changes

- 14a737c: feat: add a max height to the operation list
- 628d44c: fix: ensure intersection observer is enabled when no hash.value
- 092626d: fix: the order of the client libraries
- 9c157f1: fix: misalignments in sidebar element icon and title
- ce9b7ff: fix: increases download link stackking to preserve clickability
- f65f1fc: feat: updates content type select style and position
- 4ea9dab: feat: Make the min & max descriptions more descriptive for strings
- 8d24b91: fix: updates schema enum property style handling
- 7031d9c: fix(api-reference): reference theme and style fixes
- 1913f97: feat: merge schema root properties into composition schemas
- 0f41af6: fix: show anyOf schema when only one item with no type
- 956a2d1: feat: updates heading anchor style to use latest icons
- 7ee81f4: fix: can not render operation without responses
- 94d6d0c: fix: remove old ssr state and update nuxt for workspace store
- d29c455: fix: select shell/curl as default client lib
- 319fb56: fix(api-reference): center show schema checkmark
- 24c9d4c: feat: convert links list to icons only if it needs to scroll
- c0d6793: feat: ensure we use the path routing base path for relative document url resolution
- 6953c9f: fix: updates example response schema checkbox style
- 72924f6: fix: linking to models from search
- 6f12d2e: fix: hiddenClients config option
- 8795629: fix: classic layout intersection observer
- 515162c: fix: adds replaceDocument to createMockStore
- f3d0216: feat: lazy loading v1.5
- 7555e44: feat(api-reference): add combobox to client libraries card
- af22451: feat: increases caret icon usage and style concistency amongst reference and client
- a5534e6: fix: show path parameters on operation
- 6b6c72c: fix: hiddenClients: true and move clients to workspace store
- Updated dependencies [ccf875a]
- Updated dependencies [fbef7e1]
- Updated dependencies [f913898]
- Updated dependencies [9924c47]
- Updated dependencies [cf5d6a2]
- Updated dependencies [d4cb86b]
- Updated dependencies [94d6d0c]
- Updated dependencies [c345d2c]
- Updated dependencies [8c731b9]
- Updated dependencies [952f471]
- Updated dependencies [a0c92d9]
- Updated dependencies [1af32c0]
- Updated dependencies [8c731b9]
- Updated dependencies [c0d6793]
- Updated dependencies [77e700b]
- Updated dependencies [b957a2c]
- Updated dependencies [3c1e3e3]
- Updated dependencies [f3d0216]
- Updated dependencies [af22451]
- Updated dependencies [a5534e6]
- Updated dependencies [6b6c72c]
  - @scalar/openapi-types@0.3.7
  - @scalar/api-client@2.5.20
  - @scalar/types@0.2.11
  - @scalar/components@0.14.21
  - @scalar/workspace-store@0.11.0
  - @scalar/code-highlight@0.1.9
  - @scalar/oas-utils@0.4.16
  - @scalar/openapi-parser@0.18.3
  - @scalar/themes@0.13.12
  - @scalar/helpers@0.0.7
  - @scalar/snippetz@0.4.4
  - @scalar/object-utils@1.2.3

## 1.32.10

### Patch Changes

- 3eb8171: fix: value in request example code
- 60c7bef: fix: updates auth description overflowing line clamp
- 716a83a: refactor: new request example block
- 9b4417b: fix: removes unsused prop in layout for request example
- 2ace00b: fix: prevents introduction card dropdown stacking issue
- fb62e1b: feat: render External Documentation Objects
- cac47ea: fix: updates request auth border radius
- 2ace00b: fix: increases server variables label input font size
- Updated dependencies [60c7bef]
- Updated dependencies [e895f86]
- Updated dependencies [fb62e1b]
- Updated dependencies [cac47ea]
- Updated dependencies [fb62e1b]
- Updated dependencies [1c2b9f3]
- Updated dependencies [cac47ea]
  - @scalar/api-client@2.5.19
  - @scalar/components@0.14.20
  - @scalar/types@0.2.10
  - @scalar/themes@0.13.11
  - @scalar/openapi-parser@0.18.2
  - @scalar/oas-utils@0.4.15
  - @scalar/snippetz@0.4.3
  - @scalar/workspace-store@0.10.2
  - @scalar/code-highlight@0.1.8

## 1.32.9

### Patch Changes

- 8c6f6fe: fix: rollback workspace store

## 1.32.8

### Patch Changes

- a04cc15: feat(components): create scalar card component
- b5bcce7: feat: implement new request example openapi block in references
- 97721b5: fix: prevents navigation on enter in search modal if no result
- 9978a16: fix: example response has an additional value key
- 8a67f4f: fix(api-reference): classic layout improvements
- Updated dependencies [a04cc15]
- Updated dependencies [591562f]
- Updated dependencies [85ee2ce]
- Updated dependencies [fbb7daa]
- Updated dependencies [3f2ea8a]
- Updated dependencies [fbaaa12]
- Updated dependencies [828c894]
- Updated dependencies [85ee2ce]
- Updated dependencies [97721b5]
- Updated dependencies [b5bcce7]
- Updated dependencies [85ee2ce]
- Updated dependencies [8a67f4f]
  - @scalar/components@0.14.19
  - @scalar/openapi-types@0.3.6
  - @scalar/api-client@2.5.18
  - @scalar/types@0.2.9
  - @scalar/snippetz@0.4.2
  - @scalar/workspace-store@0.10.1
  - @scalar/code-highlight@0.1.8
  - @scalar/themes@0.13.10
  - @scalar/oas-utils@0.4.14
  - @scalar/openapi-parser@0.18.1

## 1.32.7

### Patch Changes

- a85480e: feat: lay the groundwork for the block implementation PR
- 1a6c0a4: feat: increases property font sizes + updates description color
- 9be7ca9: fix: show description for expandable enum values
- c2ff19e: fix: updates enum values style
- 7325520: feat: render additionalProperties and patternProperties
- 134c455: fix: updates example request selected type presence check for discriminator
- Updated dependencies [a85480e]
- Updated dependencies [934dff9]
- Updated dependencies [8b9c48e]
- Updated dependencies [6ab3a21]
- Updated dependencies [71958fd]
  - @scalar/workspace-store@0.10.0
  - @scalar/components@0.14.18
  - @scalar/code-highlight@0.1.7
  - @scalar/oas-utils@0.4.13
  - @scalar/api-client@2.5.17

## 1.32.6

### Patch Changes

- 6a7509a: fix: updates last download link style
- 80acf84: feat: add code sample block wrapper with global state
- Updated dependencies [a0cadac]
- Updated dependencies [c10e191]
- Updated dependencies [661c7e9]
- Updated dependencies [c826b3e]
- Updated dependencies [cd1c367]
- Updated dependencies [903f975]
- Updated dependencies [244edda]
- Updated dependencies [80acf84]
- Updated dependencies [4d89219]
- Updated dependencies [244edda]
- Updated dependencies [244edda]
- Updated dependencies [1db9130]
- Updated dependencies [9e81b17]
  - @scalar/workspace-store@0.9.0
  - @scalar/api-client@2.5.16
  - @scalar/types@0.2.8
  - @scalar/themes@0.13.9
  - @scalar/oas-utils@0.4.12
  - @scalar/components@0.14.17
  - @scalar/code-highlight@0.1.6
  - @scalar/openapi-parser@0.18.1
  - @scalar/snippetz@0.4.1

## 1.32.5

### Patch Changes

- 5de7e25: fix: classic layout does not show request body

## 1.32.4

### Patch Changes

- b420f18: fix: exclusiveMinimum and exclusiveMaximum are treated as boolean values
- e8f1856: fix: maintain backwards compatibility on sorting operations by httpVerb
- cacadd5: fix: consts are rendered as “Schema” in the composition dropdown
- ad2e3e6: feat: new onBeforeRequest hook to modify the request
- cacadd5: fix: const value 0, false, null aren’t rendered at all
- 495588a: refactor: schema type rendering
- 67d8b9a: fix: updates defined value check in search modal enter action
- 93b1140: fix: always shows all properties, expand button does nothing
- 4295067: feat: use xml.name as a fallback for the schema title
- 8457fde: fix: deprecated operations aren’t striked in the sidebar anymore
- 2dc9f8d: style: improve search result rendering
- cacadd5: fix: doesn’t show example if it’s `null`
- 0474f02: refactor: create parameters from plain Operation Object
- 7ea11c1: feat: render x-enum-varnames
- bd3b6d4: fix: shows composition description three times
- 3fdc2f2: feat(api-reference): unify inconsistent font styles across scalar client and ref, and improve consistency"
- Updated dependencies [d56f354]
- Updated dependencies [b6ac5b9]
- Updated dependencies [a696604]
- Updated dependencies [b2862d9]
- Updated dependencies [dbc09b9]
- Updated dependencies [ad2e3e6]
- Updated dependencies [58287f8]
- Updated dependencies [20939a8]
- Updated dependencies [909cf33]
- Updated dependencies [b2862d9]
- Updated dependencies [74fdc0e]
- Updated dependencies [ca77d70]
- Updated dependencies [a696604]
- Updated dependencies [d93f60c]
- Updated dependencies [3fdc2f2]
- Updated dependencies [972602f]
- Updated dependencies [85a81eb]
- Updated dependencies [f8ef4ab]
  - @scalar/workspace-store@0.8.0
  - @scalar/api-client@2.5.15
  - @scalar/types@0.2.7
  - @scalar/oas-utils@0.4.11
  - @scalar/components@0.14.16
  - @scalar/snippetz@0.4.0
  - @scalar/themes@0.13.8
  - @scalar/openapi-parser@0.18.1
  - @scalar/code-highlight@0.1.5

## 1.32.3

### Patch Changes

- 08e1e84: refactor: decouple search from useConfig

## 1.32.2

### Patch Changes

- 4e0caa1: fix: withDefaults is used with destructured props
- 4d29320: feat: improve search accuracy
- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [2d7f995]
  - @scalar/code-highlight@0.1.5
  - @scalar/openapi-parser@0.18.1
  - @scalar/openapi-types@0.3.5
  - @scalar/api-client@2.5.14
  - @scalar/oas-utils@0.4.10
  - @scalar/use-hooks@0.2.4
  - @scalar/snippetz@0.3.2
  - @scalar/helpers@0.0.6
  - @scalar/themes@0.13.7
  - @scalar/icons@0.4.6
  - @scalar/types@0.2.6
  - @scalar/components@0.14.15
  - @scalar/workspace-store@0.7.1
  - @scalar/use-toasts@0.8.0

## 1.32.1

### Patch Changes

- 98ff011: fix(api-references): duplicate section ID for tags on page load

## 1.32.0

### Minor Changes

- 8d8e427: feat(api-reference): load documents on the new store

### Patch Changes

- 533469b: refactor: decouple request code block from the state (not in use yet)
- a70bcce: refactor: move more code to features folders
- 6ac48c8: fix: uses empty operation summary for the sidebar entry
- b7ff99a: refactor: render regular OpenAPI Operation Object
- fed71e0: fix: does not scroll to anchor on load
- a983428: feat: use schema title for the sidebar, if available
- 3393c83: fix: focus is not defined in search
- Updated dependencies [533469b]
- Updated dependencies [a05d638]
- Updated dependencies [8d8e427]
- Updated dependencies [3393c83]
- Updated dependencies [23b150b]
- Updated dependencies [4f47b3c]
- Updated dependencies [dbbdd70]
- Updated dependencies [23b150b]
- Updated dependencies [8e85856]
  - @scalar/openapi-types@0.3.4
  - @scalar/api-client@2.5.13
  - @scalar/components@0.14.14
  - @scalar/workspace-store@0.7.0
  - @scalar/icons@0.4.5
  - @scalar/oas-utils@0.4.9
  - @scalar/helpers@0.0.5
  - @scalar/openapi-parser@0.18.0
  - @scalar/types@0.2.5
  - @scalar/snippetz@0.3.1
  - @scalar/themes@0.13.6
  - @scalar/code-highlight@0.1.4

## 1.31.18

### Patch Changes

- c907685: fix(api-reference): set search button width
- cd7e1b1: chore: remove unused fixtures
- 3abe906: feat: show a console error for invalid documents
- 42bc960: fix(api-reference): rollback targets to avoid PropertyDefinition in AST
- 1468280: feat: allow fine gained download button file type control
- Updated dependencies [c907685]
- Updated dependencies [b97c82a]
- Updated dependencies [9f786d5]
- Updated dependencies [4bbbb32]
- Updated dependencies [1468280]
  - @scalar/components@0.14.13
  - @scalar/workspace-store@0.6.0
  - @scalar/use-hooks@0.2.3
  - @scalar/themes@0.13.5
  - @scalar/types@0.2.4
  - @scalar/api-client@2.5.12
  - @scalar/code-highlight@0.1.4
  - @scalar/oas-utils@0.4.8
  - @scalar/openapi-parser@0.18.0
  - @scalar/snippetz@0.3.1

## 1.31.17

### Patch Changes

- ca18c0b: feat(api-reference): update and modernize sidebar design
- Updated dependencies [ca18c0b]
  - @scalar/themes@0.13.4
  - @scalar/api-client@2.5.11
  - @scalar/code-highlight@0.1.4
  - @scalar/components@0.14.12
  - @scalar/oas-utils@0.4.7

## 1.31.16

### Patch Changes

- 699df60: feat(components): sidebar search input / button
- Updated dependencies [699df60]
  - @scalar/api-client@2.5.10
  - @scalar/components@0.14.11
  - @scalar/icons@0.4.4

## 1.31.15

### Patch Changes

- 5f08a45: fix: looks up wrong name for schemas
- 287eae4: fix: display correct schema type instead of false name
- 161733e: docs: new README
- Updated dependencies [979139e]
- Updated dependencies [aaf90bf]
  - @scalar/oas-utils@0.4.6
  - @scalar/api-client@2.5.9
  - @scalar/components@0.14.10

## 1.31.14

### Patch Changes

- 0a94952: fix: remove duplicate operations in x-tag-groups
- 0e67143: fix: show content encoding description in schema
- Updated dependencies [1703e42]
  - @scalar/workspace-store@0.5.2

## 1.31.13

### Patch Changes

- 482aaf5: fix: ensure x-scalar-ignore applies to the schema models
- a567796: fix: make the workspace store reactive again
- Updated dependencies [291f09d]
- Updated dependencies [a567796]
  - @scalar/openapi-parser@0.18.0
  - @scalar/workspace-store@0.5.1
  - @scalar/api-client@2.5.8
  - @scalar/oas-utils@0.4.5

## 1.31.12

### Patch Changes

- 796f87f: feat(api-reference): export references useSidebar
- Updated dependencies [b6a1624]
  - @scalar/workspace-store@0.5.0

## 1.31.11

### Patch Changes

- 1f005c5: fix: updates client libraries footer style
- c2b00e8: fix: preserves original properties in allof merging
- 55aadd3: fix: restore breadcrumb in reference slot props

## 1.31.10

### Patch Changes

- b12cd8e: fix: updates introduction auth table style
- 38f0989: fix: only fetch document if we dont have content
- 85feb90: fix: x-enumDescriptions should be an object
- Updated dependencies [a5d010c]
- Updated dependencies [7913193]
- Updated dependencies [b12cd8e]
  - @scalar/api-client@2.5.7
  - @scalar/code-highlight@0.1.4
  - @scalar/components@0.14.9
  - @scalar/workspace-store@0.4.1

## 1.31.9

### Patch Changes

- 221e35f: feat: added webhooks
- 8a68bc5: fix: scroll to top to remove hash
- e611e5f: feat: adds schema name and model get function to schema name helper
- 4156f1d: Expand workspace store integration
- 7d97d16: fix: updates api reference workspace dark mode watcher
- a05d7fe: fix: hides enum ui in discriminator presence
- b1ea8f0: fix: updates returned merged schema condition for composiion presence
- e611e5f: fix: updates schema property heading
- e611e5f: fix: enhances primitives support in schema model name
- a05d7fe: fix: prevents discrminator recursion in schema property
- a37df33: fix: enhances introduction optical alignment
- 711b435: fix: re-create client store on document change
- c45fdf2: fix: adds better array type object properties rendering
- Updated dependencies [282129b]
- Updated dependencies [2974dd6]
- Updated dependencies [a5b399d]
- Updated dependencies [221e35f]
- Updated dependencies [166e298]
- Updated dependencies [b6ed440]
- Updated dependencies [4156f1d]
- Updated dependencies [a37df33]
- Updated dependencies [711b435]
- Updated dependencies [7338d56]
- Updated dependencies [f823d45]
- Updated dependencies [177438d]
- Updated dependencies [37c90b8]
  - @scalar/api-client@2.5.6
  - @scalar/oas-utils@0.4.5
  - @scalar/openapi-types@0.3.3
  - @scalar/helpers@0.0.4
  - @scalar/types@0.2.3
  - @scalar/openapi-parser@0.17.0
  - @scalar/snippetz@0.3.1
  - @scalar/workspace-store@0.4.0
  - @scalar/code-highlight@0.1.3
  - @scalar/components@0.14.8
  - @scalar/icons@0.4.3
  - @scalar/themes@0.13.3
  - @scalar/use-hooks@0.2.2
  - @scalar/use-toasts@0.8.0

## 1.31.8

### Patch Changes

- Updated dependencies [11fabae]
  - @scalar/openapi-parser@0.16.0
  - @scalar/workspace-store@0.3.2
  - @scalar/api-client@2.5.5
  - @scalar/oas-utils@0.4.4

## 1.31.7

### Patch Changes

- 24cfdfe: feat: adds multiple of in schema property heading
- Updated dependencies [373214a]
  - @scalar/workspace-store@0.3.1

## 1.31.6

### Patch Changes

- c584dcd: Fix classic layout mobile header

## 1.31.5

### Patch Changes

- ec97505: Flatten layouts and add workspace store
- Updated dependencies [bbad7c7]
- Updated dependencies [8bc9f20]
  - @scalar/workspace-store@0.3.0
  - @scalar/helpers@0.0.3
  - @scalar/api-client@2.5.4
  - @scalar/oas-utils@0.4.4
  - @scalar/components@0.14.7

## 1.31.4

### Patch Changes

- 00fc827: feat: updates markdown overall style
- 14d1d55: fix: enhances allof within anyof handling
- 8165b3b: feat(helpers): added new helpers package
- 8dcab87: fix: z-index of download button
- 358eb63: fix(api-reference): fix markdown styles pt2
- 335a25c: fix: updates schema composition and propertuy style
- Updated dependencies [00fc827]
- Updated dependencies [79975dd]
- Updated dependencies [17bc0d8]
- Updated dependencies [b9dacba]
- Updated dependencies [a73e9be]
- Updated dependencies [ba84a3c]
- Updated dependencies [8165b3b]
- Updated dependencies [49c04cf]
- Updated dependencies [ba84a3c]
- Updated dependencies [f4332eb]
- Updated dependencies [358eb63]
- Updated dependencies [05c22c7]
  - @scalar/code-highlight@0.1.2
  - @scalar/api-client@2.5.3
  - @scalar/openapi-parser@0.15.0
  - @scalar/themes@0.13.2
  - @scalar/oas-utils@0.4.3
  - @scalar/helpers@0.0.2
  - @scalar/components@0.14.6
  - @scalar/openapi-types@0.3.2
  - @scalar/icons@0.4.2
  - @scalar/snippetz@0.3.0
  - @scalar/types@0.2.2
  - @scalar/use-hooks@0.2.2
  - @scalar/use-toasts@0.8.0

## 1.31.3

### Patch Changes

- dc6cd4c: feat: updates download link component
- 511bbc0: fix: updates header properties style
- bf2cb82: feat: updates schema composition name handling
- 7ca47ab: fix: add ssr safe alias for local storage
- 494f7f0: chore(api-reference): delete rogue Tailwind v3 config
- Updated dependencies [c06aa6a]
- Updated dependencies [3ad9393]
- Updated dependencies [f1c0c01]
- Updated dependencies [b461b62]
- Updated dependencies [a47fa60]
- Updated dependencies [ee3eb77]
- Updated dependencies [df7efac]
- Updated dependencies [7ca47ab]
  - @scalar/api-client@2.5.2
  - @scalar/components@0.14.5
  - @scalar/openapi-parser@0.14.0
  - @scalar/oas-utils@0.4.2

## 1.31.2

### Patch Changes

- Updated dependencies [85877aa]
  - @scalar/themes@0.13.1
  - @scalar/api-client@2.5.1
  - @scalar/code-highlight@0.1.1
  - @scalar/components@0.14.4
  - @scalar/oas-utils@0.4.1

## 1.31.1

### Patch Changes

- e6c165c: feat: adds schema discriminator and example support
- aeb94f0: fix(api-reference): size icons for Tailwind v4
- 237cb44: chore: bump for tailwind fix

## 1.31.0

### Minor Changes

- 1e87feb: refactor!: use dereferenced documents as a content source

### Patch Changes

- a9a4f9f: fix: updates schema property heading logic
- 8529040: fix: updates search button style
- f5413ba: fix(api-reference): add tailwind plugin to standalone vite config
- fea1d52: fix: passes required property to nested schema
- 785939b: feat: adds id to markdown heading
- 0113b84: fix(api-reference): add id prefix for useId
- cad6277: feat(themes)!: migrate to tailwind v4
- 3a24cf9: feat: save selected client on local storage
- 0dfb39a: fix: updates schema description handling
- fea1d52: fix: extracts render schema computed function
- ffa93fa: feat(themes): use .scalar-app as the base class for all tailwind styles
- 785939b: feat: updates scroll to hash to handle markdown heading
- f1f9504: fix: increases z index for references header
- 42e73ee: fix error when using complex type definitions
- Updated dependencies [1e87feb]
- Updated dependencies [785939b]
- Updated dependencies [1e87feb]
- Updated dependencies [0113b84]
- Updated dependencies [cad6277]
- Updated dependencies [ffa93fa]
- Updated dependencies [cedca9b]
  - @scalar/openapi-parser@0.13.0
  - @scalar/code-highlight@0.1.1
  - @scalar/components@0.14.3
  - @scalar/api-client@2.5.0
  - @scalar/oas-utils@0.4.0
  - @scalar/themes@0.13.0
  - @scalar/use-hooks@0.2.2
  - @scalar/icons@0.4.2
  - @scalar/openapi-types@0.3.1
  - @scalar/snippetz@0.3.0
  - @scalar/types@0.2.1
  - @scalar/use-toasts@0.8.0

## 1.30.0

### Patch Changes

- 5208e7a: fix: decreases level on single property schema
- edb5490: feat: adds schema discriminator helper functions
- 442c0a3: feat: added support for callbacks
- edb5490: feat: adds schema discriminator support
- Updated dependencies [151ef09]
- Updated dependencies [442c0a3]
- Updated dependencies [edf694b]
  - @scalar/api-client@2.4.4
  - @scalar/oas-utils@0.3.2
  - @scalar/openapi-parser@0.12.0
  - @scalar/components@0.14.2

## 1.29.3

### Patch Changes

- fbcce50: fix: moves download link to section column in introduction component
- 0afb11d: fix: asses schemas to children object in schema property
- 9fd408c: fix: updates schema property heading type handling
- 0afb11d: fix: adds model name function in schema property heading
- c944864: fix: updates schema composition style and missing value
- 9ffba73: fix: displays schema references name in property heading
- Updated dependencies [fbcce50]
  - @scalar/api-client@2.4.3

## 1.29.2

### Patch Changes

- 2efdf8e: fix: updates introduction card and auth style
- Updated dependencies [ea20eb4]
- Updated dependencies [2efdf8e]
  - @scalar/openapi-parser@0.11.1
  - @scalar/api-client@2.4.2
  - @scalar/oas-utils@0.3.1

## 1.29.1

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/components@0.14.1
  - @scalar/oas-utils@0.3.1
  - @scalar/openapi-types@0.3.1
  - @scalar/types@0.2.1
  - @scalar/api-client@2.4.1
  - @scalar/openapi-parser@0.11.0
  - @scalar/snippetz@0.3.0
  - @scalar/themes@0.12.1
  - @scalar/code-highlight@0.1.0
  - @scalar/use-hooks@0.2.1
  - @scalar/icons@0.4.1

## 1.29.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- fce282f: fix: updates schema property heading logic
- ca403fe: feat(api-reference): reorder getModelNameFromSchema to prefer schema.title over name; extract displayType helper for type rendering; update tests accordingly
- 3af1364: feat: separates composition from discriminator
- b899177: fix: displays array item const in property
- cf922d4: feat: adds nested discriminator schema support
- 0efcab4: fix: layout slot propogation
- fe696ab: fix: adds server variable form border for api reference
- Updated dependencies [26476ed]
- Updated dependencies [bd602d3]
- Updated dependencies [b77f67a]
- Updated dependencies [30bab1d]
- Updated dependencies [5613e40]
- Updated dependencies [483ca93]
- Updated dependencies [fe696ab]
- Updated dependencies [1d1470c]
- Updated dependencies [0efcab4]
- Updated dependencies [20cf550]
  - @scalar/api-client@2.4.0
  - @scalar/openapi-parser@0.11.0
  - @scalar/snippetz@0.3.0
  - @scalar/oas-utils@0.3.0
  - @scalar/components@0.14.0
  - @scalar/themes@0.12.0
  - @scalar/code-highlight@0.1.0
  - @scalar/openapi-types@0.3.0
  - @scalar/use-toasts@0.8.0
  - @scalar/use-hooks@0.2.0
  - @scalar/icons@0.4.0
  - @scalar/types@0.2.0

## 1.28.34

### Patch Changes

- 73ecfb0: fix: adds missing schemas to schema property
- 2056005: fix(api-reference): improve handling of schema discriminators
- 9946289: feat: show response schema in the response list
- 40bad87: fix: copy correct path when pathRouting enabled
- 3a88c94: fix(api-reference): restrict mobile header width
- 96be9bd: fix(api-reference): handle really long property titles
- ab0d3a3: fix(api-reference): render required for request body
- 5129cdc: fix: adds max depth to merge all of schemas
- be8a6ec: refactor: clean up helpers, remove barrel files
- Updated dependencies [6b4a3c3]
- Updated dependencies [be8a6ec]
- Updated dependencies [1843cfe]
- Updated dependencies [cd0722d]
  - @scalar/api-client@2.3.34
  - @scalar/types@0.1.16
  - @scalar/components@0.13.59
  - @scalar/oas-utils@0.2.144
  - @scalar/openapi-parser@0.10.17
  - @scalar/snippetz@0.2.20
  - @scalar/themes@0.11.3
  - @scalar/code-highlight@0.0.29
  - @scalar/use-hooks@0.1.50
  - @scalar/icons@0.3.7

## 1.28.33

### Patch Changes

- f711ab5: feat: add auth persistance to references
- 90b773e: feat: updates heading variables
- 52dd8a1: fix: displays wrapped auth description on hover
- 0222ad4: feat: render specification extensions with React
- ffe6338: fix: displays null and empty default value in property heading
- 2dadcfb: fix: displays const falsy values
- Updated dependencies [f711ab5]
- Updated dependencies [ec30edd]
- Updated dependencies [90b773e]
- Updated dependencies [e7f61ce]
- Updated dependencies [52dd8a1]
- Updated dependencies [0222ad4]
- Updated dependencies [cb9428c]
- Updated dependencies [af38fa6]
- Updated dependencies [67aa0f4]
- Updated dependencies [ac16fca]
- Updated dependencies [1966c5a]
- Updated dependencies [ac16fca]
  - @scalar/api-client@2.3.33
  - @scalar/types@0.1.15
  - @scalar/themes@0.11.2
  - @scalar/openapi-types@0.2.3
  - @scalar/components@0.13.58
  - @scalar/oas-utils@0.2.143
  - @scalar/openapi-parser@0.10.17
  - @scalar/snippetz@0.2.20
  - @scalar/code-highlight@0.0.29
  - @scalar/use-hooks@0.1.49
  - @scalar/icons@0.3.6

## 1.28.32

### Patch Changes

- 902f58b: fix: updates prop destructuring defaults in schema property heading
- cd6cf24: fix: remove old servers then re-add new ones on config.servers change
- Updated dependencies [e42dfc0]
- Updated dependencies [4483ac4]
- Updated dependencies [cd6cf24]
- Updated dependencies [4483ac4]
  - @scalar/api-client@2.3.32
  - @scalar/oas-utils@0.2.142

## 1.28.31

### Patch Changes

- 8c7bad8: chore: move build tooling to esbuild
- Updated dependencies [8c7bad8]
- Updated dependencies [2157fb4]
  - @scalar/code-highlight@0.0.29
  - @scalar/openapi-parser@0.10.17
  - @scalar/openapi-types@0.2.2
  - @scalar/api-client@2.3.31
  - @scalar/components@0.13.57
  - @scalar/use-toasts@0.7.10
  - @scalar/oas-utils@0.2.141
  - @scalar/use-hooks@0.1.48
  - @scalar/snippetz@0.2.20
  - @scalar/themes@0.11.1
  - @scalar/types@0.1.14
  - @scalar/icons@0.3.5

## 1.28.30

### Patch Changes

- Updated dependencies [e8457cb]
  - @scalar/themes@0.11.0
  - @scalar/code-highlight@0.0.28
  - @scalar/oas-utils@0.2.140
  - @scalar/types@0.1.13
  - @scalar/api-client@2.3.30
  - @scalar/components@0.13.56
  - @scalar/use-hooks@0.1.47
  - @scalar/openapi-parser@0.10.16
  - @scalar/snippetz@0.2.19
  - @scalar/icons@0.3.4

## 1.28.29

### Patch Changes

- d2f27f4: fix: updates parameter list item passed value
- f039486: feat: CSS class for HTTP methods
- d2f27f4: feat: adds external and object value format example
- Updated dependencies [a4e5a2e]
- Updated dependencies [d2f27f4]
- Updated dependencies [d2f27f4]
- Updated dependencies [701093e]
  - @scalar/api-client@2.3.29
  - @scalar/components@0.13.55
  - @scalar/oas-utils@0.2.139

## 1.28.28

### Patch Changes

- 9eb9623: feat: add unique classes to intro cards
- 539483e: fix: displays schema name in property heading
- 33d2b37: fix: merges oneof/anyof subschemas in allof
- Updated dependencies [5d24800]
- Updated dependencies [5d24800]
  - @scalar/api-client@2.3.28
  - @scalar/oas-utils@0.2.138

## 1.28.27

### Patch Changes

- 62c4ce3: feat: SvelteKit API Reference integration
- b079da8: fix: increases schema property array item level support
- b079da8: fix: updates schema discriminator to include title
- Updated dependencies [1e9f510]
- Updated dependencies [1e9f510]
- Updated dependencies [335da88]
- Updated dependencies [b240f4a]
- Updated dependencies [62c4ce3]
- Updated dependencies [3cf1457]
- Updated dependencies [1e9f510]
- Updated dependencies [950772d]
- Updated dependencies [f2b8732]
- Updated dependencies [b3f599f]
  - @scalar/api-client@2.3.27
  - @scalar/types@0.1.12
  - @scalar/oas-utils@0.2.137
  - @scalar/openapi-parser@0.10.16
  - @scalar/snippetz@0.2.19
  - @scalar/themes@0.10.4
  - @scalar/code-highlight@0.0.27
  - @scalar/components@0.13.54
  - @scalar/icons@0.3.3
  - @scalar/openapi-types@0.2.1
  - @scalar/use-hooks@0.1.46
  - @scalar/use-toasts@0.7.9

## 1.28.26

### Patch Changes

- Updated dependencies [eb4854d]
- Updated dependencies [eb4854d]
  - @scalar/types@0.1.11
  - @scalar/oas-utils@0.2.136
  - @scalar/api-client@2.3.26
  - @scalar/openapi-parser@0.10.16
  - @scalar/snippetz@0.2.19
  - @scalar/themes@0.10.3
  - @scalar/code-highlight@0.0.27
  - @scalar/components@0.13.53
  - @scalar/use-hooks@0.1.45
  - @scalar/icons@0.3.2

## 1.28.25

### Patch Changes

- fa8ed84: feat: custom OpenAPI extension to add SDK setup instructions
- 119f04c: feat: render top-level specification extensions
- 2109da5: feat: use live sync mutator for changes to config (do not blindly re-create state)
- ad9e626: feat: single text-base wrapper for multiple specification extensions
- Updated dependencies [0ff02e3]
- Updated dependencies [fa8ed84]
- Updated dependencies [fa8ed84]
- Updated dependencies [8d54857]
- Updated dependencies [98fa8a0]
- Updated dependencies [1f8ac99]
- Updated dependencies [2109da5]
- Updated dependencies [0ff02e3]
  - @scalar/api-client@2.3.25
  - @scalar/openapi-types@0.2.1
  - @scalar/oas-utils@0.2.135
  - @scalar/components@0.13.52
  - @scalar/openapi-parser@0.10.16
  - @scalar/types@0.1.10
  - @scalar/snippetz@0.2.19
  - @scalar/themes@0.10.2
  - @scalar/code-highlight@0.0.27
  - @scalar/use-hooks@0.1.44
  - @scalar/icons@0.3.1

## 1.28.24

### Patch Changes

- 17131a7: style: Update padding in discriminator panel
- 17e7d02: feat: register html api apps globally
- Updated dependencies [17e7d02]
- Updated dependencies [3cb857d]
- Updated dependencies [2b61d8e]
- Updated dependencies [49f1297]
- Updated dependencies [ab4cf5a]
- Updated dependencies [3cb857d]
  - @scalar/types@0.1.9
  - @scalar/api-client@2.3.24
  - @scalar/components@0.13.51
  - @scalar/use-hooks@0.1.43
  - @scalar/icons@0.3.0
  - @scalar/oas-utils@0.2.134
  - @scalar/openapi-parser@0.10.16
  - @scalar/snippetz@0.2.19
  - @scalar/themes@0.10.1
  - @scalar/code-highlight@0.0.27

## 1.28.23

### Patch Changes

- 363276e: feat(icons): add Phosphor icons to @scalar/icons
- 28f9909: fix: overflow scrolling on any of discriminator
- abad2e9: feat: use `"string"` as the fallback for string examples (not `"…"`)
- Updated dependencies [363276e]
- Updated dependencies [85163e7]
- Updated dependencies [301cf13]
- Updated dependencies [85163e7]
- Updated dependencies [a9f232a]
  - @scalar/icons@0.2.0
  - @scalar/api-client@2.3.23
  - @scalar/components@0.13.50
  - @scalar/use-hooks@0.1.42

## 1.28.22

### Patch Changes

- 42ca70e: fix: some jumpiness when switching specs or any config changing
- Updated dependencies [e489824]
- Updated dependencies [cdaafe4]
  - @scalar/api-client@2.3.22
  - @scalar/oas-utils@0.2.133
  - @scalar/components@0.13.49

## 1.28.21

### Patch Changes

- c5047ee: fix: hotfix to revert the external reference commit
- Updated dependencies [c5047ee]
  - @scalar/openapi-parser@0.10.16
  - @scalar/api-client@2.3.21
  - @scalar/oas-utils@0.2.132

## 1.28.20

### Patch Changes

- 03198df: fix: updates example handling in example request for any content type
- d678f21: fix(api-reference): align document selector chevron
- a5e286a: fix(api-reference): collapse response if it has headers
- 0cb87a7: fix(api-reference): show sidebar if not set
- d246d70: chore: delete unsed spinner component
- 4abe4f8: feat: external $ref’s (absolute and relative URLs)
- Updated dependencies [4abe4f8]
- Updated dependencies [e3ed7a2]
- Updated dependencies [71d06d8]
- Updated dependencies [e30339c]
- Updated dependencies [feaa314]
- Updated dependencies [feaa314]
- Updated dependencies [03198df]
- Updated dependencies [ba8e37e]
- Updated dependencies [f4e1402]
- Updated dependencies [e30339c]
- Updated dependencies [4abe4f8]
  - @scalar/openapi-parser@0.10.15
  - @scalar/api-client@2.3.20
  - @scalar/themes@0.10.0
  - @scalar/types@0.1.8
  - @scalar/oas-utils@0.2.131
  - @scalar/code-highlight@0.0.27
  - @scalar/components@0.13.48
  - @scalar/use-hooks@0.1.41
  - @scalar/snippetz@0.2.19

## 1.28.19

### Patch Changes

- Updated dependencies [44413b1]
  - @scalar/api-client@2.3.19

## 1.28.18

### Patch Changes

- 3745d77: feat: custom specification extensions
- 3745d77: feat: new plugin system
- Updated dependencies [5b19c90]
- Updated dependencies [9def02e]
- Updated dependencies [f705230]
- Updated dependencies [3745d77]
  - @scalar/api-client@2.3.18
  - @scalar/components@0.13.47
  - @scalar/types@0.1.7
  - @scalar/oas-utils@0.2.130
  - @scalar/openapi-parser@0.10.14
  - @scalar/snippetz@0.2.19
  - @scalar/themes@0.9.86
  - @scalar/code-highlight@0.0.27
  - @scalar/use-hooks@0.1.40

## 1.28.17

### Patch Changes

- Updated dependencies [8720ae7]
  - @scalar/themes@0.9.85
  - @scalar/api-client@2.3.17
  - @scalar/code-highlight@0.0.27
  - @scalar/components@0.13.46
  - @scalar/oas-utils@0.2.129
  - @scalar/use-hooks@0.1.39

## 1.28.16

### Patch Changes

- 2707c69: feat: show schema title in heading when available
- Updated dependencies [27f1c16]
- Updated dependencies [27f1c16]
- Updated dependencies [d970ff5]
  - @scalar/api-client@2.3.16

## 1.28.15

### Patch Changes

- 07a5d79: feat: directly show responses in the list
- de78601: feat: add Introduction heading to the sidebar
- 91cc99c: fix: schema doesn’t show deeply nested allOf schemas
- Updated dependencies [ce91adc]
- Updated dependencies [61e094b]
- Updated dependencies [e7fb3eb]
  - @scalar/api-client@2.3.15

## 1.28.14

### Patch Changes

- 799845f: feat(components): allow ScalarCodeblock to support different font sizes
- 66a5ad5: fix: only lazyload once
- 73f5553: fix(api-reference): references search a11y improvements
- Updated dependencies [18b1be9]
- Updated dependencies [abff210]
- Updated dependencies [799845f]
- Updated dependencies [73f5553]
  - @scalar/oas-utils@0.2.128
  - @scalar/api-client@2.3.14
  - @scalar/code-highlight@0.0.27
  - @scalar/components@0.13.45

## 1.28.13

### Patch Changes

- bf961b1: feat: show custom code examples in the API client
- c8169e9: fix: disable intersection observer on config update
- af650e3: fix(api-reference): style anyof + padding fix
- a176b7e: fix: returns operation server at the operation level
- Updated dependencies [bf961b1]
- Updated dependencies [0e888bc]
- Updated dependencies [a176b7e]
- Updated dependencies [a176b7e]
  - @scalar/api-client@2.3.13
  - @scalar/oas-utils@0.2.127
  - @scalar/code-highlight@0.0.26
  - @scalar/components@0.13.44

## 1.28.12

### Patch Changes

- 8c1d3fa: fix: jumpin on initial load
- a571d36: fix: can’t fetch OpenAPI documents from local URLs with a port
- a571d36: refactor: use central helper fetchDocument to fetch OpenAPI documents
- a571d36: feat: use proxy when it’s relative (even for local domains)
- 97c1293: fix: enable sidebar scroll listener
- 97c1293: fix: references client selector not working with custom client selected
- 5844bd0: fix(api-reference): spacing and typography issues in schema property
- Updated dependencies [73be3c0]
- Updated dependencies [75667fe]
- Updated dependencies [a571d36]
- Updated dependencies [a097ea1]
- Updated dependencies [cf5bf65]
- Updated dependencies [3783345]
  - @scalar/api-client@2.3.12
  - @scalar/oas-utils@0.2.126
  - @scalar/openapi-parser@0.10.14
  - @scalar/types@0.1.6
  - @scalar/snippetz@0.2.19
  - @scalar/themes@0.9.84
  - @scalar/code-highlight@0.0.25
  - @scalar/components@0.13.43
  - @scalar/use-hooks@0.1.38

## 1.28.11

### Patch Changes

- b812e9f: fix: open in api client button
- 6bb9f38: fix: empty search on references
- d581ac0: fix: ensure pathRouting works on first load
- e09dab3: feat: multiple configurations with multiple sources
- Updated dependencies [183cbba]
- Updated dependencies [e62e677]
- Updated dependencies [d5a687f]
- Updated dependencies [adc6ee4]
- Updated dependencies [e09dab3]
- Updated dependencies [b0a5481]
- Updated dependencies [e62e677]
- Updated dependencies [82f16a5]
- Updated dependencies [04e27a1]
- Updated dependencies [4df5387]
- Updated dependencies [846d015]
  - @scalar/snippetz@0.2.19
  - @scalar/openapi-types@0.2.0
  - @scalar/openapi-parser@0.10.13
  - @scalar/api-client@2.3.11
  - @scalar/types@0.1.5
  - @scalar/oas-utils@0.2.125
  - @scalar/themes@0.9.83
  - @scalar/code-highlight@0.0.25
  - @scalar/components@0.13.42
  - @scalar/use-hooks@0.1.37

## 1.28.10

### Patch Changes

- e0517be: fix: missing body in references responses
- 560be28: feat(api-reference): add copy button to examples and redesign them
- Updated dependencies [0de80ae]
  - @scalar/api-client@2.3.10
  - @scalar/oas-utils@0.2.124

## 1.28.9

### Patch Changes

- 8efedf3: fix: reduce section opening jank and ensure spec is changed correctly
- 8efedf3: fix: allow async functions in onDocumentSelect
- 7e5d385: fix: integration links on getting started component
- 57feba6: feat: added new auth config (v2)
- Updated dependencies [8efedf3]
- Updated dependencies [ab6b166]
- Updated dependencies [82a4ba8]
- Updated dependencies [52f6f4c]
- Updated dependencies [57feba6]
  - @scalar/types@0.1.4
  - @scalar/api-client@2.3.9
  - @scalar/oas-utils@0.2.123
  - @scalar/openapi-parser@0.10.12
  - @scalar/snippetz@0.2.18
  - @scalar/themes@0.9.82
  - @scalar/code-highlight@0.0.25
  - @scalar/components@0.13.41
  - @scalar/use-hooks@0.1.36

## 1.28.8

### Patch Changes

- f57e9c9: feat: freeze element in window when switching clients
- 543a16c: feat: allow to explicitly set the default source
- 57e96a0: feat: add onDocumentSelect callback when switching multi configs
- c0f6384: fix: remove bad timeout code and replace with mutation observer
- Updated dependencies [543a16c]
- Updated dependencies [002a50e]
- Updated dependencies [6095530]
- Updated dependencies [57e96a0]
  - @scalar/types@0.1.3
  - @scalar/api-client@2.3.8
  - @scalar/snippetz@0.2.18
  - @scalar/oas-utils@0.2.122
  - @scalar/openapi-parser@0.10.12
  - @scalar/themes@0.9.81
  - @scalar/code-highlight@0.0.25
  - @scalar/components@0.13.40
  - @scalar/use-hooks@0.1.35

## 1.28.7

### Patch Changes

- d9ab0f0: fix: move useNavState state to ApiReference and provide/inject
- Updated dependencies [427c325]
- Updated dependencies [9a2d008]
- Updated dependencies [46b40ca]
- Updated dependencies [4a42197]
- Updated dependencies [cbc1d08]
  - @scalar/components@0.13.39
  - @scalar/api-client@2.3.7
  - @scalar/snippetz@0.2.17
  - @scalar/openapi-parser@0.10.12
  - @scalar/oas-utils@0.2.121

## 1.28.6

### Patch Changes

- 7a8965c: chore: remove spec prefix
- 0f13162: chore: enable more Biome flags, apply linter fixes
- 8ca4584: feat: updates schema discriminator display
- 49dffff: feat: expose the isLoading prop to control loading of references
- Updated dependencies [7a8965c]
- Updated dependencies [0f13162]
- Updated dependencies [cc1ec74]
- Updated dependencies [49dffff]
- Updated dependencies [2716898]
- Updated dependencies [49dffff]
- Updated dependencies [0212daa]
  - @scalar/types@0.1.2
  - @scalar/openapi-parser@0.10.11
  - @scalar/api-client@2.3.6
  - @scalar/components@0.13.38
  - @scalar/oas-utils@0.2.121
  - @scalar/snippetz@0.2.16
  - @scalar/themes@0.9.80
  - @scalar/code-highlight@0.0.25
  - @scalar/use-hooks@0.1.34

## 1.28.5

### Patch Changes

- Updated dependencies [0fb83f2]
  - @scalar/api-client@2.3.5

## 1.28.4

### Patch Changes

- ebc29d5: fix: missing requestBody description
- 3af0c08: fix(api-references): change search button outline from shadow to border
- Updated dependencies [ed2b1fb]
- Updated dependencies [ebc29d5]
- Updated dependencies [58acdc6]
  - @scalar/api-client@2.3.4

## 1.28.3

### Patch Changes

- cd75eeb: fix: update collection in multi doc
- 39c0f47: chore: export multi doc types
- b4a8f65: feat: adds badges + show more button fixtures
- Updated dependencies [cd75eeb]
- Updated dependencies [39c0f47]
- Updated dependencies [4093692]
  - @scalar/api-client@2.3.3
  - @scalar/oas-utils@0.2.120
  - @scalar/types@0.1.1
  - @scalar/openapi-parser@0.10.10
  - @scalar/snippetz@0.2.16
  - @scalar/themes@0.9.79
  - @scalar/code-highlight@0.0.25
  - @scalar/components@0.13.37
  - @scalar/use-hooks@0.1.33

## 1.28.2

### Patch Changes

- 22c7445: fix: updates collapsible section trigger style
- 3a956c0: fix: hides sidebar arrow on default open all tags configuration
- cf58fba: fix(api-reference): focus and screenreader improvements for client libraries, endpoints list and API client
- da6bbc5: feat: show if a parameter is deprecated
- Updated dependencies [e0ee082]
- Updated dependencies [1437882]
- Updated dependencies [060ada9]
- Updated dependencies [cf58fba]
- Updated dependencies [e00fa7e]
- Updated dependencies [632978d]
  - @scalar/components@0.13.36
  - @scalar/api-client@2.3.2
  - @scalar/themes@0.9.78
  - @scalar/code-highlight@0.0.25
  - @scalar/oas-utils@0.2.119
  - @scalar/use-hooks@0.1.32

## 1.28.1

### Patch Changes

- Updated dependencies [7bc87ef]
  - @scalar/api-client@2.3.1

## 1.28.0

### Minor Changes

- 5f9a8a2: feat!: remove the spec prefix, make content and url top-level attributes

### Patch Changes

- Updated dependencies [5be9418]
- Updated dependencies [5f9a8a2]
  - @scalar/api-client@2.3.0
  - @scalar/types@0.1.0
  - @scalar/oas-utils@0.2.118
  - @scalar/openapi-parser@0.10.10
  - @scalar/snippetz@0.2.16
  - @scalar/themes@0.9.77
  - @scalar/code-highlight@0.0.24
  - @scalar/components@0.13.35
  - @scalar/use-hooks@0.1.31

## 1.27.0

### Minor Changes

- e373a21: feat: new JS-based API window.Scalar.createApiReference

### Patch Changes

- eb70f8b: fix: one more attempt at fixing ci
- 8b343f6: feat: favors scalar dropdown as content type selector
- Updated dependencies [00a429f]
- Updated dependencies [fc6a45e]
- Updated dependencies [a0da28e]
  - @scalar/api-client@2.2.63
  - @scalar/types@0.0.41
  - @scalar/oas-utils@0.2.117
  - @scalar/openapi-parser@0.10.10
  - @scalar/snippetz@0.2.16
  - @scalar/themes@0.9.76
  - @scalar/code-highlight@0.0.24
  - @scalar/components@0.13.34
  - @scalar/use-hooks@0.1.30

## 1.26.2

### Patch Changes

- Updated dependencies [ab98841]
- Updated dependencies [db9ebbc]
  - @scalar/oas-utils@0.2.116
  - @scalar/api-client@2.2.62

## 1.26.1

### Patch Changes

- 4d03e0f: feat: multiple documents
- Updated dependencies [0d8a24f]
- Updated dependencies [4d03e0f]
- Updated dependencies [2bbbf01]
  - @scalar/openapi-parser@0.10.10
  - @scalar/api-client@2.2.61
  - @scalar/components@0.13.33
  - @scalar/types@0.0.40
  - @scalar/oas-utils@0.2.115
  - @scalar/snippetz@0.2.16
  - @scalar/themes@0.9.75
  - @scalar/code-highlight@0.0.24
  - @scalar/use-hooks@0.1.29

## 1.26.0

### Patch Changes

- 0601989: fix: make useConfig reactive
- Updated dependencies [df4dee8]
- Updated dependencies [8c5b0c6]
- Updated dependencies [9319c0c]
- Updated dependencies [9319c0c]
- Updated dependencies [23bac9d]
- Updated dependencies [fb22645]
  - @scalar/api-client@2.2.60
  - @scalar/components@0.13.32
  - @scalar/code-highlight@0.0.24
  - @scalar/oas-utils@0.2.114

## 1.25.130

### Patch Changes

- 2c621d4: refactor: move snippetz types to @scalar/types
- 46ea036: chore: added standalone reference version log to the console
- a31973c: refactor: use store for operation title and stability level
- bab7990: feat: use new @scalar/core to keep the dependency list short
- Updated dependencies [3f99afc]
- Updated dependencies [bab7990]
- Updated dependencies [2c621d4]
- Updated dependencies [168e609]
- Updated dependencies [a31973c]
  - @scalar/components@0.13.31
  - @scalar/types@0.0.39
  - @scalar/snippetz@0.2.16
  - @scalar/api-client@2.2.59
  - @scalar/oas-utils@0.2.113
  - @scalar/openapi-parser@0.10.9
  - @scalar/themes@0.9.74
  - @scalar/code-highlight@0.0.23
  - @scalar/use-hooks@0.1.28

## 1.25.129

### Patch Changes

- Updated dependencies [4682a6f]
- Updated dependencies [7f1a40e]
  - @scalar/api-client@2.2.58
  - @scalar/types@0.0.38
  - @scalar/oas-utils@0.2.112
  - @scalar/openapi-parser@0.10.9
  - @scalar/themes@0.9.73
  - @scalar/code-highlight@0.0.23
  - @scalar/components@0.13.30
  - @scalar/use-hooks@0.1.27

## 1.25.128

### Patch Changes

- 89d8b75: feat: new ApiReferenceConfiguration type
- 479a2ef: fix(api-reference): improve references focus management
- b93b22f: fix(api-client): improve api client sidebar and address bar a11y
- 89d8b75: feat: configuration passes Zod
- Updated dependencies [89d8b75]
- Updated dependencies [8c0e147]
- Updated dependencies [8a04b8d]
- Updated dependencies [1459ce7]
- Updated dependencies [479a2ef]
- Updated dependencies [b93b22f]
- Updated dependencies [73513d3]
- Updated dependencies [51b7c5c]
- Updated dependencies [8a04b8d]
  - @scalar/api-client@2.2.57
  - @scalar/oas-utils@0.2.111
  - @scalar/themes@0.9.72
  - @scalar/types@0.0.37
  - @scalar/components@0.13.29
  - @scalar/code-highlight@0.0.23
  - @scalar/use-hooks@0.1.26
  - @scalar/openapi-parser@0.10.9
  - @scalar/openapi-types@0.1.9
  - @scalar/snippetz@0.2.15
  - @scalar/use-toasts@0.7.9

## 1.25.127

### Patch Changes

- Updated dependencies [a5dc41f]
  - @scalar/api-client@2.2.56

## 1.25.126

### Patch Changes

- Updated dependencies [d078633]
- Updated dependencies [0d4520f]
- Updated dependencies [98323b8]
- Updated dependencies [eb3bb7f]
- Updated dependencies [ea19156]
  - @scalar/api-client@2.2.55
  - @scalar/components@0.13.28
  - @scalar/use-hooks@0.1.25
  - @scalar/themes@0.9.71
  - @scalar/code-highlight@0.0.23
  - @scalar/oas-utils@0.2.110

## 1.25.125

### Patch Changes

- Updated dependencies [fdd50b2]
  - @scalar/api-client@2.2.54

## 1.25.124

### Patch Changes

- 4db5161: feat: allow multiple tokens for bearer auth
- Updated dependencies [4db5161]
  - @scalar/oas-utils@0.2.109
  - @scalar/types@0.0.36
  - @scalar/api-client@2.2.53
  - @scalar/openapi-parser@0.10.9
  - @scalar/themes@0.9.70
  - @scalar/code-highlight@0.0.23
  - @scalar/components@0.13.27
  - @scalar/use-hooks@0.1.24

## 1.25.123

### Patch Changes

- 50388ea: fix: resets reference editor z index
- 43031e7: feat: new lib/html-rendering in @scalar/api-reference
- 946a5df: feat: add front-end redirect
- b22f554: refactor: move HTML data-attribute API to lib
- c10bbf5: chore: code style
- 0ba190a: fix(api-reference): don't constrain zoomed in cards
- 4f7b767: fix: updates content type select component
- 78f0cdf: fix(api-reference): fix headings and add / organize regions
- bd70ab6: fix(api-reference): improve search button and modal a11y
- 577602f: fix: sidebar doesn’t clear state properly
- 875ee2c: fix(api-reference): use listbox for server selector
- cf14cbb: fix: show _/_ mimetype in example response
- e55bfd2: fix(components): improve ScalarModal zoom handling
- Updated dependencies [7833331]
- Updated dependencies [f61e986]
- Updated dependencies [c9a8fd8]
- Updated dependencies [8173889]
- Updated dependencies [8d9a2c0]
- Updated dependencies [8d9a2c0]
- Updated dependencies [8d9a2c0]
- Updated dependencies [9fc97da]
- Updated dependencies [3feee27]
- Updated dependencies [2be8986]
- Updated dependencies [946a5df]
- Updated dependencies [7017639]
- Updated dependencies [143d2a9]
- Updated dependencies [e52ecd2]
- Updated dependencies [12088f1]
- Updated dependencies [c10bbf5]
- Updated dependencies [eed78eb]
- Updated dependencies [0d58572]
- Updated dependencies [bd70ab6]
- Updated dependencies [875ee2c]
- Updated dependencies [4a0e6b7]
- Updated dependencies [cf14cbb]
- Updated dependencies [9251b22]
- Updated dependencies [e55bfd2]
- Updated dependencies [5a46f1c]
- Updated dependencies [a89510b]
- Updated dependencies [48f24c9]
- Updated dependencies [8d9a2c0]
  - @scalar/api-client@2.2.52
  - @scalar/components@0.13.26
  - @scalar/themes@0.9.69
  - @scalar/oas-utils@0.2.108
  - @scalar/code-highlight@0.0.23
  - @scalar/types@0.0.35
  - @scalar/openapi-parser@0.10.9
  - @scalar/openapi-types@0.1.9
  - @scalar/snippetz@0.2.15
  - @scalar/use-hooks@0.1.23
  - @scalar/use-toasts@0.7.9

## 1.25.122

### Patch Changes

- Updated dependencies [58a8efd]
  - @scalar/api-client@2.2.51

## 1.25.121

### Patch Changes

- e350f23: chore: code style
- 738d21c: chore: add brand to uids
- 459ad57: chore: remove active entities for prop drilling
- Updated dependencies [e350f23]
- Updated dependencies [e47a698]
- Updated dependencies [e47a698]
- Updated dependencies [debcb82]
- Updated dependencies [debcb82]
- Updated dependencies [738d21c]
- Updated dependencies [459ad57]
- Updated dependencies [e47a698]
  - @scalar/code-highlight@0.0.22
  - @scalar/openapi-parser@0.10.8
  - @scalar/openapi-types@0.1.8
  - @scalar/api-client@2.2.50
  - @scalar/components@0.13.25
  - @scalar/oas-utils@0.2.107
  - @scalar/snippetz@0.2.14
  - @scalar/themes@0.9.68
  - @scalar/types@0.0.34
  - @scalar/use-hooks@0.1.22
  - @scalar/use-toasts@0.7.9

## 1.25.120

### Patch Changes

- 25209ee: feat: markdown for the response description
- d2b7ca8: fix: renders arrays with discriminators four times instead of once
- Updated dependencies [c62884d]
- Updated dependencies [ed92564]
  - @scalar/api-client@2.2.49
  - @scalar/oas-utils@0.2.106

## 1.25.119

### Patch Changes

- Updated dependencies [453ed40]
- Updated dependencies [54fdfcb]
- Updated dependencies [825bc40]
- Updated dependencies [fa6afe8]
- Updated dependencies [8671902]
- Updated dependencies [1223c1f]
- Updated dependencies [7ce8d4c]
- Updated dependencies [4dedb68]
  - @scalar/api-client@2.2.48
  - @scalar/oas-utils@0.2.105
  - @scalar/types@0.0.33
  - @scalar/components@0.13.24
  - @scalar/code-highlight@0.0.21
  - @scalar/use-toasts@0.7.9
  - @scalar/use-hooks@0.1.21
  - @scalar/snippetz@0.2.13
  - @scalar/themes@0.9.67
  - @scalar/openapi-parser@0.10.7
  - @scalar/openapi-types@0.1.7

## 1.25.118

### Patch Changes

- 600ce16: fix: updates example request footer display logic
- 6e077ba: fix: enums in discriminators aren’t shown
- 305d084: refactor: use store to render example responses
- 4de3124: fix: can’t import type array e.g. `['string', 'null']`
- f2b082a: feat: add onLoaded event
- Updated dependencies [d028579]
- Updated dependencies [c5e9597]
- Updated dependencies [4de3124]
- Updated dependencies [bdddb12]
- Updated dependencies [69da9e0]
- Updated dependencies [f500435]
- Updated dependencies [da5cf08]
- Updated dependencies [b5727ef]
- Updated dependencies [c5e9597]
- Updated dependencies [4de3124]
- Updated dependencies [f9a75af]
- Updated dependencies [a515167]
- Updated dependencies [82c8f39]
- Updated dependencies [f9eee3f]
- Updated dependencies [b2a19ba]
- Updated dependencies [fa59538]
- Updated dependencies [34e6f52]
- Updated dependencies [bdddb12]
- Updated dependencies [d2165a8]
- Updated dependencies [4de3124]
- Updated dependencies [f2b082a]
  - @scalar/api-client@2.2.47
  - @scalar/openapi-parser@0.10.6
  - @scalar/components@0.13.23
  - @scalar/oas-utils@0.2.104
  - @scalar/types@0.0.32
  - @scalar/snippetz@0.2.12
  - @scalar/themes@0.9.66
  - @scalar/code-highlight@0.0.20
  - @scalar/use-hooks@0.1.20

## 1.25.117

### Patch Changes

- Updated dependencies [abc40ce]
- Updated dependencies [0b18abe]
- Updated dependencies [abc40ce]
- Updated dependencies [e4f11d8]
- Updated dependencies [2969dd0]
  - @scalar/api-client@2.2.46
  - @scalar/components@0.13.22

## 1.25.116

### Patch Changes

- 28f23d9: feat(components): create sidebar item components
- Updated dependencies [0f5df68]
- Updated dependencies [a30e7cc]
- Updated dependencies [ebde2b6]
- Updated dependencies [9f2ec32]
- Updated dependencies [937f791]
- Updated dependencies [227e8e3]
- Updated dependencies [9f2ec32]
- Updated dependencies [0babd51]
- Updated dependencies [28f23d9]
- Updated dependencies [4df540f]
  - @scalar/api-client@2.2.45
  - @scalar/oas-utils@0.2.103
  - @scalar/openapi-parser@0.10.5
  - @scalar/types@0.0.31
  - @scalar/components@0.13.21
  - @scalar/themes@0.9.65
  - @scalar/code-highlight@0.0.20
  - @scalar/use-hooks@0.1.19

## 1.25.115

### Patch Changes

- Updated dependencies [0d8b4ea]
  - @scalar/components@0.13.20
  - @scalar/api-client@2.2.44

## 1.25.114

### Patch Changes

- 2497761: fix: updates format example helper
- d1325d0: fix: hide auth in references when there's no schemes in the spec
- db3cf68: fix: include has prefix in heading ids
- f9bf5f1: feat(api-reference): implement rendering of `patternProperties`
- Updated dependencies [a34f834]
- Updated dependencies [26abf12]
- Updated dependencies [ef98b9c]
- Updated dependencies [a34f834]
- Updated dependencies [9c43ed7]
- Updated dependencies [26abf12]
- Updated dependencies [ebdf762]
- Updated dependencies [f9bf5f1]
  - @scalar/api-client@2.2.43
  - @scalar/oas-utils@0.2.102
  - @scalar/snippetz@0.2.11
  - @scalar/openapi-types@0.1.7
  - @scalar/types@0.0.30
  - @scalar/openapi-parser@0.10.4
  - @scalar/themes@0.9.64
  - @scalar/code-highlight@0.0.20
  - @scalar/components@0.13.19
  - @scalar/use-hooks@0.1.18

## 1.25.113

### Patch Changes

- Updated dependencies [aa6ff86]
  - @scalar/api-client@2.2.42

## 1.25.112

### Patch Changes

- be34e7d: feat: adds client server state usage in reference
- 2edbab2: fix: ensure add server button does not show on the references client server dropdown
- Updated dependencies [be34e7d]
- Updated dependencies [be34e7d]
- Updated dependencies [4e6f0eb]
- Updated dependencies [51f3177]
- Updated dependencies [42d08d7]
- Updated dependencies [42d08d7]
- Updated dependencies [2edbab2]
  - @scalar/oas-utils@0.2.101
  - @scalar/types@0.0.29
  - @scalar/api-client@2.2.41
  - @scalar/themes@0.9.63
  - @scalar/components@0.13.18
  - @scalar/openapi-parser@0.10.4
  - @scalar/code-highlight@0.0.20
  - @scalar/use-hooks@0.1.17

## 1.25.111

### Patch Changes

- Updated dependencies [6636051]
  - @scalar/api-client@2.2.40

## 1.25.110

### Patch Changes

- Updated dependencies [8d4ab54]
  - @scalar/api-client@2.2.39

## 1.25.109

### Patch Changes

- 09dee7e: fix: jumping on initial load for big specs
- 702c386: feat: add support for stability
- a4ec7fa: refactor: use request entity for TestRequestButton
- Updated dependencies [7a18a2d]
- Updated dependencies [12e7232]
- Updated dependencies [8b5d905]
- Updated dependencies [b0d5511]
- Updated dependencies [974234f]
- Updated dependencies [776a4e2]
- Updated dependencies [2ed681b]
- Updated dependencies [6400bfc]
- Updated dependencies [8665004]
- Updated dependencies [4f12fe4]
- Updated dependencies [702c386]
- Updated dependencies [901970f]
- Updated dependencies [6400bfc]
- Updated dependencies [a4ec7fa]
- Updated dependencies [5ab0663]
- Updated dependencies [f1f39b0]
- Updated dependencies [5ab0663]
- Updated dependencies [917214a]
- Updated dependencies [f1f39b0]
- Updated dependencies [776a4e2]
- Updated dependencies [42b58bf]
- Updated dependencies [2ed681b]
  - @scalar/api-client@2.2.38
  - @scalar/oas-utils@0.2.100
  - @scalar/components@0.13.17
  - @scalar/themes@0.9.62
  - @scalar/types@0.0.28
  - @scalar/code-highlight@0.0.20
  - @scalar/use-hooks@0.1.16
  - @scalar/openapi-parser@0.10.4

## 1.25.108

### Patch Changes

- Updated dependencies [9276103]
- Updated dependencies [de6cd98]
  - @scalar/api-client@2.2.37

## 1.25.107

### Patch Changes

- a871c83: fix(api-reference): add .introduction-section class to Introduction
- Updated dependencies [ca381b6]
- Updated dependencies [c803e2d]
- Updated dependencies [aac6c86]
- Updated dependencies [ca381b6]
  - @scalar/api-client@2.2.36
  - @scalar/oas-utils@0.2.99
  - @scalar/components@0.13.16

## 1.25.106

### Patch Changes

- 5501ee3: feat: render operation parameters from the store
- 6062a69: fix: only first entry in hidden tag is hidden from the reference
- 1bee104: fix: SSG/SSR builds break
- b552db5: feat: add url customization functions for references
- Updated dependencies [97d8981]
- Updated dependencies [1bee104]
- Updated dependencies [f9668c5]
- Updated dependencies [109e320]
- Updated dependencies [b552db5]
- Updated dependencies [f9668c5]
- Updated dependencies [b968e0f]
- Updated dependencies [b968e0f]
- Updated dependencies [406eb48]
- Updated dependencies [f1f8de9]
  - @scalar/components@0.13.15
  - @scalar/api-client@2.2.35
  - @scalar/code-highlight@0.0.20
  - @scalar/types@0.0.27
  - @scalar/oas-utils@0.2.98
  - @scalar/openapi-parser@0.10.4
  - @scalar/themes@0.9.61
  - @scalar/use-hooks@0.1.15

## 1.25.105

### Patch Changes

- Updated dependencies [ac86150]
  - @scalar/api-client@2.2.34

## 1.25.104

### Patch Changes

- ace02fe: fix: favors configuration integration in open client modal button
- 60cd6f1: feat: render the operation description from the new store
- 39df543: feat: flatten discriminators containing null
- e866487: feat(components): create dark light toggle components
- d2b1525: feat: version prefix
- Updated dependencies [2ad0407]
- Updated dependencies [ace02fe]
- Updated dependencies [60cd6f1]
- Updated dependencies [60cd6f1]
- Updated dependencies [e866487]
- Updated dependencies [6d03777]
- Updated dependencies [6d03777]
- Updated dependencies [7df4472]
- Updated dependencies [13333e6]
- Updated dependencies [64df4fc]
- Updated dependencies [08ac264]
- Updated dependencies [aff72f7]
- Updated dependencies [cb09e76]
- Updated dependencies [2ad0407]
  - @scalar/api-client@2.2.33
  - @scalar/components@0.13.14
  - @scalar/types@0.0.26
  - @scalar/use-hooks@0.1.14
  - @scalar/themes@0.9.60
  - @scalar/oas-utils@0.2.97
  - @scalar/openapi-types@0.1.6
  - @scalar/openapi-parser@0.10.4
  - @scalar/code-highlight@0.0.19

## 1.25.103

### Patch Changes

- f9f5bdb: feat: remove examples from responses
- Updated dependencies [d3199be]
  - @scalar/api-client@2.2.32

## 1.25.102

### Patch Changes

- 9e2e8be: fix: cookie parameters don’t show up
- 273e927: fix: removes schema example duplication
- 0642732: fix: adds collabsibility to one endpoint non default tag
- 58d5f6c: fix: shows enum value when there is only one
- Updated dependencies [731b037]
- Updated dependencies [5b26c75]
- Updated dependencies [eb50f99]
- Updated dependencies [b92b160]
- Updated dependencies [e77e959]
- Updated dependencies [30ae0df]
- Updated dependencies [e17ac68]
- Updated dependencies [ff3bdca]
- Updated dependencies [cf0e7b1]
- Updated dependencies [fdd1de7]
- Updated dependencies [8dce84f]
- Updated dependencies [197b7e1]
- Updated dependencies [ee22e40]
- Updated dependencies [7b4ab2c]
  - @scalar/api-client@2.2.31
  - @scalar/components@0.13.13
  - @scalar/oas-utils@0.2.96
  - @scalar/snippetz@0.2.10
  - @scalar/openapi-parser@0.10.3
  - @scalar/themes@0.9.59
  - @scalar/types@0.0.25
  - @scalar/code-highlight@0.0.19
  - @scalar/use-hooks@0.1.13

## 1.25.101

### Patch Changes

- Updated dependencies [1785304]
  - @scalar/api-client@2.2.30

## 1.25.100

### Patch Changes

- b291406: fix(api-client): redesign auth
- b291406: style: adds data table and server auth component fixtures
- c37fb70: style: displays property example in schemadisplays property example in schema
- Updated dependencies [4a2b0a4]
- Updated dependencies [b291406]
- Updated dependencies [66bc910]
- Updated dependencies [b291406]
- Updated dependencies [46dce72]
- Updated dependencies [58a2049]
  - @scalar/api-client@2.2.29
  - @scalar/use-toasts@0.7.8
  - @scalar/components@0.13.12
  - @scalar/use-hooks@0.1.12

## 1.25.99

### Patch Changes

- Updated dependencies [4f6ebab]
- Updated dependencies [794ae62]
  - @scalar/api-client@2.2.28
  - @scalar/components@0.13.11

## 1.25.98

### Patch Changes

- Updated dependencies [3156ecd]
  - @scalar/api-client@2.2.27
  - @scalar/oas-utils@0.2.95

## 1.25.97

### Patch Changes

- Updated dependencies [a36fada]
  - @scalar/oas-utils@0.2.94
  - @scalar/api-client@2.2.26

## 1.25.96

### Patch Changes

- Updated dependencies [00feb3e]
  - @scalar/api-client@2.2.25

## 1.25.95

### Patch Changes

- 6890d7e: fix: fix(api-reference): sets request server in request example hook
- bc8f883: fix: ensure spec exists before trying to create store
- Updated dependencies [6890d7e]
- Updated dependencies [ca2d98b]
- Updated dependencies [ca2d98b]
- Updated dependencies [6890d7e]
  - @scalar/api-client@2.2.24
  - @scalar/oas-utils@0.2.93

## 1.25.94

### Patch Changes

- 02b4201: fix(api-client): strict TS config (enable noUncheckedIndexedAccess)
- 9cf76af: fix: add immediete to load the workspace store
- Updated dependencies [02b4201]
  - @scalar/api-client@2.2.23
  - @scalar/oas-utils@0.2.92

## 1.25.93

### Patch Changes

- Updated dependencies [4619a8c]
  - @scalar/api-client@2.2.22

## 1.25.92

### Patch Changes

- fd80d43: fix(api-reference): correct `hash.value` encoding to ensure scrolling
- 47d1d82: feat: add debounce to client config update to improve perf
- Updated dependencies [9b3a053]
- Updated dependencies [46ebb44]
- Updated dependencies [d4b17f5]
  - @scalar/api-client@2.2.21
  - @scalar/components@0.13.10

## 1.25.91

### Patch Changes

- @scalar/api-client@2.2.20

## 1.25.90

### Patch Changes

- Updated dependencies [53d99b7]
  - @scalar/api-client@2.2.19

## 1.25.89

### Patch Changes

- 3c7d7dd: fix: reverts sets server variables values in client
- Updated dependencies [3c7d7dd]
- Updated dependencies [33c8393]
- Updated dependencies [3791738]
- Updated dependencies [33c8393]
- Updated dependencies [66905d2]
  - @scalar/api-client@2.2.18
  - @scalar/components@0.13.9
  - @scalar/openapi-parser@0.10.2
  - @scalar/oas-utils@0.2.91

## 1.25.88

### Patch Changes

- 6407b2b: feat(api-reference): extend font weights for links and sidebar items
- c65f3fc: fix: workspace store uses deprecated proxy attribute
- c65f3fc: feat: make it work in SSG environments
- c65f3fc: chore: remove RenderedReference export
- Updated dependencies [6407b2b]
- Updated dependencies [c65f3fc]
- Updated dependencies [c65f3fc]
  - @scalar/code-highlight@0.0.19
  - @scalar/themes@0.9.58
  - @scalar/api-client@2.2.17
  - @scalar/use-hooks@0.1.11
  - @scalar/components@0.13.8
  - @scalar/oas-utils@0.2.91

## 1.25.87

### Patch Changes

- Updated dependencies [875a04a]
  - @scalar/api-client@2.2.16

## 1.25.86

### Patch Changes

- c263aaf: feat: better deal with empty OpenAPI documents
- Updated dependencies [c263aaf]
- Updated dependencies [573d113]
- Updated dependencies [c263aaf]
  - @scalar/types@0.0.25
  - @scalar/oas-utils@0.2.90
  - @scalar/openapi-parser@0.10.1
  - @scalar/api-client@2.2.15
  - @scalar/themes@0.9.57
  - @scalar/code-highlight@0.0.18
  - @scalar/components@0.13.7
  - @scalar/use-hooks@0.1.10

## 1.25.85

### Patch Changes

- Updated dependencies [984e394]
- Updated dependencies [40ec239]
  - @scalar/api-client@2.2.14

## 1.25.84

### Patch Changes

- Updated dependencies [23daedd]
  - @scalar/api-client@2.2.13
  - @scalar/components@0.13.6
  - @scalar/themes@0.9.56
  - @scalar/code-highlight@0.0.18
  - @scalar/oas-utils@0.2.89
  - @scalar/use-hooks@0.1.9

## 1.25.83

### Patch Changes

- 7a2b32d: fix: hides dark mode toggle only if configured
- c78beda: fix: missing open in api client button

## 1.25.82

### Patch Changes

- bd84466: Removes hardcoded test prefix

## 1.25.81

### Patch Changes

- fbef0c3: feat: increases visible enum value item number
- fbef0c3: Adds support for hash prefixing. Requires manual control of useNavState.
- fbef0c3: fix(api-reference): correct anchor id encoding to ensure correct page scrolling #4173
- fbef0c3: fix: sets server variables values in client
- fbef0c3: chore: remove httpsnippet-lite
- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
  - @scalar/openapi-parser@0.10.0
  - @scalar/api-client@2.2.12
  - @scalar/snippetz@0.2.9
  - @scalar/types@0.0.24
  - @scalar/oas-utils@0.2.88
  - @scalar/themes@0.9.55
  - @scalar/code-highlight@0.0.18
  - @scalar/components@0.13.5
  - @scalar/use-hooks@0.1.8

## 1.25.80

### Patch Changes

- a109244: fix: operation server null check

## 1.25.79

### Patch Changes

- cbc70ae: fix: circular dependency
- eea1822: fix: adds server with variables to request example
- Updated dependencies [371a105]
- Updated dependencies [f2ec4f2]
- Updated dependencies [035d9af]
- Updated dependencies [8687842]
- Updated dependencies [8017ff9]
- Updated dependencies [e05c29f]
  - @scalar/api-client@2.2.11
  - @scalar/oas-utils@0.2.87

## 1.25.78

### Patch Changes

- Updated dependencies [749ebf1]
- Updated dependencies [6fef2f3]
- Updated dependencies [749ebf1]
- Updated dependencies [c761730]
- Updated dependencies [02e6a57]
  - @scalar/components@0.13.4
  - @scalar/openapi-parser@0.9.0
  - @scalar/api-client@2.2.10
  - @scalar/snippetz@0.2.8
  - @scalar/oas-utils@0.2.86

## 1.25.77

### Patch Changes

- 3eb0d11: feat: moved api-client auth into references
- Updated dependencies [3eb0d11]
- Updated dependencies [b66a85c]
- Updated dependencies [3eb0d11]
- Updated dependencies [62e80cd]
- Updated dependencies [bccfa3a]
- Updated dependencies [66c1573]
- Updated dependencies [b66a85c]
- Updated dependencies [b66a85c]
- Updated dependencies [b66a85c]
  - @scalar/api-client@2.2.9
  - @scalar/oas-utils@0.2.86
  - @scalar/components@0.13.3

## 1.25.76

### Patch Changes

- Updated dependencies [f2ec59d]
  - @scalar/api-client@2.2.8

## 1.25.75

### Patch Changes

- f955985: fix: favors use event listener for meta k command
- c2be791: fix: watches text input to fuse search
- Updated dependencies [a90d827]
- Updated dependencies [57b5e5d]
- Updated dependencies [d0adebf]
- Updated dependencies [c2be791]
- Updated dependencies [3b4a788]
- Updated dependencies [3b4a788]
- Updated dependencies [f4440f5]
- Updated dependencies [4c5be96]
- Updated dependencies [4c5be96]
  - @scalar/api-client@2.2.7
  - @scalar/components@0.13.2
  - @scalar/snippetz@0.2.7
  - @scalar/oas-utils@0.2.85

## 1.25.74

### Patch Changes

- 13432e7: feat: fall back to the API reference URL for the import
- Updated dependencies [b744324]
- Updated dependencies [0804d6b]
- Updated dependencies [0076308]
- Updated dependencies [9b4f85d]
- Updated dependencies [13432e7]
  - @scalar/api-client@2.2.6
  - @scalar/oas-utils@0.2.84

## 1.25.73

### Patch Changes

- e199e9b: feat: updates chevron down icon
- e199e9b: feat: updates add icon
- ab5f0a0: style: enhances section header long content
- c2f5f08: feat: adds hideClientButton option configuration
- ab5f0a0: fix: classic layout responsiveness
- Updated dependencies [e199e9b]
- Updated dependencies [4a72149]
- Updated dependencies [e199e9b]
- Updated dependencies [f524411]
- Updated dependencies [e199e9b]
- Updated dependencies [10c01b2]
- Updated dependencies [10c9016]
- Updated dependencies [e199e9b]
- Updated dependencies [31cb86b]
- Updated dependencies [c2f5f08]
- Updated dependencies [1f730c6]
- Updated dependencies [b11294c]
- Updated dependencies [f30ce11]
- Updated dependencies [8958af0]
  - @scalar/components@0.13.1
  - @scalar/snippetz@0.2.6
  - @scalar/code-highlight@0.0.18
  - @scalar/api-client@2.2.5
  - @scalar/oas-utils@0.2.83
  - @scalar/types@0.0.23
  - @scalar/themes@0.9.54
  - @scalar/use-hooks@0.1.7

## 1.25.72

### Patch Changes

- 7605d6f: feat: add error boundary component
- c9b6873: feat: moved hidden client config to apiReferenceLayout
- baaad1c: refactor: deprecated the `proxy` configuration attribute, and use `proxyUrl` everywhere
- c984ac8: feat(api-reference): displays path server in request example
- Updated dependencies [ae0555b]
- Updated dependencies [2dd6aa3]
- Updated dependencies [6389557]
- Updated dependencies [7605d6f]
- Updated dependencies [d08a7ae]
- Updated dependencies [baaad1c]
- Updated dependencies [80ee5e0]
- Updated dependencies [642d112]
- Updated dependencies [c984ac8]
- Updated dependencies [7278742]
- Updated dependencies [bae9997]
- Updated dependencies [3ca88dc]
- Updated dependencies [f6cd5ed]
  - @scalar/snippetz@0.2.5
  - @scalar/components@0.13.0
  - @scalar/oas-utils@0.2.82
  - @scalar/api-client@2.2.4
  - @scalar/types@0.0.22
  - @scalar/themes@0.9.53
  - @scalar/code-highlight@0.0.17
  - @scalar/use-hooks@0.1.6

## 1.25.71

### Patch Changes

- Updated dependencies [1fa0d20]
  - @scalar/themes@0.9.52
  - @scalar/api-client@2.2.3
  - @scalar/code-highlight@0.0.17
  - @scalar/components@0.12.76
  - @scalar/oas-utils@0.2.81
  - @scalar/use-hooks@0.1.5

## 1.25.70

### Patch Changes

- 8004539: fix: response have been doubled
- 9d23f95: refactor: make the Operations component a feature
- 9002259: style: font size fixtures
- Updated dependencies [794a50d]
- Updated dependencies [85a9aea]
- Updated dependencies [9d23f95]
- Updated dependencies [91123e8]
- Updated dependencies [6140275]
- Updated dependencies [9002259]
  - @scalar/api-client@2.2.2
  - @scalar/types@0.0.21
  - @scalar/themes@0.9.51
  - @scalar/components@0.12.75
  - @scalar/code-highlight@0.0.17
  - @scalar/oas-utils@0.2.80
  - @scalar/use-hooks@0.1.4

## 1.25.69

### Patch Changes

- 1b06f64: fix(api-reference): conflicting styles with bulma, galaxy bug on docs
- fda0e5c: fix(api-reference): missing section borders and card-form border
- Updated dependencies [5da67b2]
- Updated dependencies [6b0d817]
- Updated dependencies [6b0d817]
- Updated dependencies [6c843e6]
- Updated dependencies [324834d]
- Updated dependencies [1b06f64]
- Updated dependencies [8066c8c]
- Updated dependencies [6dd7eda]
  - @scalar/api-client@2.2.1
  - @scalar/components@0.12.74
  - @scalar/code-highlight@0.0.16
  - @scalar/themes@0.9.50
  - @scalar/oas-utils@0.2.79
  - @scalar/use-hooks@0.1.3

## 1.25.68

### Patch Changes

- daa2663: feat: split out the router based computed values from the store into its own store
- f67c3bc: feat: add framework themes
- Updated dependencies [d379b81]
- Updated dependencies [daa2663]
- Updated dependencies [f67c3bc]
- Updated dependencies [28a6b05]
- Updated dependencies [37abd4f]
- Updated dependencies [37abd4f]
  - @scalar/themes@0.9.49
  - @scalar/api-client@2.2.0
  - @scalar/oas-utils@0.2.78
  - @scalar/types@0.0.20
  - @scalar/components@0.12.73
  - @scalar/code-highlight@0.0.15
  - @scalar/use-hooks@0.1.2

## 1.25.67

### Patch Changes

- 594a96c: fix: wrap property heading and detail
- 0adbfd5: feat(use-hooks): add useBreakpoint hook
- 9b4def7: feat: adds use example store
- 2a6117e: feat(use-hooks): add computed dark light mode
- Updated dependencies [cb3e89f]
- Updated dependencies [0adbfd5]
- Updated dependencies [98e9cb2]
- Updated dependencies [9b4def7]
- Updated dependencies [44a7100]
- Updated dependencies [12fed75]
- Updated dependencies [1e3214c]
- Updated dependencies [2a6117e]
  - @scalar/api-client@2.1.52
  - @scalar/use-hooks@0.1.1
  - @scalar/openapi-parser@0.8.10
  - @scalar/oas-utils@0.2.77
  - @scalar/components@0.12.72

## 1.25.66

### Patch Changes

- Updated dependencies [7abe0f9]
  - @scalar/components@0.12.71
  - @scalar/api-client@2.1.51

## 1.25.65

### Patch Changes

- bfad6dc: feat(use-hooks): create @scalar/use-hooks with useColorMode and useClipboard
- c8fae11: fix(components): cleanup ScalarMenu and ScalarListbox
- 6894b7d: feat: omits empty and optional properties from example request
- Updated dependencies [bfad6dc]
- Updated dependencies [c8fae11]
- Updated dependencies [6894b7d]
- Updated dependencies [c87353e]
- Updated dependencies [c3d9f3c]
  - @scalar/api-client@2.1.50
  - @scalar/components@0.12.70
  - @scalar/use-hooks@0.1.0
  - @scalar/oas-utils@0.2.76

## 1.25.64

### Patch Changes

- 49ccdee: refactor: updates regexHelpers
- 49ccdee: fix: base url server variables
- Updated dependencies [49ccdee]
- Updated dependencies [45342e3]
- Updated dependencies [0a34402]
- Updated dependencies [d0c93f5]
- Updated dependencies [8b54fac]
  - @scalar/api-client@2.1.49
  - @scalar/oas-utils@0.2.75
  - @scalar/components@0.12.69

## 1.25.63

### Patch Changes

- ac55d0f: chore: remove time logging for the search index
- Updated dependencies [b5c1982]
- Updated dependencies [ac55d0f]
- Updated dependencies [0c07766]
- Updated dependencies [bdb48b0]
- Updated dependencies [7f1bd17]
  - @scalar/api-client@2.1.48
  - @scalar/components@0.12.68
  - @scalar/oas-utils@0.2.74
  - @scalar/themes@0.9.48
  - @scalar/code-highlight@0.0.15

## 1.25.62

### Patch Changes

- ca05270: style: updates introduction card server description
- Updated dependencies [b717102]
- Updated dependencies [82f7c35]
- Updated dependencies [b717102]
- Updated dependencies [8610c74]
- Updated dependencies [af47a3e]
- Updated dependencies [3421489]
- Updated dependencies [766a1fd]
  - @scalar/api-client@2.1.47
  - @scalar/oas-utils@0.2.73
  - @scalar/components@0.12.67

## 1.25.61

### Patch Changes

- Updated dependencies [4bcaa75]
- Updated dependencies [ecdf18d]
- Updated dependencies [caa45c9]
- Updated dependencies [9eb6650]
- Updated dependencies [4a3c873]
- Updated dependencies [c98a99c]
- Updated dependencies [15a47e6]
- Updated dependencies [576e94a]
- Updated dependencies [09a6fba]
- Updated dependencies [be50225]
- Updated dependencies [0a0ca71]
  - @scalar/oas-utils@0.2.72
  - @scalar/api-client@2.1.46
  - @scalar/components@0.12.66

## 1.25.60

### Patch Changes

- a40999d: chore: added type safety rule noUncheckedIndexedAccess
- b89da58: fix: ingest base server URL and use it in the api client
- Updated dependencies [a40999d]
- Updated dependencies [b89da58]
- Updated dependencies [3300d5b]
  - @scalar/code-highlight@0.0.15
  - @scalar/oas-utils@0.2.71
  - @scalar/themes@0.9.47
  - @scalar/api-client@2.1.45
  - @scalar/components@0.12.65
  - @scalar/openapi-parser@0.8.9
  - @scalar/openapi-types@0.1.5
  - @scalar/snippetz@0.2.4
  - @scalar/types@0.0.19
  - @scalar/use-toasts@0.7.7

## 1.25.59

### Patch Changes

- f9808d3: chore: remove unused dependencies
- Updated dependencies [c3e76d9]
- Updated dependencies [757fade]
- Updated dependencies [a607115]
- Updated dependencies [79d33da]
  - @scalar/api-client@2.1.44
  - @scalar/oas-utils@0.2.70
  - @scalar/openapi-parser@0.8.9
  - @scalar/openapi-types@0.1.5
  - @scalar/types@0.0.19
  - @scalar/themes@0.9.46
  - @scalar/code-highlight@0.0.14
  - @scalar/components@0.12.64

## 1.25.58

### Patch Changes

- 132997b: chore: remove unnecessary svg attribute
- Updated dependencies [a0421dd]
- Updated dependencies [8c5d767]
- Updated dependencies [359ee2d]
- Updated dependencies [6a2ec39]
  - @scalar/api-client@2.1.43
  - @scalar/oas-utils@0.2.69

## 1.25.57

### Patch Changes

- Updated dependencies [dab543e]
  - @scalar/oas-utils@0.2.68
  - @scalar/api-client@2.1.42

## 1.25.56

### Patch Changes

- Updated dependencies [823c14d]
- Updated dependencies [997cd35]
  - @scalar/api-client@2.1.41
  - @scalar/oas-utils@0.2.67

## 1.25.55

### Patch Changes

- 5d8c90b: fix: api references jumping in next.js
- f764640: fix(api-reference): reflect hidden http clients and custom examples
- Updated dependencies [db4a4b7]
- Updated dependencies [c63ab07]
- Updated dependencies [c929284]
- Updated dependencies [2275977]
- Updated dependencies [e044d78]
- Updated dependencies [3a0c367]
- Updated dependencies [89a2cc7]
- Updated dependencies [e461e5b]
  - @scalar/api-client@2.1.40
  - @scalar/oas-utils@0.2.66

## 1.25.54

### Patch Changes

- Updated dependencies [bd8e253]
- Updated dependencies [b9b42f6]
  - @scalar/api-client@2.1.39

## 1.25.53

### Patch Changes

- fb798c8: chore: make OpenAPI document URLs the default, deprecated `content`
- cf4e9c4: fix(components): resize and scroll scalar listbox and dropdown
- 6108625: feat: adds disclosure button on enum values
- cfe9b85: fix: added safe parsing for oauth examples
- 6599473: fix: arrays with allOf items render invalid examples
- bb3dc9d: fix(api-reference): improve endpoint and tag accessibility
- 0e19781: feat: fix reactivitiy of references + client
- ac0f8f1: fix: fixtures schema properties margin
- Updated dependencies [fb798c8]
- Updated dependencies [cf4e9c4]
- Updated dependencies [3bec045]
- Updated dependencies [743474e]
- Updated dependencies [743474e]
- Updated dependencies [cfe9b85]
- Updated dependencies [0fb3a41]
- Updated dependencies [417e0c7]
- Updated dependencies [4d45f7b]
- Updated dependencies [6599473]
- Updated dependencies [bb3dc9d]
- Updated dependencies [0e19781]
  - @scalar/types@0.0.18
  - @scalar/api-client@2.1.38
  - @scalar/components@0.12.63
  - @scalar/oas-utils@0.2.65
  - @scalar/themes@0.9.45
  - @scalar/object-utils@1.1.11
  - @scalar/code-highlight@0.0.14

## 1.25.52

### Patch Changes

- Updated dependencies [931106f]
  - @scalar/oas-utils@0.2.64
  - @scalar/api-client@2.1.37

## 1.25.51

### Patch Changes

- 369c2c2: style(api-reference): auth font size and color
- ada8545: feat: add the sidebar button
- 56a48d1: style(api-reference): fix font sizes of read only and property detail values
- ada8545: feat: add the sidebar button
- Updated dependencies [84bd664]
- Updated dependencies [ad12c56]
- Updated dependencies [ada8545]
- Updated dependencies [86104fd]
  - @scalar/api-client@2.1.36
  - @scalar/components@0.12.62
  - @scalar/themes@0.9.44
  - @scalar/oas-utils@0.2.63
  - @scalar/code-highlight@0.0.14

## 1.25.50

### Patch Changes

- 77256f4: fix: add optional chaining to target replacement in httpSnippetLiteTargetKey
- Updated dependencies [9f9c5b7]
- Updated dependencies [15b6082]
- Updated dependencies [097ab40]
- Updated dependencies [9affbe3]
- Updated dependencies [277f95c]
- Updated dependencies [197e3ae]
  - @scalar/api-client@2.1.35
  - @scalar/oas-utils@0.2.62
  - @scalar/components@0.12.61
  - @scalar/themes@0.9.43
  - @scalar/code-highlight@0.0.14

## 1.25.49

### Patch Changes

- 5995f57: feat: prepare references for the client auth
- a265153: fix(api-reference): sidebar a11y improvements
- 69bda25: feat: synced up client auth with references
- Updated dependencies [5995f57]
- Updated dependencies [7323370]
- Updated dependencies [4c1536d]
- Updated dependencies [d7a6c55]
- Updated dependencies [d7a6c55]
- Updated dependencies [d7a6c55]
- Updated dependencies [2456afa]
- Updated dependencies [69bda25]
  - @scalar/api-client@2.1.34
  - @scalar/openapi-parser@0.8.8
  - @scalar/oas-utils@0.2.61
  - @scalar/themes@0.9.42
  - @scalar/code-highlight@0.0.14
  - @scalar/components@0.12.60

## 1.25.48

### Patch Changes

- Updated dependencies [7700c50]
  - @scalar/components@0.12.59
  - @scalar/api-client@2.1.33

## 1.25.47

### Patch Changes

- 70846c1: style(api-reference): required stringe orange color
- 3e2b1e1: style: updates authentication form radiuses
- Updated dependencies [4ccbb6b]
- Updated dependencies [85a1815]
- Updated dependencies [a12857f]
- Updated dependencies [b500de2]
- Updated dependencies [294fde8]
- Updated dependencies [0706bc4]
- Updated dependencies [86a3a82]
- Updated dependencies [48afb7c]
  - @scalar/api-client@2.1.32

## 1.25.46

### Patch Changes

- b4a93ab: fix: tag typography and intro type
- Updated dependencies [b4a93ab]
  - @scalar/code-highlight@0.0.14
  - @scalar/components@0.12.58
  - @scalar/api-client@2.1.31

## 1.25.45

### Patch Changes

- Updated dependencies [2b540b9]
- Updated dependencies [6ecb7cc]
- Updated dependencies [32ad241]
  - @scalar/openapi-types@0.1.4
  - @scalar/api-client@2.1.30
  - @scalar/components@0.12.57
  - @scalar/oas-utils@0.2.60
  - @scalar/openapi-parser@0.8.7
  - @scalar/types@0.0.17
  - @scalar/themes@0.9.41
  - @scalar/code-highlight@0.0.13

## 1.25.44

### Patch Changes

- Updated dependencies [c658a7a]
- Updated dependencies [d51d303]
  - @scalar/api-client@2.1.29

## 1.25.43

### Patch Changes

- Updated dependencies [dea4f88]
  - @scalar/api-client@2.1.28

## 1.25.42

### Patch Changes

- 6bbb815: fix(api-reference): search modal a11y improvements
- Updated dependencies [4e50d65]
- Updated dependencies [4e50d65]
- Updated dependencies [4e50d65]
- Updated dependencies [4e50d65]
- Updated dependencies [4e50d65]
- Updated dependencies [6bbb815]
- Updated dependencies [4e50d65]
  - @scalar/components@0.12.56
  - @scalar/api-client@2.1.27
  - @scalar/oas-utils@0.2.59
  - @scalar/themes@0.9.40
  - @scalar/code-highlight@0.0.13

## 1.25.41

### Patch Changes

- a80a931: fix: command palette modal overflow
- Updated dependencies [8223e31]
- Updated dependencies [f8b81ee]
- Updated dependencies [9e769df]
- Updated dependencies [a80a931]
  - @scalar/api-client@2.1.26

## 1.25.40

### Patch Changes

- Updated dependencies [4722da1]
  - @scalar/themes@0.9.39
  - @scalar/api-client@2.1.25
  - @scalar/code-highlight@0.0.13
  - @scalar/components@0.12.55
  - @scalar/oas-utils@0.2.58

## 1.25.39

### Patch Changes

- Updated dependencies [8f4b4a2]
  - @scalar/api-client@2.1.24

## 1.25.38

### Patch Changes

- dbbe38f: feat: add framework identifier for debugging purposes
- 59d3931: chore: remove unused dependencies
- Updated dependencies [5cb5cdf]
- Updated dependencies [971c04c]
- Updated dependencies [75f84f8]
- Updated dependencies [3800b54]
- Updated dependencies [6394a5d]
- Updated dependencies [dbbe38f]
- Updated dependencies [59d3931]
- Updated dependencies [2173073]
- Updated dependencies [c379e5a]
- Updated dependencies [aebac4e]
- Updated dependencies [4b8b611]
- Updated dependencies [4738228]
  - @scalar/api-client@2.1.23
  - @scalar/components@0.12.55
  - @scalar/openapi-parser@0.8.7
  - @scalar/types@0.0.16
  - @scalar/themes@0.9.38
  - @scalar/oas-utils@0.2.57
  - @scalar/code-highlight@0.0.13

## 1.25.37

### Patch Changes

- 0c34a18: chore: updated vue package to 3.5
- Updated dependencies [b8f9a95]
- Updated dependencies [8759e7f]
- Updated dependencies [0c34a18]
  - @scalar/api-client@2.1.22
  - @scalar/oas-utils@0.2.56
  - @scalar/openapi-types@0.1.3
  - @scalar/code-highlight@0.0.13
  - @scalar/use-tooltip@1.0.3
  - @scalar/components@0.12.54
  - @scalar/use-toasts@0.7.7
  - @scalar/openapi-parser@0.8.6
  - @scalar/types@0.0.15
  - @scalar/themes@0.9.37

## 1.25.36

## 1.25.35

### Patch Changes

- Updated dependencies [f935fad]
  - @scalar/components@0.12.53
  - @scalar/api-client@2.1.21

## 1.25.34

### Patch Changes

- e57b9a9: fix(api-reference): render tags in tag group order if set
- Updated dependencies [0ddd4f3]
- Updated dependencies [deb13b9]
- Updated dependencies [b99799e]
  - @scalar/api-client@2.1.20
  - @scalar/components@0.12.52
  - @scalar/oas-utils@0.2.55

## 1.25.33

### Patch Changes

- 0da6063: chore: add tailwind
- 1d815d4: fix: download is triggered twice
- 3db9355: feat: upgrade Swagger 2.0 securityDefinitions
- 8e31ccd: fix: lazyLoading content jump
- 2ff5905: chore: cache results of getExampleFromSchema
- Updated dependencies [e5ee02f]
- Updated dependencies [d064a78]
- Updated dependencies [3db9355]
- Updated dependencies [8da2152]
- Updated dependencies [2a77f7b]
- Updated dependencies [2ff5905]
- Updated dependencies [9a2d5ca]
- Updated dependencies [d02d70c]
- Updated dependencies [e911047]
- Updated dependencies [d02d70c]
- Updated dependencies [9a2d5ca]
  - @scalar/api-client@2.1.19
  - @scalar/openapi-parser@0.8.6
  - @scalar/oas-utils@0.2.54
  - @scalar/code-highlight@0.0.12
  - @scalar/openapi-types@0.1.2
  - @scalar/snippetz@0.2.4
  - @scalar/types@0.0.14
  - @scalar/themes@0.9.36
  - @scalar/components@0.12.51
  - @scalar/use-toasts@0.7.6
  - @scalar/use-tooltip@1.0.2

## 1.25.32

### Patch Changes

- 46a55ae: feat(api-client): improve client import ux
- 90e4baf: fix(api-reference): show path and test request when hiddenClients is true
- b26144c: fix(themes): remove variables from theme layer and move selection to default (base) theme
- Updated dependencies [7c2e291]
- Updated dependencies [46a55ae]
- Updated dependencies [5d996a8]
- Updated dependencies [b26144c]
  - @scalar/api-client@2.1.18
  - @scalar/oas-utils@0.2.53
  - @scalar/themes@0.9.35
  - @scalar/code-highlight@0.0.11
  - @scalar/components@0.12.50

## 1.25.31

### Patch Changes

- Updated dependencies [8396e92]
- Updated dependencies [6279c59]
- Updated dependencies [5581a28]
  - @scalar/api-client@2.1.17

## 1.25.30

### Patch Changes

- Updated dependencies [c9a0d57]
  - @scalar/api-client@2.1.16

## 1.25.29

### Patch Changes

- 9dc2ab7: feat: new `operationsSorter` option
- Updated dependencies [9dc2ab7]
  - @scalar/types@0.0.13
  - @scalar/api-client@2.1.15
  - @scalar/oas-utils@0.2.52
  - @scalar/themes@0.9.34
  - @scalar/code-highlight@0.0.11
  - @scalar/components@0.12.50

## 1.25.28

### Patch Changes

- Updated dependencies [dea7b57]
- Updated dependencies [008eca4]
- Updated dependencies [9ba2c9f]
  - @scalar/api-client@2.1.14

## 1.25.27

### Patch Changes

- Updated dependencies [cebca7a]
- Updated dependencies [3b12248]
- Updated dependencies [a78b0a6]
  - @scalar/api-client@2.1.13

## 1.25.26

### Patch Changes

- 3ded00b: fix(api-references): sync selected server state with api client modal
- 040ca78: fix: show oauth code authorization
- 94b8ffd: fix(api-reference): check if default value is undefined instead of falsy
- Updated dependencies [513e0ad]
- Updated dependencies [8f12149]
- Updated dependencies [5127a37]
- Updated dependencies [3ded00b]
- Updated dependencies [1026d81]
- Updated dependencies [983a5e4]
- Updated dependencies [aee166c]
- Updated dependencies [aa39741]
- Updated dependencies [07b5439]
- Updated dependencies [513e0ad]
- Updated dependencies [ef49617]
- Updated dependencies [4a78aae]
  - @scalar/components@0.12.50
  - @scalar/types@0.0.12
  - @scalar/api-client@2.1.12
  - @scalar/themes@0.9.33
  - @scalar/openapi-parser@0.8.5
  - @scalar/oas-utils@0.2.51
  - @scalar/code-highlight@0.0.11

## 1.25.25

### Patch Changes

- Updated dependencies [9b010e6]
- Updated dependencies [d8baf4e]
- Updated dependencies [8554e60]
- Updated dependencies [d8baf4e]
- Updated dependencies [b4d1e1b]
- Updated dependencies [9057781]
- Updated dependencies [d9ff13e]
  - @scalar/api-client@2.1.11
  - @scalar/components@0.12.49
  - @scalar/oas-utils@0.2.50

## 1.25.24

### Patch Changes

- Updated dependencies [3647181]
- Updated dependencies [e22c6ce]
  - @scalar/api-client@2.1.10

## 1.25.23

### Patch Changes

- e4b326e: feat: support for multiple examples in schemas
- 963b9cd: fix: removed global listeners to prevent random jumping bug
- cd8ba1c: feat: added setting of initial security schemes in the client
- e4b326e: fix(api-reference): show examples in models section
- Updated dependencies [963b9cd]
- Updated dependencies [cd8ba1c]
- Updated dependencies [8b6633d]
- Updated dependencies [fb0d9a3]
  - @scalar/api-client@2.1.9
  - @scalar/oas-utils@0.2.49

## 1.25.22

### Patch Changes

- Updated dependencies [f961940]
- Updated dependencies [f961940]
- Updated dependencies [dc20180]
- Updated dependencies [70857ed]
  - @scalar/types@0.0.11
  - @scalar/themes@0.9.32
  - @scalar/api-client@2.1.8
  - @scalar/components@0.12.48
  - @scalar/oas-utils@0.2.48
  - @scalar/code-highlight@0.0.11

## 1.25.21

### Patch Changes

- ba40c63: fix: css missing comma

## 1.25.20

## 1.25.19

### Patch Changes

- Updated dependencies [96c921c]
  - @scalar/openapi-parser@0.8.4
  - @scalar/api-client@2.1.7
  - @scalar/oas-utils@0.2.47

## 1.25.18

### Patch Changes

- fdecdb4: fix: search results scroll to wrong position
- Updated dependencies [ca00556]
- Updated dependencies [2b8ce6c]
- Updated dependencies [3c098f9]
- Updated dependencies [9aa4562]
- Updated dependencies [7beeef3]
- Updated dependencies [d22523e]
- Updated dependencies [40850bb]
- Updated dependencies [c92cfa0]
- Updated dependencies [cdb8f55]
  - @scalar/api-client@2.1.6
  - @scalar/oas-utils@0.2.47
  - @scalar/components@0.12.47
  - @scalar/themes@0.9.31
  - @scalar/code-highlight@0.0.11
  - @scalar/types@0.0.10

## 1.25.17

### Patch Changes

- Updated dependencies [2b75354]
- Updated dependencies [437d54d]
  - @scalar/oas-utils@0.2.46
  - @scalar/api-client@2.1.5

## 1.25.16

### Patch Changes

- Updated dependencies [b856652]
- Updated dependencies [2bab01a]
  - @scalar/api-client@2.1.4
  - @scalar/components@0.12.46

## 1.25.15

### Patch Changes

- c1d39c5: fix: remove trailing slash in examples and in client for server
- Updated dependencies [ddeaada]
- Updated dependencies [c1d39c5]
- Updated dependencies [71278e1]
  - @scalar/api-client@2.1.3
  - @scalar/oas-utils@0.2.45

## 1.25.14

### Patch Changes

- Updated dependencies [feb6960]
  - @scalar/api-client@2.1.2

## 1.25.13

### Patch Changes

- 9486091: fix: respect the proxy url config
- Updated dependencies [9351a90]
- Updated dependencies [9486091]
  - @scalar/api-client@2.1.1

## 1.25.12

### Patch Changes

- 099233d: fix: request example code works for some examples only
- 9d88423: feat: added one way auth sync from references to client
- e15b021: feat: render deeply nested schemas, but not circular references
- Updated dependencies [b8fdc19]
- Updated dependencies [18c58af]
- Updated dependencies [dd06d00]
- Updated dependencies [7e5dfbb]
- Updated dependencies [641c1ec]
- Updated dependencies [b8fdc19]
- Updated dependencies [9d88423]
- Updated dependencies [88a4ec3]
- Updated dependencies [674922f]
- Updated dependencies [86e1f46]
- Updated dependencies [44f3300]
- Updated dependencies [7df5770]
- Updated dependencies [a08aa37]
- Updated dependencies [e15b021]
- Updated dependencies [9269f5a]
- Updated dependencies [73f728e]
- Updated dependencies [ee22a82]
- Updated dependencies [b8fdc19]
- Updated dependencies [a002783]
- Updated dependencies [9cd23e3]
- Updated dependencies [c030024]
- Updated dependencies [6fd83dc]
- Updated dependencies [121bc7e]
  - @scalar/api-client@2.1.0
  - @scalar/oas-utils@0.2.44
  - @scalar/openapi-parser@0.8.3
  - @scalar/components@0.12.45
  - @scalar/themes@0.9.30
  - @scalar/code-highlight@0.0.11
  - @scalar/types@0.0.9

## 1.25.11

### Patch Changes

- e6cc267: fix: server description color style
- 0fc3460: fix(api-reference): only clamp endpoint descriptions
- dc9aff2: refactor: move `ExampleResponses` component to the features folder
- Updated dependencies [0fc3460]
- Updated dependencies [c577cde]
- Updated dependencies [e9253af]
- Updated dependencies [dc9aff2]
- Updated dependencies [5c16ded]
- Updated dependencies [6bb85a5]
- Updated dependencies [dc9aff2]
  - @scalar/components@0.12.44
  - @scalar/themes@0.9.29
  - @scalar/api-client@2.0.64
  - @scalar/openapi-types@0.1.1
  - @scalar/snippetz@0.2.3
  - @scalar/openapi-parser@0.8.2
  - @scalar/types@0.0.8
  - @scalar/code-highlight@0.0.11
  - @scalar/oas-utils@0.2.43

## 1.25.10

### Patch Changes

- f8920be: fix: hide test icon in operation accordion
- a07cfc8: feat: allow to hide the Test Request button
- 1e41dfe: fix: adds endpoints description collapse state
- 7d988b6: fix: anchor models and webhooks offset
- 023ca15: feat: adds favicon configuration
- 85872b6: feat: allow to hide search sidebar
- ad89ca3: fix: autprefixer warnings
- Updated dependencies [a07cfc8]
- Updated dependencies [5483fc3]
- Updated dependencies [1e41dfe]
- Updated dependencies [023ca15]
- Updated dependencies [85872b6]
- Updated dependencies [ad89ca3]
  - @scalar/types@0.0.7
  - @scalar/oas-utils@0.2.42
  - @scalar/components@0.12.43
  - @scalar/use-toasts@0.7.6
  - @scalar/api-client@2.0.63

## 1.25.9

### Patch Changes

- f931ac7: fix: displays variable in curly braces when empty
- ae421ea: feat: add ExampleRequest embed
- 8ac7d00: style: no italic for the path variable
- Updated dependencies [5bd8337]
- Updated dependencies [f931ac7]
- Updated dependencies [48d7ad5]
  - @scalar/openapi-parser@0.8.1
  - @scalar/oas-utils@0.2.41
  - @scalar/snippetz@0.2.2
  - @scalar/api-client@2.0.62

## 1.25.8

### Patch Changes

- 7595fc5: chore: migrate @scalar/snippetz to scalar/scalar
- 18744d4: feat(api-reference): lazy loading collapsible webhooks
- e67f5a8: chore(api-client): removed axios dependency
- 725dfa0: feat: download from OpenAPI document URL (if available)
- fdd6d16: fix: authentication form submits on enter
- Updated dependencies [b4f9f97]
- Updated dependencies [7595fc5]
- Updated dependencies [0afb293]
- Updated dependencies [4b52f29]
- Updated dependencies [294ba08]
- Updated dependencies [b4f9f97]
- Updated dependencies [18744d4]
- Updated dependencies [e67f5a8]
- Updated dependencies [b4f9f97]
- Updated dependencies [044fd7d]
- Updated dependencies [b4f9f97]
- Updated dependencies [b63be39]
- Updated dependencies [b231e7d]
- Updated dependencies [152c016]
- Updated dependencies [b4f9f97]
  - @scalar/openapi-parser@0.8.0
  - @scalar/snippetz@0.2.1
  - @scalar/oas-utils@0.2.40
  - @scalar/api-client@2.0.61
  - @scalar/code-highlight@0.0.11
  - @scalar/openapi-types@0.1.0
  - @scalar/components@0.12.42
  - @scalar/types@0.0.6

## 1.25.7

### Patch Changes

- f8f8787: style(api-reference): search modal deprecated endpoint
- Updated dependencies [9e8d40d]
- Updated dependencies [80a3c46]
- Updated dependencies [c02202c]
- Updated dependencies [c02202c]
  - @scalar/components@0.12.41
  - @scalar/themes@0.9.28
  - @scalar/api-client@2.0.60
  - @scalar/code-highlight@0.0.10
  - @scalar/oas-utils@0.2.39
  - @scalar/types@0.0.5

## 1.25.6

### Patch Changes

- 5138b03: feat(api-reference): collapse models by default
- Updated dependencies [bbe5b49]
- Updated dependencies [bbe5b49]
  - @scalar/api-client@2.0.59
  - @scalar/components@0.12.40

## 1.25.5

### Patch Changes

- Updated dependencies [1c3de0e]
- Updated dependencies [857380d]
- Updated dependencies [ab8c4d7]
- Updated dependencies [9bc0ae7]
- Updated dependencies [a792002]
- Updated dependencies [8d615dc]
- Updated dependencies [bb13304]
- Updated dependencies [9bc0ae7]
- Updated dependencies [8f24069]
  - @scalar/api-client@2.0.58
  - @scalar/components@0.12.39
  - @scalar/themes@0.9.27
  - @scalar/code-highlight@0.0.10
  - @scalar/oas-utils@0.2.38
  - @scalar/types@0.0.4

## 1.25.4

### Patch Changes

- abb8ddd: fix(themes): always show obtrusive scrollbars
- Updated dependencies [6babe66]
- Updated dependencies [abb8ddd]
  - @scalar/api-client@2.0.57
  - @scalar/components@0.12.38
  - @scalar/themes@0.9.26
  - @scalar/code-highlight@0.0.10
  - @scalar/oas-utils@0.2.37
  - @scalar/types@0.0.3

## 1.25.3

### Patch Changes

- Updated dependencies [af75550]
- Updated dependencies [f9c88a9]
- Updated dependencies [5de17ce]
- Updated dependencies [f3b9adf]
- Updated dependencies [af75550]
  - @scalar/api-client@2.0.56
  - @scalar/oas-utils@0.2.36
  - @scalar/components@0.12.37

## 1.25.2

### Patch Changes

- Updated dependencies [8bde837]
- Updated dependencies [910b1c2]
  - @scalar/components@0.12.36
  - @scalar/types@0.0.2
  - @scalar/api-client@2.0.55
  - @scalar/oas-utils@0.2.35

## 1.25.1

### Patch Changes

- Updated dependencies [7aa26fb]
- Updated dependencies [2db9eb8]
  - @scalar/components@0.12.35
  - @scalar/api-client@2.0.54

## 1.25.0

### Minor Changes

- 78db8f5: feat: move some of the types to the new @scalar/types package

### Patch Changes

- Updated dependencies [78db8f5]
- Updated dependencies [7f11bc6]
  - @scalar/api-client@2.0.53
  - @scalar/components@0.12.34
  - @scalar/oas-utils@0.2.34
  - @scalar/themes@0.9.25
  - @scalar/types@0.0.1
  - @scalar/code-highlight@0.0.10

## 1.24.77

### Patch Changes

- Updated dependencies [298f7c4]
- Updated dependencies [cff5b1f]
- Updated dependencies [7bfee42]
  - @scalar/themes@0.9.24
  - @scalar/api-client@2.0.52
  - @scalar/components@0.12.33
  - @scalar/code-highlight@0.0.10
  - @scalar/oas-utils@0.2.33

## 1.24.76

### Patch Changes

- 48693d7: fix(components): rebuild code block x-y scroll box
- a9f3005: fix(api-reference): scrolling to markdown links
- Updated dependencies [f2b4b3f]
- Updated dependencies [c386d64]
- Updated dependencies [48693d7]
- Updated dependencies [5c877b8]
- Updated dependencies [1c81549]
  - @scalar/api-client@2.0.51
  - @scalar/components@0.12.32
  - @scalar/oas-utils@0.2.32

## 1.24.75

### Patch Changes

- c220358: feat: add response schemas
- ee0c360: fix: add more contrasting background to unopened tags
- Updated dependencies [c220358]
- Updated dependencies [7ec175b]
  - @scalar/oas-utils@0.2.31
  - @scalar/api-client@2.0.50

## 1.24.74

### Patch Changes

- 476f3e7: fix: initial dark mode state bug and add configuration for darkmode
- c450bb3: fix: scalar api ref use scalar-border-width
- 8411bb1: style(api-reference): deprecated http endpoint section list
- Updated dependencies [56be4fe]
- Updated dependencies [c450bb3]
- Updated dependencies [75a5a64]
  - @scalar/api-client@2.0.49
  - @scalar/code-highlight@0.0.10
  - @scalar/themes@0.9.23
  - @scalar/components@0.12.31
  - @scalar/oas-utils@0.2.30

## 1.24.73

### Patch Changes

- 58e5912: fix: markdown fixes and intro card polish
- Updated dependencies [db96313]
- Updated dependencies [de9747c]
- Updated dependencies [8672a78]
- Updated dependencies [58e5912]
- Updated dependencies [6f7ab8d]
- Updated dependencies [db96313]
- Updated dependencies [89ee9da]
- Updated dependencies [078ca72]
- Updated dependencies [6f107e1]
- Updated dependencies [520caff]
- Updated dependencies [03e9bbb]
- Updated dependencies [db96313]
  - @scalar/api-client@2.0.48
  - @scalar/oas-utils@0.2.29
  - @scalar/code-highlight@0.0.9
  - @scalar/components@0.12.30

## 1.24.72

### Patch Changes

- 55a3265: style(api-references): cleanup operation font sizes and alignment
- Updated dependencies [b00e50e]
- Updated dependencies [df7372f]
- Updated dependencies [60e63d3]
- Updated dependencies [6f0632e]
- Updated dependencies [db92a85]
- Updated dependencies [3023afe]
- Updated dependencies [711ad03]
- Updated dependencies [b910fc1]
- Updated dependencies [14ed31f]
- Updated dependencies [dba83e4]
  - @scalar/api-client@2.0.47
  - @scalar/themes@0.9.22
  - @scalar/use-toasts@0.7.5
  - @scalar/code-highlight@0.0.8
  - @scalar/oas-utils@0.2.28
  - @scalar/components@0.12.29

## 1.24.71

### Patch Changes

- 2f6180a: fix: improve address bar styles
- 17e06de: fix: additionalProperties are not rendered correctly
- Updated dependencies [2f6180a]
- Updated dependencies [17e06de]
  - @scalar/api-client@2.0.46
  - @scalar/oas-utils@0.2.27

## 1.24.70

### Patch Changes

- 9df93c1: fix: webhooks anchor
- Updated dependencies [ee80ee5]
- Updated dependencies [f3fec79]
- Updated dependencies [2301345]
- Updated dependencies [57f5691]
- Updated dependencies [faf3ed9]
- Updated dependencies [a1c73a0]
  - @scalar/api-client@2.0.45
  - @scalar/themes@0.9.21
  - @scalar/components@0.12.28
  - @scalar/oas-utils@0.2.26

## 1.24.69

### Patch Changes

- 9cc6311: fix: add overload to servers as prop for create client app
- Updated dependencies [d65dbcb]
- Updated dependencies [9cc6311]
  - @scalar/api-client@2.0.44
  - @scalar/oas-utils@0.2.25

## 1.24.68

### Patch Changes

- Updated dependencies [425dc83]
- Updated dependencies [9afa9c5]
- Updated dependencies [13b2f6d]
- Updated dependencies [cd028bd]
- Updated dependencies [554df83]
  - @scalar/api-client@2.0.43
  - @scalar/themes@0.9.20
  - @scalar/components@0.12.28
  - @scalar/oas-utils@0.2.24

## 1.24.67

### Patch Changes

- Updated dependencies [8eec1b7]
- Updated dependencies [1062ceb]
  - @scalar/oas-utils@0.2.23
  - @scalar/api-client@2.0.42

## 1.24.66

### Patch Changes

- Updated dependencies [09d07d1]
  - @scalar/api-client@2.0.41
  - @scalar/components@0.12.27

## 1.24.65

### Patch Changes

- Updated dependencies [3a6effa]
- Updated dependencies [dfa7434]
  - @scalar/api-client@2.0.40
  - @scalar/components@0.12.26
  - @scalar/themes@0.9.19
  - @scalar/oas-utils@0.2.22

## 1.24.64

### Patch Changes

- Updated dependencies [016ff7d]
- Updated dependencies [e8cf2f5]
- Updated dependencies [c1ada84]
- Updated dependencies [3031929]
- Updated dependencies [c1ada84]
- Updated dependencies [e18029f]
- Updated dependencies [808eafb]
- Updated dependencies [7853b8d]
  - @scalar/api-client@2.0.39
  - @scalar/components@0.12.25
  - @scalar/themes@0.9.18
  - @scalar/oas-utils@0.2.21

## 1.24.63

### Patch Changes

- Updated dependencies [de25d01]
  - @scalar/api-client@2.0.38
  - @scalar/components@0.12.24
  - @scalar/themes@0.9.17
  - @scalar/oas-utils@0.2.20

## 1.24.62

### Patch Changes

- Updated dependencies [b21b419]
- Updated dependencies [7b58f10]
- Updated dependencies [3d9e948]
  - @scalar/api-client@2.0.37
  - @scalar/components@0.12.23

## 1.24.61

### Patch Changes

- Updated dependencies [276e506]
  - @scalar/api-client@2.0.36

## 1.24.60

### Patch Changes

- Updated dependencies [bf2895e]
- Updated dependencies [5d2825a]
  - @scalar/api-client@2.0.35
  - @scalar/components@0.12.22
  - @scalar/oas-utils@0.2.19

## 1.24.59

### Patch Changes

- Updated dependencies [c0cf4ac]
- Updated dependencies [225e32a]
- Updated dependencies [bb5909f]
- Updated dependencies [9815191]
- Updated dependencies [e8fa353]
- Updated dependencies [a7ea3e3]
- Updated dependencies [869d255]
- Updated dependencies [9243580]
- Updated dependencies [12bd5b8]
  - @scalar/api-client@2.0.34
  - @scalar/oas-utils@0.2.18
  - @scalar/components@0.12.21

## 1.24.58

### Patch Changes

- 81b330e: feat: limit search results to 25, improve search modal performance
- 201b661: feat: log some performance metrics
- 0bea5b6: fix: window.matchMedia is not a function
- Updated dependencies [ce3f630]
- Updated dependencies [b2a662a]
- Updated dependencies [86014b5]
- Updated dependencies [d88c403]
- Updated dependencies [a60c916]
- Updated dependencies [0bea5b6]
- Updated dependencies [2c61c21]
- Updated dependencies [19a50de]
  - @scalar/api-client@2.0.33
  - @scalar/components@0.12.20

## 1.24.57

### Patch Changes

- Updated dependencies [6123165]
  - @scalar/api-client@2.0.32

## 1.24.56

### Patch Changes

- 240a618: feat: allow multiple api-clients on single page
- Updated dependencies [240a618]
  - @scalar/api-client@2.0.31

## 1.24.55

### Patch Changes

- 05c1360: fix(api-reference): allow scrolling to collapsed sections via hash
- Updated dependencies [a5f3a84]
- Updated dependencies [b4199e9]
- Updated dependencies [9a08f46]
  - @scalar/components@0.12.19
  - @scalar/themes@0.9.16
  - @scalar/api-client@2.0.30
  - @scalar/oas-utils@0.2.17

## 1.24.54

### Patch Changes

- Updated dependencies [d5408e8]
  - @scalar/api-client@2.0.29

## 1.24.53

### Patch Changes

- Updated dependencies [23d498b]
- Updated dependencies [624696e]
- Updated dependencies [41341e9]
- Updated dependencies [5402338]
- Updated dependencies [33f5a09]
- Updated dependencies [9f4db12]
- Updated dependencies [aee3783]
- Updated dependencies [9ca5d7d]
- Updated dependencies [d97bffd]
  - @scalar/api-client@2.0.28

## 1.24.52

### Patch Changes

- 5ebcee3: chore(api-references): use thickness instead of css overrides
- Updated dependencies [19d8b6a]
- Updated dependencies [c112f24]
- Updated dependencies [83fc241]
- Updated dependencies [2e1ef12]
  - @scalar/api-client@2.0.27
  - @scalar/components@0.12.18

## 1.24.51

### Patch Changes

- 401446c: fix: docusaurus missing variables + icon uniformity
- Updated dependencies [54f7654]
- Updated dependencies [67aefbf]
- Updated dependencies [b0b3290]
- Updated dependencies [7e01b12]
- Updated dependencies [7761630]
- Updated dependencies [b7211fb]
  - @scalar/api-client@2.0.26
  - @scalar/components@0.12.17
  - @scalar/oas-utils@0.2.16

## 1.24.50

### Patch Changes

- Updated dependencies [591fe24]
- Updated dependencies [7f17fe4]
- Updated dependencies [1dab515]
- Updated dependencies [4d76ff5]
- Updated dependencies [e8cd161]
- Updated dependencies [a431eb0]
- Updated dependencies [5e060b1]
- Updated dependencies [ff59399]
- Updated dependencies [ec47287]
- Updated dependencies [747e80e]
- Updated dependencies [9d561b7]
  - @scalar/api-client@2.0.25
  - @scalar/oas-utils@0.2.15
  - @scalar/themes@0.9.15
  - @scalar/components@0.12.16
  - @scalar/use-toasts@0.7.4
  - @scalar/use-tooltip@1.0.2

## 1.24.49

### Patch Changes

- d894fb7: feat: configure the `defaultHttpClient`
- cf92fab: fix: set background color on body

## 1.24.48

### Patch Changes

- 7076725: feat(components): add outline icons
- Updated dependencies [7076725]
- Updated dependencies [1e72b03]
- Updated dependencies [dd2a42e]
- Updated dependencies [cbe984b]
  - @scalar/api-client@2.0.24
  - @scalar/components@0.12.15

## 1.24.47

### Patch Changes

- c144aea: feat: hide schemas with `x-internal: true`
- 5271732: feat: new `tagsSorter` option
- af5b342: chore: rename Webhook to Webhooks
- Updated dependencies [3928ac3]
- Updated dependencies [96e7106]
  - @scalar/api-client@2.0.23
  - @scalar/themes@0.9.14
  - @scalar/components@0.12.14
  - @scalar/oas-utils@0.2.14

## 1.24.46

### Patch Changes

- Updated dependencies [45b956f]
  - @scalar/api-client@2.0.22

## 1.24.45

### Patch Changes

- Updated dependencies [d48e4ac]
  - @scalar/api-client@2.0.21

## 1.24.44

### Patch Changes

- Updated dependencies [e1aa4fc]
  - @scalar/components@0.12.14
  - @scalar/api-client@2.0.20

## 1.24.43

### Patch Changes

- 3f579d8: feat: add defaultOpenAllTags configuration option
- Updated dependencies [a0bb23a]
  - @scalar/api-client@2.0.19

## 1.24.42

### Patch Changes

- 274af41: fix: make default tag check computed for reactivity bugs
- Updated dependencies [8654323]
  - @scalar/api-client@2.0.18

## 1.24.41

### Patch Changes

- Updated dependencies [91b97fa]
- Updated dependencies [05bc858]
- Updated dependencies [05bc858]
  - @scalar/api-client@2.0.17

## 1.24.40

### Patch Changes

- e285a6b: fix: scalar code block copy
- 4023d52: fix: response example duplication
- 2f10a39: fix: dark mode icon
- c2ac68a: fix: long base url
- fc096b6: refactor!: rename `createScalarApiClient` to `createApiClientModal`
- 1961751: fix: update classic theme section accordian icons
- Updated dependencies [a5b295c]
- Updated dependencies [e285a6b]
- Updated dependencies [bff602a]
- Updated dependencies [6f4d20d]
- Updated dependencies [1ba4267]
- Updated dependencies [2f10a39]
- Updated dependencies [58da2c6]
- Updated dependencies [2f10a39]
- Updated dependencies [9e3348a]
- Updated dependencies [fe16789]
- Updated dependencies [fc096b6]
- Updated dependencies [ebdc9cf]
  - @scalar/api-client@2.0.16
  - @scalar/components@0.12.13

## 1.24.39

### Patch Changes

- 0ac627d: fix: no rendering of fonts
- 9840fdd: fix: vertical align server url

## 1.24.38

### Patch Changes

- Updated dependencies [f86a242]
- Updated dependencies [f86a242]
  - @scalar/api-client@2.0.15
  - @scalar/components@0.12.12

## 1.24.37

### Patch Changes

- e649da6: feat: set copy clipboard in scalar codeblock
- Updated dependencies [e649da6]
- Updated dependencies [6b32eee]
- Updated dependencies [1a675be]
- Updated dependencies [a1d59de]
- Updated dependencies [a1d59de]
  - @scalar/components@0.12.11
  - @scalar/api-client@2.0.14
  - @scalar/oas-utils@0.2.13

## 1.24.36

### Patch Changes

- Updated dependencies [618285e]
  - @scalar/api-client@2.0.13
  - @scalar/oas-utils@0.2.12
  - @scalar/themes@0.9.13
  - @scalar/components@0.12.10

## 1.24.35

### Patch Changes

- 0a33194: fix: flatten default array value
- Updated dependencies [0a33194]
  - @scalar/api-client@2.0.12

## 1.24.34

### Patch Changes

- Updated dependencies [e8a7f82]
- Updated dependencies [c16413d]
- Updated dependencies [b9a7a4e]
  - @scalar/api-client@2.0.11
  - @scalar/components@0.12.10
  - @scalar/oas-utils@0.2.11
  - @scalar/themes@0.9.12
  - @scalar/use-toasts@0.7.4
  - @scalar/use-tooltip@1.0.2

## 1.24.33

### Patch Changes

- Updated dependencies [b65d1fa]
- Updated dependencies [b655c7a]
  - @scalar/api-client@2.0.10

## 1.24.32

### Patch Changes

- Updated dependencies [ad7fd7e]
- Updated dependencies [1bb94c7]
- Updated dependencies [f1b5390]
- Updated dependencies [ad7fd7e]
  - @scalar/oas-utils@0.2.11
  - @scalar/api-client@2.0.9
  - @scalar/components@0.12.10
  - @scalar/themes@0.9.12

## 1.24.31

### Patch Changes

- 7662097: fix: create payload for non-Nuxt SSG
- f8982ed: feat: show custom examples along the generated examples
- Updated dependencies [ba3f5cb]
- Updated dependencies [d58841b]
- Updated dependencies [0b6e3aa]
- Updated dependencies [d58841b]
- Updated dependencies [d58841b]
  - @scalar/api-client@2.0.8
  - @scalar/oas-utils@0.2.10
  - @scalar/components@0.12.9

## 1.24.30

### Patch Changes

- b4d6d4a: fix: accessing window durring SSG when generating links
- Updated dependencies [f2e3b0e]
- Updated dependencies [4250fe2]
  - @scalar/api-client@2.0.7
  - @scalar/themes@0.9.11
  - @scalar/components@0.12.8

## 1.24.29

### Patch Changes

- ebf1ee9: fix: removed api-reference forced reliance on Style tag injection to fix nuxt/SSR
- 613def2: fix(#2352): move css imports into style tag
- Updated dependencies [d6a2a4d]
- Updated dependencies [4385ae2]
- Updated dependencies [632d6f7]
- Updated dependencies [a5aedf5]
- Updated dependencies [a5aedf5]
- Updated dependencies [d6a2a4d]
- Updated dependencies [cd5d1a4]
  - @scalar/oas-utils@0.2.9
  - @scalar/api-client@2.0.6
  - @scalar/components@0.12.8

## 1.24.28

### Patch Changes

- Updated dependencies [6709507]
- Updated dependencies [8f06fcd]
- Updated dependencies [8f06fcd]
- Updated dependencies [cdfb8c5]
  - @scalar/api-client@2.0.5
  - @scalar/themes@0.9.10
  - @scalar/components@0.12.7

## 1.24.27

### Patch Changes

- Updated dependencies [a01df62]
  - @scalar/oas-utils@0.2.8
  - @scalar/api-client@2.0.4

## 1.24.26

### Patch Changes

- Updated dependencies [9f208d5]
  - @scalar/api-client@2.0.3

## 1.24.25

### Patch Changes

- 429e928: feat: watch spec and update
- Updated dependencies [209a7e1]
- Updated dependencies [429e928]
- Updated dependencies [3ba80b9]
  - @scalar/api-client@2.0.2

## 1.24.24

### Patch Changes

- bbbabe6: fix: server description padding
- Updated dependencies [ec52346]
- Updated dependencies [ded1303]
- Updated dependencies [6aae9fe]
- Updated dependencies [14e71cd]
  - @scalar/api-client@2.0.1
  - @scalar/components@0.12.7
  - @scalar/oas-utils@0.2.7
  - @scalar/themes@0.9.9
  - @scalar/use-toasts@0.7.4
  - @scalar/use-tooltip@1.0.2

## 1.24.23

### Patch Changes

- b87617c: fix: configured servers list is ignored
- 975e555: fix: api reference sidebar method font weight
- 646dab2: chore: don’t expose useApiClientStore anymore
- 7f4d22e: refactor: new redirectToProxy helper
- a32f137: refactor: add HttpMethod component
- Updated dependencies [bd67d8f]
- Updated dependencies [7f4d22e]
  - @scalar/api-client@2.0.0
  - @scalar/oas-utils@0.2.7

## 1.24.22

### Patch Changes

- Updated dependencies [c533665]
- Updated dependencies [3b83b82]
  - @scalar/components@0.12.6
  - @scalar/client-app@0.1.16
  - @scalar/themes@0.9.9
  - @scalar/api-client@1.3.21

## 1.24.21

### Patch Changes

- cefe804: refactor: server feature
- 4861362: chore: merge modal package into client-app
- cefe804: style: use @scalar/components dropdown for the base url
- 4126c40: style: no dropdown for a single server
- Updated dependencies [e1af8ed]
- Updated dependencies [fec6f8e]
- Updated dependencies [cefe804]
- Updated dependencies [4861362]
- Updated dependencies [cefe804]
- Updated dependencies [fec6f8e]
- Updated dependencies [de13666]
- Updated dependencies [d0aec62]
- Updated dependencies [2c0bd57]
  - @scalar/use-tooltip@1.0.2
  - @scalar/client-app@0.1.15
  - @scalar/api-client@1.3.20
  - @scalar/components@0.12.5
  - @scalar/oas-utils@0.2.6

## 1.24.20

### Patch Changes

- 94e68ab: chore: upgrade typescript to 5.5
- Updated dependencies [a298195]
- Updated dependencies [326bd3d]
- Updated dependencies [94e68ab]
  - @scalar/oas-utils@0.2.5
  - @scalar/api-client@1.3.19
  - @scalar/components@0.12.4
  - @scalar/api-client-modal@0.0.16
  - @scalar/themes@0.9.8
  - @scalar/use-toasts@0.7.4
  - @scalar/use-tooltip@1.0.1

## 1.24.19

### Patch Changes

- b981770: chore: introduce the new @scalar/api-reference-editor
- 89afbcf: fix: extract server variable inputs into components
- 06471ed: fix: display enum select in api reference
- 06471ed: fix: api reference server variables style
- Updated dependencies [132acd4]
- Updated dependencies [3b53db5]
- Updated dependencies [b981770]
- Updated dependencies [06471ed]
- Updated dependencies [fd18932]
- Updated dependencies [06471ed]
  - @scalar/components@0.12.3
  - @scalar/themes@0.9.7
  - @scalar/use-toasts@0.7.3
  - @scalar/api-client@1.3.18
  - @scalar/api-client-modal@0.0.15

## 1.24.18

### Patch Changes

- Updated dependencies [e88a2c2]
- Updated dependencies [65f7bf5]
  - @scalar/themes@0.9.6
  - @scalar/components@0.12.2
  - @scalar/api-client@1.3.17
  - @scalar/api-client-modal@0.0.14

## 1.24.17

### Patch Changes

- Updated dependencies [c20c7d0]
- Updated dependencies [c20c7d0]
  - @scalar/components@0.12.1
  - @scalar/oas-utils@0.2.4
  - @scalar/api-client@1.3.16
  - @scalar/api-client-modal@0.0.13

## 1.24.16

### Patch Changes

- 716811f: fix: HTML API does not work with YAML content inside script tag
- 5812c2f: feat: allow custom headers
- ee5fdee: fix: api reference allof items merge objects
- Updated dependencies [e4419ce]
- Updated dependencies [e5ac3e1]
- Updated dependencies [f2c1019]
- Updated dependencies [fd0c93d]
- Updated dependencies [7b87b8c]
- Updated dependencies [512c815]
  - @scalar/components@0.12.0
  - @scalar/use-tooltip@1.0.0
  - @scalar/api-client@1.3.15
  - @scalar/api-client-modal@0.0.12

## 1.24.15

### Patch Changes

- d7a011a: fix: configuration metaData isn’t used
- 40d7c3d: fix: remove layers in docusaurus and fix precedence issue

## 1.24.14

### Patch Changes

- fb9baa5: fix: doesn’t show webhooks when x-tagGroups is used
- Updated dependencies [b1fd179]
  - @scalar/api-client@1.3.14

## 1.24.13

### Patch Changes

- 5e92eab: feat(#doc-1996): themes css exports
- Updated dependencies [88ae0a5]
- Updated dependencies [5e92eab]
  - @scalar/api-client@1.3.13
  - @scalar/components@0.11.6
  - @scalar/themes@0.9.5
  - @scalar/api-client-modal@0.0.11

## 1.24.12

### Patch Changes

- bcbcfc5: fix: standalone always defaults to light mode

## 1.24.11

### Patch Changes

- f03b626: fix: disable new api client modal
- Updated dependencies [362d47a]
- Updated dependencies [2ca1af2]
- Updated dependencies [627e0e5]
  - @scalar/api-client@1.3.12
  - @scalar/oas-utils@0.2.3
  - @scalar/themes@0.9.4
  - @scalar/components@0.11.5
  - @scalar/api-client-modal@0.0.10

## 1.24.10

### Patch Changes

- d982f18: chore: enable minification
- Updated dependencies [3d6ca80]
- Updated dependencies [0fae180]
  - @scalar/components@0.11.4
  - @scalar/themes@0.9.3
  - @scalar/api-client@1.3.11
  - @scalar/api-client-modal@0.0.9

## 1.24.9

### Patch Changes

- Updated dependencies [db89d01]
  - @scalar/api-client@1.3.10

## 1.24.8

### Patch Changes

- Updated dependencies [7dbb241]
  - @scalar/components@0.11.3
  - @scalar/api-client@1.3.9
  - @scalar/api-client-modal@0.0.8

## 1.24.7

### Patch Changes

- 43f0d4b: fix: Remove terser for now standalone

## 1.24.6

### Patch Changes

- a2cb3c3: Migrate away from unintended peer dependencies
- Updated dependencies [a2cb3c3]
  - @scalar/api-client-modal@0.0.7
  - @scalar/use-tooltip@0.7.3
  - @scalar/api-client@1.3.8
  - @scalar/components@0.11.2
  - @scalar/use-toasts@0.7.2
  - @scalar/oas-utils@0.2.2
  - @scalar/themes@0.9.2

## 1.24.5

### Patch Changes

- ee584b9: feat: add base server override

## 1.24.4

### Patch Changes

- Updated dependencies [c65697c]
  - @scalar/use-tooltip@0.7.2
  - @scalar/api-client@1.3.7
  - @scalar/api-client-modal@0.0.6

## 1.24.3

### Patch Changes

- e0fc110: chore: patch bump all package
- f0acc89: chore: upgrade to new @scalar/openapi-parser version
- Updated dependencies [a9b2395]
- Updated dependencies [e0fc110]
- Updated dependencies [f0acc89]
  - @scalar/api-client-modal@0.0.5
  - @scalar/api-client@1.3.6
  - @scalar/components@0.11.1
  - @scalar/oas-utils@0.2.1
  - @scalar/themes@0.9.1
  - @scalar/use-toasts@0.7.1
  - @scalar/use-tooltip@0.7.1

## 1.24.0

### Minor Changes

- 7f8ef74: chore: remove aliasing

### Patch Changes

- 689677a: fix: auto importing css backup
- 326dcfb: chore: remove @scalar/use-modal package
- b4db5da: fix: different response examples for different status codes
- d54eb42: fix: pathRouting when only using a slash in references and nux
- 68eede9: fix: ensure there's no padding on the response tabs
- 96347a1: feat: use example values for path variables
- 8494349: Migrate to highlightjs based syntax highlighting
- b38c7ed: Update build configs to a standardized format
- 6fbb57e: feat: release all the packages
- 6d11a8a: fix: default example response is moved to the first position
- Updated dependencies [1de697b]
- Updated dependencies [190bcb6]
- Updated dependencies [7f8ef74]
- Updated dependencies [689677a]
- Updated dependencies [f82a767]
- Updated dependencies [326dcfb]
- Updated dependencies [96347a1]
- Updated dependencies [8494349]
- Updated dependencies [b38c7ed]
- Updated dependencies [6fbb57e]
- Updated dependencies [e63b12d]
- Updated dependencies [94084bf]
- Updated dependencies [c5760b9]
  - @scalar/api-client@2.0.0
  - @scalar/components@0.11.0
  - @scalar/use-tooltip@0.7.0
  - @scalar/use-toasts@0.7.0
  - @scalar/oas-utils@0.2.0
  - @scalar/themes@0.9.0
  - @scalar/api-client-modal@0.0.2

## 1.23.5

### Patch Changes

- Updated dependencies [55e01dd]
  - @scalar/themes@0.8.2
  - @scalar/api-client@1.3.4
  - @scalar/components@0.10.1

## 1.23.4

### Patch Changes

- Updated dependencies [db7864a]
  - @scalar/themes@0.8.1
  - @scalar/api-client@1.3.3
  - @scalar/components@0.10.1

## 1.23.3

### Patch Changes

- c951512: feat: omit empty and not required properties from the generated request body
- Updated dependencies [c951512]
- Updated dependencies [961690d]
  - @scalar/oas-utils@0.1.17
  - @scalar/components@0.10.1
  - @scalar/api-client@1.3.2

## 1.23.2

### Patch Changes

- 3619881: fix: remove console log in use nav state

## 1.23.1

### Patch Changes

- 7d21723: fix: sidebar webhooks state
- Updated dependencies [83bfad8]
- Updated dependencies [34eba38]
- Updated dependencies [843218d]
- Updated dependencies [195ca18]
  - @scalar/components@0.10.0
  - @scalar/api-client@1.3.1

## 1.23.0

### Minor Changes

- 7d3bc16: feat: css files must be explicitly imported, check the docs
- 7d3bc16: BREAKING CHANGE: css must now be explicitly imported, see docs for more details

### Patch Changes

- Updated dependencies [7d3bc16]
- Updated dependencies [7d3bc16]
- Updated dependencies [a839889]
  - @scalar/api-client@1.3.0
  - @scalar/components@0.9.0
  - @scalar/themes@0.8.0

## 1.22.56

### Patch Changes

- 6c870da: fix: style x-enums

## 1.22.55

### Patch Changes

- Updated dependencies [18ecd33]
- Updated dependencies [26e2392]
  - @scalar/components@0.8.0
  - @scalar/api-client@1.2.39

## 1.22.54

### Patch Changes

- cc5402c: feat: OpenAuth 2.0 password grant
- b3a46c7: fix: http client library default value ignores `hiddenClients` configuration
- Updated dependencies [cc5402c]
- Updated dependencies [cc5402c]
  - @scalar/use-toasts@0.6.7
  - @scalar/api-client@1.2.38
  - @scalar/oas-utils@0.1.16
  - @scalar/components@0.7.15

## 1.22.53

### Patch Changes

- 5a9c298: feat: move references css config to css layer
- cad7eef: fix: small images destroy the layout
- Updated dependencies [d60cc10]
  - @scalar/api-client@1.2.37

## 1.22.52

### Patch Changes

- 4bc33db: feat: support for constants in schemas
- 30953fa: Add scalar galaxy yaml export and improve React reference reactivity
- Updated dependencies [da7cdb6]
  - @scalar/api-client@1.2.36

## 1.22.51

### Patch Changes

- 6ccdd5c: feat: support abbr html tag
- 4d01a2a: feat: copy server URL with replaced variables
- Updated dependencies [f472998]
  - @scalar/oas-utils@0.1.15
  - @scalar/api-client@1.2.35
  - @scalar/components@0.7.14

## 1.22.50

### Patch Changes

- Updated dependencies [be75488]
  - @scalar/api-client@1.2.34
  - @scalar/components@0.7.13

## 1.22.49

### Patch Changes

- Updated dependencies [cfba428]
  - @scalar/api-client@1.2.33

## 1.22.48

### Patch Changes

- 37471ee: fix: indentation bug on groups

## 1.22.47

### Patch Changes

- 4b78b40: fix: text transform folder as option + remove transforms from top level items
- 8865d12: fix: webhook operation parsing
- Updated dependencies [7205137]
- Updated dependencies [d369ac4]
- Updated dependencies [50480c7]
  - @scalar/oas-utils@0.1.14
  - @scalar/components@0.7.12
  - @scalar/api-client@1.2.32

## 1.22.46

### Patch Changes

- 594ac4e: fix: useReactiveSpec does not rewrite old proxy url

## 1.22.45

### Patch Changes

- 5aa656f: feat: [BREAKING CHANGE] use new HTTP proxy (https://github.com/scalar/scalar/pull/1703)
- Updated dependencies [5aa656f]
  - @scalar/api-client@1.2.31
  - @scalar/oas-utils@0.1.13
  - @scalar/components@0.7.11

## 1.22.44

### Patch Changes

- 496bca4: fix: api client selector responsive
- f677ff5: feat: favor uppercase css style for sidebar heading
- 28c8dc5: fix: server url with variable is overwritten with current url
- Updated dependencies [dfe51b1]
- Updated dependencies [504ff7a]
- Updated dependencies [61b8ddc]
- Updated dependencies [165b901]
- Updated dependencies [925572f]
  - @scalar/components@0.7.10
  - @scalar/api-client@1.2.30
  - @scalar/oas-utils@0.1.12

## 1.22.43

### Patch Changes

- Updated dependencies [69a617c]
  - @scalar/themes@0.7.11
  - @scalar/api-client@1.2.29
  - @scalar/components@0.7.9

## 1.22.42

### Patch Changes

- a1cbb21: fix: client selector style

## 1.22.41

### Patch Changes

- 1ce9661: feat: intro cards redesign
- Updated dependencies [1ce9661]
  - @scalar/api-client@1.2.28
  - @scalar/themes@0.7.10
  - @scalar/components@0.7.9

## 1.22.40

### Patch Changes

- Updated dependencies [7ba851f]
  - @scalar/api-client@1.2.27

## 1.22.39

### Patch Changes

- 1305f28: fix: client blur popup
- 4ba9fed: fix: blurry api client popup
- bf35da5: fix: x-displayName is not used in the tag component
- ab5d017: refactor: use lowlight instead of prism in the markdown component (rollback 64024a5)
- 484bd33: feat: show text/plain example responses, too
- bf35da5: fix: x-displayName is not used in the search modal

## 1.22.38

### Patch Changes

- 64cc35f: fix: x-displayName & x-tagGroups cancel eachother out

## 1.22.37

### Patch Changes

- e3a72bb: style: updated icon button size
- Updated dependencies [e3a72bb]
  - @scalar/components@0.7.9
  - @scalar/api-client@1.2.26

## 1.22.36

### Patch Changes

- 79e3caa: chore: replace petstore example with galaxy example
- 5d0e06c: fix: api client blur, modal size, client contrast with clickout area
- c6ee654: feat: hide operations with x-internal: true
- Updated dependencies [79e3caa]
- Updated dependencies [e022ee6]
  - @scalar/api-client@1.2.25
  - @scalar/components@0.7.8

## 1.22.35

### Patch Changes

- Updated dependencies [624604e]
- Updated dependencies [624604e]
  - @scalar/api-client@1.2.24
  - @scalar/oas-utils@0.1.11
  - @scalar/components@0.7.7

## 1.22.34

### Patch Changes

- 15625a2: feat: support <sub> tag in markdown

## 1.22.33

### Patch Changes

- Updated dependencies [3a4ff3c]
  - @scalar/api-client@1.2.23

## 1.22.32

### Patch Changes

- Updated dependencies [a13f853]
  - @scalar/api-client@1.2.22

## 1.22.31

### Patch Changes

- 3748dc5: feat: api client toggle sidebar hotkey
- Updated dependencies [f871c28]
- Updated dependencies [3748dc5]
  - @scalar/api-client@1.2.21

## 1.22.30

### Patch Changes

- 36819a2: chore: lazy load api client
- Updated dependencies [0640c52]
- Updated dependencies [6e67167]
- Updated dependencies [84399ab]
- Updated dependencies [a80345a]
  - @scalar/api-client@1.2.20
  - @scalar/components@0.7.6

## 1.22.29

### Patch Changes

- Updated dependencies [fa2cc5b]
- Updated dependencies [836869b]
  - @scalar/api-client@1.2.19
  - @scalar/components@0.7.5

## 1.22.28

### Patch Changes

- 192f348: feat: ship test button

## 1.22.27

### Patch Changes

- ce44360: fix: support markdown <sup> tag
- 7622134: fix: uppercase required property

## 1.22.26

### Patch Changes

- 26d9146: feat: improved api client modal
- Updated dependencies [26d9146]
- Updated dependencies [670156e]
  - @scalar/api-client@1.2.18
  - @scalar/components@0.7.4
  - @scalar/use-toasts@0.6.6

## 1.22.25

### Patch Changes

- 5b24896: fix: sidebar doesn’t react to changes
- 64024a5: refactor: use prismjs instead of highlightjs in the markdown component
- 36e1e66: feat: include spec title in downloaded spec filename
- 2e7b074: feat: clean up toast styles and colors
- 298735f: fix: hide default caret on <summary> on Safari
- Updated dependencies [d649691]
- Updated dependencies [2e7b074]
  - @scalar/api-client@1.2.17
  - @scalar/use-toasts@0.6.5

## 1.22.24

### Patch Changes

- 9ba838b: chore: fetch scalar galaxy example from jsdelivr
- 45dc04b: fix: can’t release packages
- Updated dependencies [45dc04b]
  - @scalar/use-tooltip@0.6.2
  - @scalar/api-client@1.2.16
  - @scalar/components@0.7.3
  - @scalar/use-toasts@0.6.4
  - @scalar/oas-utils@0.1.10
  - @scalar/use-modal@0.3.3
  - @scalar/themes@0.7.9

## 1.22.23

### Patch Changes

- 05e2e27: chore: add provenance statement
- Updated dependencies [05e2e27]
  - @scalar/api-client@1.2.15
  - @scalar/components@0.7.2
  - @scalar/galaxy@0.1.1
  - @scalar/oas-utils@0.1.9
  - @scalar/themes@0.7.8
  - @scalar/use-modal@0.3.2
  - @scalar/use-toasts@0.6.3
  - @scalar/use-tooltip@0.6.1

## 1.22.22

### Patch Changes

- f1bf5bc: fix: sidebar headings don’t reset
- 085a0c2: fix: mimetypes with charsets and variants are ignored
- Updated dependencies [085a0c2]
- Updated dependencies [fa10d45]
  - @scalar/oas-utils@0.1.8
  - @scalar/api-client@1.2.14
  - @scalar/components@0.7.1

## 1.22.21

### Patch Changes

- 07211ad: chore: added new lint rule for type importing for better perf
- 801ad65: feat: use schema property title if available
- d4fa19b: feat: allow multiple configs for nuxt
- b234d1d: feat: added two events to standalone references build with tests
- Updated dependencies [c68939c]
- Updated dependencies [07211ad]
- Updated dependencies [d4fa19b]
- Updated dependencies [1c18f77]
- Updated dependencies [830b3c8]
- Updated dependencies [b234d1d]
  - @scalar/api-client@1.2.13
  - @scalar/components@0.7.0
  - @scalar/oas-utils@0.1.7
  - @scalar/use-modal@0.3.1
  - @scalar/themes@0.7.7
  - @scalar/use-toasts@0.6.2

## 1.22.20

### Patch Changes

- a8c3045: build: re-introduce @scalar/use-toasts package
- 1324378: feat: show two levels of headings in the sidebar
- 9201802: chore: update example page title
- Updated dependencies [c6e4385]
- Updated dependencies [a8c3045]
  - @scalar/api-client@1.2.12
  - @scalar/use-toasts@0.6.1

## 1.22.19

### Patch Changes

- Updated dependencies [2706d57]
  - @scalar/components@0.6.1
  - @scalar/api-client@1.2.11

## 1.22.18

### Patch Changes

- 45dccb0: fix: avoid prepending path when running standalone from an html file without a server
- abff1f4: fix: swagger 2.0 definitions don’t show up in list of models

## 1.22.17

### Patch Changes

- b42479c: fix: unused empty tags break the sidebar
- 4c38ac1: fix: add label value in changeTheme event
- Updated dependencies [53ba90d]
  - @scalar/galaxy@0.1.0

## 1.22.16

### Patch Changes

- 7e1d318: fix: addtional properties duplicate description

## 1.22.15

### Patch Changes

- fc2c90f: feat: cleanup component library icons
- Updated dependencies [fc2c90f]
  - @scalar/components@0.6.0
  - @scalar/api-client@1.2.10

## 1.22.14

### Patch Changes

- b8e3f09: feat: add chevron for markdown summary
- Updated dependencies [0a77380]
  - @scalar/themes@0.7.6
  - @scalar/api-client@1.2.9
  - @scalar/components@0.5.5

## 1.22.13

### Patch Changes

- c05c90e: feat: add image support to tag, operation and webhook descriptions
- 2700c5c: feat: separate google fonts from theme, add withDefaultFonts setting
- Updated dependencies [2700c5c]
  - @scalar/components@0.5.5
  - @scalar/themes@0.7.5
  - @scalar/api-client@1.2.8

## 1.22.12

### Patch Changes

- 55398db: fix: summary markdown, add default browser styling
- Updated dependencies [79485ff]
- Updated dependencies [92b5b2a]
  - @scalar/components@0.5.4
  - @scalar/api-client@1.2.7

## 1.22.11

### Patch Changes

- b24b455: chore: beautiful license banner in the CDN version
- 43e1217: feat: new scalar galaxy example specification
- Updated dependencies [86d1363]
- Updated dependencies [bc3f3af]
  - @scalar/themes@0.7.4
  - @scalar/components@0.5.3
  - @scalar/api-client@1.2.6

## 1.22.10

### Patch Changes

- Updated dependencies [e8ef57e]
- Updated dependencies [1353154]
  - @scalar/components@0.5.2
  - @scalar/api-client@1.2.5

## 1.22.9

### Patch Changes

- 6f68b40: fix: allow nullable additional properties
- 4d31b19: refactor: move theme labels to @scalar/themes
- Updated dependencies [4d31b19]
  - @scalar/themes@0.7.3
  - @scalar/api-client@1.2.4
  - @scalar/components@0.5.1

## 1.22.8

### Patch Changes

- 24662c3: feat: rebuild search modal
- Updated dependencies [24662c3]
  - @scalar/components@0.5.1
  - @scalar/api-client@1.2.3

## 1.22.7

### Patch Changes

- c408cf5: style: getting started integrations + themes

## 1.22.6

### Patch Changes

- cf12a95: fix: sidebar models collapse
- 7b37c63: fix: start section theme name

## 1.22.5

### Patch Changes

- d03ab0f: feat: add better support for additional properties

## 1.22.4

### Patch Changes

- adc0693: feat: use http as default scheme for Swagger 2.0 specifications

## 1.22.3

### Patch Changes

- Updated dependencies [85a0074]
  - @scalar/themes@0.7.2
  - @scalar/api-client@1.2.2
  - @scalar/components@0.5.0

## 1.22.2

### Patch Changes

- Updated dependencies [d77acdd]
  - @scalar/api-client@1.2.1
  - @scalar/themes@0.7.1
  - @scalar/components@0.5.0

## 1.22.1

### Patch Changes

- 8dc1640: feat: moved toast component to client only

## 1.22.0

### Minor Changes

- 0e64a36: refactor: rename all --theme-_ variables to --scalar-_

### Patch Changes

- 22f2858: chore: ran syncpack to update packages
- ced76e5: fix: search key modifier incorrect on non macos machines
- 3afec45: feat: render images in tag descriptions
- Updated dependencies [22f2858]
- Updated dependencies [0e64a36]
  - @scalar/use-tooltip@0.6.0
  - @scalar/api-client@1.2.0
  - @scalar/components@0.5.0
  - @scalar/oas-utils@0.1.6
  - @scalar/use-modal@0.3.0
  - @scalar/themes@0.7.0

## 1.21.2

### Patch Changes

- 851017a: fix: give explicit URL to href in search modal

## 1.21.1

### Patch Changes

- b4abb34: fix: object description markdown

## 1.20.32

### Patch Changes

- 51d4997: fix: sidebar heading type remove hover color

## 1.20.31

### Patch Changes

- b903a2f: fix: intersection observer detection

## 1.20.30

### Patch Changes

- deabe4c: feat: made changes to support server side rendering
- 3ba9774: feat: add path routing option to references
- a14fc32: fix: hide mobile header when showSidebar: false
- 3d4d83e: fix: show example picker if the list only has one example
- Updated dependencies [e6d1b81]
- Updated dependencies [3ba9774]
- Updated dependencies [3ba9774]
  - @scalar/use-modal@0.2.10
  - @scalar/oas-utils@0.1.5
  - @scalar/components@0.4.11
  - @scalar/api-client@1.1.16

## 1.20.29

### Patch Changes

- Updated dependencies [24b3c2a]
  - @scalar/oas-utils@0.1.4
  - @scalar/api-client@1.1.15

## 1.20.28

### Patch Changes

- 622f31b: fix: endpoint navigation
- f2c2ce8: fix: decode uri component when setting hash values from url

## 1.20.27

### Patch Changes

- 605f522: feat: support tags with no operations

## 1.20.26

### Patch Changes

- 050410a: feat: add config to hide download button

## 1.20.25

### Patch Changes

- 1504d3b: feat: add config to hide models

## 1.20.24

### Patch Changes

- ab58747: fix: decrease border radius on code language background element

## 1.20.23

### Patch Changes

- Updated dependencies [95bac72]
  - @scalar/components@0.4.10
  - @scalar/api-client@1.1.14

## 1.20.22

### Patch Changes

- 4089634: feat: support x-displayName tag extension

## 1.20.21

### Patch Changes

- Updated dependencies [b0b757d]
  - @scalar/api-client@1.1.13

## 1.20.20

### Patch Changes

- Updated dependencies [c14568f]
  - @scalar/api-client@1.1.12
  - @scalar/components@0.4.9
  - @scalar/oas-utils@0.1.3

## 1.20.18

### Patch Changes

- c99f6ff: fix: create url for sidebar links using constructor

## 1.20.17

### Patch Changes

- 5b4c8a5: fix: left align read only

## 1.20.16

### Patch Changes

- 5232eab: fix: use function for displaying description in schema property component

## 1.20.15

### Patch Changes

- 8f03345: fix: update only the hash on scroll

## 1.20.14

### Patch Changes

- 78f2ab3: fix: set global security on sidebar navigation

## 1.20.13

### Patch Changes

- 8b0691b: feat: added future support for SSR server state hydration
- Updated dependencies [8b0691b]
  - @scalar/api-client@1.1.11
  - @scalar/oas-utils@0.1.2

## 1.20.12

### Patch Changes

- 999dfc9: chore: moved sidemenu control to css
- fd5c714: feat: add authentication UI to the API client
- 5c1b385: fix: improper variables name + remove importants
- 5f5395f: fix: toast notification doesn't show up
- Updated dependencies [999dfc9]
  - @scalar/api-client@1.1.10

## 1.20.11

### Patch Changes

- d70bda7: fix: text decoration targetting in themes + unused css in themes
- Updated dependencies [d70bda7]
  - @scalar/themes@0.6.7
  - @scalar/api-client@1.1.9
  - @scalar/components@0.4.8

## 1.20.10

### Patch Changes

- ae193a8: feat: sidebar border indents + theme polish
- bec8e52: fix: add models to tag groups
- Updated dependencies [5b83e30]
- Updated dependencies [43421a6]
- Updated dependencies [ae193a8]
  - @scalar/themes@0.6.6
  - @scalar/api-client@1.1.8
  - @scalar/components@0.4.8

## 1.20.9

### Patch Changes

- 5260d07: feat: description for any
- f861efa: chore: changed svg rendering strategy
- Updated dependencies [f861efa]
  - @scalar/components@0.4.7
  - @scalar/api-client@1.1.7

## 1.20.8

### Patch Changes

- Updated dependencies [7d0092e]
  - @scalar/components@0.4.6
  - @scalar/api-client@1.1.6

## 1.20.7

### Patch Changes

- 1e658b0: fix: rebuild schema property details to truncate long strings
- 06c57ca: fix: buffer not available in browser environments
- Updated dependencies [06c57ca]
  - @scalar/api-client@1.1.5

## 1.20.6

### Patch Changes

- Updated dependencies [42b385b]
  - @scalar/components@0.4.5
  - @scalar/api-client@1.1.4

## 1.20.5

### Patch Changes

- 0c5e22c: fix: section flare if position fixed
- Updated dependencies [0c5e22c]
  - @scalar/themes@0.6.5
  - @scalar/api-client@1.1.3
  - @scalar/components@0.4.4

## 1.20.4

### Patch Changes

- Updated dependencies [c7241e8]
  - @scalar/api-client@1.1.2

## 1.20.3

### Patch Changes

- 61a97e2: feat: make api client url editable
- Updated dependencies [61a97e2]
  - @scalar/api-client@1.1.1

## 1.20.2

### Patch Changes

- 9fe930c: fix: allow examples to be multiline

## 1.20.1

### Patch Changes

- 4b5a136: fix: move theme flare behind all content
- 1fb2eac: fix: use scroll margin instead of padding to align scroll headers
- 01476a9: feat: improve nullable types in schemas
- 083e0a1: style: improve text in markdown tables

## 1.20.0

### Minor Changes

- 31aae5e: chore: moved shared types and methods into oas-utils

### Patch Changes

- 6dc67c1: fix: example requestBody isn’t shown in the api client
- c4500f6: chore: remove @scalar/swagger-editor as a dependency
- 41f0d86: fix: example for object with anyOf, allOf, oneOf schemas doesn’t have a value
- Updated dependencies [31aae5e]
  - @scalar/api-client@1.1.0
  - @scalar/oas-utils@0.1.1

## 1.19.7

### Patch Changes

- 63deb4f: fix: enum under items is not being displayed

## 1.19.6

### Patch Changes

- e2491c1: chore: update axios
- Updated dependencies [e2491c1]
  - @scalar/api-client@1.0.3

## 1.19.5

### Patch Changes

- 00abdc5: chore: remove body margin reset everywhere, it’s not needed anymore
- e520363: feat: added oauth2 implicit login flow

## 1.19.4

### Patch Changes

- c987a90: fix: add min height to classic layout

## 1.19.3

### Patch Changes

- fc3f821: fix: example for array with anyOf, allOf, oneOf schemas doesn’t have a value
- 21195b7: fix: add back sidebar item hover color
- 68cda2b: feat: add x-tagGroups in sidebar
- Updated dependencies [68cda2b]
  - @scalar/themes@0.6.4
  - @scalar/api-client@1.0.2
  - @scalar/components@0.4.4
  - @scalar/swagger-editor@1.0.2

## 1.19.2

### Patch Changes

- Updated dependencies [bbbba1f]
- Updated dependencies [897990b]
  - @scalar/components@0.4.4
  - @scalar/themes@0.6.3
  - @scalar/api-client@1.0.1
  - @scalar/swagger-editor@1.0.1

## 1.19.1

### Patch Changes

- 148966b: fix: move errors into warning from new parser

## 1.19.0

### Minor Changes

- 7fb8273: Migrate to @scalar/openapi-parser

### Patch Changes

- 7b31aa3: fix: only remove margin from 1st paragraph
- 6036d25: fix: allow application/vnd.api+json return type
- 53eaa1e: Export getting started
- Updated dependencies [6036d25]
- Updated dependencies [7fb8273]
  - @scalar/api-client@1.0.0
  - @scalar/swagger-editor@1.0.0
  - @scalar/oas-utils@0.1.0

## 1.18.7

### Patch Changes

- cecf074: Migrate to oas utils for basic spec operations
- Updated dependencies [cecf074]
  - @scalar/swagger-parser@0.5.23
  - @scalar/api-client@0.12.18
  - @scalar/oas-utils@0.0.4

## 1.18.6

### Patch Changes

- c1410e7: fix: render missing schema properties (minimum, maximum and default values)

## 1.18.5

### Patch Changes

- 5cf4afa: style: replace resize observer with css container queries

## 1.18.4

### Patch Changes

- b0bd55d: fix: proxy error and side menu bug
- Updated dependencies [b0bd55d]
  - @scalar/swagger-parser@0.5.22

## 1.18.3

### Patch Changes

- 5ffe3b6: fix: duplicate border top
- bc9f965: fix: add deprecated path to classic layout

## 1.18.2

### Patch Changes

- ddc9b17: fix: re-added moving the components css into js so importing the css file is no longer needed
- 775646a: fix: removed extra copy of vue from themes and some dependencies
- ef3a015: chore: update to typescript 5.4
- Updated dependencies [ddc9b17]
- Updated dependencies [775646a]
- Updated dependencies [ef3a015]
  - @scalar/api-client@0.12.17
  - @scalar/components@0.4.3
  - @scalar/themes@0.6.2
  - @scalar/swagger-parser@0.5.21
  - @scalar/use-modal@0.2.9
  - @scalar/use-tooltip@0.5.12

## 1.18.1

### Patch Changes

- Updated dependencies [4ef178f]
  - @scalar/themes@0.6.1
  - @scalar/api-client@0.12.16
  - @scalar/components@0.4.2
  - @scalar/swagger-editor@0.11.1

## 1.18.0

### Minor Changes

- ad2b95a: fix: scope scrollbar styles
- ad2b95a: refactor: move reset component to themes package

### Patch Changes

- Updated dependencies [ad2b95a]
- Updated dependencies [ad2b95a]
  - @scalar/swagger-editor@0.11.0
  - @scalar/themes@0.6.0
  - @scalar/api-client@0.12.15
  - @scalar/components@0.4.2

## 1.17.16

### Patch Changes

- f39516c: chore: remove preparsed content
- 8b2558a: fix: custom operation security scheme is ignored
- ad80db9: fix: content not reactive
- 2e9218f: fix: deprecated operations are not striked through in the sidebar

## 1.17.15

### Patch Changes

- 3b672cc: fix: revert css changes to components lib
- 0f76d3d: style: fix padding and border for references
- Updated dependencies [3b672cc]
  - @scalar/swagger-editor@0.10.15
  - @scalar/swagger-parser@0.5.20
  - @scalar/api-client@0.12.14
  - @scalar/components@0.4.2

## 1.17.14

### Patch Changes

- fd0af3c: fix: mobile header button

## 1.17.13

### Patch Changes

- 5bf377e: fix: visual regressions
- c5e8b13: feat: hide secret credentials
- Updated dependencies [c5e8b13]
  - @scalar/api-client@0.12.13
  - @scalar/components@0.4.1
  - @scalar/swagger-editor@0.10.14

## 1.17.12

### Patch Changes

- e0eacb2: feat: show badge for deprecated schema attributes
- db7762c: fix: stop rendering infinite child attributes
- 5bc2ebf: Add syntax highlighting back to codemirror
- Updated dependencies [407a3af]
- Updated dependencies [5bc2ebf]
  - @scalar/components@0.4.0
  - @scalar/swagger-editor@0.10.13
  - @scalar/swagger-parser@0.5.19
  - @scalar/api-client@0.12.12

## 1.17.11

### Patch Changes

- Updated dependencies [d16d07f]
  - @scalar/api-client@0.12.11

## 1.17.10

### Patch Changes

- d8d8341: fix: example response with encoding in content type is not shown
  - @scalar/api-client@0.12.10
  - @scalar/swagger-editor@0.10.12

## 1.17.9

### Patch Changes

- 6857b8d: fix: api client syntax highlighting
- Updated dependencies [6857b8d]
  - @scalar/components@0.3.0
  - @scalar/api-client@0.12.9
  - @scalar/swagger-editor@0.10.11

## 1.17.8

### Patch Changes

- Updated dependencies [51acf2c]
  - @scalar/themes@0.5.10
  - @scalar/api-client@0.12.8
  - @scalar/components@0.2.6
  - @scalar/swagger-editor@0.10.10

## 1.17.7

### Patch Changes

- 55b9633: fix: request type polish
- c103201: fix: polish sidebar
- 31d12a7: fix: show key-value pair examples for objects
- 36630da: chore: remove coinmarketcap example
- Updated dependencies [c103201]
- Updated dependencies [d2728c8]
  - @scalar/components@0.2.6
  - @scalar/themes@0.5.9
  - @scalar/api-client@0.12.7
  - @scalar/swagger-editor@0.10.9

## 1.17.4

### Patch Changes

- b9523b7: fix: allow application/problem+json return type
- Updated dependencies [b9523b7]
  - @scalar/api-client@0.12.6

## 1.17.3

### Patch Changes

- 1669b27: chore: update dependencies
- d96253a: fix: http basic auth empty credentials should not be encoded
- 1669b27: refactor: migrate from use-toasts to vue-sonner
- 9d43b0a: fix: urls with dynamic protocol are prefixed with the window location origin
- a64c389: fix: onSpecUpdate is not called
- 7ea052b: chore: remove some languages from CodeMirror
- Updated dependencies [1669b27]
- Updated dependencies [7ea052b]
  - @scalar/swagger-editor@0.10.8
  - @scalar/swagger-parser@0.5.18
  - @scalar/use-tooltip@0.5.11
  - @scalar/api-client@0.12.5
  - @scalar/components@0.2.5
  - @scalar/use-modal@0.2.8
  - @scalar/themes@0.5.8

## 1.17.2

### Patch Changes

- 0133f86: fix: prismJS is commonjs and breaks in ESM envs
- c6b95ca: chore: upgrade from Vite 4 to Vite 5
- Updated dependencies [c6b95ca]
  - @scalar/swagger-editor@0.10.7
  - @scalar/swagger-parser@0.5.17
  - @scalar/use-tooltip@0.5.10
  - @scalar/api-client@0.12.4
  - @scalar/components@0.2.4
  - @scalar/use-toasts@0.5.15
  - @scalar/use-modal@0.2.7
  - @scalar/themes@0.5.7

## 1.17.1

### Patch Changes

- Updated dependencies [3ade0d1]
  - @scalar/use-modal@0.2.6
  - @scalar/api-client@0.12.3

## 1.17.0

### Minor Changes

- cd3068a: feat: switch syntax highlighting dependency from codemirror to prismjs

## 1.16.3

### Patch Changes

- 9f5fdf5: fix: tab overflow hidden
- 5b3f7d9: fix: updated scroll region padding to for chrome update
- Updated dependencies [c23b2cb]
- Updated dependencies [5b3f7d9]
  - @scalar/api-client@0.12.2
  - @scalar/use-modal@0.2.5
  - @scalar/themes@0.5.6
  - @scalar/components@0.2.3
  - @scalar/swagger-editor@0.10.6

## 1.16.2

### Patch Changes

- 4fb6af9: chore: remove use-keyboard-event package
- dc7b97c: fix: resize classic intro cards for difference screen sizes
- Updated dependencies [4fb6af9]
  - @scalar/api-client@0.12.1

## 1.16.1

### Patch Changes

- 997568b: fix: wrapping of url on request snippet url

## 1.16.0

### Minor Changes

- e0faebb: feat: add show more button to request variables and path params

### Patch Changes

- 92a8b9f: chore: update dependencies
- 230f9fb: feat: prefill the authentication data
- 77c62d3: fix: path isn’t prefixed (<https://github.com/scalar/scalar/issues/937>)
- Updated dependencies [e0faebb]
- Updated dependencies [92a8b9f]
- Updated dependencies [abfb086]
- Updated dependencies [76f4041]
  - @scalar/api-client@0.12.0
  - @scalar/use-keyboard-event@0.5.9
  - @scalar/swagger-editor@0.10.5
  - @scalar/swagger-parser@0.5.16
  - @scalar/use-codemirror@0.8.4
  - @scalar/use-tooltip@0.5.9
  - @scalar/components@0.2.3
  - @scalar/use-toasts@0.5.14
  - @scalar/use-modal@0.2.4
  - @scalar/themes@0.5.5

## 1.15.6

### Patch Changes

- 27a9e708: fix: remove type="text" from the search button placeholder span

## 1.15.5

### Patch Changes

- Updated dependencies [cb8139e7]
  - @scalar/swagger-editor@0.10.4
  - @scalar/api-client@0.11.5

## 1.15.4

### Patch Changes

- 15738a16: fix: set custom scroll on container for endpoints overview
- Updated dependencies [037029cc]
  - @scalar/api-client@0.11.4

## 1.15.3

### Patch Changes

- Updated dependencies [d4fff0de]
  - @scalar/use-codemirror@0.8.3
  - @scalar/api-client@0.11.3
  - @scalar/swagger-editor@0.10.3

## 1.15.2

### Patch Changes

- Updated dependencies [f8650e4f]
  - @scalar/use-codemirror@0.8.2
  - @scalar/api-client@0.11.2
  - @scalar/swagger-editor@0.10.2

## 1.15.1

### Patch Changes

- Updated dependencies [dd6dd283]
- Updated dependencies [b1f3cb49]
  - @scalar/swagger-editor@0.10.1
  - @scalar/use-codemirror@0.8.1
  - @scalar/api-client@0.11.1

## 1.15.0

### Minor Changes

- 612431b4: Migrate model logic from codemirror component to hook
- 26340b12: feat: update components to support all basic http request methods

### Patch Changes

- Updated dependencies [612431b4]
- Updated dependencies [26340b12]
  - @scalar/swagger-editor@0.10.0
  - @scalar/use-codemirror@0.8.0
  - @scalar/api-client@0.11.0

## 1.14.10

### Patch Changes

- a963f10e: fix: shrink label and not actions on mobile
- 4db085f4: feat: use provided examples for the request and the response
- d1c085a0: fix: only open models sidebar section on scroll

## 1.14.9

### Patch Changes

- 2f7ce4d8: feat: improve model look and feel

## 1.14.8

### Patch Changes

- d7dbba87: fix: css reset on markdown details summary

## 1.14.7

### Patch Changes

- ba5b70ce: feat: collapse all subschemas by default

## 1.14.6

### Patch Changes

- 04c0bd9b: feat: details/summary tags in markdown
- 569c104f: fix: swagger 2.0 response body isn’t shown
- Updated dependencies [04c0bd9b]
  - @scalar/swagger-editor@0.9.12

## 1.14.5

### Patch Changes

- 6da73708: feat: handle application/zip responses in the API client
- Updated dependencies [6da73708]
  - @scalar/swagger-editor@0.9.11
  - @scalar/use-codemirror@0.7.22
  - @scalar/api-client@0.10.2

## 1.14.4

### Patch Changes

- Updated dependencies [cd7afa70]
  - @scalar/use-codemirror@0.7.21
  - @scalar/api-client@0.10.1
  - @scalar/swagger-editor@0.9.10

## 1.14.3

### Patch Changes

- e9eefff4: feat: improve custom example block with try request button, path and improved select
- Updated dependencies [dccb83ab]
  - @scalar/api-client@0.10.0

## 1.14.2

### Patch Changes

- 6caef07c: fix: response examples with a single value don’t render

## 1.14.1

### Patch Changes

- eb4faf8c: fix: search input has autocomplete enabled

## 1.14.0

### Minor Changes

- a244b049: Fix markdown table alignment

## 1.13.19

### Patch Changes

- 3d712d74: chore: remove light/dark mode features from useCodeMirror
- Updated dependencies [3d712d74]
  - @scalar/use-codemirror@0.7.20
  - @scalar/api-client@0.9.4
  - @scalar/swagger-editor@0.9.9

## 1.13.18

### Patch Changes

- b4f66f0b: fix: example spec not loading on mobile

## 1.13.17

### Patch Changes

- 8ffea2ae: feat: better schema support for params
- e073b015: fix: allow response to scroll horizontally

## 1.13.16

### Patch Changes

- fcb2b75b: fix: text in method badges wraps for PATCH operations
- 8e7fcfa0: chore: improve types

## 1.13.15

### Patch Changes

- 706b29f2: feat: render images in the description
- d8fc0544: feat: add support for `x-custom-examples` (custom request examples)
- 55e74b08: feat: show nullable properties
- 8573da8d: feat: use schema examples

## 1.13.14

### Patch Changes

- 455deefe: feat: export SidebarElement and SidebarGroup
- 75e1cdf8: fix: only activate hotkey if component is active
- Updated dependencies [75e1cdf8]
  - @scalar/use-keyboard-event@0.5.8
  - @scalar/api-client@0.9.3

## 1.13.13

### Patch Changes

- 7e0ca478: fix: Restoring missing forward slash between URL and API routes
- 9ca25eda: fix: additionalProperties: false is ignored
- e5354121: fix: better deal with incomplete schemas

## 1.13.12

### Patch Changes

- 2c7e0b5c: feat: show webhooks
- c3186f9e: feat: show security schema key and description
- Updated dependencies [2c7e0b5c]
  - @scalar/swagger-parser@0.5.15

## 1.13.11

### Patch Changes

- 57f899f2: fix: search keyboard navigation doesn’t work when the mouse hovers the results
- cb4093f2: feat: show additionalProperties in example requests/responses and in Models

## 1.13.10

### Patch Changes

- c9abbbc0: fix: classic scrollbar
- 81543f42: chore: add support for Node 18
- cca668a2: fix: styles on classic layout client libraries
- Updated dependencies [81543f42]
  - @scalar/use-keyboard-event@0.5.7
  - @scalar/swagger-editor@0.9.8
  - @scalar/swagger-parser@0.5.14
  - @scalar/use-codemirror@0.7.19
  - @scalar/use-clipboard@0.5.13
  - @scalar/use-tooltip@0.5.8
  - @scalar/api-client@0.9.2
  - @scalar/components@0.2.2
  - @scalar/use-toasts@0.5.13
  - @scalar/use-modal@0.2.3
  - @scalar/themes@0.5.4

## 1.13.9

### Patch Changes

- cb45bb13: feat: scroll search selected item into view with keyboard nav
- e87a2474: fix: enter key navigating search item

## 1.13.7

### Patch Changes

- Updated dependencies [479a7e3e]
  - @scalar/swagger-editor@0.9.7
  - @scalar/use-codemirror@0.7.18
  - @scalar/api-client@0.9.1

## 1.13.6

### Patch Changes

- b53b28c1: fix: toggle icon does not toggle
- 460e25c0: feat: show/hide readOnly and writeOnly attributes in requests/responses

## 1.13.5

### Patch Changes

- 09a27371: feat: add headings from the description to the search
- 629ebd81: fix: basePath (Swagger 2.0) is ignored
- 5ca138ee: - Removed activeBreadCrumb from api-client as its available in the slot
  - Centralized navigation logic
  - use proper anchor navigation instead of scrollIntoView, it will also be saved to history
  - scrolling down will open the next section
- 5ca138ee: fix: open section on search result click
- b8ce7fd5: feat: show body and formData parameters (Swagger 2.0)
- Updated dependencies [5ca138ee]
- Updated dependencies [b8ce7fd5]
  - @scalar/api-client@0.9.0
  - @scalar/swagger-editor@0.9.6
  - @scalar/use-toasts@0.5.12
  - @scalar/use-modal@0.2.2
  - @scalar/themes@0.5.3
  - @scalar/use-clipboard@0.5.12
  - @scalar/components@0.2.1

## 1.13.4

### Patch Changes

- dae1010a: chore: update axios to 1.6.5
- Updated dependencies [dae1010a]
  - @scalar/api-client@0.8.10

## 1.13.3

### Patch Changes

- 87032eed: feat: show raw response schema
- Updated dependencies [6cc43ab7]
  - @scalar/swagger-editor@0.9.5

## 1.13.2

### Patch Changes

- 6d777194: feat: release themes
- Updated dependencies [6d777194]
  - @scalar/swagger-editor@0.9.4
  - @scalar/api-client@0.8.9
  - @scalar/components@0.2.1
  - @scalar/themes@0.5.2

## 1.13.1

### Patch Changes

- 20790661: feat: add space themes

## 1.13.0

### Minor Changes

- 97cd84e9: feat: client ignore list

### Patch Changes

- 5dac9c51: fix: open section on search result click
- 0e0f34b3: fix: cleanup safari bugs
- 7582e82a: fix: classic layout stylings
- Updated dependencies [0e0f34b3]
  - @scalar/api-client@0.8.8

## 1.12.9

### Patch Changes

- d5d55407: feat: expose dark mode light mode property in config
- 7d502131: fix: add markdown rendering for body schema
- 3e7c4cf7: feat: add fetch examples
- Updated dependencies [c171c9d9]
  - @scalar/use-codemirror@0.7.17
  - @scalar/api-client@0.8.7
  - @scalar/swagger-editor@0.9.3

## 1.12.8

### Patch Changes

- 859977f8: feat: Add dynamic content type selection for request body

## 1.12.7

### Patch Changes

- 0b66933d: fix: declare theme font for buttons and fix regressed font weight
- Updated dependencies [0b66933d]
  - @scalar/swagger-editor@0.9.2

## 1.12.6

### Patch Changes

- 87ed7f01: fix: markdown second level margin issue

## 1.12.5

### Patch Changes

- 4513c725: feat: add intro flare for gradients

## 1.12.4

### Patch Changes

- 06f800cc: fix: regression ui bugs
- Updated dependencies [06f800cc]
  - @scalar/api-client@0.8.6

## 1.12.3

### Patch Changes

- bf29f8df: fix: add text/plain support
- Updated dependencies [bf29f8df]
  - @scalar/api-client@0.8.5

## 1.12.2

### Patch Changes

- 0f9791b7: fix: add null check to cookies and proper withCredentials set on cookie addition
- Updated dependencies [0f9791b7]
  - @scalar/api-client@0.8.4

## 1.12.1

### Patch Changes

- 54be5027: fix: make fuse data reactive
- 6c4d608f: refactor: scope all sidebar styles

## 1.12.0

### Minor Changes

- 1c4f4c88: feat: classic layout polish

### Patch Changes

- 432d16fe: feat: add an OpenAuth2 interface
- Updated dependencies [1c4f4c88]
- Updated dependencies [2d7e3e6e]
  - @scalar/components@0.2.0
  - @scalar/swagger-editor@0.9.1

## 1.11.1

### Patch Changes

- 855a6713: fix: remove caching of configuration when updating spec as prop
- 5f270ca4: chore: export stores and helpers
- 6cbb5a65: refactor: use Schema component to render parameters and response body

## 1.11.0

### Minor Changes

- 1972947f: chore: removed yjs and hocus pocus from swagger editor

### Patch Changes

- e99eb215: fix: align mobile navigation to header
- cf30daa2: fix: add JSON.stringify to undici body
- 4b28e96c: style: add position sticky to endpoints overview
- Updated dependencies [1972947f]
  - @scalar/swagger-editor@0.9.0

## 1.10.2

### Patch Changes

- 70f33ea2: fix: references mobile menu position relative bug

## 1.10.1

### Patch Changes

- 01afd152: fix: sidebar on mobile doesnt close once changing active item

## 1.10.0

### Minor Changes

- f2a7a214: feat: remove border from introduction card headings

### Patch Changes

- 5efb80bb: feat: add undici example requests
- 8436e115: feat: classic introduction layout
- 5d6b539b: feat: toggle parameters to include/exclude them in/from the request
- c24583ba: feat: show schema description in parameter item
- a1319e8b: Switched internal component library to use ScalarComponents instead
- d1caa4ee: fix: self contain app and toast containers + size changing fix
- Updated dependencies [5d6b539b]
- Updated dependencies [a1319e8b]
- Updated dependencies [d1caa4ee]
  - @scalar/api-client@0.8.3
  - @scalar/components@0.1.0
  - @scalar/swagger-editor@0.8.4
  - @scalar/swagger-parser@0.5.13
  - @scalar/use-codemirror@0.7.16
  - @scalar/use-modal@0.2.1
  - @scalar/themes@0.5.1
  - @scalar/use-toasts@0.5.11
  - @scalar/use-clipboard@0.5.11

## 1.9.2

### Patch Changes

- 648e5a98: chore: don’t add optional parameters to the client

## 1.9.1

### Patch Changes

- edb02e76: fix: windows select menu not updating on prefers color scheme
- Updated dependencies [edb02e76]
  - @scalar/api-client@0.8.2

## 1.9.0

### Minor Changes

- c45ae5e8: feat: add accordion layout for schema models

### Patch Changes

- d7da3147: fix: remove duplicate slash in example and client

## 1.8.0

### Minor Changes

- f9bfa97: feat: add buttons to header for classic layout

### Patch Changes

- d45f5a5: fix: handle root path in request generation
- Updated dependencies [f9bfa97]
  - @scalar/swagger-editor@0.8.3
  - @scalar/use-toasts@0.5.10
  - @scalar/use-clipboard@0.5.10

## 1.7.1

### Patch Changes

- 4423876: chore: make Axios the default client for Node.js
- 4423876: chore: remove unirest and node-fetch from the client lists

## 1.7.0

### Minor Changes

- 4f2fcc3: feat: classic layout content

### Patch Changes

- Updated dependencies [4f2fcc3]
  - @scalar/swagger-editor@0.8.2

## 1.6.1

### Patch Changes

- f87910d: feat: prefill path, header, cookie, query parameters from the spec
- Updated dependencies [f87910d]
  - @scalar/api-client@0.8.1

## 1.6.0

### Minor Changes

- c04c2ea: feat: show references sidebar slot content in api client sidebar

### Patch Changes

- 90ffeb5: refactor: extract layout type into component
- 98e01a2: fix: prevent css leakage from references reset
- 654333a: fix: oneOf rules for arrays are ignored
- 84c0c77: chore: change Download OpenAPI Spec button text
- 4e5d00e: style: visualize deprecated operations
- Updated dependencies [98e01a2]
- Updated dependencies [c04c2ea]
  - @scalar/swagger-editor@0.8.1

## 1.5.0

### Minor Changes

- f38bb61: chore: remove swagger editor tabs

### Patch Changes

- 349589a: feat: expose spec content updates
- Updated dependencies [349589a]
- Updated dependencies [f38bb61]
  - @scalar/api-client@0.8.0
  - @scalar/swagger-editor@0.8.0
  - @scalar/use-modal@0.2.0
  - @scalar/themes@0.5.0

## 1.4.0

### Minor Changes

- b974eeb: feat: swagger UI style layout

### Patch Changes

- b65840b: refactor: keep track of the collapsed sidebar items in @scalar/api-reference
- 95fbc01: fix: hono middleware fails to read configuration.spec.content
- b65840b: fix: URL doesn’t match the active sidebar item
- Updated dependencies [b65840b]
  - @scalar/api-client@0.7.37

## 1.3.0

### Minor Changes

- 37b974c: feat: expose footer slot on standalone component

### Patch Changes

- b77d087: feat: add a customCss property to the configuration object

## 1.2.7

### Patch Changes

- Updated dependencies [bc23e62]
  - @scalar/api-client@0.7.36

## 1.2.6

### Patch Changes

- ed7cc0d: fix: remove leaky header css
- Updated dependencies [2251ea5]
- Updated dependencies [fdaabfe]
- Updated dependencies [fdaabfe]
  - @scalar/swagger-editor@0.7.11
  - @scalar/api-client@0.7.35

## 1.2.5

### Patch Changes

- 35dffe4: chore: include @scalar dependencies in the bundle
- 5c66be8: chore: replace imports pointing to src with relative paths
- Updated dependencies [35dffe4]
- Updated dependencies [5c66be8]
  - @scalar/use-keyboard-event@0.5.6
  - @scalar/swagger-editor@0.7.10
  - @scalar/swagger-parser@0.5.12
  - @scalar/use-codemirror@0.7.15
  - @scalar/use-clipboard@0.5.9
  - @scalar/use-tooltip@0.5.7
  - @scalar/api-client@0.7.34
  - @scalar/use-toasts@0.5.9
  - @scalar/use-modal@0.1.9

## 1.2.4

### Patch Changes

- c3b215f: chore: no pinned peer dependency versions
- Updated dependencies [c3b215f]
  - @scalar/use-keyboard-event@0.5.5
  - @scalar/swagger-editor@0.7.9
  - @scalar/use-codemirror@0.7.14
  - @scalar/use-tooltip@0.5.6
  - @scalar/api-client@0.7.33
  - @scalar/use-toasts@0.5.8
  - @scalar/use-modal@0.1.8
  - @scalar/themes@0.4.2
  - @scalar/use-clipboard@0.5.8

## 1.2.3

### Patch Changes

- 55246e5: chore: rewrite all package.jsons (including their prod, dev and peer dependency requirements)
- f2941f5: feat: add `metaData` to the configuration to pass meta tags (title, opengraph data …)
- Updated dependencies [55246e5]
  - @scalar/use-keyboard-event@0.5.4
  - @scalar/swagger-editor@0.7.8
  - @scalar/swagger-parser@0.5.11
  - @scalar/use-codemirror@0.7.13
  - @scalar/use-clipboard@0.5.7
  - @scalar/use-tooltip@0.5.5
  - @scalar/api-client@0.7.32
  - @scalar/use-toasts@0.5.7
  - @scalar/use-modal@0.1.7
  - @scalar/themes@0.4.1

## 1.2.2

### Patch Changes

- 81490fb: feat: pass global parameters and parameters to the api client
- 18bb6a4: fix: offset sections by header height for scrolling

## 1.2.1

### Patch Changes

- fa34e17: fix: set search modal variant
- 9e6cc67: fix: don't handle search shortcut if component is deactivated

## 1.2.0

### Minor Changes

- edb09a0: refactor: expose slot props for reference base component

### Patch Changes

- 678e383: fix: no authentication shouldn’t render an empty form
- c51124f: feat: add anchors to headings

## 1.1.7

### Patch Changes

- Updated dependencies [1a2afb6]
  - @scalar/swagger-editor@0.7.7

## 1.1.6

### Patch Changes

- 36761e4: feat: make the available tabs configurable
- Updated dependencies [8e65ba9]
- Updated dependencies [36761e4]
  - @scalar/swagger-editor@0.7.6

## 1.1.5

### Patch Changes

- b8dc5a5: fix: show path parameters in the parameter tables
- Updated dependencies [b6552df]
- Updated dependencies [b8dc5a5]
- Updated dependencies [04875a6]
  - @scalar/swagger-editor@0.7.5
  - @scalar/swagger-parser@0.5.10

## 1.1.4

### Patch Changes

- 752dcf3: feat: add support for models with top level anyOf, allOf, oneOf …
- Updated dependencies [a1575f2]
  - @scalar/swagger-parser@0.5.9

## 1.1.3

### Patch Changes

- 75df2d2: feat: use bearer auth as the fallback for http auth
- c97e8e6: chore: add form tag to auth credentials
- 52c20e5: style: no text transform for model names
- b1fe23c: feat: add support for oneOf in response schemas
  feat: add support for allOf in response schemas
- 1208a7f: feat: add support for Swagger 2.0 host and schemes configuration
- Updated dependencies [3d6027c]
  - @scalar/swagger-parser@0.5.8

## 1.1.2

### Patch Changes

- d062fd9: fix: deep linking in api references

## 1.1.1

### Patch Changes

- 5eb5dcf: refactor: bring back footer slot

## 1.1.0

### Minor Changes

- 77dce14: refactor(references)!: remove deprecated component props
  refactor(references): extract references code into base component
  feat(references): expose new props for references base component

### Patch Changes

- d3205e5: feat: support request bodies with other mime types than JSON
- aa2a575: fix: cards overlapping header
- Updated dependencies [801f1b5]
  - @scalar/swagger-editor@0.7.4

## 1.0.6

### Patch Changes

- 366b142: fix: ignore proxy when swagger spec is a path
- e1dc955: fix: add fallback to name for models if no xml attribute passed
- Updated dependencies [ceb7952]
  - @scalar/api-client@0.7.31

## 1.0.5

### Patch Changes

- ff81f70: refactor: move getting started example to GettingStarted component
- 5da1fc6: security: update axios from 1.5.0 to 1.6.1
- ff81f70: fix: don’t overwrite the CodeMirror content when collaborative editing is enabled
- Updated dependencies [ff81f70]
- Updated dependencies [5da1fc6]
- Updated dependencies [ff81f70]
  - @scalar/swagger-editor@0.7.3
  - @scalar/api-client@0.7.30

## 1.0.4

### Patch Changes

- 7fb2302: feat: detect variables in URLs
- 54098d7: chore: better fallbacks for the operation.name
- dd06807: fix: optional chain for request bodies
- 551aa7d: fix: mobile sidebar always open by default
- 7fb2302: fix: show server variables for single URLs too
- 3eff44f: fix: show description component only when a description is specified
- f0dca6c: fix: add fallback if no summary or key is provided for examples
- Updated dependencies [54098d7]
- Updated dependencies [7fb2302]
  - @scalar/swagger-parser@0.5.7
  - @scalar/api-client@0.7.29

## 1.0.3

### Patch Changes

- c92a3a3: fix: active state for the headings taken from the description
- 57cea1a: fix: don’t show a version badge if no version is defined
- dce99ae: fix: removed deleted icons from type definition
- 009a720: fix: add missing http logo
- 48118ba: feat: add updateContent event to the ApiReference component
- dab853a: chore: remove unused dependencies
- Updated dependencies [f4681d5]
- Updated dependencies [c92a3a3]
- Updated dependencies [48118ba]
- Updated dependencies [dab853a]
  - @scalar/swagger-editor@0.7.2
  - @scalar/use-codemirror@0.7.12
  - @scalar/swagger-parser@0.5.6
  - @scalar/api-client@0.7.28
  - @scalar/use-modal@0.1.6

## 1.0.2

### Patch Changes

- a7e6c25: fix: externalize remark/rehype dependencies to fix SSG builds
- 4253b4a: fix: move footer below sidebar and editor when toggled
- Updated dependencies [a7e6c25]
  - @scalar/swagger-editor@0.7.1

## 1.0.1

### Patch Changes

- 68edf8c: feat: add oas version and spec version to title
- e482ce0: fix: don’t overwrite the content if there is nothing configured
- 6af9829: refactor: add a ApiReferenceLayout component to offer slots for everything
- 6bdc65b: Exported ApiReferenceLayout as separate component

## 1.0.0

### Minor Changes

- 440815a: Add getting started to empty render area

### Patch Changes

- 94d2fe4: fix: don’t show a security scheme select when there is only one
- b0835a2: users not using themed css fallbacks
- c470db5: make --theme priority over --default-theme in misc places
- 5243ae4: make search modal hotkey configurable
- 509db1e: refactor: move all api reference refs and watchers to hooks
- Updated dependencies [b0835a2]
- Updated dependencies [440815a]
- Updated dependencies [c470db5]
- Updated dependencies [da431d9]
- Updated dependencies [3c6f54f]
- Updated dependencies [509db1e]
- Updated dependencies [a4f1b08]
  - @scalar/use-modal@0.1.5
  - @scalar/swagger-editor@0.7.0
  - @scalar/api-client@0.7.27
  - @scalar/use-codemirror@0.7.11

## 0.8.10

### Patch Changes

- 8c15df74: remove extra borders + fix spacing when only 1 server child

## 0.8.9

### Patch Changes

- 9c7a5722: feat: make the server selectable
  feat: add inputs for server variables
  feat: pass configured server environment to example requests
  feat: pass configured server environment to the api client
  refactor: new helpers to generate the request data for the example request and the client
- a5df4a5b: fix: don’t show generated example responses if there’s an example
- Updated dependencies [9c7a5722]
  - @scalar/api-client@0.7.26

## 0.8.8

### Patch Changes

- 8e2e4e5a: fix markdown collisions + prefix the card name
- Updated dependencies [8e2e4e5a]
  - @scalar/swagger-editor@0.6.30
  - @scalar/api-client@0.7.25

## 0.8.7

### Patch Changes

- db24e103: hotfix: import spec from url
- Updated dependencies [db24e103]
  - @scalar/swagger-editor@0.6.29

## 0.8.6

### Patch Changes

- c75b13b1: hotfix: load the swagger editor even if it’s not used

## 0.8.5

### Patch Changes

- 2f0b2f01: fix: add deprecated footerBelowSidebar again (use configuration object instead)
- 2f0b2f01: feat: add download spec button
- 2f0b2f01: refactor: improve the data flow between the reference and the swagger editor
- 2f0b2f01: refactor: move json helpers to separate files
- Updated dependencies [2f0b2f01]
- Updated dependencies [2f0b2f01]
  - @scalar/swagger-editor@0.6.28
  - @scalar/api-client@0.7.24

## 0.8.4

### Patch Changes

- Updated dependencies [a73ee9d8]
  - @scalar/swagger-editor@0.6.27

## 0.8.3

### Patch Changes

- d5fccba9: add ai writer to swagger editor
- Updated dependencies [d5fccba9]
  - @scalar/swagger-editor@0.6.26

## 0.8.2

### Patch Changes

- 3b042270: fix: active state for operations with multiple tags
- 4685f391: feat: introducing the new universal configuration object
- 8ac1ad69: chore: use different heading levels
- 28191084: feat: add security schemes to the reference
- e01134d4: style: use horizontal ellipsis to indicate strings in example responses
- Updated dependencies [64f8a018]
- Updated dependencies [ce04794a]
- Updated dependencies [7c3091c6]
  - @scalar/use-codemirror@0.7.10
  - @scalar/api-client@0.7.23
  - @scalar/swagger-editor@0.6.25

## 0.8.1

### Patch Changes

- 7ed5c61a: fix: add target blank to markdown links

## 0.8.0

### Minor Changes

- 2eba4010: Refactor and simplify API references layout

### Patch Changes

- 9d352b13: fix: make the sidebar work with tags without operations
- b71c4db7: feat: example objects in arrays for example responses
- 01109c6f: feat: use min value as the default for generated example responses
- Updated dependencies [df74d017]
- Updated dependencies [75d12f56]
- Updated dependencies [2eba4010]
  - @scalar/api-client@0.7.22
  - @scalar/use-toasts@0.5.6
  - @scalar/use-clipboard@0.5.6

## 0.7.11

### Patch Changes

- 1f064818: added scrolling to the sidebar on highlight
- 1bd5fb80: feat: add syntax highlighting to the markdown renderer

## 0.7.10

### Patch Changes

- c1cb507d: fix: search modal not scrolling to proper endpoints
- d1fcd043: ensure endpoint parent tag is open before trying to scroll

## 0.7.9

### Patch Changes

- 45ac0aaa: fix missing property description

## 0.7.8

### Patch Changes

- ab348cb5: Mobile improvements and layout fixes + consitency improvements
- 211ed1c7: polish up the models
- ca2689b6: feat: add example request body to example request generator
- ae247253: refactor: move generateRequest helpers to @scalar/api-reference
- 5896b08d: fix: add missing null check to jsonRequest requestBody
- Updated dependencies [ab348cb5]
- Updated dependencies [aa24dbe6]
- Updated dependencies [ae247253]
  - @scalar/api-client@0.7.21
  - @scalar/use-codemirror@0.7.9
  - @scalar/swagger-editor@0.6.24

## 0.7.7

### Patch Changes

- 0495c0f9: feat: show models ("schemas") in the reference
- 528df9d1: feat: add support for oneOf, anyOf, allOf, not schema rules
- 8915c5cf: fix: add null check to tag operations in sidebar
- d755d34e: fix: default show endpoint when tags have one endpoint
- a161c962: fix: better deal with empty descriptions
- 7e7ea175: feat: use default value in schemas for example responses

## 0.7.6

### Patch Changes

- d87566fd: refactor: new section components, new sidebar
- 43628366: Fix overflow and scrolling issues for API client
- 6131fa72: chore: update README
- dd8df965: feat: add requestbody to api client if json schema available
- 52534317: Fix references not respecting height on mobile Safari
- Updated dependencies [db7f5f57]
- Updated dependencies [d87566fd]
- Updated dependencies [8be53df2]
- Updated dependencies [4eaee866]
- Updated dependencies [43628366]
- Updated dependencies [06b46553]
- Updated dependencies [dd8df965]
  - @scalar/swagger-parser@0.5.5
  - @scalar/swagger-editor@0.6.23
  - @scalar/api-client@0.7.20

## 0.7.5

### Patch Changes

- fd875bc7: feat: show headings with a higher depth in the sidebar
- 28cce042: fix: externalize markdown plugins to not break SSG
- Updated dependencies [28cce042]
  - @scalar/api-client@0.7.19

## 0.7.4

### Patch Changes

- 51029c1d: add interactive params, headers and variables
- Updated dependencies [51029c1d]
  - @scalar/api-client@0.7.18

## 0.7.3

### Patch Changes

- 99936ab8: feat: add markdown headings to the sidebar
- 08e8f637: style: improve markdown code blocks

## 0.7.2

### Patch Changes

- fd6cf1bb: fix: too much recursion
- 357a174d: feat: fix import URL, use proxy to fetch files
- Updated dependencies [fd6cf1bb]
- Updated dependencies [357a174d]
- Updated dependencies [357a174d]
  - @scalar/swagger-parser@0.5.4
  - @scalar/swagger-editor@0.6.22

## 0.7.1

### Patch Changes

- 3c2bc6a9: style: update the search modal style

## 0.7.0

### Minor Changes

- fd38deb0: Add mobile menu and breadcrumbs

### Patch Changes

- Updated dependencies [fd38deb0]
  - @scalar/themes@0.4.0
  - @scalar/api-client@0.7.17
  - @scalar/swagger-editor@0.6.21

## 0.6.23

### Patch Changes

- af4ec8d3: update discord links
- e643b56e: Fix incorrectly named css variables
- c6ac9ff4: fix search modal reactivity
- 749f2f3f: fix: initial swagger editor content is parsed
- 91b09499: Fix breadcrums throwing error for specs without operations in tags
- Updated dependencies [af4ec8d3]
- Updated dependencies [749f2f3f]
  - @scalar/use-keyboard-event@0.5.3
  - @scalar/swagger-editor@0.6.20
  - @scalar/swagger-parser@0.5.3
  - @scalar/use-codemirror@0.7.8
  - @scalar/use-clipboard@0.5.5
  - @scalar/use-tooltip@0.5.4
  - @scalar/api-client@0.7.16
  - @scalar/use-toasts@0.5.5
  - @scalar/themes@0.3.11

## 0.6.22

### Patch Changes

- d4789991: fix: populate search fuse data immediately

## 0.6.21

### Patch Changes

- ea110ca0: feat: export SearchModal component
- 1cbcabd7: lots of amazing fixes from when we missed last patch
- 9d22b4ca: fix: make the base urls reactive
- 437c4b01: amazing sprint fixes
- Updated dependencies [33604a1b]
- Updated dependencies [1cbcabd7]
- Updated dependencies [d7b12610]
  - @scalar/swagger-parser@0.5.2
  - @scalar/api-client@0.7.15
  - @scalar/use-keyboard-event@0.5.2
  - @scalar/swagger-editor@0.6.19
  - @scalar/use-codemirror@0.7.7
  - @scalar/use-clipboard@0.5.4
  - @scalar/use-tooltip@0.5.3
  - @scalar/use-toasts@0.5.4
  - @scalar/use-modal@0.1.4
  - @scalar/themes@0.3.10

## 0.6.20

### Patch Changes

- 37353dd1: feat: add `data-proxy-url` to the HTML API
- Updated dependencies [a7f776ba]
  - @scalar/swagger-editor@0.6.18

## 0.6.19

### Patch Changes

- eb0c3201: Lot's of small things + bigger temp fix for the multi content cards
- Updated dependencies [eb0c3201]
  - @scalar/swagger-editor@0.6.17
  - @scalar/api-client@0.7.14
  - @scalar/themes@0.3.9

## 0.6.18

### Patch Changes

- Updated dependencies [3805e649]
  - @scalar/swagger-editor@0.6.16

## 0.6.17

### Patch Changes

- Updated dependencies [be239745]
  - @scalar/use-codemirror@0.7.6
  - @scalar/api-client@0.7.13
  - @scalar/swagger-editor@0.6.15

## 0.6.16

### Patch Changes

- 0f87c35d: feat: add dark mode toggle 👀
- 3dd2574d: sidebar toggle not flex aligned + fix folder colors
- Updated dependencies [30aee7d1]
- Updated dependencies [99744358]
- Updated dependencies [24deb723]
- Updated dependencies [3dd2574d]
  - @scalar/api-client@0.7.12
  - @scalar/swagger-editor@0.6.14

## 0.6.15

### Patch Changes

- 7b6c21e5: request history ui and some other small type changes
- Updated dependencies [7b6c21e5]
  - @scalar/api-client@0.7.11
  - @scalar/use-modal@0.1.3
  - @scalar/swagger-editor@0.6.13

## 0.6.14

### Patch Changes

- 46142c0a: reference theme fixes
- Updated dependencies [46142c0a]
  - @scalar/swagger-editor@0.6.12
  - @scalar/api-client@0.7.10
  - @scalar/themes@0.3.8

## 0.6.13

### Patch Changes

- 727d7f47: make swagger editor tab state controllable via prop
- Updated dependencies [727d7f47]
- Updated dependencies [727d7f47]
  - @scalar/swagger-editor@0.6.11

## 0.6.12

### Patch Changes

- Updated dependencies [4b4bc4d7]
- Updated dependencies [30d54d16]
- Updated dependencies [48df28ef]
- Updated dependencies [1d02c811]
  - @scalar/api-client@0.7.9
  - @scalar/themes@0.3.7
  - @scalar/swagger-editor@0.6.10

## 0.6.11

### Patch Changes

- b76f4d1e: Reference search + some app hover states
- Updated dependencies [b76f4d1e]
  - @scalar/swagger-editor@0.6.9
  - @scalar/use-codemirror@0.7.5
  - @scalar/api-client@0.7.8
  - @scalar/use-modal@0.1.2
  - @scalar/themes@0.3.6

## 0.6.10

### Patch Changes

- 07b99141: api client in refs touch ups
- Updated dependencies [07b99141]
  - @scalar/api-client@0.7.7

## 0.6.9

### Patch Changes

- 4985562c: polish codemirror theme colors
- Updated dependencies [4985562c]
  - @scalar/use-codemirror@0.7.4
  - @scalar/themes@0.3.5
  - @scalar/api-client@0.7.6
  - @scalar/swagger-editor@0.6.8

## 0.6.8

### Patch Changes

- Updated dependencies [58af0623]
  - @scalar/use-codemirror@0.7.3
  - @scalar/api-client@0.7.5
  - @scalar/swagger-editor@0.6.7

## 0.6.7

### Patch Changes

- cd5f2685: codemirror colors + font fixes throughout app
- Updated dependencies [cd5f2685]
  - @scalar/swagger-editor@0.6.6
  - @scalar/api-client@0.7.4
  - @scalar/use-toasts@0.5.3
  - @scalar/themes@0.3.4
  - @scalar/use-clipboard@0.5.3

## 0.6.6

### Patch Changes

- 8823d7a1: cleanup ui
- Updated dependencies [8823d7a1]
  - @scalar/use-codemirror@0.7.2
  - @scalar/api-client@0.7.3
  - @scalar/swagger-editor@0.6.5

## 0.6.5

### Patch Changes

- Updated dependencies [5363374d]
  - @scalar/swagger-editor@0.6.4

## 0.6.4

### Patch Changes

- 449305f4: marketing content section
- 3e912c75: getting started page design
- 048555c6: feat: add CHANGELOG.md to the package
- df62875a: fix: don’t render tags without endpoints, use path as fallback for the endpoint heading
- Updated dependencies [449305f4]
- Updated dependencies [3e912c75]
- Updated dependencies [048555c6]
  - @scalar/swagger-editor@0.6.3
  - @scalar/api-client@0.7.2
  - @scalar/use-modal@0.1.1
  - @scalar/use-keyboard-event@0.5.1
  - @scalar/swagger-parser@0.5.1
  - @scalar/use-codemirror@0.7.1
  - @scalar/use-clipboard@0.5.2
  - @scalar/use-tooltip@0.5.2
  - @scalar/use-toasts@0.5.2
  - @scalar/themes@0.3.3

## 0.6.3

### Patch Changes

- 75a69ba7: feat: add `theme` prop and improve theme support
- effc1f31: feat: add new HTML API based on script tags
  chore: deprecate old div based HTML API
- 75a69ba7: refactor: rename @scalar/default-theme to @scalar/themes, add more themes
- b03a09c7: chore: remove Vite env proxy variable
- 11270915: fix: use higher z-index values
- Updated dependencies [75a69ba7]
- Updated dependencies [d6a10e1f]
- Updated dependencies [75a69ba7]
  - @scalar/swagger-editor@0.6.2
  - @scalar/api-client@0.7.1
  - @scalar/themes@0.3.2

## 0.6.2

### Patch Changes

- b184bdf2: codemirror themeing and other theme fixes
- e9861139: feat: pass an already parsed OpenAPI spec to the ApiReference component
- 8751c874: Fix background color not being applied below rendered references
- addd9fa2: feat: use `default` prefix for all CSS variables
- Updated dependencies [b184bdf2]
- Updated dependencies [6caceb45]
- Updated dependencies [8751c874]
- Updated dependencies [3b1fec80]
- Updated dependencies [addd9fa2]
- Updated dependencies [2006aa43]
  - @scalar/swagger-editor@0.6.1
  - @scalar/use-codemirror@0.7.0
  - @scalar/default-theme@0.3.1
  - @scalar/api-client@0.7.0
  - @scalar/use-tooltip@0.5.1
  - @scalar/use-toasts@0.5.1
  - @scalar/use-clipboard@0.5.1

## 0.6.1

### Patch Changes

- 5a5e760f: fix: use .js as file extension for the browser build

## 0.6.0

### Minor Changes

- 87fda5af: chore: update dependencies

### Patch Changes

- ef080a26: chore: format package.json
- 9d925e1c: feat: add browser build to the package
- 2cfc8786: feat: add a ton more clients to render example requests
- Updated dependencies [ef080a26]
- Updated dependencies [87fda5af]
- Updated dependencies [45645710]
  - @scalar/use-keyboard-event@0.5.0
  - @scalar/swagger-editor@0.6.0
  - @scalar/swagger-parser@0.5.0
  - @scalar/use-codemirror@0.6.0
  - @scalar/themes@0.3.0
  - @scalar/use-clipboard@0.5.0
  - @scalar/use-tooltip@0.5.0
  - @scalar/api-client@0.6.0
  - @scalar/use-toasts@0.5.0

## 0.5.6

### Patch Changes

- 81336114: add yjs support
- Updated dependencies [81336114]
  - @scalar/swagger-editor@0.5.6
  - @scalar/use-codemirror@0.5.4
  - @scalar/api-client@0.5.5

## 0.5.5

### Patch Changes

- Updated dependencies [068669b6]
  - @scalar/use-codemirror@0.5.3
  - @scalar/api-client@0.5.4
  - @scalar/swagger-editor@0.5.5

## 0.5.4

### Patch Changes

- Updated dependencies [ac492d94]
  - @scalar/use-codemirror@0.5.2
  - @scalar/api-client@0.5.3
  - @scalar/swagger-editor@0.5.4

## 0.5.3

### Patch Changes

- Updated dependencies [a0a1590f]
  - @scalar/swagger-editor@0.5.3

## 0.5.2

### Patch Changes

- d51aebe5: chore: remove source files from packages
- Updated dependencies [d51aebe5]
  - @scalar/use-keyboard-event@0.4.2
  - @scalar/swagger-editor@0.5.2
  - @scalar/swagger-parser@0.4.3
  - @scalar/use-codemirror@0.5.1
  - @scalar/use-clipboard@0.4.2
  - @scalar/use-tooltip@0.4.2
  - @scalar/api-client@0.5.2

## 0.5.1

### Patch Changes

- 4165b251: feat: improve rendering of complex swagger files
- Updated dependencies [e49cdc3a]
- Updated dependencies [4165b251]
  - @scalar/api-client@0.5.1
  - @scalar/swagger-parser@0.4.2
  - @scalar/swagger-editor@0.5.1

## 0.5.0

### Minor Changes

- 0902d82c: \* refactor: add the CodeMirror component to @scalar/use-codemirror, use it everywhere
  - feat: allow to pass forceDarkMode to the CodeMirror component

### Patch Changes

- 10498d9d: chore: add README
- 494083a0: add more information to the package.json
- Updated dependencies [0902d82c]
- Updated dependencies [0902d82c]
- Updated dependencies [10498d9d]
- Updated dependencies [494083a0]
  - @scalar/swagger-editor@0.5.0
  - @scalar/use-codemirror@0.5.0
  - @scalar/api-client@0.5.0
  - @scalar/use-keyboard-event@0.4.1
  - @scalar/swagger-parser@0.4.1
  - @scalar/themes@0.2.1
  - @scalar/use-clipboard@0.4.1
  - @scalar/use-tooltip@0.4.1
  - @scalar/use-toasts@0.4.1

## 0.4.0

### Minor Changes

- 5057e213: make npm packages public :-)

### Patch Changes

- Updated dependencies [5057e213]
  - @scalar/api-client@0.4.0
  - @scalar/themes@0.2.0
  - @scalar/swagger-editor@0.4.0
  - @scalar/swagger-parser@0.4.0
  - @scalar/use-clipboard@0.4.0
  - @scalar/use-keyboard-event@0.4.0
  - @scalar/use-toasts@0.4.0
  - @scalar/use-tooltip@0.4.0

## 0.3.4

### Patch Changes

- Updated dependencies [027012c8]
  - @scalar/api-client@0.3.4

## 0.3.3

### Patch Changes

- 6420305b: fix: only require nunjucks where it’s needed
- Updated dependencies [6420305b]
  - @scalar/api-client@0.3.3

## 0.3.2

### Patch Changes

- de4ff38: feat: add a new @scalar/themes package to import the variables and custom scrollbar CSS
- Updated dependencies [de4ff38]
  - @scalar/themes@0.1.1
  - @scalar/api-client@0.3.2

## 0.3.1

### Patch Changes

- 0f345e4: fix: import CSS file from component, makes sure the CSS is included in the build
- Updated dependencies [0f345e4]
  - @scalar/api-client@0.3.1

## 0.3.0

### Minor Changes

- b0f5221: manually releasing all packages to make sure the lastest version is on npm

### Patch Changes

- Updated dependencies [b0f5221]
  - @scalar/api-client@0.3.0
  - @scalar/swagger-editor@0.3.0
  - @scalar/swagger-parser@0.3.0
  - @scalar/use-clipboard@0.3.0
  - @scalar/use-keyboard-event@0.3.0
  - @scalar/use-toasts@0.3.0
  - @scalar/use-tooltip@0.3.0

## 0.2.1

### Patch Changes

- 41b06cb: fix: scope search modal keyboard events
- Updated dependencies [41b06cb]
  - @scalar/use-keyboard-event@0.2.1
  - @scalar/api-client@0.2.1

## 0.2.0

### Minor Changes

- a ton of fixes, new fastify plugin

### Patch Changes

- Updated dependencies
  - @scalar/api-client@0.2.0
  - @scalar/swagger-editor@0.2.0
  - @scalar/swagger-parser@0.2.0
  - @scalar/use-clipboard@0.2.0
  - @scalar/use-keyboard-event@0.2.0
  - @scalar/use-tooltip@0.2.0

## 0.1.31

### Patch Changes

- fix: Node polyfill issues (process undefined)
- Updated dependencies
  - @scalar/api-client@0.1.21
  - @scalar/swagger-editor@0.1.16
  - @scalar/swagger-parser@0.1.14

## 0.1.30

### Patch Changes

- add offline search and ui improvements
- add offline search, improve ui
- Updated dependencies
- Updated dependencies
  - @scalar/api-client@0.1.20
  - @scalar/swagger-editor@0.1.15
  - @scalar/swagger-parser@0.1.13

## 0.1.29

### Patch Changes

- feat: add a standalone version
- Updated dependencies
  - @scalar/api-client@0.1.19
  - @scalar/swagger-editor@0.1.14
  - @scalar/swagger-parser@0.1.12

## 0.1.28

### Patch Changes

- add: language selector supersede classes

## 0.1.27

### Patch Changes

- fix sidebar height issue
- Updated dependencies
  - @scalar/api-client@0.1.18
  - @scalar/swagger-editor@0.1.13

## 0.1.26

### Patch Changes

- fix: add server null check

## 0.1.25

### Patch Changes

- fix empty servers edge case

## 0.1.24

### Patch Changes

- add slots to modal

## 0.1.23

### Patch Changes

- @scalar/swagger-editor@0.1.12

## 0.1.22

### Patch Changes

- @scalar/swagger-editor@0.1.11

## 0.1.21

### Patch Changes

- @scalar/swagger-editor@0.1.10

## 0.1.20

### Patch Changes

- fix incorrect font sizes
- Updated dependencies
  - @scalar/api-client@0.1.17
  - @scalar/swagger-editor@0.1.9

## 0.1.19

### Patch Changes

- add missing hocuspocus url prop

## 0.1.18

### Patch Changes

- css variable fixes and hocuspocusurl prop
- Updated dependencies
  - @scalar/api-client@0.1.16
  - @scalar/swagger-editor@0.1.8

## 0.1.17

### Patch Changes

- fix: mismatched variables
- Updated dependencies
  - @scalar/api-client@0.1.15
  - @scalar/swagger-editor@0.1.7

## 0.1.16

### Patch Changes

- update font weights
- Updated dependencies
  - @scalar/api-client@0.1.14

## 0.1.15

### Patch Changes

- fix: use scalar fonts
- Updated dependencies
  - @scalar/api-client@0.1.13

## 0.1.14

### Patch Changes

- add useClientStore export
- Updated dependencies
  - @scalar/api-client@0.1.12

## 0.1.13

### Patch Changes

- add store export
- Updated dependencies
  - @scalar/api-client@0.1.11

## 0.1.12

### Patch Changes

- add force show to client
- Updated dependencies
  - @scalar/api-client@0.1.10

## 0.1.11

### Patch Changes

- Updated dependencies
  - @scalar/api-client@0.1.9

## 0.1.10

### Patch Changes

- Updated dependencies
  - @scalar/api-client@0.1.8

## 0.1.9

### Patch Changes

- fix variables and missing styles
- Updated dependencies
  - @scalar/api-client@0.1.7

## 0.1.8

### Patch Changes

- 0d8f0f0: fix layout changes

## 0.1.7

### Patch Changes

- fix: issues with empty responses, minor styling issues
- Updated dependencies
  - @scalar/api-client@0.1.6
  - @scalar/swagger-editor@0.1.6

## 0.1.6

### Patch Changes

- style: improve default style
- Updated dependencies
  - @scalar/api-client@0.1.5
  - @scalar/swagger-editor@0.1.5

## 0.1.5

### Patch Changes

- fix: externalize dependencies
- Updated dependencies
  - @scalar/api-client@0.1.4
  - @scalar/swagger-editor@0.1.4
  - @scalar/use-clipboard@0.1.4
  - @scalar/use-tooltip@0.1.4

## 0.1.4

### Patch Changes

- fix: add CSS file to swagger editor
- Updated dependencies
  - @scalar/api-client@0.1.3
  - @scalar/swagger-editor@0.1.3
  - @scalar/use-clipboard@0.1.3
  - @scalar/use-codemirror@0.1.3
  - @scalar/use-tooltip@0.1.3

## 0.1.3

### Patch Changes

- e6f4941: fix: basic default styles

## 0.1.2

### Patch Changes

- 7cd41bc: fix: point main entry to dist folder
- Updated dependencies [7cd41bc]
  - @scalar/api-client@0.1.2
  - @scalar/swagger-editor@0.1.2
  - @scalar/use-clipboard@0.1.2
  - @scalar/use-codemirror@0.1.2
  - @scalar/use-tooltip@0.1.2

## 0.1.1

### Patch Changes

- f46e320: Initial release 👀
- Updated dependencies [f46e320]
  - @scalar/api-client@0.1.1
  - @scalar/swagger-editor@0.1.1
  - @scalar/use-clipboard@0.1.1
  - @scalar/use-codemirror@0.1.1
  - @scalar/use-tooltip@0.1.1
