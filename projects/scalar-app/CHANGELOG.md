# scalar-app

## 1.1.67

### Patch Changes

- [#11591](https://github.com/scalar/scalar/pull/11591): fix: keep search engines off client.scalar.com app routes while leaving the home page indexable

## 1.1.66

No changes in this release.

## 1.1.65

No changes in this release.

## 1.1.64

### Patch Changes

- [#11448](https://github.com/scalar/scalar/pull/11448): Keep the framework logo lookup compatible with new API Reference integration identifiers.
- [#11397](https://github.com/scalar/scalar/pull/11397): Add Hot Dog Day, Pi Day, Programmer’s Day, Valentine’s Day, and Winter Holidays as opt-in API Reference theme plugins. Import each theme from `@scalar/themes/plugins/<slug>` or load its browser module with `pluginUrls`.

  Halloween moves from the built-in presets to `@scalar/themes/plugins/halloween`. Keep `theme: 'halloween'` in existing API Reference configurations and register the plugin through `plugins` or `pluginUrls`.
  The former `halloweenTheme` CSS export is available as `halloween().themes[0].theme` from the plugin. Scalar App continues to resolve saved Halloween workspaces through the subpath. Galaxy loads the Halloween plugin throughout October in the visitor’s time zone.

## 1.1.63

No changes in this release.

## 1.1.62

No changes in this release.

## 1.1.61

### Patch Changes

- [#11362](https://github.com/scalar/scalar/pull/11362): Return to the collection overview when Watch Mode removes the open request. Inactive tabs for removed requests open the collection overview when selected. The request becomes selectable again when the source restores it.

## 1.1.60

### Patch Changes

- [#11363](https://github.com/scalar/scalar/pull/11363): Fix pre-request and post-response scripts in the hosted API Client by loading the sandbox at its canonical URL. Show sandbox startup failures in script results, including in the Collection Runner.
- [#11345](https://github.com/scalar/scalar/pull/11345): Restore missing styles in the request editor's Scripts section.

## 1.1.59

No changes in this release.

## 1.1.58

### Patch Changes

- [#11230](https://github.com/scalar/scalar/pull/11230): Respect document, path, and operation server scopes when selecting, editing, and resolving OpenAPI server URLs.

## 1.1.57

### Patch Changes

- [#11175](https://github.com/scalar/scalar/pull/11175): Stop loading web fonts in the app. The code editors use the system monospace font, theme styles no longer append font definitions, and the content security policy no longer allows fonts.scalar.com.
- [#11241](https://github.com/scalar/scalar/pull/11241): feat(themes): refresh the palettes of nine presets and remove their hero flares

  `alternate`, `moon`, `purple`, `solarized`, `bluePlanet`, `saturn`, `kepler`, `mars` and `deepSpace` get new light and dark palettes. A palette is a surface, an ink and an accent; the other tones are ink blended into the surface, so the sidebar sits one step under the page, cards one step above it, and links carry the accent. Body text, secondary text, the accent and every method hue reach 4.5:1 on the page, card and sidebar surfaces.

  The decorative hero flares are gone from these nine presets, along with their gradient headings and scroll-driven header backgrounds. The other presets keep theirs. The `.section-flare` elements are still rendered, so custom CSS that styles them keeps working.

## 1.1.56

### Patch Changes

- [#11164](https://github.com/scalar/scalar/pull/11164): Align the desktop builder with the workspace pnpm 12 release while retaining Node.js 24.
- [#11195](https://github.com/scalar/scalar/pull/11195): Update compatible dependencies for AI chat, focus management, code and Markdown rendering, HTTP requests, mock servers, and application data fetching.
- [#11165](https://github.com/scalar/scalar/pull/11165): Update compatible npm dependencies for Vue rendering, HTTP requests and serving, editor utilities, and query caching while preserving supported consumer TypeScript versions.

  Keep string target IDs valid in the production-built Floating component after the Vue update.
- [#11191](https://github.com/scalar/scalar/pull/11191): Keep equal signs, plus signs and bare percent signs in form values when importing a cURL command.

## 1.1.55

### Patch Changes

- [#11146](https://github.com/scalar/scalar/pull/11146): Update compatible npm dependencies for AI chat, encoding, analytics, date handling, HTTP serving, and application query caching.
- [#11136](https://github.com/scalar/scalar/pull/11136): Update the Scalar SDK to version 0.8 while preserving authenticated registry requests.
- [#11142](https://github.com/scalar/scalar/pull/11142): Update the desktop runtime to Electron 45.
- [#10829](https://github.com/scalar/scalar/pull/10829): Complete desktop login and registration through a state-checked browser redirect with PKCE, avoiding Safari's mixed-content block on the local callback. Requires the companion dashboard and auth-service update.

  Allow 15 minutes to finish desktop registration so new users have time to verify their email before returning to the app.

## 1.1.54

No changes in this release.

## 1.1.53

### Patch Changes

- [#11153](https://github.com/scalar/scalar/pull/11153): Invite API client users to the API Hosting beta with a one-time popup as the app starts. Sign-ups join the same waitlist as the other Hosting sign-ups and set the contact's `client` property.

## 1.1.52

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.
- [#11091](https://github.com/scalar/scalar/pull/11091): Import cURL data flags as the request body and default the method to POST, as curl does, so Chrome's copy as cURL for a POST is no longer a GET and a body before the URL is no longer a query parameter. Only `-G` or `--get`, also inside a bundle such as `-sG`, puts the data in the query string, repeated data flags are joined with an ampersand, `--data-urlencode` percent-encodes its content, `--json` sends JSON with its headers, attached flags such as `-XPOST` or `--request=PUT` are read, a Content-Type header of the command is kept in any case, `-d ''` no longer swallows the URL, commands copied from Chrome or Firefox for cmd.exe are read with their carets and quote escapes removed, and `-F`, `--form` and `--form-string` send a multipart form body with a POST method even with `-G`, unless the command sets a method or a Content-Type.

  Consume ignored cURL options and their values, including bundled flags, without reading the values as methods or URLs, preserve separators for empty repeated data arguments, and keep empty form fields and mocked file fields in the imported request body.
- [#11099](https://github.com/scalar/scalar/pull/11099): Validate Postman dynamic variables against patched Faker, align Django Ninja test dependencies with its runtime, and compare large desktop request bodies without expensive deep assertions.

  The Postman Faker override and compatibility patch apply only inside this workspace. Published packages keep `postman-collection` external, so separately installed npm consumers still receive its Faker 5 dependency. Prebuilt vendor code is also unaffected. Workspace development uses Node.js 24, which supports loading Faker 10 ES modules from Postman’s CommonJS code.

## 1.1.51

### Patch Changes

- [#10911](https://github.com/scalar/scalar/pull/10911): Render the active theme as a style element with escaped text content instead of injected HTML.
- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 1.1.50

### Patch Changes

- [#11011](https://github.com/scalar/scalar/pull/11011): Make Vite configuration imports compatible with the native config loader.
- [#10999](https://github.com/scalar/scalar/pull/10999): Upgrade the Scalar SDK to 0.7.0 and adapt registry requests to its updated method parameters.
- [#11015](https://github.com/scalar/scalar/pull/11015): Update Undici to address CVE-2026-116592 and allow compatible Undici 8 updates without requiring a new Scalar release.
- [#10998](https://github.com/scalar/scalar/pull/10998): Reuse the discovery response when importing extensionless API description URLs, avoiding a duplicate download while preserving URL metadata and subsequent fetches.

## 1.1.49

### Patch Changes

- [#10988](https://github.com/scalar/scalar/pull/10988): Use the shared theme reset for link text decoration.
- [#10967](https://github.com/scalar/scalar/pull/10967): Use the shared YAML alias limit when parsing YAML in the collection editor.

## 1.1.48

### Patch Changes

- [#10903](https://github.com/scalar/scalar/pull/10903): Upgrade Monaco Editor and YAML support, migrate language APIs, and use Vite-managed workers in web and desktop editors.

## 1.1.47

## 1.1.46

## 1.1.45

## 1.1.44

## 1.1.43

### Patch Changes

- [#10714](https://github.com/scalar/scalar/pull/10714): Make CmdOrCtrl+W in the desktop app close the active tab, and close the window when only one tab is left.
- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.
- [#10696](https://github.com/scalar/scalar/pull/10696): Upgrade Undici to 8.12.3. JSON Magic, Mock Server, Workspace Store, OpenAPI to Markdown, and Scalar App now require Node.js 22.19.0 or later; Node.js 22.0 through 22.18 are no longer supported. Undici 8 enables HTTP/2 by default.

## 1.1.42

## 1.1.41

### Patch Changes

- [#10626](https://github.com/scalar/scalar/pull/10626): Restrict OAuth authorization and desktop external links to HTTPS or HTTP for local development URLs before opening them.
- [#10614](https://github.com/scalar/scalar/pull/10614): Clean up lint warnings while preserving runtime behavior, and document intentional schema and type syntax.

## 1.1.40

### Patch Changes

- [#10526](https://github.com/scalar/scalar/pull/10526): Make document watcher tests independent of HTTP socket timers and cover polling backoff and cleanup.
- [#10521](https://github.com/scalar/scalar/pull/10521): Wait for initial operation focusing before replacing the document in Monaco validation tests.
- [#10506](https://github.com/scalar/scalar/pull/10506): Organize imports consistently with the checks enforced in CI.
- [#10555](https://github.com/scalar/scalar/pull/10555): Make the document watcher unmount regression test independent of response-stream scheduling.

## 1.1.39

### Patch Changes

- [#10493](https://github.com/scalar/scalar/pull/10493): Floating surfaces now paint their own background, border, and shadow instead of using an absolutely positioned backdrop layer. The `#backdrop` slot on `ScalarDropdown`, `ScalarPopover`, `ScalarListbox`, and `ScalarCombobox` is removed; style the floating element with `class` instead. `ScalarFloatingBackdrop`, `--scalar-lifted-brightness`, and the `brightness-lifted` utility are deprecated in favor of `bg-b-1 dark:bg-b-1.5`. `ScalarFloatingBackdrop` itself now uses the same surface styles, so it no longer clips its slot or draws a real border. A new `inset-shadow-border` utility draws the hairline border so it can stack with `shadow-*` without taking up layout space; Tailwind's default `inset-shadow-*` sizes are reset, matching the other theme namespaces.

## 1.1.38

### Patch Changes

- [#10453](https://github.com/scalar/scalar/pull/10453): Update Electron to 44.5.1. The desktop app now requires macOS 13 or later.

## 1.1.37

### Patch Changes

- [#10412](https://github.com/scalar/scalar/pull/10412): Update the shared Undici dependency to 7.29.1 to fix security advisories while preserving Node 22 compatibility, and update Scalar App’s separate Undici pin to 8.11.2.
- [#10411](https://github.com/scalar/scalar/pull/10411): Import API descriptions from reference page URLs, including Hono pages, and retain discovered document URLs for watch mode.

  Ignore JSON-LD website metadata during URL discovery and preserve link and escaped-JSON fallbacks for URLs with unsupported JavaScript escapes.

## 1.1.36

## 1.1.35

## 1.1.34

### Patch Changes

- [#10352](https://github.com/scalar/scalar/pull/10352): Fix desktop login callback port allocation and allow the dashboard to confirm successful login.

## 1.1.33

### Patch Changes

- [#10186](https://github.com/scalar/scalar/pull/10186): Accept custom HTTP methods in operation events and collection runner types.

## 1.1.32

### Patch Changes

- [#10177](https://github.com/scalar/scalar/pull/10177): Use OpenAPI 3.2 schemas throughout workspace-store consumers, stories, tests, and type generation. Update the app editor to offer OpenAPI 3.2 validation and completion while continuing to accept existing 3.1 documents.

  Preserve OpenAPI 3.2 fields in the loose workspace schema, including tag hierarchy, streaming media types, nested encoding, additional operations, and OAuth device authorization.

  The editor intentionally offers the 3.2 field set to documents declaring 3.1 as well; it does not flag 3.2-only fields solely because the declared version is 3.1. This does not certify conformance to the declared version or automatically update it. Before using 3.2-only fields, migrate and explicitly declare OpenAPI 3.2, and verify support in other validators and generators. Remove the unused 3.1 loose-schema generator to prevent schema drift.

  Migration: the OpenAPI 3.1 loose-schema generator (`@scalar/workspace-store/schemas/v3.1/openapi`, published through the wildcard as `@scalar/workspace-store/schemas/v3.1/openapi/index`) and its `@scalar/workspace-store/schemas/v3.1/openapi/reference` helpers have been removed. Import the generator from `@scalar/workspace-store/schemas/v3.2/openapi/index` and the reference helpers from `@scalar/workspace-store/schemas/v3.2/openapi/reference` instead. The `./schemas/*` wildcard and the 3.1 strict-schema exports remain available; the explicit 3.2 strict-schema exports are additive. Locally generated types now use the `OpenAPIV3_2` namespace instead of `OpenAPIV3_1`.

  Inline the editor path-extension reference so Monaco retains the leading-slash path pattern and does not report valid paths as unknown properties.

  Document ingestion continues to upgrade only to OpenAPI 3.1, so existing inline XML bodies without `xml.name` remain loadable. This schema migration does not opt consumers into the stricter OpenAPI 3.2 XML upgrade.

## 1.1.31

## 1.1.30

## 1.1.29

## 1.1.28

### Patch Changes

- [#10166](https://github.com/scalar/scalar/pull/10166): Fix the workspace settings options turning into an unreadable dark row while being clicked, give the selected option a visible highlight and make light theme swatches visible against the background

## 1.1.27

## 1.1.26

### Patch Changes

- [#10025](https://github.com/scalar/scalar/pull/10025): Compose the app header from `ScalarHeaderColumn` children, fixing the header overflowing the viewport on mobile

## 1.1.25

## 1.1.24

## 1.1.23

## 1.1.22

## 1.1.21

## 1.1.20

## 1.1.19

## 1.1.18

## 1.1.17

## 1.1.16

## 1.1.15

## 1.1.14

## 1.1.13

## 1.1.12

### Patch Changes

- [#9614](https://github.com/scalar/scalar/pull/9614): Fix importing OpenAPI documents from a URL in the desktop app. The temporary draft store used during import now reuses the IPC-backed fetch, so URL imports no longer get blocked by the Content Security Policy.

## 1.1.11

## 1.1.10

## 1.1.9

### Patch Changes

- [#9533](https://github.com/scalar/scalar/pull/9533): Make the Watch Mode source URL editable in document settings, so you can re-point a document at a different source without deleting and re-importing it

## 1.1.8

### Patch Changes

- [#9342](https://github.com/scalar/scalar/pull/9342): fix: resolve operations when OpenAPI path items use `$ref`

  Path entries and webhooks can reference `components.pathItems` instead of inlining operations. Navigation, mutators, search, and markdown export now resolve path-item references before reading HTTP methods and path-level parameters.

## 1.1.7

## 1.1.6

## 1.1.5

## 1.1.4

## 1.1.3

### Patch Changes

- [#9332](https://github.com/scalar/scalar/pull/9332): fix: running scripts on electron
- [#9315](https://github.com/scalar/scalar/pull/9315): fix: fail Vite and electron-vite builds when required VITE\_\* environment variables are missing

## 1.1.2

### Patch Changes

- [#9314](https://github.com/scalar/scalar/pull/9314): fix(scalar-app): redirect to the correct HTML file on logout in Electron

  On Electron the app loads from a `file://` URL and uses hash-based routing, so the previous `window.location.href = '/'` resolved to the filesystem root and broke the app. Logout now resets the hash on the current HTML file and reloads on Electron, while the web build still hard routes to `/`.

- [#9316](https://github.com/scalar/scalar/pull/9316): chore: load env vars correctly

## 1.1.1

### Patch Changes

- [#9248](https://github.com/scalar/scalar/pull/9248): feat: open the API client on the selected operation when launching from API Reference. The modal "Open API Client" link now includes `operation_path` and `operation_method` query params; scalar-app reads them after import and navigates to that request. Also fixes address bar blur replay when focus moves programmatically on first navigation into a draft operation.
- [#9260](https://github.com/scalar/scalar/pull/9260): chore: remove `'unsafe-eval'` from the desktop/web app CSP

  Pre-request and post-response scripts run through `postman-sandbox`, which relies on `eval`. Instead of allowing `'unsafe-eval'` in the main application CSP, script execution now happens inside an isolated sandbox iframe (`sandbox.html`) that is loaded from a real same-origin URL and carries its own permissive CSP. The host talks to it over `postMessage`, so the main `script-src` no longer needs `'unsafe-eval'`.

- [#9263](https://github.com/scalar/scalar/pull/9263): chore: explicitly enable `contextIsolation` and `nodeIntegration: false` on the desktop app's BrowserWindow to satisfy the toDesktop static analysis check (these were already the secure Electron defaults at runtime)
- [#9271](https://github.com/scalar/scalar/pull/9271): fix: apply layout-aware CORS proxy defaults when creating workspaces and loading imported documents, so the web client uses proxy.scalar.com and the desktop client skips the proxy unless configured in settings.

## 1.1.0

### Minor Changes

- [#9229](https://github.com/scalar/scalar/pull/9229): feat: sidebar document filters and registry namespace UX
  - Rework `AppSidebar` (and related UI) so document lists respect title + namespace filtering together, with clearer controls and layout/markup cleanup.
  - Fix sidebar navigation scrolling, a small `PublishDocumentModal` issue, and a minor tweak to `ScalarSidebarSearchInput`.

### Patch Changes

- [#9232](https://github.com/scalar/scalar/pull/9232): fix: allow images from any HTTPS source in CSP
- [#9235](https://github.com/scalar/scalar/pull/9235): fix: align team picker with dashboard
- [#9221](https://github.com/scalar/scalar/pull/9221): fix: csp issue
- [#9236](https://github.com/scalar/scalar/pull/9236): fix: some analytics events not firing

## 1.0.13

### Patch Changes

- [#9063](https://github.com/scalar/scalar/pull/9063): feat(scalar-app): add a "What's new" modal accessible from the Get Started page so users can browse curated release notes inside the client. A small accent dot appears on the trigger when there are unseen releases. Release notes are bundled with the package via `RELEASE_NOTES.json` (the source of truth, imported directly so no runtime markdown parsing is needed) and filtered to the version the user has actually installed. The release-notes generator updates the JSON file during `pnpm changeset version` and regenerates a derived `RELEASE_NOTES.md` view alongside it.
- [#9180](https://github.com/scalar/scalar/pull/9180): feat: added team switching and fixed up team redirection and workspace routing
- [#9109](https://github.com/scalar/scalar/pull/9109): fix: monaco editor vite plugin
- [#9199](https://github.com/scalar/scalar/pull/9199): feat: some polish for the scalar-app
- [#9167](https://github.com/scalar/scalar/pull/9167): feat: support media attachments for the changelog modal
- [#9203](https://github.com/scalar/scalar/pull/9203): chore: added scalar domain to csp; allow localhost img/media sources during Vite dev only
- [#9152](https://github.com/scalar/scalar/pull/9152): feat: add team switching to the scalar app
- [#9147](https://github.com/scalar/scalar/pull/9147): fix: rename default workspace labels to Local workspace and Team workspace
- [#9125](https://github.com/scalar/scalar/pull/9125): feat: add more analytics events
- [#9081](https://github.com/scalar/scalar/pull/9081): feat: integrate the new registry adapter
- [#9118](https://github.com/scalar/scalar/pull/9118): fix: remove shortcuts label from the editor page
- [#9195](https://github.com/scalar/scalar/pull/9195): feat: handle workspace uid and slug reconciliation

  App is updated to treat workspaceUid / teamUid as canonical, to reconcile server-driven team slug changes against persisted records (and clear stale tab metadata where needed), and to route workspace resume flows through a clearer resumeOrGetStarted API. migrate-to-indexdb (localStorage → IndexedDB) writes new records using the same UID + local team model.

- [#9135](https://github.com/scalar/scalar/pull/9135): feat: optimize layout for mobile
  - Hide the document breadcrumb on small screens and surface workspace
    switching from the menu instead, so the top bar stays uncluttered.
  - Convert the document save / discard / pull / push / publish buttons to
    header-button styling and only render the trailing divider when there
    are actual cluster buttons next to it.
  - Stack the address bar onto two rows on small screens so the URL and
    the action cluster (copy / history / send) each get a full row.
  - Hide the "Log in" affordance from the small-screen top bar (the menu
    still owns it) and keep only the primary "Register" CTA there.
  - Give the pre-request and post-response script editors proper vertical
    padding so the help text no longer clips when it wraps.

- [#9149](https://github.com/scalar/scalar/pull/9149): fix: keep splash until team loads so team workspace reloads stick
- [#9179](https://github.com/scalar/scalar/pull/9179): fix: enable transparent Electron window to reduce resize flash

  The desktop shell uses a dark-themed surface; Electron’s default backing color can show through briefly while the webview repaints during aggressive window resizing. A transparent window lets the renderer’s own background (CSS / theme) own what users see in those gaps.

- [#9110](https://github.com/scalar/scalar/pull/9110): build: switch Monaco Vite plugin to ESM and align workers
- [#9113](https://github.com/scalar/scalar/pull/9113): chore: move app files from client to scalar-app

## 1.0.9

### Patch Changes

- [#9105](https://github.com/scalar/scalar/pull/9105): fix: api url
- [#9100](https://github.com/scalar/scalar/pull/9100): chore: use both services URL AND api URL in the scalar-app

## 1.0.8

### Patch Changes

- [#9093](https://github.com/scalar/scalar/pull/9093): fix: login on electron app
- [#9059](https://github.com/scalar/scalar/pull/9059): feat: added the scalar-app back to open source

## 0.1.261

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.18.1**
  - [#7744](https://github.com/scalar/scalar/pull/7744): fix: pass hideClientButton config into client modal
  - [#7743](https://github.com/scalar/scalar/pull/7743): fix: complex auth
  - [#7740](https://github.com/scalar/scalar/pull/7740): fix: filter out readonly properties from requestBody
  - [#7742](https://github.com/scalar/scalar/pull/7742): feat: export auth component + proxy fix

- **@scalar/components@0.16.20**

## 0.1.260

### Patch Changes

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

- **@scalar/import@0.4.44**

## 0.1.259

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.17.8**
  - [#7699](https://github.com/scalar/scalar/pull/7699): feat: added ui for oauth2 credentials location
  - [#7715](https://github.com/scalar/scalar/pull/7715): fix: remove scrollbar from buttons

- **@scalar/components@0.16.18**

## 0.1.258

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.17**
  - [#7680](https://github.com/scalar/scalar/pull/7680): feat(components): simplify nested sidebar items styles

- **@scalar/api-client@2.17.7**
  - [#7675](https://github.com/scalar/scalar/pull/7675): fix: ensure patch is uppercased

## 0.1.257

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.17.6**
  - [#7630](https://github.com/scalar/scalar/pull/7630): feat: add clear button to password field
  - [#7673](https://github.com/scalar/scalar/pull/7673): fix: pass in reactive auth config to client
  - [#7664](https://github.com/scalar/scalar/pull/7664): fix: example resolution in request body

## 0.1.256

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.17.5**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/components@0.16.16**

- **@scalar/import@0.4.43**

## 0.1.255

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.17.4**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

- **@scalar/components@0.16.15**

- **@scalar/import@0.4.42**

## 0.1.254

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.14**
  - [#7654](https://github.com/scalar/scalar/pull/7654): fix(components): explicitly set line height for buttons and sections

- **@scalar/api-client@2.17.3**

- **@scalar/import@0.4.41**

- **@scalar/themes@0.13.26**

## 0.1.253

### Patch Changes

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

- **@scalar/api-client@2.17.2**

## 0.1.252

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.17.1**
  - [#7562](https://github.com/scalar/scalar/pull/7562): feat(components): remove headless ui from dropdown component

- **@scalar/components@0.16.12**
  - [#7562](https://github.com/scalar/scalar/pull/7562): feat(components): remove headless ui from dropdown component

## 0.1.251

### Patch Changes

- [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

#### Updated Dependencies

- **@scalar/api-client@2.17.0**
  - [#7580](https://github.com/scalar/scalar/pull/7580): feat: added default auth on client v2
  - [#7578](https://github.com/scalar/scalar/pull/7578): fix: ensure get schema examples are cached via options
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2
  - [#7565](https://github.com/scalar/scalar/pull/7565): feat: support markdown on parameter tooltip

- **@scalar/components@0.16.11**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/import@0.4.41**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

## 0.1.250

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.16.0**
  - [#7564](https://github.com/scalar/scalar/pull/7564): feat: restore cursor position after path/method update
  - [#7528](https://github.com/scalar/scalar/pull/7528): feat: empty sidebar folders state
  - [#7561](https://github.com/scalar/scalar/pull/7561): feat: add accept header by default on the operation paramters
  - [#7549](https://github.com/scalar/scalar/pull/7549): feat: send request animation
  - [#7573](https://github.com/scalar/scalar/pull/7573): fix: ensure paths always start with a leading slash
  - [#7563](https://github.com/scalar/scalar/pull/7563): fix: propagate client plugins to operation view
  - [#7535](https://github.com/scalar/scalar/pull/7535): fix: display the parameter description on the tooltip
  - [#7572](https://github.com/scalar/scalar/pull/7572): feat: clear request and response state when switching operations or examples

- **@scalar/components@0.16.10**
  - [#7531](https://github.com/scalar/scalar/pull/7531): feat(components): add discrete sidebar group buttons

- **@scalar/import@0.4.40**

## 0.1.249

### Patch Changes

- Updated dependencies [[`099237a`](https://github.com/scalar/scalar/commit/099237ad9cba4d29dcc5e742e39c3e42429a5817), [`2658415`](https://github.com/scalar/scalar/commit/2658415511787dd4554f6d6b47342bdf76d2cca8), [`2f3a5bf`](https://github.com/scalar/scalar/commit/2f3a5bf26a16bf0733a9eb8bf0f47e2db161414f), [`a06c824`](https://github.com/scalar/scalar/commit/a06c824653af58839d897e9495f7489d6b5d12b9)]:
  - @scalar/api-client@2.15.1
  - @scalar/components@0.16.9
  - @scalar/import@0.4.39
  - @scalar/themes@0.13.26

## 0.1.248

### Patch Changes

- Updated dependencies [[`f7c24e4`](https://github.com/scalar/scalar/commit/f7c24e4995580649dbc3cb87007a683f5dd91f7c), [`4ac6227`](https://github.com/scalar/scalar/commit/4ac62278d4205c34a1a302b756ef3632185876cf), [`10318b6`](https://github.com/scalar/scalar/commit/10318b6a59df49905225bdbd9e19044521cd4581), [`4ac6227`](https://github.com/scalar/scalar/commit/4ac62278d4205c34a1a302b756ef3632185876cf), [`3f797b6`](https://github.com/scalar/scalar/commit/3f797b67489e07c4f3bf34a39b2175ed2d6f1465)]:
  - @scalar/api-client@2.15.0
  - @scalar/themes@0.13.26
  - @scalar/components@0.16.8
  - @scalar/import@0.4.39

## 0.1.247

### Patch Changes

- Updated dependencies [[`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a), [`21aa62e`](https://github.com/scalar/scalar/commit/21aa62e2ebdd262cb5aa53658c3b659736660722), [`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a)]:
  - @scalar/api-client@2.14.1
  - @scalar/import@0.4.38
  - @scalar/components@0.16.7

## 0.1.246

### Patch Changes

- Updated dependencies [[`9ec8adf`](https://github.com/scalar/scalar/commit/9ec8adfea017333dee5bc3949104232f7dc57f4a), [`f446bbc`](https://github.com/scalar/scalar/commit/f446bbc0b8aec7fa7314603fd48471f06c1318d5)]:
  - @scalar/api-client@2.14.0
  - @scalar/components@0.16.6
  - @scalar/import@0.4.37

## 0.1.245

### Patch Changes

- Updated dependencies [[`5aa0380`](https://github.com/scalar/scalar/commit/5aa0380adfcd173e58659fb5dd57df363d985583), [`61c980c`](https://github.com/scalar/scalar/commit/61c980cebef219685a05f3a4cb1e379984922cd4), [`1bc2b45`](https://github.com/scalar/scalar/commit/1bc2b45b6eabd5c5045e77d67f59d202ab04d3fb), [`9342adc`](https://github.com/scalar/scalar/commit/9342adcd76e26a8e5eff75c1a2abee2c207b1487), [`62b5210`](https://github.com/scalar/scalar/commit/62b521092bafeb8e83e79222e13378c4a19defc8), [`bfd814a`](https://github.com/scalar/scalar/commit/bfd814a4219660face190041cc4845182b56ab03), [`612eb05`](https://github.com/scalar/scalar/commit/612eb05f61ad97272206f1b7ff85a725131ca917), [`1eafcbe`](https://github.com/scalar/scalar/commit/1eafcbeeaad3e611b9c8f365ce2961772b8e9494), [`35af6bf`](https://github.com/scalar/scalar/commit/35af6bfce4bc4ae3d0fc5783ea36e0165e964361), [`86f028d`](https://github.com/scalar/scalar/commit/86f028deb0b456f923edd261f5f4b0fa9b616b7d)]:
  - @scalar/components@0.16.5
  - @scalar/api-client@2.13.0
  - @scalar/import@0.4.36
  - @scalar/themes@0.13.25

## 0.1.244

### Patch Changes

- Updated dependencies [[`6e1cb89`](https://github.com/scalar/scalar/commit/6e1cb89f71770601a5059449d68b409ffc87d332), [`1fbd809`](https://github.com/scalar/scalar/commit/1fbd809197bfaef77d7d3cb8cf7b657f397232a7), [`5a108fc`](https://github.com/scalar/scalar/commit/5a108fcbc52ae7957731c23689896ba353b83d3b), [`4cda566`](https://github.com/scalar/scalar/commit/4cda566c2dc2cf306e4e3597e292ae1c2dadd78c), [`cded2d6`](https://github.com/scalar/scalar/commit/cded2d6c087418c3c44731d344d0827a87b78b74), [`a35f5cf`](https://github.com/scalar/scalar/commit/a35f5cf3bce49b0ffda758e95bd31c77109e3c5b), [`3ebff92`](https://github.com/scalar/scalar/commit/3ebff92f29d8d03d626d4000e8323528e794e755), [`4059e68`](https://github.com/scalar/scalar/commit/4059e68375d31ec0142a8019b385bc3ac82055fc), [`0486728`](https://github.com/scalar/scalar/commit/04867286af9156c4d8ffb688c2d200f1b5a7d752), [`cc9d90b`](https://github.com/scalar/scalar/commit/cc9d90b1a268a6c294adcb32f7ae8559c1dcc77e)]:
  - @scalar/api-client@2.12.0
  - @scalar/components@0.16.4
  - @scalar/themes@0.13.24
  - @scalar/import@0.4.35

## 0.1.243

### Patch Changes

- Updated dependencies [[`c7a4690`](https://github.com/scalar/scalar/commit/c7a4690cec484ee16cee8dcba7ef5cb0fbb98133), [`4bec1ba`](https://github.com/scalar/scalar/commit/4bec1ba332e919c4ee32dcfbfb07bd8ee42c4d74), [`7859105`](https://github.com/scalar/scalar/commit/7859105f857633c8f3c945d67a21f7225844ed12), [`7ccd035`](https://github.com/scalar/scalar/commit/7ccd0351de104f78ef9c6e16538753d302c50d47)]:
  - @scalar/api-client@2.11.0
  - @scalar/components@0.16.3
  - @scalar/import@0.4.34

## 0.1.242

### Patch Changes

- Updated dependencies [[`fddf294`](https://github.com/scalar/scalar/commit/fddf294b00dd8c9eb5c713c338f2ec6e3f62523d), [`d6154a2`](https://github.com/scalar/scalar/commit/d6154a24d97fc28977def486f99b2eeee52d268c), [`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/api-client@2.10.0
  - @scalar/components@0.16.2
  - @scalar/import@0.4.33

## 0.1.241

### Patch Changes

- Updated dependencies []:
  - @scalar/api-client@2.9.1
  - @scalar/components@0.16.1

## 0.1.240

### Patch Changes

- [#7094](https://github.com/scalar/scalar/pull/7094) [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461) Thanks [@geoffgscott](https://github.com/geoffgscott)! - Migrate to workspace store as primary source of truth.

- Updated dependencies [[`0319b8a`](https://github.com/scalar/scalar/commit/0319b8a8652a50667776b2e9fd27c3e15b34f765), [`729ad06`](https://github.com/scalar/scalar/commit/729ad06027c91abcc39866f39319f053d286b995), [`348f8f6`](https://github.com/scalar/scalar/commit/348f8f6292ef41844fda1fdd3089a55d97adbc0e), [`c22fc4e`](https://github.com/scalar/scalar/commit/c22fc4e5acb49d648014a6100c724a5b33c59cde), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`d34f31e`](https://github.com/scalar/scalar/commit/d34f31ee9e3ff360869c52f383b14431af520201), [`c162bb6`](https://github.com/scalar/scalar/commit/c162bb64b86e698427c1fce36f6d8a2b789e094a), [`6ca835e`](https://github.com/scalar/scalar/commit/6ca835e5afd3e8c603e073e7c83f2cdd961a0f69), [`7cda4c5`](https://github.com/scalar/scalar/commit/7cda4c5ecf237e17193391e223f9503c9f37f574), [`8a5a6a0`](https://github.com/scalar/scalar/commit/8a5a6a052cc05b0902b05052c80cc429ebc5a730), [`704fa30`](https://github.com/scalar/scalar/commit/704fa302b2cdbb17b19ca2d742537ca163d58c1c), [`573c5a6`](https://github.com/scalar/scalar/commit/573c5a6c5d71ecfda262532aa32dad382f9f71e4), [`a26ced6`](https://github.com/scalar/scalar/commit/a26ced6f2897074f0c102d5ccbff55c6fd520e12), [`6a090a2`](https://github.com/scalar/scalar/commit/6a090a2e07ef961c56041c85ee9786180437593a), [`0865e66`](https://github.com/scalar/scalar/commit/0865e662092f8521bf69b69d82486ec0cc6030dd), [`592533f`](https://github.com/scalar/scalar/commit/592533faf60b6a5ba27909a4ca0847ca9f04a96d), [`7c1e09e`](https://github.com/scalar/scalar/commit/7c1e09e86ce128adeefd209284a2ba49917adf2c), [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461), [`c72a2c5`](https://github.com/scalar/scalar/commit/c72a2c59eb80e1f5e216c687229ff90bea88f554), [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0), [`f612140`](https://github.com/scalar/scalar/commit/f612140491d4e5088757ea5a3fef65ccd2785f08), [`d386ae2`](https://github.com/scalar/scalar/commit/d386ae2a7c9288c8e5c4750ab57920ab955cae06)]:
  - @scalar/api-client@2.9.0
  - @scalar/components@0.16.0
  - @scalar/themes@0.13.23
  - @scalar/import@0.4.32

## 0.1.239

### Patch Changes

- Updated dependencies [f8efecd]
- Updated dependencies [577150c]
- Updated dependencies [f3e17d8]
- Updated dependencies [8e4c8c0]
- Updated dependencies [f8efecd]
  - @scalar/components@0.15.1
  - @scalar/api-client@2.8.1
  - @scalar/import@0.4.31
  - @scalar/themes@0.13.22

## 0.1.238

### Patch Changes

- 49baa78: fix: do not use catalog versions for todesktop build
- Updated dependencies [debdcf6]
- Updated dependencies [13dcd89]
- Updated dependencies [63ff417]
- Updated dependencies [5d99cad]
- Updated dependencies [a747da6]
- Updated dependencies [1e01464]
- Updated dependencies [c69cb71]
- Updated dependencies [90d54b6]
- Updated dependencies [b998d57]
  - @scalar/api-client@2.8.0
  - @scalar/themes@0.13.21
  - @scalar/components@0.15.0
  - @scalar/import@0.4.30

## 0.1.237

### Patch Changes

- Updated dependencies [008a0f3]
- Updated dependencies [f833196]
- Updated dependencies [a9f8d56]
  - @scalar/api-client@2.7.0
  - @scalar/components@0.14.40
  - @scalar/themes@0.13.20
  - @scalar/import@0.4.29

## 0.1.236

### Patch Changes

- 4cdcfe4: fix: missing dependency breaks todesktop build
- Updated dependencies [8ad6af0]
- Updated dependencies [a46a700]
  - @scalar/api-client@2.6.2
  - @scalar/import@0.4.28
  - @scalar/components@0.14.39

## 0.1.235

### Patch Changes

- Updated dependencies [0b3c6fa]
- Updated dependencies [bbceb27]
- Updated dependencies [eadd229]
  - @scalar/components@0.14.38
  - @scalar/themes@0.13.19
  - @scalar/api-client@2.6.1

## 0.1.234

### Patch Changes

- Updated dependencies [b858566]
- Updated dependencies [170b890]
- Updated dependencies [db5b649]
  - @scalar/api-client@2.6.0
  - @scalar/components@0.14.37
  - @scalar/import@0.4.27

## 0.1.233

### Patch Changes

- @scalar/api-client@2.5.35
- @scalar/import@0.4.26
- @scalar/components@0.14.36

## 0.1.232

### Patch Changes

- @scalar/api-client@2.5.34
- @scalar/themes@0.13.18
- @scalar/components@0.14.35
- @scalar/import@0.4.25

## 0.1.231

### Patch Changes

- 8f2a2f2: Bump some dependencies to latest
- Updated dependencies [498f771]
- Updated dependencies [8f2a2f2]
  - @scalar/components@0.14.34
  - @scalar/api-client@2.5.33
  - @scalar/themes@0.13.17
  - @scalar/import@0.4.24

## 0.1.230

### Patch Changes

- @scalar/api-client@2.5.32
- @scalar/import@0.4.23
- @scalar/components@0.14.33

## 0.1.229

### Patch Changes

- Updated dependencies [f8fc81c]
  - @scalar/api-client@2.5.31
  - @scalar/components@0.14.32

## 0.1.228

### Patch Changes

- Updated dependencies [c173063]
- Updated dependencies [c173063]
- Updated dependencies [2249fe3]
  - @scalar/api-client@2.5.30
  - @scalar/components@0.14.31
  - @scalar/import@0.4.22

## 0.1.227

### Patch Changes

- Updated dependencies [5eedb97]
  - @scalar/api-client@2.5.29
  - @scalar/import@0.4.21
  - @scalar/components@0.14.30

## 0.1.226

### Patch Changes

- Updated dependencies [c470c60]
- Updated dependencies [abe3842]
- Updated dependencies [5a7d388]
  - @scalar/api-client@2.5.28
  - @scalar/components@0.14.29
  - @scalar/themes@0.13.16

## 0.1.225

### Patch Changes

- Updated dependencies [714b197]
- Updated dependencies [f918582]
- Updated dependencies [422cb2b]
- Updated dependencies [ee605d8]
- Updated dependencies [2b22eab]
  - @scalar/api-client@2.5.27
  - @scalar/components@0.14.28
  - @scalar/themes@0.13.15
  - @scalar/import@0.4.20

## 0.1.224

### Patch Changes

- @scalar/api-client@2.5.26
- @scalar/themes@0.13.14
- @scalar/components@0.14.27
- @scalar/import@0.4.19

## 0.1.223

### Patch Changes

- @scalar/api-client@2.5.25
- @scalar/components@0.14.26

## 0.1.222

### Patch Changes

- Updated dependencies [172e397]
- Updated dependencies [5f022b5]
- Updated dependencies [d8b8a5b]
- Updated dependencies [6c24be9]
- Updated dependencies [638120c]
- Updated dependencies [0804cfc]
  - @scalar/api-client@2.5.24
  - @scalar/components@0.14.25
  - @scalar/themes@0.13.13
  - @scalar/import@0.4.18

## 0.1.221

### Patch Changes

- Updated dependencies [b235392]
- Updated dependencies [58b9321]
- Updated dependencies [68e4631]
- Updated dependencies [fbafeab]
- Updated dependencies [376739d]
  - @scalar/api-client@2.5.23
  - @scalar/components@0.14.24
  - @scalar/import@0.4.17
  - @scalar/themes@0.13.12

## 0.1.220

### Patch Changes

- @scalar/api-client@2.5.22
- @scalar/components@0.14.23

## 0.1.219

### Patch Changes

- Updated dependencies [c02c1c8]
- Updated dependencies [b551707]
- Updated dependencies [dd00357]
  - @scalar/api-client@2.5.21
  - @scalar/components@0.14.22
  - @scalar/import@0.4.16

## 0.1.218

### Patch Changes

- Updated dependencies [ccf875a]
- Updated dependencies [fbef7e1]
- Updated dependencies [f913898]
- Updated dependencies [cf5d6a2]
- Updated dependencies [94d6d0c]
- Updated dependencies [8c731b9]
- Updated dependencies [952f471]
- Updated dependencies [1af32c0]
- Updated dependencies [8c731b9]
- Updated dependencies [c0d6793]
- Updated dependencies [77e700b]
- Updated dependencies [3c1e3e3]
- Updated dependencies [f3d0216]
- Updated dependencies [af22451]
  - @scalar/api-client@2.5.20
  - @scalar/components@0.14.21
  - @scalar/themes@0.13.12
  - @scalar/import@0.4.15

## 0.1.217

### Patch Changes

- Updated dependencies [60c7bef]
- Updated dependencies [e895f86]
- Updated dependencies [cac47ea]
- Updated dependencies [fb62e1b]
- Updated dependencies [cac47ea]
  - @scalar/api-client@2.5.19
  - @scalar/components@0.14.20
  - @scalar/themes@0.13.11
  - @scalar/import@0.4.14

## 0.1.216

### Patch Changes

- Updated dependencies [a04cc15]
- Updated dependencies [591562f]
- Updated dependencies [85ee2ce]
- Updated dependencies [fbaaa12]
- Updated dependencies [85ee2ce]
- Updated dependencies [97721b5]
- Updated dependencies [85ee2ce]
- Updated dependencies [8a67f4f]
  - @scalar/components@0.14.19
  - @scalar/api-client@2.5.18
  - @scalar/themes@0.13.10

## 0.1.215

### Patch Changes

- Updated dependencies [934dff9]
  - @scalar/components@0.14.18
  - @scalar/api-client@2.5.17

## 0.1.214

### Patch Changes

- Updated dependencies [c10e191]
- Updated dependencies [661c7e9]
- Updated dependencies [cd1c367]
- Updated dependencies [244edda]
- Updated dependencies [4d89219]
- Updated dependencies [244edda]
- Updated dependencies [244edda]
- Updated dependencies [1db9130]
- Updated dependencies [9e81b17]
  - @scalar/api-client@2.5.16
  - @scalar/themes@0.13.9
  - @scalar/components@0.14.17

## 0.1.213

### Patch Changes

- Updated dependencies [a696604]
- Updated dependencies [b2862d9]
- Updated dependencies [ad2e3e6]
- Updated dependencies [b2862d9]
- Updated dependencies [74fdc0e]
- Updated dependencies [ca77d70]
- Updated dependencies [a696604]
- Updated dependencies [3fdc2f2]
- Updated dependencies [972602f]
  - @scalar/api-client@2.5.15
  - @scalar/components@0.14.16
  - @scalar/themes@0.13.8

## 0.1.212

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [2d7f995]
  - @scalar/api-client@2.5.14
  - @scalar/import@0.4.13
  - @scalar/themes@0.13.7
  - @scalar/components@0.14.15

## 0.1.211

### Patch Changes

- Updated dependencies [533469b]
- Updated dependencies [3393c83]
- Updated dependencies [4f47b3c]
- Updated dependencies [8e85856]
  - @scalar/api-client@2.5.13
  - @scalar/components@0.14.14
  - @scalar/import@0.4.12
  - @scalar/themes@0.13.6

## 0.1.210

### Patch Changes

- Updated dependencies [c907685]
- Updated dependencies [4bbbb32]
  - @scalar/components@0.14.13
  - @scalar/themes@0.13.5
  - @scalar/api-client@2.5.12

## 0.1.209

### Patch Changes

- Updated dependencies [ca18c0b]
  - @scalar/themes@0.13.4
  - @scalar/api-client@2.5.11
  - @scalar/components@0.14.12

## 0.1.208

### Patch Changes

- Updated dependencies [699df60]
  - @scalar/api-client@2.5.10
  - @scalar/components@0.14.11

## 0.1.207

### Patch Changes

- @scalar/api-client@2.5.9
- @scalar/components@0.14.10

## 0.1.206

### Patch Changes

- @scalar/api-client@2.5.8
- @scalar/import@0.4.11

## 0.1.205

### Patch Changes

- Updated dependencies [a5d010c]
- Updated dependencies [b12cd8e]
  - @scalar/api-client@2.5.7
  - @scalar/components@0.14.9

## 0.1.204

### Patch Changes

- 4156f1d: Expand workspace store integration
- Updated dependencies [282129b]
- Updated dependencies [a5b399d]
- Updated dependencies [4156f1d]
- Updated dependencies [711b435]
- Updated dependencies [177438d]
  - @scalar/api-client@2.5.6
  - @scalar/components@0.14.8
  - @scalar/import@0.4.10
  - @scalar/themes@0.13.3

## 0.1.203

### Patch Changes

- @scalar/api-client@2.5.5
- @scalar/import@0.4.9

## 0.1.202

### Patch Changes

- @scalar/api-client@2.5.4
- @scalar/import@0.4.8
- @scalar/components@0.14.7

## 0.1.201

### Patch Changes

- Updated dependencies [79975dd]
- Updated dependencies [ba84a3c]
- Updated dependencies [8165b3b]
- Updated dependencies [ba84a3c]
- Updated dependencies [358eb63]
  - @scalar/api-client@2.5.3
  - @scalar/themes@0.13.2
  - @scalar/import@0.4.7
  - @scalar/components@0.14.6

## 0.1.200

### Patch Changes

- a47fa60: fix: override Electron default User-Agent header
- Updated dependencies [c06aa6a]
- Updated dependencies [3ad9393]
- Updated dependencies [f1c0c01]
- Updated dependencies [b461b62]
- Updated dependencies [a47fa60]
- Updated dependencies [df7efac]
  - @scalar/api-client@2.5.2
  - @scalar/components@0.14.5
  - @scalar/import@0.4.6

## 0.1.199

### Patch Changes

- Updated dependencies [85877aa]
  - @scalar/themes@0.13.1
  - @scalar/api-client@2.5.1
  - @scalar/components@0.14.4
  - @scalar/import@0.4.5

## 0.1.198

### Patch Changes

- Updated dependencies [785939b]
- Updated dependencies [1e87feb]
- Updated dependencies [0113b84]
- Updated dependencies [cad6277]
- Updated dependencies [ffa93fa]
- Updated dependencies [cedca9b]
  - @scalar/components@0.14.3
  - @scalar/api-client@2.5.0
  - @scalar/themes@0.13.0
  - @scalar/import@0.4.4

## 0.1.197

### Patch Changes

- Updated dependencies [151ef09]
  - @scalar/api-client@2.4.4
  - @scalar/components@0.14.2
  - @scalar/import@0.4.3

## 0.1.196

### Patch Changes

- Updated dependencies [fbcce50]
  - @scalar/api-client@2.4.3

## 0.1.195

### Patch Changes

- Updated dependencies [2efdf8e]
  - @scalar/api-client@2.4.2
  - @scalar/import@0.4.2

## 0.1.194

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/components@0.14.1
  - @scalar/api-client@2.4.1
  - @scalar/import@0.4.1
  - @scalar/themes@0.12.1

## 0.1.193

### Patch Changes

- 26476ed: feat: send cross-origin cookies in scalar app
- Updated dependencies [26476ed]
- Updated dependencies [30bab1d]
- Updated dependencies [5613e40]
- Updated dependencies [483ca93]
- Updated dependencies [fe696ab]
- Updated dependencies [0efcab4]
- Updated dependencies [20cf550]
  - @scalar/api-client@2.4.0
  - @scalar/components@0.14.0
  - @scalar/themes@0.12.0
  - @scalar/import@0.4.0

## 0.1.192

### Patch Changes

- Updated dependencies [6b4a3c3]
- Updated dependencies [1843cfe]
- Updated dependencies [cd0722d]
  - @scalar/api-client@2.3.34
  - @scalar/components@0.13.59
  - @scalar/themes@0.11.3
  - @scalar/import@0.3.27

## 0.1.191

### Patch Changes

- Updated dependencies [f711ab5]
- Updated dependencies [ec30edd]
- Updated dependencies [90b773e]
- Updated dependencies [e7f61ce]
- Updated dependencies [52dd8a1]
- Updated dependencies [cb9428c]
- Updated dependencies [af38fa6]
- Updated dependencies [67aa0f4]
- Updated dependencies [ac16fca]
- Updated dependencies [1966c5a]
- Updated dependencies [ac16fca]
  - @scalar/api-client@2.3.33
  - @scalar/themes@0.11.2
  - @scalar/components@0.13.58
  - @scalar/import@0.3.26

## 0.1.190

### Patch Changes

- Updated dependencies [e42dfc0]
- Updated dependencies [4483ac4]
- Updated dependencies [4483ac4]
  - @scalar/api-client@2.3.32
  - @scalar/import@0.3.25

## 0.1.189

### Patch Changes

- Updated dependencies [8c7bad8]
- Updated dependencies [2157fb4]
  - @scalar/api-client@2.3.31
  - @scalar/components@0.13.57
  - @scalar/import@0.3.24
  - @scalar/themes@0.11.1

## 0.1.188

### Patch Changes

- Updated dependencies [e8457cb]
  - @scalar/themes@0.11.0
  - @scalar/api-client@2.3.30
  - @scalar/components@0.13.56
  - @scalar/import@0.3.23

## 0.1.187

### Patch Changes

- Updated dependencies [a4e5a2e]
- Updated dependencies [d2f27f4]
- Updated dependencies [701093e]
  - @scalar/api-client@2.3.29
  - @scalar/components@0.13.55
  - @scalar/import@0.3.22

## 0.1.186

### Patch Changes

- Updated dependencies [5d24800]
  - @scalar/api-client@2.3.28
  - @scalar/import@0.3.21

## 0.1.185

### Patch Changes

- Updated dependencies [1e9f510]
- Updated dependencies [1e9f510]
- Updated dependencies [335da88]
- Updated dependencies [b240f4a]
- Updated dependencies [3cf1457]
- Updated dependencies [1e9f510]
- Updated dependencies [950772d]
- Updated dependencies [f2b8732]
- Updated dependencies [b3f599f]
  - @scalar/api-client@2.3.27
  - @scalar/themes@0.10.4
  - @scalar/components@0.13.54
  - @scalar/import@0.3.20

## 0.1.184

### Patch Changes

- @scalar/api-client@2.3.26
- @scalar/themes@0.10.3
- @scalar/import@0.3.19
- @scalar/components@0.13.53

## 0.1.183

### Patch Changes

- Updated dependencies [0ff02e3]
- Updated dependencies [98fa8a0]
- Updated dependencies [1f8ac99]
- Updated dependencies [2109da5]
- Updated dependencies [0ff02e3]
  - @scalar/api-client@2.3.25
  - @scalar/components@0.13.52
  - @scalar/import@0.3.18
  - @scalar/themes@0.10.2

## 0.1.182

### Patch Changes

- Updated dependencies [3cb857d]
- Updated dependencies [2b61d8e]
- Updated dependencies [ab4cf5a]
- Updated dependencies [3cb857d]
  - @scalar/api-client@2.3.24
  - @scalar/components@0.13.51
  - @scalar/themes@0.10.1
  - @scalar/import@0.3.17

## 0.1.181

### Patch Changes

- Updated dependencies [363276e]
- Updated dependencies [85163e7]
- Updated dependencies [301cf13]
- Updated dependencies [85163e7]
- Updated dependencies [a9f232a]
  - @scalar/api-client@2.3.23
  - @scalar/components@0.13.50

## 0.1.180

### Patch Changes

- Updated dependencies [e489824]
- Updated dependencies [cdaafe4]
  - @scalar/api-client@2.3.22
  - @scalar/components@0.13.49
  - @scalar/import@0.3.16

## 0.1.179

### Patch Changes

- Updated dependencies [c5047ee]
  - @scalar/api-client@2.3.21
  - @scalar/import@0.3.15

## 0.1.178

### Patch Changes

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
  - @scalar/api-client@2.3.20
  - @scalar/themes@0.10.0
  - @scalar/import@0.3.14
  - @scalar/components@0.13.48

## 0.1.177

### Patch Changes

- Updated dependencies [44413b1]
  - @scalar/api-client@2.3.19

## 0.1.176

### Patch Changes

- Updated dependencies [5b19c90]
- Updated dependencies [f705230]
  - @scalar/api-client@2.3.18
  - @scalar/components@0.13.47
  - @scalar/themes@0.9.86
  - @scalar/import@0.3.13

## 0.1.175

### Patch Changes

- Updated dependencies [8720ae7]
  - @scalar/themes@0.9.85
  - @scalar/api-client@2.3.17
  - @scalar/components@0.13.46
  - @scalar/import@0.3.12

## 0.1.174

### Patch Changes

- Updated dependencies [27f1c16]
- Updated dependencies [27f1c16]
- Updated dependencies [d970ff5]
  - @scalar/api-client@2.3.16

## 0.1.173

### Patch Changes

- Updated dependencies [ce91adc]
- Updated dependencies [61e094b]
- Updated dependencies [e7fb3eb]
  - @scalar/api-client@2.3.15

## 0.1.172

### Patch Changes

- Updated dependencies [abff210]
- Updated dependencies [799845f]
- Updated dependencies [73f5553]
  - @scalar/api-client@2.3.14
  - @scalar/components@0.13.45
  - @scalar/import@0.3.11

## 0.1.171

### Patch Changes

- Updated dependencies [bf961b1]
- Updated dependencies [a176b7e]
  - @scalar/api-client@2.3.13
  - @scalar/import@0.3.10
  - @scalar/components@0.13.44

## 0.1.170

### Patch Changes

- Updated dependencies [73be3c0]
- Updated dependencies [75667fe]
- Updated dependencies [a571d36]
- Updated dependencies [a097ea1]
  - @scalar/api-client@2.3.12
  - @scalar/import@0.3.9
  - @scalar/themes@0.9.84
  - @scalar/components@0.13.43

## 0.1.169

### Patch Changes

- Updated dependencies [adc6ee4]
- Updated dependencies [b0a5481]
  - @scalar/api-client@2.3.11
  - @scalar/import@0.3.8
  - @scalar/themes@0.9.83
  - @scalar/components@0.13.42

## 0.1.168

### Patch Changes

- Updated dependencies [0de80ae]
  - @scalar/api-client@2.3.10
  - @scalar/import@0.3.7

## 0.1.167

### Patch Changes

- Updated dependencies [ab6b166]
  - @scalar/api-client@2.3.9
  - @scalar/themes@0.9.82
  - @scalar/import@0.3.6
  - @scalar/components@0.13.41

## 0.1.166

### Patch Changes

- 90a8226: fix: ignore pnpm catalog dependencies
- Updated dependencies [002a50e]
  - @scalar/api-client@2.3.8
  - @scalar/themes@0.9.81
  - @scalar/import@0.3.5
  - @scalar/components@0.13.40

## 0.1.165

### Patch Changes

- Updated dependencies [427c325]
- Updated dependencies [9a2d008]
- Updated dependencies [46b40ca]
  - @scalar/components@0.13.39
  - @scalar/api-client@2.3.7
  - @scalar/import@0.3.4

## 0.1.164

### Patch Changes

- Updated dependencies [0f13162]
- Updated dependencies [cc1ec74]
- Updated dependencies [2716898]
- Updated dependencies [49dffff]
  - @scalar/api-client@2.3.6
  - @scalar/components@0.13.38
  - @scalar/themes@0.9.80
  - @scalar/import@0.3.3

## 0.1.163

### Patch Changes

- Updated dependencies [0fb83f2]
  - @scalar/api-client@2.3.5

## 0.1.162

### Patch Changes

- Updated dependencies [ed2b1fb]
- Updated dependencies [ebc29d5]
- Updated dependencies [58acdc6]
  - @scalar/api-client@2.3.4

## 0.1.161

### Patch Changes

- Updated dependencies [cd75eeb]
- Updated dependencies [4093692]
  - @scalar/api-client@2.3.3
  - @scalar/import@0.3.2
  - @scalar/themes@0.9.79
  - @scalar/components@0.13.37

## 0.1.160

### Patch Changes

- cef8100: fix: PNGs line ending broke
- Updated dependencies [e0ee082]
- Updated dependencies [1437882]
- Updated dependencies [060ada9]
- Updated dependencies [cf58fba]
- Updated dependencies [e00fa7e]
- Updated dependencies [632978d]
  - @scalar/components@0.13.36
  - @scalar/api-client@2.3.2
  - @scalar/themes@0.9.78
  - @scalar/import@0.3.1

## 0.1.159

### Patch Changes

- Updated dependencies [7bc87ef]
  - @scalar/api-client@2.3.1

## 0.1.158

### Patch Changes

- Updated dependencies [5be9418]
- Updated dependencies [5f9a8a2]
- Updated dependencies [14c5d22]
  - @scalar/api-client@2.3.0
  - @scalar/import@0.3.0
  - @scalar/themes@0.9.77
  - @scalar/components@0.13.35

## 0.1.157

### Patch Changes

- Updated dependencies [00a429f]
- Updated dependencies [a0da28e]
  - @scalar/api-client@2.2.63
  - @scalar/themes@0.9.76
  - @scalar/import@0.2.37
  - @scalar/components@0.13.34

## 0.1.156

### Patch Changes

- @scalar/api-client@2.2.62
- @scalar/import@0.2.36

## 0.1.155

### Patch Changes

- Updated dependencies [4d03e0f]
- Updated dependencies [2bbbf01]
  - @scalar/api-client@2.2.61
  - @scalar/components@0.13.33
  - @scalar/import@0.2.35
  - @scalar/themes@0.9.75

## 0.1.154

### Patch Changes

- Updated dependencies [df4dee8]
- Updated dependencies [8c5b0c6]
- Updated dependencies [23bac9d]
  - @scalar/api-client@2.2.60
  - @scalar/components@0.13.32
  - @scalar/import@0.2.34

## 0.1.153

### Patch Changes

- Updated dependencies [3f99afc]
- Updated dependencies [168e609]
  - @scalar/components@0.13.31
  - @scalar/api-client@2.2.59
  - @scalar/themes@0.9.74
  - @scalar/import@0.2.33

## 0.1.152

### Patch Changes

- Updated dependencies [4682a6f]
  - @scalar/api-client@2.2.58
  - @scalar/themes@0.9.73
  - @scalar/import@0.2.32
  - @scalar/components@0.13.30

## 0.1.151

### Patch Changes

- Updated dependencies [89d8b75]
- Updated dependencies [8c0e147]
- Updated dependencies [8a04b8d]
- Updated dependencies [479a2ef]
- Updated dependencies [b93b22f]
- Updated dependencies [73513d3]
- Updated dependencies [51b7c5c]
- Updated dependencies [8a04b8d]
  - @scalar/api-client@2.2.57
  - @scalar/themes@0.9.72
  - @scalar/components@0.13.29
  - @scalar/import@0.2.31

## 0.1.150

### Patch Changes

- Updated dependencies [a5dc41f]
  - @scalar/api-client@2.2.56

## 0.1.149

### Patch Changes

- Updated dependencies [d078633]
- Updated dependencies [0d4520f]
- Updated dependencies [98323b8]
- Updated dependencies [eb3bb7f]
- Updated dependencies [ea19156]
  - @scalar/api-client@2.2.55
  - @scalar/components@0.13.28
  - @scalar/themes@0.9.71
  - @scalar/import@0.2.30

## 0.1.148

### Patch Changes

- Updated dependencies [fdd50b2]
  - @scalar/api-client@2.2.54

## 0.1.147

### Patch Changes

- @scalar/api-client@2.2.53
- @scalar/import@0.2.29
- @scalar/themes@0.9.70
- @scalar/components@0.13.27

## 0.1.146

### Patch Changes

- Updated dependencies [7833331]
- Updated dependencies [f61e986]
- Updated dependencies [c9a8fd8]
- Updated dependencies [8173889]
- Updated dependencies [8d9a2c0]
- Updated dependencies [8d9a2c0]
- Updated dependencies [8d9a2c0]
- Updated dependencies [2be8986]
- Updated dependencies [7017639]
- Updated dependencies [143d2a9]
- Updated dependencies [e52ecd2]
- Updated dependencies [c10bbf5]
- Updated dependencies [eed78eb]
- Updated dependencies [bd70ab6]
- Updated dependencies [875ee2c]
- Updated dependencies [4a0e6b7]
- Updated dependencies [9251b22]
- Updated dependencies [e55bfd2]
- Updated dependencies [5a46f1c]
- Updated dependencies [a89510b]
- Updated dependencies [48f24c9]
- Updated dependencies [8d9a2c0]
  - @scalar/api-client@2.2.52
  - @scalar/components@0.13.26
  - @scalar/themes@0.9.69
  - @scalar/import@0.2.28

## 0.1.145

### Patch Changes

- Updated dependencies [58a8efd]
  - @scalar/api-client@2.2.51

## 0.1.144

### Patch Changes

- e350f23: chore: code style
- Updated dependencies [e350f23]
- Updated dependencies [e47a698]
- Updated dependencies [e47a698]
- Updated dependencies [debcb82]
- Updated dependencies [debcb82]
- Updated dependencies [738d21c]
- Updated dependencies [459ad57]
- Updated dependencies [e47a698]
  - @scalar/api-client@2.2.50
  - @scalar/components@0.13.25
  - @scalar/themes@0.9.68
  - @scalar/import@0.2.27

## 0.1.143

### Patch Changes

- Updated dependencies [c62884d]
  - @scalar/api-client@2.2.49
  - @scalar/import@0.2.26

## 0.1.142

### Patch Changes

- fa6afe8: chore: code formatting
- Updated dependencies [453ed40]
- Updated dependencies [54fdfcb]
- Updated dependencies [825bc40]
- Updated dependencies [fa6afe8]
- Updated dependencies [8671902]
- Updated dependencies [7ce8d4c]
- Updated dependencies [4d30a35]
- Updated dependencies [4dedb68]
  - @scalar/api-client@2.2.48
  - @scalar/import@0.2.25
  - @scalar/components@0.13.24
  - @scalar/themes@0.9.67

## 0.1.141

### Patch Changes

- Updated dependencies [d028579]
- Updated dependencies [c5e9597]
- Updated dependencies [bdddb12]
- Updated dependencies [69da9e0]
- Updated dependencies [f500435]
- Updated dependencies [c5e9597]
- Updated dependencies [f9a75af]
- Updated dependencies [a515167]
- Updated dependencies [82c8f39]
- Updated dependencies [b2a19ba]
- Updated dependencies [fa59538]
- Updated dependencies [34e6f52]
- Updated dependencies [bdddb12]
- Updated dependencies [d2165a8]
- Updated dependencies [4de3124]
  - @scalar/api-client@2.2.47
  - @scalar/components@0.13.23
  - @scalar/import@0.2.24
  - @scalar/themes@0.9.66

## 0.1.140

### Patch Changes

- Updated dependencies [abc40ce]
- Updated dependencies [0b18abe]
- Updated dependencies [abc40ce]
- Updated dependencies [e4f11d8]
- Updated dependencies [2969dd0]
  - @scalar/api-client@2.2.46
  - @scalar/components@0.13.22

## 0.1.139

### Patch Changes

- Updated dependencies [0f5df68]
- Updated dependencies [ebde2b6]
- Updated dependencies [9f2ec32]
- Updated dependencies [227e8e3]
- Updated dependencies [9f2ec32]
- Updated dependencies [0babd51]
- Updated dependencies [28f23d9]
- Updated dependencies [4df540f]
  - @scalar/api-client@2.2.45
  - @scalar/components@0.13.21
  - @scalar/import@0.2.23
  - @scalar/themes@0.9.65

## 0.1.138

### Patch Changes

- Updated dependencies [0d8b4ea]
  - @scalar/components@0.13.20
  - @scalar/api-client@2.2.44

## 0.1.137

### Patch Changes

- Updated dependencies [a34f834]
- Updated dependencies [9c43ed7]
- Updated dependencies [ebdf762]
  - @scalar/api-client@2.2.43
  - @scalar/import@0.2.22
  - @scalar/themes@0.9.64
  - @scalar/components@0.13.19

## 0.1.136

### Patch Changes

- Updated dependencies [aa6ff86]
  - @scalar/api-client@2.2.42

## 0.1.135

### Patch Changes

- Updated dependencies [be34e7d]
- Updated dependencies [4e6f0eb]
- Updated dependencies [51f3177]
- Updated dependencies [42d08d7]
- Updated dependencies [42d08d7]
- Updated dependencies [2edbab2]
  - @scalar/api-client@2.2.41
  - @scalar/themes@0.9.63
  - @scalar/components@0.13.18
  - @scalar/import@0.2.21

## 0.1.134

### Patch Changes

- Updated dependencies [6636051]
  - @scalar/api-client@2.2.40

## 0.1.133

### Patch Changes

- Updated dependencies [8d4ab54]
  - @scalar/api-client@2.2.39

## 0.1.132

### Patch Changes

- 0fd395c: feat: updates updater modal
- 917214a: chore: update Scalar support email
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
- Updated dependencies [901970f]
- Updated dependencies [6400bfc]
- Updated dependencies [a4ec7fa]
- Updated dependencies [5ab0663]
- Updated dependencies [5ab0663]
- Updated dependencies [917214a]
- Updated dependencies [776a4e2]
- Updated dependencies [42b58bf]
- Updated dependencies [2ed681b]
  - @scalar/api-client@2.2.38
  - @scalar/components@0.13.17
  - @scalar/themes@0.9.62
  - @scalar/import@0.2.20

## 0.1.131

### Patch Changes

- Updated dependencies [9276103]
- Updated dependencies [de6cd98]
  - @scalar/api-client@2.2.37

## 0.1.130

### Patch Changes

- Updated dependencies [ca381b6]
- Updated dependencies [c803e2d]
- Updated dependencies [aac6c86]
- Updated dependencies [ca381b6]
  - @scalar/api-client@2.2.36
  - @scalar/components@0.13.16
  - @scalar/import@0.2.19

## 0.1.129

### Patch Changes

- Updated dependencies [97d8981]
- Updated dependencies [1bee104]
- Updated dependencies [f9668c5]
- Updated dependencies [f9668c5]
- Updated dependencies [b968e0f]
- Updated dependencies [b968e0f]
- Updated dependencies [406eb48]
- Updated dependencies [f1f8de9]
  - @scalar/components@0.13.15
  - @scalar/api-client@2.2.35
  - @scalar/themes@0.9.61
  - @scalar/import@0.2.18

## 0.1.128

### Patch Changes

- Updated dependencies [ac86150]
  - @scalar/api-client@2.2.34

## 0.1.127

### Patch Changes

- Updated dependencies [2ad0407]
- Updated dependencies [ace02fe]
- Updated dependencies [e866487]
- Updated dependencies [6d03777]
- Updated dependencies [6d03777]
- Updated dependencies [08ac264]
- Updated dependencies [aff72f7]
- Updated dependencies [cb09e76]
- Updated dependencies [2ad0407]
  - @scalar/api-client@2.2.33
  - @scalar/components@0.13.14
  - @scalar/themes@0.9.60
  - @scalar/import@0.2.17

## 0.1.126

### Patch Changes

- Updated dependencies [d3199be]
  - @scalar/api-client@2.2.32

## 0.1.125

### Patch Changes

- 6ded421: fix: prevents self importation on drag
- Updated dependencies [731b037]
- Updated dependencies [5b26c75]
- Updated dependencies [eb50f99]
- Updated dependencies [b92b160]
- Updated dependencies [e77e959]
- Updated dependencies [30ae0df]
- Updated dependencies [e17ac68]
- Updated dependencies [ff3bdca]
- Updated dependencies [197b7e1]
- Updated dependencies [ee22e40]
- Updated dependencies [7b4ab2c]
  - @scalar/api-client@2.2.31
  - @scalar/components@0.13.13
  - @scalar/themes@0.9.59
  - @scalar/import@0.2.16

## 0.1.124

### Patch Changes

- Updated dependencies [1785304]
  - @scalar/api-client@2.2.30

## 0.1.123

### Patch Changes

- Updated dependencies [4a2b0a4]
- Updated dependencies [b291406]
- Updated dependencies [b291406]
- Updated dependencies [46dce72]
- Updated dependencies [58a2049]
  - @scalar/api-client@2.2.29
  - @scalar/components@0.13.12

## 0.1.122

### Patch Changes

- Updated dependencies [4f6ebab]
- Updated dependencies [794ae62]
  - @scalar/api-client@2.2.28
  - @scalar/components@0.13.11

## 0.1.121

### Patch Changes

- Updated dependencies [3156ecd]
  - @scalar/api-client@2.2.27
  - @scalar/import@0.2.15

## 0.1.120

### Patch Changes

- @scalar/api-client@2.2.26
- @scalar/import@0.2.14

## 0.1.119

### Patch Changes

- Updated dependencies [00feb3e]
  - @scalar/api-client@2.2.25

## 0.1.118

### Patch Changes

- Updated dependencies [6890d7e]
- Updated dependencies [ca2d98b]
- Updated dependencies [6890d7e]
  - @scalar/api-client@2.2.24
  - @scalar/import@0.2.13

## 0.1.117

### Patch Changes

- Updated dependencies [02b4201]
  - @scalar/api-client@2.2.23
  - @scalar/import@0.2.12

## 0.1.116

### Patch Changes

- Updated dependencies [4619a8c]
  - @scalar/api-client@2.2.22

## 0.1.115

### Patch Changes

- Updated dependencies [9b3a053]
- Updated dependencies [46ebb44]
- Updated dependencies [d4b17f5]
  - @scalar/api-client@2.2.21
  - @scalar/components@0.13.10

## 0.1.114

### Patch Changes

- @scalar/api-client@2.2.20

## 0.1.113

### Patch Changes

- Updated dependencies [53d99b7]
  - @scalar/api-client@2.2.19

## 0.1.112

### Patch Changes

- Updated dependencies [3c7d7dd]
- Updated dependencies [33c8393]
- Updated dependencies [33c8393]
- Updated dependencies [66905d2]
  - @scalar/api-client@2.2.18
  - @scalar/components@0.13.9
  - @scalar/import@0.2.11

## 0.1.111

### Patch Changes

- Updated dependencies [6407b2b]
- Updated dependencies [c65f3fc]
- Updated dependencies [c65f3fc]
  - @scalar/themes@0.9.58
  - @scalar/api-client@2.2.17
  - @scalar/components@0.13.8
  - @scalar/import@0.2.10

## 0.1.110

### Patch Changes

- Updated dependencies [875a04a]
  - @scalar/api-client@2.2.16

## 0.1.109

### Patch Changes

- @scalar/api-client@2.2.15
- @scalar/themes@0.9.57
- @scalar/import@0.2.9
- @scalar/components@0.13.7

## 0.1.108

### Patch Changes

- Updated dependencies [984e394]
- Updated dependencies [40ec239]
  - @scalar/api-client@2.2.14

## 0.1.107

### Patch Changes

- Updated dependencies [23daedd]
  - @scalar/api-client@2.2.13
  - @scalar/components@0.13.6
  - @scalar/themes@0.9.56
  - @scalar/import@0.2.8

## 0.1.106

### Patch Changes

- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
  - @scalar/api-client@2.2.12
  - @scalar/import@0.2.7
  - @scalar/themes@0.9.55
  - @scalar/components@0.13.5

## 0.1.105

### Patch Changes

- Updated dependencies [371a105]
- Updated dependencies [f2ec4f2]
- Updated dependencies [035d9af]
- Updated dependencies [8687842]
- Updated dependencies [e05c29f]
  - @scalar/api-client@2.2.11
  - @scalar/import@0.2.6

## 0.1.104

### Patch Changes

- Updated dependencies [749ebf1]
- Updated dependencies [749ebf1]
- Updated dependencies [02e6a57]
  - @scalar/components@0.13.4
  - @scalar/api-client@2.2.10
  - @scalar/import@0.2.5

## 0.1.103

### Patch Changes

- Updated dependencies [3eb0d11]
- Updated dependencies [b66a85c]
- Updated dependencies [3eb0d11]
- Updated dependencies [62e80cd]
- Updated dependencies [bccfa3a]
- Updated dependencies [66c1573]
- Updated dependencies [b66a85c]
- Updated dependencies [b66a85c]
  - @scalar/api-client@2.2.9
  - @scalar/components@0.13.3
  - @scalar/import@0.2.4

## 0.1.102

### Patch Changes

- 21833e6: fix: todesktop pnpm version

## 0.1.101

### Patch Changes

- 525a735: chore: specifies pnpm package manager version in todesktop

## 0.1.100

### Patch Changes

- 729fcaf: feat: adds dialog box on check for updates
- Updated dependencies [f2ec59d]
  - @scalar/api-client@2.2.8

## 0.1.99

### Patch Changes

- Updated dependencies [a90d827]
- Updated dependencies [d0adebf]
- Updated dependencies [c2be791]
- Updated dependencies [3b4a788]
- Updated dependencies [f4440f5]
- Updated dependencies [4c5be96]
  - @scalar/api-client@2.2.7
  - @scalar/components@0.13.2
  - @scalar/import@0.2.3

## 0.1.98

### Patch Changes

- Updated dependencies [b744324]
- Updated dependencies [0804d6b]
- Updated dependencies [0076308]
- Updated dependencies [13432e7]
  - @scalar/api-client@2.2.6
  - @scalar/import@0.2.2

## 0.1.97

### Patch Changes

- Updated dependencies [e199e9b]
- Updated dependencies [e199e9b]
- Updated dependencies [f524411]
- Updated dependencies [e199e9b]
- Updated dependencies [10c01b2]
- Updated dependencies [e199e9b]
- Updated dependencies [31cb86b]
- Updated dependencies [c2f5f08]
- Updated dependencies [1f730c6]
- Updated dependencies [f30ce11]
- Updated dependencies [8958af0]
  - @scalar/components@0.13.1
  - @scalar/api-client@2.2.5
  - @scalar/import@0.2.1
  - @scalar/themes@0.9.54

## 0.1.96

### Patch Changes

- Updated dependencies [2dd6aa3]
- Updated dependencies [6389557]
- Updated dependencies [7605d6f]
- Updated dependencies [d08a7ae]
- Updated dependencies [baaad1c]
- Updated dependencies [642d112]
- Updated dependencies [7278742]
- Updated dependencies [bae9997]
- Updated dependencies [3ca88dc]
- Updated dependencies [f6cd5ed]
  - @scalar/components@0.13.0
  - @scalar/import@0.2.0
  - @scalar/api-client@2.2.4
  - @scalar/themes@0.9.53

## 0.1.95

### Patch Changes

- Updated dependencies [1fa0d20]
  - @scalar/themes@0.9.52
  - @scalar/api-client@2.2.3
  - @scalar/components@0.12.76

## 0.1.94

### Patch Changes

- Updated dependencies [794a50d]
- Updated dependencies [85a9aea]
- Updated dependencies [91123e8]
- Updated dependencies [6140275]
  - @scalar/api-client@2.2.2
  - @scalar/themes@0.9.51
  - @scalar/components@0.12.75

## 0.1.93

### Patch Changes

- 6c843e6: feat(api-client): polish non-macos layouts
- Updated dependencies [5da67b2]
- Updated dependencies [6b0d817]
- Updated dependencies [6b0d817]
- Updated dependencies [6c843e6]
- Updated dependencies [324834d]
- Updated dependencies [1b06f64]
- Updated dependencies [8066c8c]
  - @scalar/api-client@2.2.1
  - @scalar/components@0.12.74
  - @scalar/themes@0.9.50

## 0.1.92

### Patch Changes

- Updated dependencies [d379b81]
- Updated dependencies [daa2663]
- Updated dependencies [f67c3bc]
- Updated dependencies [28a6b05]
- Updated dependencies [37abd4f]
  - @scalar/themes@0.9.49
  - @scalar/api-client@2.2.0
  - @scalar/components@0.12.73

## 0.1.91

### Patch Changes

- Updated dependencies [cb3e89f]
- Updated dependencies [0adbfd5]
- Updated dependencies [9b4def7]
- Updated dependencies [44a7100]
- Updated dependencies [12fed75]
- Updated dependencies [1e3214c]
  - @scalar/api-client@2.1.52
  - @scalar/components@0.12.72
  - @scalar/import@0.1.2

## 0.1.90

### Patch Changes

- Updated dependencies [7abe0f9]
  - @scalar/components@0.12.71
  - @scalar/api-client@2.1.51

## 0.1.89

### Patch Changes

- Updated dependencies [bfad6dc]
- Updated dependencies [c8fae11]
- Updated dependencies [c87353e]
  - @scalar/api-client@2.1.50
  - @scalar/components@0.12.70

## 0.1.88

### Patch Changes

- Updated dependencies [49ccdee]
- Updated dependencies [45342e3]
- Updated dependencies [0a34402]
- Updated dependencies [d0c93f5]
- Updated dependencies [8b54fac]
  - @scalar/api-client@2.1.49
  - @scalar/components@0.12.69

## 0.1.87

### Patch Changes

- Updated dependencies [b5c1982]
- Updated dependencies [ac55d0f]
- Updated dependencies [0c07766]
- Updated dependencies [bdb48b0]
- Updated dependencies [7f1bd17]
  - @scalar/api-client@2.1.48
  - @scalar/components@0.12.68
  - @scalar/themes@0.9.48

## 0.1.86

### Patch Changes

- Updated dependencies [b717102]
- Updated dependencies [82f7c35]
- Updated dependencies [b717102]
- Updated dependencies [8610c74]
- Updated dependencies [af47a3e]
- Updated dependencies [766a1fd]
  - @scalar/api-client@2.1.47
  - @scalar/import@0.1.1
  - @scalar/components@0.12.67

## 0.1.85

### Patch Changes

- caa45c9: feat(api-client): change sidenav to header only for web api client view
- Updated dependencies [ecdf18d]
- Updated dependencies [caa45c9]
- Updated dependencies [9eb6650]
- Updated dependencies [c98a99c]
- Updated dependencies [4a3c873]
- Updated dependencies [15a47e6]
- Updated dependencies [576e94a]
- Updated dependencies [09a6fba]
- Updated dependencies [be50225]
- Updated dependencies [0a0ca71]
  - @scalar/api-client@2.1.46
  - @scalar/import@0.1.0
  - @scalar/components@0.12.66

## 0.1.84

### Patch Changes

- Updated dependencies [a40999d]
- Updated dependencies [b89da58]
  - @scalar/import@0.0.6
  - @scalar/themes@0.9.47
  - @scalar/api-client@2.1.45
  - @scalar/components@0.12.65

## 0.1.83

### Patch Changes

- bc85063: fix: app build can’t be restored from the cache in CI
- Updated dependencies [779cf35]
- Updated dependencies [c3e76d9]
- Updated dependencies [79d33da]
  - @scalar/import@0.0.5
  - @scalar/api-client@2.1.44
  - @scalar/themes@0.9.46
  - @scalar/components@0.12.64

## 0.1.82

### Patch Changes

- Updated dependencies [a0421dd]
- Updated dependencies [8c5d767]
- Updated dependencies [6a2ec39]
  - @scalar/api-client@2.1.43

## 0.1.81

### Patch Changes

- @scalar/api-client@2.1.42

## 0.1.80

### Patch Changes

- Updated dependencies [823c14d]
  - @scalar/api-client@2.1.41

## 0.1.79

### Patch Changes

- Updated dependencies [db4a4b7]
- Updated dependencies [c63ab07]
- Updated dependencies [c929284]
- Updated dependencies [2275977]
- Updated dependencies [e044d78]
- Updated dependencies [e461e5b]
- Updated dependencies [f2361b3]
  - @scalar/api-client@2.1.40
  - @scalar/import@0.0.4

## 0.1.78

### Patch Changes

- Updated dependencies [bd8e253]
- Updated dependencies [b9b42f6]
  - @scalar/api-client@2.1.39

## 0.1.77

### Patch Changes

- 417e0c7: feat(api-client): add download button to scalar web
- Updated dependencies [cf4e9c4]
- Updated dependencies [743474e]
- Updated dependencies [cfe9b85]
- Updated dependencies [0fb3a41]
- Updated dependencies [417e0c7]
- Updated dependencies [bb3dc9d]
- Updated dependencies [0e19781]
  - @scalar/api-client@2.1.38
  - @scalar/components@0.12.63
  - @scalar/themes@0.9.45

## 0.1.76

### Patch Changes

- @scalar/api-client@2.1.37

## 0.1.75

### Patch Changes

- Updated dependencies [84bd664]
- Updated dependencies [ad12c56]
- Updated dependencies [ada8545]
- Updated dependencies [86104fd]
  - @scalar/api-client@2.1.36
  - @scalar/components@0.12.62
  - @scalar/themes@0.9.44

## 0.1.74

### Patch Changes

- 277f95c: style: updates sidenav icon size
- Updated dependencies [9f9c5b7]
- Updated dependencies [15b6082]
- Updated dependencies [9affbe3]
- Updated dependencies [277f95c]
- Updated dependencies [197e3ae]
  - @scalar/api-client@2.1.35
  - @scalar/components@0.12.61
  - @scalar/themes@0.9.43

## 0.1.73

### Patch Changes

- Updated dependencies [5995f57]
- Updated dependencies [4c1536d]
- Updated dependencies [d7a6c55]
- Updated dependencies [d7a6c55]
- Updated dependencies [2456afa]
- Updated dependencies [69bda25]
  - @scalar/api-client@2.1.34
  - @scalar/themes@0.9.42
  - @scalar/import@0.0.3
  - @scalar/components@0.12.60

## 0.1.72

### Patch Changes

- Updated dependencies [7700c50]
  - @scalar/components@0.12.59
  - @scalar/api-client@2.1.33

## 0.1.71

### Patch Changes

- Updated dependencies [05f20e4]
- Updated dependencies [4ccbb6b]
- Updated dependencies [85a1815]
- Updated dependencies [a12857f]
- Updated dependencies [b500de2]
- Updated dependencies [294fde8]
- Updated dependencies [0706bc4]
- Updated dependencies [86a3a82]
- Updated dependencies [48afb7c]
  - @scalar/import@0.0.2
  - @scalar/api-client@2.1.32

## 0.1.70

### Patch Changes

- @scalar/components@0.12.58
- @scalar/api-client@2.1.31

## 0.1.69

### Patch Changes

- Updated dependencies [6ecb7cc]
- Updated dependencies [32ad241]
  - @scalar/api-client@2.1.30
  - @scalar/components@0.12.57
  - @scalar/themes@0.9.41

## 0.1.68

### Patch Changes

- Updated dependencies [c658a7a]
- Updated dependencies [d51d303]
  - @scalar/api-client@2.1.29

## 0.1.67

### Patch Changes

- Updated dependencies [dea4f88]
  - @scalar/api-client@2.1.28

## 0.1.66

### Patch Changes

- 8762395: fix: can’t import @scalar/import
- 4e50d65: feat: added openapi watcher to live update the api client
- f5c19bd: fix: check for updates doesn’t do anything
- Updated dependencies [4e50d65]
- Updated dependencies [4e50d65]
- Updated dependencies [4e50d65]
- Updated dependencies [4e50d65]
- Updated dependencies [4e50d65]
- Updated dependencies [6bbb815]
- Updated dependencies [4e50d65]
  - @scalar/components@0.12.56
  - @scalar/api-client@2.1.27
  - @scalar/themes@0.9.40

## 0.1.65

### Patch Changes

- e930134: feat: new @scalar/import package :)
- 72fb3b5: fix: update app icon
- Updated dependencies [8223e31]
- Updated dependencies [f8b81ee]
- Updated dependencies [9e769df]
- Updated dependencies [e930134]
- Updated dependencies [a80a931]
  - @scalar/api-client@2.1.26
  - @scalar/import@0.0.1

## 0.1.64

### Patch Changes

- Updated dependencies [4722da1]
  - @scalar/themes@0.9.39
  - @scalar/api-client@2.1.25
  - @scalar/components@0.12.55

## 0.1.63

### Patch Changes

- Updated dependencies [8f4b4a2]
  - @scalar/api-client@2.1.24

## 0.1.62

### Patch Changes

- Updated dependencies [5cb5cdf]
- Updated dependencies [971c04c]
- Updated dependencies [75f84f8]
- Updated dependencies [3800b54]
- Updated dependencies [59d3931]
- Updated dependencies [2173073]
- Updated dependencies [c379e5a]
- Updated dependencies [aebac4e]
- Updated dependencies [4b8b611]
- Updated dependencies [4738228]
  - @scalar/api-client@2.1.23
  - @scalar/components@0.12.55
  - @scalar/themes@0.9.38

## 0.1.61

### Patch Changes

- 0c34a18: chore: updated vue package to 3.5
- Updated dependencies [b8f9a95]
- Updated dependencies [0c34a18]
  - @scalar/api-client@2.1.22
  - @scalar/components@0.12.54
  - @scalar/themes@0.9.37

## 0.1.60

### Patch Changes

- Updated dependencies [f935fad]
  - @scalar/components@0.12.53
  - @scalar/api-client@2.1.21

## 0.1.59

### Patch Changes

- Updated dependencies [0ddd4f3]
- Updated dependencies [deb13b9]
- Updated dependencies [b99799e]
  - @scalar/api-client@2.1.20
  - @scalar/components@0.12.52

## 0.1.58

### Patch Changes

- Updated dependencies [e5ee02f]
- Updated dependencies [8da2152]
- Updated dependencies [2a77f7b]
- Updated dependencies [d02d70c]
- Updated dependencies [e911047]
- Updated dependencies [d02d70c]
- Updated dependencies [9a2d5ca]
  - @scalar/api-client@2.1.19
  - @scalar/themes@0.9.36
  - @scalar/components@0.12.51

## 0.1.57

### Patch Changes

- Updated dependencies [7c2e291]
- Updated dependencies [46a55ae]
- Updated dependencies [5d996a8]
- Updated dependencies [b26144c]
  - @scalar/api-client@2.1.18
  - @scalar/themes@0.9.35
  - @scalar/components@0.12.50

## 0.1.56

### Patch Changes

- Updated dependencies [8396e92]
- Updated dependencies [6279c59]
- Updated dependencies [5581a28]
  - @scalar/api-client@2.1.17

## 0.1.55

### Patch Changes

- Updated dependencies [c9a0d57]
  - @scalar/api-client@2.1.16

## 0.1.54

### Patch Changes

- @scalar/api-client@2.1.15
- @scalar/themes@0.9.34
- @scalar/components@0.12.50

## 0.1.53

### Patch Changes

- Updated dependencies [dea7b57]
- Updated dependencies [008eca4]
- Updated dependencies [9ba2c9f]
  - @scalar/api-client@2.1.14

## 0.1.52

### Patch Changes

- Updated dependencies [cebca7a]
- Updated dependencies [3b12248]
- Updated dependencies [a78b0a6]
  - @scalar/api-client@2.1.13

## 0.1.51

### Patch Changes

- Updated dependencies [513e0ad]
- Updated dependencies [5127a37]
- Updated dependencies [3ded00b]
- Updated dependencies [1026d81]
- Updated dependencies [aa39741]
- Updated dependencies [07b5439]
- Updated dependencies [513e0ad]
- Updated dependencies [4a78aae]
  - @scalar/components@0.12.50
  - @scalar/api-client@2.1.12
  - @scalar/themes@0.9.33

## 0.1.50

### Patch Changes

- Updated dependencies [9b010e6]
- Updated dependencies [d8baf4e]
- Updated dependencies [8554e60]
- Updated dependencies [d8baf4e]
- Updated dependencies [b4d1e1b]
- Updated dependencies [d9ff13e]
  - @scalar/api-client@2.1.11
  - @scalar/components@0.12.49

## 0.1.49

### Patch Changes

- Updated dependencies [3647181]
- Updated dependencies [e22c6ce]
  - @scalar/api-client@2.1.10

## 0.1.48

### Patch Changes

- Updated dependencies [963b9cd]
- Updated dependencies [cd8ba1c]
- Updated dependencies [8b6633d]
- Updated dependencies [fb0d9a3]
  - @scalar/api-client@2.1.9

## 0.1.47

### Patch Changes

- 728bdb1: fix: invalid pageview url
- Updated dependencies [f961940]
- Updated dependencies [dc20180]
- Updated dependencies [70857ed]
  - @scalar/themes@0.9.32
  - @scalar/api-client@2.1.8
  - @scalar/components@0.12.48

## 0.1.46

### Patch Changes

- 0a90f10: fix: allow to load images from fathom

## 0.1.45

### Patch Changes

- 81b9975: fix: fathom script

## 0.1.44

### Patch Changes

- @scalar/api-client@2.1.7

## 0.1.43

### Patch Changes

- Updated dependencies [ca00556]
- Updated dependencies [2b8ce6c]
- Updated dependencies [3c098f9]
- Updated dependencies [7beeef3]
- Updated dependencies [d22523e]
- Updated dependencies [40850bb]
- Updated dependencies [c92cfa0]
- Updated dependencies [cdb8f55]
  - @scalar/api-client@2.1.6
  - @scalar/components@0.12.47
  - @scalar/themes@0.9.31

## 0.1.42

### Patch Changes

- @scalar/api-client@2.1.5

## 0.1.41

### Patch Changes

- Updated dependencies [b856652]
- Updated dependencies [2bab01a]
  - @scalar/api-client@2.1.4
  - @scalar/components@0.12.46

## 0.1.40

### Patch Changes

- Updated dependencies [ddeaada]
- Updated dependencies [c1d39c5]
- Updated dependencies [71278e1]
  - @scalar/api-client@2.1.3

## 0.1.39

### Patch Changes

- c2c3e2e: fix: sets load analytics spa to auto
- Updated dependencies [feb6960]
  - @scalar/api-client@2.1.2

## 0.1.38

### Patch Changes

- Updated dependencies [9351a90]
- Updated dependencies [9486091]
  - @scalar/api-client@2.1.1

## 0.1.37

### Patch Changes

- b8fdc19: feat: foldable code blocks
- 121bc7e: chore: update lint, prettier and format theme
- Updated dependencies [b8fdc19]
- Updated dependencies [18c58af]
- Updated dependencies [dd06d00]
- Updated dependencies [7e5dfbb]
- Updated dependencies [641c1ec]
- Updated dependencies [b8fdc19]
- Updated dependencies [9d88423]
- Updated dependencies [88a4ec3]
- Updated dependencies [86e1f46]
- Updated dependencies [44f3300]
- Updated dependencies [7df5770]
- Updated dependencies [a08aa37]
- Updated dependencies [9269f5a]
- Updated dependencies [73f728e]
- Updated dependencies [ee22a82]
- Updated dependencies [b8fdc19]
- Updated dependencies [a002783]
- Updated dependencies [c030024]
- Updated dependencies [6fd83dc]
- Updated dependencies [121bc7e]
  - @scalar/api-client@2.1.0
  - @scalar/components@0.12.45
  - @scalar/themes@0.9.30

## 0.1.36

### Patch Changes

- Updated dependencies [0fc3460]
- Updated dependencies [c577cde]
- Updated dependencies [e9253af]
  - @scalar/components@0.12.44
  - @scalar/themes@0.9.29
  - @scalar/api-client@2.0.64

## 0.1.35

### Patch Changes

- 726e159: feat: find OpenAPI document URLs in various sources
- Updated dependencies [1e41dfe]
- Updated dependencies [ad89ca3]
  - @scalar/components@0.12.43
  - @scalar/api-client@2.0.63

## 0.1.34

### Patch Changes

- 48d7ad5: fix: repository URL in package.json
  - @scalar/api-client@2.0.62

## 0.1.33

### Patch Changes

- d800fc3: feat: register as the default app for `scalar://` links
- 4137d42: feat: add “Check for Updates…” menu entry
- Updated dependencies [4b52f29]
- Updated dependencies [294ba08]
- Updated dependencies [e67f5a8]
- Updated dependencies [044fd7d]
- Updated dependencies [152c016]
  - @scalar/api-client@2.0.61
  - @scalar/components@0.12.42

## 0.1.32

### Patch Changes

- Updated dependencies [c02202c]
  - @scalar/api-client@2.0.60

## 0.1.31

### Patch Changes

- Updated dependencies [bbe5b49]
  - @scalar/api-client@2.0.59

## 0.1.30

### Patch Changes

- Updated dependencies [1c3de0e]
- Updated dependencies [857380d]
- Updated dependencies [ab8c4d7]
- Updated dependencies [8d615dc]
- Updated dependencies [9bc0ae7]
- Updated dependencies [8f24069]
  - @scalar/api-client@2.0.58

## 0.1.29

### Patch Changes

- Updated dependencies [6babe66]
  - @scalar/api-client@2.0.57

## 0.1.28

### Patch Changes

- Updated dependencies [af75550]
- Updated dependencies [f9c88a9]
- Updated dependencies [5de17ce]
- Updated dependencies [f3b9adf]
  - @scalar/api-client@2.0.56

## 0.1.27

### Patch Changes

- @scalar/api-client@2.0.55

## 0.1.26

### Patch Changes

- Updated dependencies [2db9eb8]
  - @scalar/api-client@2.0.54

## 0.1.25

### Patch Changes

- Updated dependencies [78db8f5]
  - @scalar/api-client@2.0.53

## 0.1.24

### Patch Changes

- Updated dependencies [cff5b1f]
  - @scalar/api-client@2.0.52

## 0.1.23

### Patch Changes

- Updated dependencies [f2b4b3f]
- Updated dependencies [c386d64]
- Updated dependencies [5c877b8]
- Updated dependencies [1c81549]
  - @scalar/api-client@2.0.51

## 0.1.22

### Patch Changes

- @scalar/api-client@2.0.50

## 0.1.21

### Patch Changes

- f40d6a3: fix: scalar app fathom analytics

## 0.1.20

### Patch Changes

- Updated dependencies [56be4fe]
- Updated dependencies [c450bb3]
- Updated dependencies [75a5a64]
  - @scalar/api-client@2.0.49

## 0.1.19

### Patch Changes

- 663b62f: fix: check whether Fathom has access to the Electron context
- 89ee9da: fix(api-client): move web hash router to a factory function
- Updated dependencies [db96313]
- Updated dependencies [de9747c]
- Updated dependencies [8672a78]
- Updated dependencies [58e5912]
- Updated dependencies [6f7ab8d]
- Updated dependencies [89ee9da]
- Updated dependencies [078ca72]
- Updated dependencies [520caff]
- Updated dependencies [03e9bbb]
- Updated dependencies [db96313]
  - @scalar/api-client@2.0.48

## 0.1.18

### Patch Changes

- e996774: feat: drag’n’drop files and URLs
- Updated dependencies [b00e50e]
- Updated dependencies [df7372f]
- Updated dependencies [6f0632e]
- Updated dependencies [3023afe]
- Updated dependencies [711ad03]
- Updated dependencies [14ed31f]
  - @scalar/api-client@2.0.47

## 0.1.17

### Patch Changes

- Updated dependencies [2f6180a]
  - @scalar/api-client@2.0.46

## 0.1.16

### Patch Changes

- Updated dependencies [ee80ee5]
- Updated dependencies [f3fec79]
- Updated dependencies [2301345]
- Updated dependencies [57f5691]
- Updated dependencies [faf3ed9]
- Updated dependencies [a1c73a0]
  - @scalar/api-client@2.0.45

## 0.1.15

### Patch Changes

- Updated dependencies [d65dbcb]
- Updated dependencies [9cc6311]
  - @scalar/api-client@2.0.44

## 0.1.14

### Patch Changes

- 5beb663: feat: integrate fathom
- 554df83: feat: intercept requests to avoid CORS issues
- Updated dependencies [425dc83]
- Updated dependencies [9afa9c5]
- Updated dependencies [13b2f6d]
- Updated dependencies [cd028bd]
- Updated dependencies [554df83]
  - @scalar/api-client@2.0.43

## 0.1.13

### Patch Changes

- Updated dependencies [1062ceb]
  - @scalar/api-client@2.0.42

## 0.1.12

### Patch Changes

- 1ca503f: fix(scalar-app): allow blob: as source in Content-Security-Policy
- 09d07d1: fix: api client help and darkmode button, sidebar bugs, backgrounds, etc
- Updated dependencies [09d07d1]
  - @scalar/api-client@2.0.41

## 0.1.11

### Patch Changes

- Updated dependencies [3a6effa]
- Updated dependencies [dfa7434]
  - @scalar/api-client@2.0.40

## 0.1.10

### Patch Changes

- Updated dependencies [016ff7d]
- Updated dependencies [e8cf2f5]
- Updated dependencies [c1ada84]
- Updated dependencies [3031929]
- Updated dependencies [c1ada84]
- Updated dependencies [808eafb]
- Updated dependencies [7853b8d]
  - @scalar/api-client@2.0.39

## 0.1.9

### Patch Changes

- Updated dependencies [de25d01]
  - @scalar/api-client@2.0.38

## 0.1.8

### Patch Changes

- Updated dependencies [b21b419]
- Updated dependencies [7b58f10]
- Updated dependencies [3d9e948]
  - @scalar/api-client@2.0.37

## 0.1.7

### Patch Changes

- 276e506: fix: show alpha version copy
- Updated dependencies [276e506]
  - @scalar/api-client@2.0.36

## 0.1.6

### Patch Changes

- Updated dependencies [bf2895e]
- Updated dependencies [5d2825a]
  - @scalar/api-client@2.0.35

## 0.1.5

### Patch Changes

- Updated dependencies [c0cf4ac]
- Updated dependencies [225e32a]
- Updated dependencies [bb5909f]
- Updated dependencies [9815191]
- Updated dependencies [a7ea3e3]
- Updated dependencies [9243580]
- Updated dependencies [12bd5b8]
  - @scalar/api-client@2.0.34

## 0.1.4

### Patch Changes

- 74b7c37: feat: store window size and position
- acb8c5e: fix: don’t load @scalar/galaxy example on every start
- ce98c9c: security: block all permission requests
- Updated dependencies [ce3f630]
- Updated dependencies [d88c403]
- Updated dependencies [0bea5b6]
- Updated dependencies [2c61c21]
- Updated dependencies [19a50de]
  - @scalar/api-client@2.0.33

## 0.1.3

### Patch Changes

- Updated dependencies [6123165]
  - @scalar/api-client@2.0.32

## 0.1.2

### Patch Changes

- 240a618: feat: allow multiple api-clients on single page
- Updated dependencies [240a618]
  - @scalar/api-client@2.0.31

## 0.1.1

### Patch Changes

- Updated dependencies [b4199e9]
  - @scalar/api-client@2.0.30

## 0.1.1

### Patch Changes

- Updated dependencies [45b956f]
  - @scalar/api-client@2.0.22
