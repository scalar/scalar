# @scalar/nuxt

## 0.6.108

No changes in this release.

## 0.6.107

No changes in this release.

## 0.6.106

No changes in this release.

## 0.6.105

### Patch Changes

- [#11534](https://github.com/scalar/scalar/pull/11534): Declare the API Reference page language from its configured locale so assistive technology can use it from the initial HTML. Default to English when no usable language is configured.

## 0.6.104

### Patch Changes

- [#11454](https://github.com/scalar/scalar/pull/11454): Remove the Nuxt theme styles for a Test Request button inside the request example card. The button now sits in the request bar under the operation title and uses the theme's button colors.

## 0.6.103

No changes in this release.

## 0.6.102

### Patch Changes

- [#11352](https://github.com/scalar/scalar/pull/11352): Plugins can add named themes to the list of available themes with a new `themes` slot. Select one with `theme: '<slug>'`; it renders on top of the default theme in the same layer as the built-in themes, so `customCss` still overrides it, and the developer tools theme picker lists it first. Built-in theme names are reserved, and an unknown `theme` now renders the default theme with a warning instead of being rewritten to `'default'` when the configuration is parsed. `ScalarThemeSwatches` takes an optional `baseCss` for the colors a partial theme leaves out.

  Nuxt's bundled palette uses the same theme registry, so a theme selected in `ScalarApiReference` can supply its own colors.

  Docusaurus uses its bundled palette by default. A selected plugin theme follows the site's light and dark setting. In Hono, Next.js, SvelteKit, FastAPI, Django Ninja, and NestJS, plugin themes selected in the developer tools also apply to cards and sidebars.

## 0.6.101

### Patch Changes

- [#11326](https://github.com/scalar/scalar/pull/11326): Preserve Scalar’s DevTools tab integration with Nuxt 4.7, which installs DevTools separately.

## 0.6.100

No changes in this release.

## 0.6.99

No changes in this release.

## 0.6.98

No changes in this release.

## 0.6.97

### Patch Changes

- [#11165](https://github.com/scalar/scalar/pull/11165): Update compatible npm dependencies for Vue rendering, HTTP requests and serving, editor utilities, and query caching while preserving supported consumer TypeScript versions.

  Keep string target IDs valid in the production-built Floating component after the Vue update.

## 0.6.96

No changes in this release.

## 0.6.95

No changes in this release.

## 0.6.94

No changes in this release.

## 0.6.93

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.

## 0.6.92

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Support TypeScript 6 builds and compiler API consumers while preserving runtime output and public handler types. Keep Nuxt build tooling on its supported TypeScript 5 compiler.

## 0.6.91

### Patch Changes

- [#11057](https://github.com/scalar/scalar/pull/11057): Update @nuxt/kit and @nuxt/schema to 4.6.4 to keep the module utilities and schema types aligned.

## 0.6.90

No changes in this release.

## 0.6.89

## 0.6.88

### Patch Changes

- [#10846](https://github.com/scalar/scalar/pull/10846): Explicitly type the Nuxt module export so dependency checks can trace its schema dependency before building.

## 0.6.87

## 0.6.86

## 0.6.85

## 0.6.84

## 0.6.83

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.
- [#10721](https://github.com/scalar/scalar/pull/10721): Declare the Nuxt schema dependency used by the module's published types.

## 0.6.82

## 0.6.81

## 0.6.80

## 0.6.79

## 0.6.78

## 0.6.77

## 0.6.76

## 0.6.75

## 0.6.74

## 0.6.73

## 0.6.72

## 0.6.71

## 0.6.70

## 0.6.69

## 0.6.68

## 0.6.67

## 0.6.66

## 0.6.65

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.6.64

## 0.6.63

## 0.6.62

## 0.6.61

### Patch Changes

- [#9818](https://github.com/scalar/scalar/pull/9818): Fix multiple configurations reusing the first document during client-side navigation

## 0.6.60

## 0.6.59

## 0.6.58

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.6.57

## 0.6.56

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.6.55

## 0.6.54

## 0.6.53

## 0.6.52

## 0.6.51

## 0.6.50

## 0.6.49

## 0.6.48

## 0.6.47

### Patch Changes

- [#9528](https://github.com/scalar/scalar/pull/9528): Remove the unused `onSpecUpdate` configuration option. It was never wired to a consumer, so the callback never fired.

## 0.6.46

## 0.6.45

## 0.6.44

### Patch Changes

- [#9447](https://github.com/scalar/scalar/pull/9447): fix(nuxt): pre-bundle @vercel/oidc so the docs page renders under pnpm

  Under pnpm's strict node_modules layout, `@vercel/oidc` (pulled in transitively by the AI assistant) was served as raw CommonJS and broke the docs page. It is now pre-bundled by Vite when it is hoisted into the project. The other CommonJS offenders are fixed at their source packages instead.

## 0.6.43

## 0.6.42

## 0.6.41

## 0.6.40

## 0.6.39

## 0.6.38

## 0.6.37

## 0.6.36

## 0.6.35

## 0.6.34

## 0.6.33

## 0.6.32

## 0.6.31

## 0.6.30

## 0.6.29

## 0.6.28

## 0.6.27

## 0.6.26

## 0.6.25

## 0.6.24

### Patch Changes

- [#8723](https://github.com/scalar/scalar/pull/8723): fix: remove unnecessary optimizeDeps configuration

  Vite's automatic dependency discovery now handles CommonJS dependencies correctly without needing explicit optimizeDeps.include configuration. The previous configuration was causing warnings and is no longer necessary.

## 0.6.23

### Patch Changes

- [#8735](https://github.com/scalar/scalar/pull/8735): Skip empty MIME parameter values and remove a stale Nuxt optimizeDeps entry for `highlightjs-curl`.

## 0.6.22

## 0.6.21

### Patch Changes

- [#8726](https://github.com/scalar/scalar/pull/8726): Fix route pattern construction to include path separator, preventing unrelated routes from being hijacked

## 0.6.20

## 0.6.19

## 0.6.18

## 0.6.17

## 0.6.16

## 0.6.15

## 0.6.14

## 0.6.13

## 0.6.12

## 0.6.11

## 0.6.10

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.38.1**
  - [#8468](https://github.com/scalar/scalar/pull/8468): fix: example extraction, environment navigation and general UI fixes
  - [#8451](https://github.com/scalar/scalar/pull/8451): fix(api-client): default-close auth when not required

- **@scalar/api-reference@1.49.0**
  - [#8443](https://github.com/scalar/scalar/pull/8443): fix hash-prefixed basePath routing
  - [#8467](https://github.com/scalar/scalar/pull/8467): feat(api-reference): improve Ask AI button consistency and a11y
  - [#8409](https://github.com/scalar/scalar/pull/8409): feat: lazy rendering
  - [#8442](https://github.com/scalar/scalar/pull/8442): fix object schema descriptions in parameter rendering

## 0.6.9

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.38.0**
  - [#8444](https://github.com/scalar/scalar/pull/8444): feat: cache last response for an example
  - [#8424](https://github.com/scalar/scalar/pull/8424): fix(api-client): persist oauth credentials location
  - [#8428](https://github.com/scalar/scalar/pull/8428): fix: overflow issues for mac app version
  - [#8447](https://github.com/scalar/scalar/pull/8447): fix: propagate schema to request body form-data table

- **@scalar/api-reference@1.48.8**
  - [#8425](https://github.com/scalar/scalar/pull/8425): fix auth default OAuth scope fallback
  - [#8416](https://github.com/scalar/scalar/pull/8416): fix: direct css import breaks build in react, vitepress and others
  - [#8417](https://github.com/scalar/scalar/pull/8417): fix: document not defined in SSR environments

## 0.6.8

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.37.0**
  - [#8426](https://github.com/scalar/scalar/pull/8426): feat: sync with source flow with conflict resolution

- **@scalar/api-reference@1.48.7**

## 0.6.7

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.36.2**
  - [#8414](https://github.com/scalar/scalar/pull/8414): fix(api-client): pass example picker attributes to button component

- **@scalar/api-reference@1.48.6**
  - [#8414](https://github.com/scalar/scalar/pull/8414): fix(api-reference): limit height of example response descriptions

- **@scalar/types@0.7.3**

## 0.6.6

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.5**
  - [#8406](https://github.com/scalar/scalar/pull/8406): feat: x-order
  - [#8097](https://github.com/scalar/scalar/pull/8097): fix: lazy load compositions
  - [#8380](https://github.com/scalar/scalar/pull/8380): feat(api-reference): render `<a>` HTML tag for `documentDownloadType: direct`

- **@scalar/api-client@2.36.1**
  - [#8403](https://github.com/scalar/scalar/pull/8403): Persist auth url and token url in local storage
  - [#8402](https://github.com/scalar/scalar/pull/8402): Fix raw binary request bodies so uploaded files are sent correctly and code samples show file references.
  - [#8398](https://github.com/scalar/scalar/pull/8398): fix code snippet HAR request URL generation to URL-encode substituted path parameter values, matching request sending behavior.
  - [#8386](https://github.com/scalar/scalar/pull/8386): feat: app drag region for macos
  - [#8408](https://github.com/scalar/scalar/pull/8408): Use the secret oauth urls before the default flow urls
  - [#8407](https://github.com/scalar/scalar/pull/8407): Fix conditional rendering for token URL

## 0.6.5

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.36.0**
  - [#8396](https://github.com/scalar/scalar/pull/8396): feat: preselect correct authentication for document and operation
  - [#8394](https://github.com/scalar/scalar/pull/8394): chore: rollback export document button

- **@scalar/api-reference@1.48.4**

## 0.6.4

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.35.0**
  - [#8349](https://github.com/scalar/scalar/pull/8349): feat: support operation example rename
  - [#8336](https://github.com/scalar/scalar/pull/8336): fix: layout with z-index and add support for mobile
  - [#8269](https://github.com/scalar/scalar/pull/8269): fix: prevent requests with empty path parameters
  - [#8262](https://github.com/scalar/scalar/pull/8262): fix: serialize array query params as repeated params
  - [#8253](https://github.com/scalar/scalar/pull/8253): feat(api-reference): support propertyNames enum for additionalProperties
  - [#8392](https://github.com/scalar/scalar/pull/8392): feat: support document download

- **@scalar/api-reference@1.48.3**
  - [#8257](https://github.com/scalar/scalar/pull/8257): fix: display the referenced name
  - [#8253](https://github.com/scalar/scalar/pull/8253): feat(api-reference): support propertyNames enum for additionalProperties
  - [#8385](https://github.com/scalar/scalar/pull/8385): fix: relative / invalid URLs being passed to open MCP registration flow
  - [#8391](https://github.com/scalar/scalar/pull/8391): Create instant MCP in the dashboard in localhost

- **@scalar/types@0.7.2**

## 0.6.3

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.2**
  - [#8381](https://github.com/scalar/scalar/pull/8381): feat: add mcp config support
  - [#8375](https://github.com/scalar/scalar/pull/8375): feat(api-reference): export lazy bus queue helper
  - [#8370](https://github.com/scalar/scalar/pull/8370): fix: hide the authentication panel when test requests are disabled

- **@scalar/types@0.7.1**
  - [#8381](https://github.com/scalar/scalar/pull/8381): feat: add mcp config support

- **@scalar/api-client@2.34.1**

## 0.6.2

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.34.0**
  - [#8365](https://github.com/scalar/scalar/pull/8365): feat: store oauth flow refresh tokens on the auth store
  - [#8356](https://github.com/scalar/scalar/pull/8356): fix: make fallback theme reactive

- **@scalar/api-reference@1.48.1**
  - [#8288](https://github.com/scalar/scalar/pull/8288): fix: add consistent border to schema composition components
  - [#8348](https://github.com/scalar/scalar/pull/8348): fix(api-reference): bump dev tools z index for themes
  - [#8366](https://github.com/scalar/scalar/pull/8366): fix(components): clean up search components and add snapshots

## 0.6.1

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.0**
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

- **@scalar/api-client@2.33.0**
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

## 0.6.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.47.0**
  - [#8340](https://github.com/scalar/scalar/pull/8340): fix: delay when clicking "show more" button
  - [#8340](https://github.com/scalar/scalar/pull/8340): refactor(api-reference): update AgentScalarDrawer
  - [#8340](https://github.com/scalar/scalar/pull/8340): chore: enable perf logs only for dev environment
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/api-client@2.32.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/use-hooks@0.4.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/types@0.7.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.5.90

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.4**
  - [#8330](https://github.com/scalar/scalar/pull/8330): fix: use ref name only as a fallback

## 0.5.89

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.3**
  - [#8298](https://github.com/scalar/scalar/pull/8298): feat(api-reference): show explicit no-content response tabs for defined response keys
  - [#8313](https://github.com/scalar/scalar/pull/8313): chore: resolve schemas on demand

- **@scalar/api-client@2.31.3**
  - [#8313](https://github.com/scalar/scalar/pull/8313): fix: correctly cache schema examples
  - [#8254](https://github.com/scalar/scalar/pull/8254): fix: resolve OAuth2 URLs against interpolated server URL

- **@scalar/types@0.6.10**

## 0.5.88

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.31.2**

- **@scalar/api-reference@1.46.2**

## 0.5.87

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.31.1**
  - [#8310](https://github.com/scalar/scalar/pull/8310): refactor: move helpers to the helpers package to share primitive helpers
  - [#8294](https://github.com/scalar/scalar/pull/8294): default createAnySecurityScheme to false and fix index clamp issue

- **@scalar/api-reference@1.46.1**
  - [#8294](https://github.com/scalar/scalar/pull/8294): default createAnySecurityScheme to false and fix index clamp issue

- **@scalar/types@0.6.9**

## 0.5.86

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.31.0**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

- **@scalar/api-reference@1.46.0**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps
  - [#8283](https://github.com/scalar/scalar/pull/8283): fix: scrollToLazy can not find id when the browser is busy

## 0.5.85

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.45.0**
  - [#8255](https://github.com/scalar/scalar/pull/8255): fix: correctly handle circular references when deep resolving references
  - [#8279](https://github.com/scalar/scalar/pull/8279): fix(api-references): css collision on ask ai input
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

- **@scalar/api-client@2.30.0**
  - [#8255](https://github.com/scalar/scalar/pull/8255): fix: correctly handle circular references when deep resolving references
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

## 0.5.84

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.27**
  - [#8274](https://github.com/scalar/scalar/pull/8274): feat(agent): add config to hide search api
  - [#8260](https://github.com/scalar/scalar/pull/8260): feat: update developer tools

- **@scalar/types@0.6.8**
  - [#8274](https://github.com/scalar/scalar/pull/8274): feat(agent): add config to hide search api

- **@scalar/api-client@2.29.4**

## 0.5.83

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.26**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: slugs for headings with nested content
  - [#8248](https://github.com/scalar/scalar/pull/8248): chore: correctly display header in classic layout
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: always show the schema type
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: nest description headings in the sidebar
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: add option to open first tag by default

- **@scalar/api-client@2.29.3**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: selecting multiply security schemes doesn't render Markdown in descriptions
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: remove unnecessary property truncation in example generation

- **@scalar/types@0.6.7**

## 0.5.82

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.29.2**
  - [#8219](https://github.com/scalar/scalar/pull/8219): chore: default to proxy for web layout
  - [#8220](https://github.com/scalar/scalar/pull/8220): chore: add guards for team workspaces

- **@scalar/api-reference@1.44.25**

## 0.5.81

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.24**

## 0.5.80

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.29.1**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/api-reference@1.44.23**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/types@0.6.6**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

## 0.5.79

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.29.0**
  - [#8198](https://github.com/scalar/scalar/pull/8198): feat: handle workspace rename
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/api-reference@1.44.22**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/types@0.6.5**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

## 0.5.78

### Patch Changes

#### Updated Dependencies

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

- **@scalar/api-reference@1.44.21**
  - [#8164](https://github.com/scalar/scalar/pull/8164): fix: remove duplicate examples
  - [#8186](https://github.com/scalar/scalar/pull/8186): feat(api-reference): export new helpers
  - [#8174](https://github.com/scalar/scalar/pull/8174): feat: add `createAnySecurityScheme` config option to control generic auth scheme creation

- **@scalar/types@0.6.4**
  - [#8174](https://github.com/scalar/scalar/pull/8174): feat: add `createAnySecurityScheme` config option to control generic auth scheme creation

## 0.5.77

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.20**
  - [#8159](https://github.com/scalar/scalar/pull/8159): fix: do not mutate document after ingress
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/api-client@2.27.1**
  - [#8159](https://github.com/scalar/scalar/pull/8159): fix: do not mutate document after ingress
  - [#8158](https://github.com/scalar/scalar/pull/8158): fix: disable all listeners when modal is closed
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/types@0.6.3**

## 0.5.76

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.27.0**
  - [#8135](https://github.com/scalar/scalar/pull/8135): feat: added support for OpenID Connect Discovery
  - [#8149](https://github.com/scalar/scalar/pull/8149): fix: prefill parameter inputs from parameter-level examples
  - [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering
  - [#8138](https://github.com/scalar/scalar/pull/8138): chore: some minor style and ui updates
  - [#8152](https://github.com/scalar/scalar/pull/8152): feat: support custom themes
  - [#8157](https://github.com/scalar/scalar/pull/8157): fix: navigate to workspace settings from the menu
  - [#8154](https://github.com/scalar/scalar/pull/8154): fix: scrolling issues in client modal
  - [#8156](https://github.com/scalar/scalar/pull/8156): fix: only trigger send request when client is open

- **@scalar/api-reference@1.44.19**
  - [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering

## 0.5.75

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.18**
  - [#8109](https://github.com/scalar/scalar/pull/8109): feat: keep the sidebar scrolled near the top
  - [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right
  - [#8121](https://github.com/scalar/scalar/pull/8121): chore: moved client plugin types to oas-utils so they can be shared

- **@scalar/api-client@2.26.2**
  - [#8120](https://github.com/scalar/scalar/pull/8120): refactor: make navigation router-agnostic
  - [#8075](https://github.com/scalar/scalar/pull/8075): Use Vue Transition for modal animation for better cross browser support.
  - [#8121](https://github.com/scalar/scalar/pull/8121): feat: added post response scripts/testing to api client v2
  - [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right

## 0.5.74

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.26.1**
  - [#8072](https://github.com/scalar/scalar/pull/8072): fix: add `ModalClientContainer` to unify logic and styles across `Modal` and `ApiClientModal`.
  - [#8094](https://github.com/scalar/scalar/pull/8094): feat: open client to the correct example name

- **@scalar/api-reference@1.44.17**
  - [#8094](https://github.com/scalar/scalar/pull/8094): feat: open client to the correct example name

## 0.5.73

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

- **@scalar/api-reference@1.44.16**
  - [#8081](https://github.com/scalar/scalar/pull/8081): feat(components): improve ScalarCodeBlock copy UI
  - [#8098](https://github.com/scalar/scalar/pull/8098): fix(api-reference): revert stacking context for toolbar
  - [#8086](https://github.com/scalar/scalar/pull/8086): fix(api-reference): inconsistent styles throughout api-reference

## 0.5.72

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.25.0**
  - [#8077](https://github.com/scalar/scalar/pull/8077): feat: support team workspaces

- **@scalar/api-reference@1.44.15**

## 0.5.71

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.24.0**
  - [#7989](https://github.com/scalar/scalar/pull/7989): fix: prevent API client modal from disappearing on reopen in Safari
  - [#8049](https://github.com/scalar/scalar/pull/8049): fix: gracefully handle import errors when importing from command palette
  - [#8061](https://github.com/scalar/scalar/pull/8061): fix: correctly display watch mode toggle state
  - [#8062](https://github.com/scalar/scalar/pull/8062): fix: correctly handle redirect after the document deletion
  - [#8070](https://github.com/scalar/scalar/pull/8070): chore: remove the import modal and change the workspace picker to support groups
  - [#8045](https://github.com/scalar/scalar/pull/8045): feat: manage active environments

- **@scalar/api-reference@1.44.14**
  - [#8025](https://github.com/scalar/scalar/pull/8025): fix: use flex-start instead of start for better browser support
  - [#8056](https://github.com/scalar/scalar/pull/8056): fix: hideModels not applying correctly

## 0.5.70

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.23.4**
  - [#8058](https://github.com/scalar/scalar/pull/8058): fix: correctly drop changes when modal closes
  - [#8059](https://github.com/scalar/scalar/pull/8059): fix: harden auth secret extraction plus tests

- **@scalar/api-reference@1.44.13**

## 0.5.69

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.12**
  - [#8035](https://github.com/scalar/scalar/pull/8035): fix: correctly resolve and validate refs

- **@scalar/api-client@2.23.3**
  - [#8035](https://github.com/scalar/scalar/pull/8035): fix: correctly resolve and validate refs
  - [#8033](https://github.com/scalar/scalar/pull/8033): fix: add failsafe to incorrect array parameter style
  - [#8043](https://github.com/scalar/scalar/pull/8043): fix: :deep selector for bun build

## 0.5.68

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.23.2**
  - [#8027](https://github.com/scalar/scalar/pull/8027): feat(agent): add client side request tool

- **@scalar/api-reference@1.44.11**

## 0.5.67

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.10**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

- **@scalar/api-client@2.23.1**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store
  - [#7992](https://github.com/scalar/scalar/pull/7992): feat: hide code snippets without clients

- **@scalar/types@0.6.2**

## 0.5.66

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.9**

## 0.5.65

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.8**
  - [#8018](https://github.com/scalar/scalar/pull/8018): fix(agent): clickout close events

## 0.5.64

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.23.0**
  - [#8005](https://github.com/scalar/scalar/pull/8005): feat: import modal for client v2

- **@scalar/api-reference@1.44.7**
  - [#8017](https://github.com/scalar/scalar/pull/8017): fix: remove agent tooltip

## 0.5.63

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.6**
  - [#8010](https://github.com/scalar/scalar/pull/8010): fix: use proper computed property

## 0.5.62

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.5**
  - [#8007](https://github.com/scalar/scalar/pull/8007): fix: use correct composition data for oneOf property
  - [#8006](https://github.com/scalar/scalar/pull/8006): fix(agent): safari fieldsizing fallback

- **@scalar/api-client@2.22.3**
  - [#8004](https://github.com/scalar/scalar/pull/8004): fix: do not add a content type of none
  - [#7934](https://github.com/scalar/scalar/pull/7934): fix: z-index issues in addressBar

## 0.5.61

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.4**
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

- **@scalar/types@0.6.1**
  - [#8000](https://github.com/scalar/scalar/pull/8000): fix(agent): change enabled flag to disabled
  - [#7995](https://github.com/scalar/scalar/pull/7995): feat: enable/disable agent scalar

- **@scalar/api-client@2.22.2**
  - [#7998](https://github.com/scalar/scalar/pull/7998): Made the inputs to useCommandPalette state reactive
  - [#7988](https://github.com/scalar/scalar/pull/7988): feat: restore old client search
  - [#8002](https://github.com/scalar/scalar/pull/8002): feat(agent): add inline agent chat
  - [#7784](https://github.com/scalar/scalar/pull/7784): fix: resolve oauth2 relative URLs against relative server URLs
  - [#7971](https://github.com/scalar/scalar/pull/7971): fix: improve sidebar click behavior

- **@scalar/use-hooks@0.3.7**
  - [#7977](https://github.com/scalar/scalar/pull/7977): chore(use-hooks): update tailwind merge to v3.4.0

## 0.5.60

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.3**

## 0.5.59

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.2**

## 0.5.58

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.22.1**
  - [#7965](https://github.com/scalar/scalar/pull/7965): Adds exports for creating external actions

- **@scalar/api-reference@1.44.1**
  - [#7961](https://github.com/scalar/scalar/pull/7961): fix(agent): make agent ui responsive
  - [#7967](https://github.com/scalar/scalar/pull/7967): fix(agent): remove ui jump on uploading document

## 0.5.57

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.22.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost
  - [#7929](https://github.com/scalar/scalar/pull/7929): fix: revert changes to the document when closing the modal
  - [#7932](https://github.com/scalar/scalar/pull/7932): feat: use getExample in the references responses

- **@scalar/api-reference@1.44.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost
  - [#7932](https://github.com/scalar/scalar/pull/7932): feat: use getExample in the references responses
  - [#7931](https://github.com/scalar/scalar/pull/7931): fix(api-reference): account for custom header and sidebar

- **@scalar/types@0.6.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost

## 0.5.56

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.21.1**
  - [#7925](https://github.com/scalar/scalar/pull/7925): fix: allow collapsing documents
  - [#7926](https://github.com/scalar/scalar/pull/7926): Make V2 command palette extensible and improve types

- **@scalar/api-reference@1.43.17**

## 0.5.55

### Patch Changes

- [#7898](https://github.com/scalar/scalar/pull/7898): fix: removed unused dependencies
  - `@scalar/api-client`
  - `@scalar/workspace-store`

#### Updated Dependencies

- **@scalar/api-client@2.21.0**
  - [#7906](https://github.com/scalar/scalar/pull/7906): feat: remove parsing from codeinput and move to getExample
  - [#7897](https://github.com/scalar/scalar/pull/7897): feat: cancel request and stop streaming responses

- **@scalar/api-reference@1.43.16**
  - [#7901](https://github.com/scalar/scalar/pull/7901): fix(api-reference): don't flex schema enum label

## 0.5.54

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.15**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

- **@scalar/api-client@2.20.2**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

- **@scalar/workspace-store@0.26.2**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

- **@scalar/types@0.5.10**

## 0.5.53

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.26.1**
  - [#7888](https://github.com/scalar/scalar/pull/7888): fix: more robust parameter upsert and deletion

- **@scalar/api-client@2.20.1**
  - [#7888](https://github.com/scalar/scalar/pull/7888): fix: more robust parameter upsert and deletion
  - [#7889](https://github.com/scalar/scalar/pull/7889): fix: only attach the body to methods that allow

- **@scalar/api-reference@1.43.14**

## 0.5.52

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.20.0**
  - [#7886](https://github.com/scalar/scalar/pull/7886): fix: cancel request when navigating away from operation page
  - [#7866](https://github.com/scalar/scalar/pull/7866): feat: save, revert and history support
  - [#7884](https://github.com/scalar/scalar/pull/7884): fix: sync state when rebuilding sidebar

- **@scalar/workspace-store@0.26.0**
  - [#7866](https://github.com/scalar/scalar/pull/7866): feat: history per operation support
  - [#7886](https://github.com/scalar/scalar/pull/7886): fix: unpack proxy when we pop history items

- **@scalar/types@0.5.9**
  - [#7866](https://github.com/scalar/scalar/pull/7866): chore: expose har types

- **@scalar/api-reference@1.43.13**

## 0.5.51

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.25.3**
  - [#7850](https://github.com/scalar/scalar/pull/7850): fix: remove unused workspace config
  - [#7868](https://github.com/scalar/scalar/pull/7868): fix: updating path with a variable in it

- **@scalar/api-reference@1.43.12**
  - [#7850](https://github.com/scalar/scalar/pull/7850): fix: remove unused workspace config
  - [#7819](https://github.com/scalar/scalar/pull/7819): feat: hide responses without content

- **@scalar/api-client@2.19.3**
  - [#7850](https://github.com/scalar/scalar/pull/7850): fix: remove unused workspace config
  - [#7865](https://github.com/scalar/scalar/pull/7865): fix: added contentType serialization support for params

## 0.5.50

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.19.2**
  - [#7848](https://github.com/scalar/scalar/pull/7848): fix: allow multiple security requirements with different scopes
  - [#7852](https://github.com/scalar/scalar/pull/7852): fix: enable form rows by default

- **@scalar/api-reference@1.43.11**

- **@scalar/workspace-store@0.25.2**

## 0.5.49

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.25.1**
  - [#7828](https://github.com/scalar/scalar/pull/7828): fix: switch to upsert params due to race condition

- **@scalar/api-client@2.19.1**
  - [#7828](https://github.com/scalar/scalar/pull/7828): fix: switch to upsert params due to race condition
  - [#7814](https://github.com/scalar/scalar/pull/7814): fix: additional properties generate invalid example

- **@scalar/api-reference@1.43.10**
  - [#7820](https://github.com/scalar/scalar/pull/7820): fix: correctly restore the auth from persistance
  - [#7814](https://github.com/scalar/scalar/pull/7814): fix: additional properties generate invalid example

## 0.5.48

### Patch Changes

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

- **@scalar/api-reference@1.43.9**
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

## 0.5.47

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.24.10**
  - [#7774](https://github.com/scalar/scalar/pull/7774): Adds exports to V2 client.

- **@scalar/api-client@2.18.4**
  - [#7774](https://github.com/scalar/scalar/pull/7774): Adds exports to V2 client.

- **@scalar/api-reference@1.43.8**

## 0.5.46

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.24.9**
  - [#7751](https://github.com/scalar/scalar/pull/7751): fix: auth persistence

- **@scalar/api-reference@1.43.7**
  - [#7751](https://github.com/scalar/scalar/pull/7751): fix: auth persistence

- **@scalar/api-client@2.18.3**

- **@scalar/types@0.5.8**

## 0.5.45

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.18.2**
  - [#7765](https://github.com/scalar/scalar/pull/7765): fix: remove unneeded export from internal types and values
  - [#7728](https://github.com/scalar/scalar/pull/7728): fix: formBody handling in api client
  - [#7765](https://github.com/scalar/scalar/pull/7765): fix: remove unused files

- **@scalar/api-reference@1.43.6**
  - [#7761](https://github.com/scalar/scalar/pull/7761): fix: update the hooks when the configuration changes

- **@scalar/workspace-store@0.24.8**
  - [#7728](https://github.com/scalar/scalar/pull/7728): fix: formBody handling in api client

## 0.5.44

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.24.7**
  - [#7745](https://github.com/scalar/scalar/pull/7745): fix: add nested array support to references

- **@scalar/api-reference@1.43.5**
  - [#7745](https://github.com/scalar/scalar/pull/7745): fix: add nested array support to references
  - [#7752](https://github.com/scalar/scalar/pull/7752): Export Auth component
  - [#7746](https://github.com/scalar/scalar/pull/7746): fix: allow trailing slashes in path
  - [#7742](https://github.com/scalar/scalar/pull/7742): feat: export auth component + proxy fix

- **@scalar/api-client@2.18.1**
  - [#7744](https://github.com/scalar/scalar/pull/7744): fix: pass hideClientButton config into client modal
  - [#7743](https://github.com/scalar/scalar/pull/7743): fix: complex auth
  - [#7740](https://github.com/scalar/scalar/pull/7740): fix: filter out readonly properties from requestBody
  - [#7742](https://github.com/scalar/scalar/pull/7742): feat: export auth component + proxy fix

## 0.5.43

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.18.0**
  - [#7686](https://github.com/scalar/scalar/pull/7686): feat: add array + object functionality to code input
  - [#7585](https://github.com/scalar/scalar/pull/7585): feat: add copy url button on the addressbar
  - [#7713](https://github.com/scalar/scalar/pull/7713): fix: grab deprecated schema.example value
  - [#7723](https://github.com/scalar/scalar/pull/7723): fix: remove use-color-mode hook from modal
  - [#7730](https://github.com/scalar/scalar/pull/7730): fix: ensure path params work on the client

- **@scalar/api-reference@1.43.4**
  - [#7678](https://github.com/scalar/scalar/pull/7678): chore: add test for tagSorter
  - [#7693](https://github.com/scalar/scalar/pull/7693): feat: markdown default line height
  - [#7730](https://github.com/scalar/scalar/pull/7730): fix: ensure path params work on the client

- **@scalar/use-hooks@0.3.6**
  - [#7678](https://github.com/scalar/scalar/pull/7678): feat: added object stringification to useClipboard

- **@scalar/types@0.5.7**

- **@scalar/workspace-store@0.24.6**

## 0.5.42

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.24.5**
  - [#7699](https://github.com/scalar/scalar/pull/7699): feat: added ui for oauth2 credentials location

- **@scalar/api-client@2.17.8**
  - [#7699](https://github.com/scalar/scalar/pull/7699): feat: added ui for oauth2 credentials location
  - [#7715](https://github.com/scalar/scalar/pull/7715): fix: remove scrollbar from buttons

- **@scalar/api-reference@1.43.3**

## 0.5.41

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.17.7**
  - [#7675](https://github.com/scalar/scalar/pull/7675): fix: ensure patch is uppercased

- **@scalar/api-reference@1.43.2**

## 0.5.40

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.17.6**
  - [#7630](https://github.com/scalar/scalar/pull/7630): feat: add clear button to password field
  - [#7673](https://github.com/scalar/scalar/pull/7673): fix: pass in reactive auth config to client
  - [#7664](https://github.com/scalar/scalar/pull/7664): fix: example resolution in request body

- **@scalar/api-reference@1.43.1**
  - [#7673](https://github.com/scalar/scalar/pull/7673): fix: pass in reactive auth config to client

## 0.5.39

### Patch Changes

#### Updated Dependencies

- **@scalar/workspace-store@0.24.4**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/api-client@2.17.5**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/use-hooks@0.3.5**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/types@0.5.6**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/api-reference@1.43.0**
  - [#7661](https://github.com/scalar/scalar/pull/7661): feat: api client v2 integration

## 0.5.38

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.42.0**
  - [#7605](https://github.com/scalar/scalar/pull/7605): feat: api client v2 integration

- **@scalar/workspace-store@0.24.3**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

- **@scalar/api-client@2.17.4**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

- **@scalar/use-hooks@0.3.4**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

- **@scalar/types@0.5.5**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

## 0.5.37

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.17.3**

- **@scalar/api-reference@1.41.1**

- **@scalar/types@0.5.4**

- **@scalar/use-hooks@0.3.3**

- **@scalar/workspace-store@0.24.2**

## 0.5.36

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.41.0**
  - [#7633](https://github.com/scalar/scalar/pull/7633): feat(api-reference): support rendering custom components for paths
  - [#7583](https://github.com/scalar/scalar/pull/7583): feat: show empty schema message for object with no properties
  - [#7597](https://github.com/scalar/scalar/pull/7597): fix: show more button appears even if tags don't have any children

- **@scalar/workspace-store@0.24.2**
  - [#7643](https://github.com/scalar/scalar/pull/7643): chore: update typebox

- **@scalar/api-client@2.17.2**

## 0.5.35

### Patch Changes

#### Updated Dependencies

- **@scalar/api-client@2.17.1**
  - [#7562](https://github.com/scalar/scalar/pull/7562): feat(components): remove headless ui from dropdown component

- **@scalar/api-reference@1.40.9**

## 0.5.34

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.40.8**
  - [#7577](https://github.com/scalar/scalar/pull/7577): fix(api-reference): add padding to card intro in callbacks
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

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

- **@scalar/types@0.5.4**
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

## 0.5.33

### Patch Changes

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

- **@scalar/api-reference@1.40.7**
  - [#7575](https://github.com/scalar/scalar/pull/7575): feat: add support for object examples + hide body when empty
  - [#7550](https://github.com/scalar/scalar/pull/7550): Fix content width in mobile layout

## 0.5.32

### Patch Changes

- Updated dependencies [[`099237a`](https://github.com/scalar/scalar/commit/099237ad9cba4d29dcc5e742e39c3e42429a5817), [`2658415`](https://github.com/scalar/scalar/commit/2658415511787dd4554f6d6b47342bdf76d2cca8), [`bb52d9a`](https://github.com/scalar/scalar/commit/bb52d9a21e53628270bab93c0f03b5731c9c97c6), [`2f3a5bf`](https://github.com/scalar/scalar/commit/2f3a5bf26a16bf0733a9eb8bf0f47e2db161414f), [`a06c824`](https://github.com/scalar/scalar/commit/a06c824653af58839d897e9495f7489d6b5d12b9)]:
  - @scalar/workspace-store@0.23.1
  - @scalar/api-client@2.15.1
  - @scalar/types@0.5.3
  - @scalar/api-reference@1.40.6
  - @scalar/use-hooks@0.3.3

## 0.5.31

### Patch Changes

- Updated dependencies [[`f7c24e4`](https://github.com/scalar/scalar/commit/f7c24e4995580649dbc3cb87007a683f5dd91f7c), [`10318b6`](https://github.com/scalar/scalar/commit/10318b6a59df49905225bdbd9e19044521cd4581), [`3f797b6`](https://github.com/scalar/scalar/commit/3f797b67489e07c4f3bf34a39b2175ed2d6f1465)]:
  - @scalar/workspace-store@0.23.0
  - @scalar/api-client@2.15.0
  - @scalar/api-reference@1.40.5

## 0.5.30

### Patch Changes

- Updated dependencies [[`2b46ee2`](https://github.com/scalar/scalar/commit/2b46ee2773023ca348e8691e1123970ca58090e5)]:
  - @scalar/api-reference@1.40.4

## 0.5.29

### Patch Changes

- Updated dependencies [[`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a), [`21aa62e`](https://github.com/scalar/scalar/commit/21aa62e2ebdd262cb5aa53658c3b659736660722), [`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a)]:
  - @scalar/api-client@2.14.1
  - @scalar/workspace-store@0.22.2
  - @scalar/api-reference@1.40.3
  - @scalar/types@0.5.2
  - @scalar/use-hooks@0.3.3

## 0.5.28

### Patch Changes

- Updated dependencies [[`8842799`](https://github.com/scalar/scalar/commit/884279984b144082e85b699014e77ed71e9ae6a5), [`08d137a`](https://github.com/scalar/scalar/commit/08d137a1d9172bd51a9a401fb0101ddf90d3b1a8), [`9ec8adf`](https://github.com/scalar/scalar/commit/9ec8adfea017333dee5bc3949104232f7dc57f4a), [`cc4de25`](https://github.com/scalar/scalar/commit/cc4de2587b36f0d169b01c1bf312ba91b67e3e0c), [`f446bbc`](https://github.com/scalar/scalar/commit/f446bbc0b8aec7fa7314603fd48471f06c1318d5), [`b77fa53`](https://github.com/scalar/scalar/commit/b77fa5356a1ad51766b6dd6b20e10c408924a8ff)]:
  - @scalar/workspace-store@0.22.1
  - @scalar/api-reference@1.40.2
  - @scalar/api-client@2.14.0
  - @scalar/use-hooks@0.3.2

## 0.5.27

### Patch Changes

- Updated dependencies [[`61c980c`](https://github.com/scalar/scalar/commit/61c980cebef219685a05f3a4cb1e379984922cd4), [`1bc2b45`](https://github.com/scalar/scalar/commit/1bc2b45b6eabd5c5045e77d67f59d202ab04d3fb), [`9342adc`](https://github.com/scalar/scalar/commit/9342adcd76e26a8e5eff75c1a2abee2c207b1487), [`62b5210`](https://github.com/scalar/scalar/commit/62b521092bafeb8e83e79222e13378c4a19defc8), [`425d8e1`](https://github.com/scalar/scalar/commit/425d8e1aaac26a6ec9a781431e1076ee4db3d027), [`bfd814a`](https://github.com/scalar/scalar/commit/bfd814a4219660face190041cc4845182b56ab03), [`1eafcbe`](https://github.com/scalar/scalar/commit/1eafcbeeaad3e611b9c8f365ce2961772b8e9494), [`86f028d`](https://github.com/scalar/scalar/commit/86f028deb0b456f923edd261f5f4b0fa9b616b7d), [`294f9fc`](https://github.com/scalar/scalar/commit/294f9fc6cfd43cdab110deb1c851883509bc2b84)]:
  - @scalar/workspace-store@0.22.0
  - @scalar/api-client@2.13.0
  - @scalar/api-reference@1.40.1
  - @scalar/types@0.5.1
  - @scalar/use-hooks@0.3.1

## 0.5.26

### Patch Changes

- Updated dependencies [[`d86f1d6`](https://github.com/scalar/scalar/commit/d86f1d6911ecbca70b011a2a0efb6d6e0eca59bb), [`6e1cb89`](https://github.com/scalar/scalar/commit/6e1cb89f71770601a5059449d68b409ffc87d332), [`1fbd809`](https://github.com/scalar/scalar/commit/1fbd809197bfaef77d7d3cb8cf7b657f397232a7), [`44aeef0`](https://github.com/scalar/scalar/commit/44aeef01073801165e339163462378b7b62ff68d), [`dd5c518`](https://github.com/scalar/scalar/commit/dd5c518a422dddc7948c0253861101cf741b6af0), [`cbedfab`](https://github.com/scalar/scalar/commit/cbedfab576502069be27ceacbea145a917214e47), [`1fbd809`](https://github.com/scalar/scalar/commit/1fbd809197bfaef77d7d3cb8cf7b657f397232a7), [`5a108fc`](https://github.com/scalar/scalar/commit/5a108fcbc52ae7957731c23689896ba353b83d3b), [`4cda566`](https://github.com/scalar/scalar/commit/4cda566c2dc2cf306e4e3597e292ae1c2dadd78c), [`cded2d6`](https://github.com/scalar/scalar/commit/cded2d6c087418c3c44731d344d0827a87b78b74), [`cbedfab`](https://github.com/scalar/scalar/commit/cbedfab576502069be27ceacbea145a917214e47), [`a35f5cf`](https://github.com/scalar/scalar/commit/a35f5cf3bce49b0ffda758e95bd31c77109e3c5b), [`3ebff92`](https://github.com/scalar/scalar/commit/3ebff92f29d8d03d626d4000e8323528e794e755), [`4059e68`](https://github.com/scalar/scalar/commit/4059e68375d31ec0142a8019b385bc3ac82055fc), [`0486728`](https://github.com/scalar/scalar/commit/04867286af9156c4d8ffb688c2d200f1b5a7d752), [`cc9d90b`](https://github.com/scalar/scalar/commit/cc9d90b1a268a6c294adcb32f7ae8559c1dcc77e)]:
  - @scalar/workspace-store@0.21.0
  - @scalar/api-client@2.12.0
  - @scalar/api-reference@1.40.0
  - @scalar/types@0.5.0
  - @scalar/use-hooks@0.3.0

## 0.5.25

### Patch Changes

- Updated dependencies [[`c7a4690`](https://github.com/scalar/scalar/commit/c7a4690cec484ee16cee8dcba7ef5cb0fbb98133), [`4bec1ba`](https://github.com/scalar/scalar/commit/4bec1ba332e919c4ee32dcfbfb07bd8ee42c4d74), [`7859105`](https://github.com/scalar/scalar/commit/7859105f857633c8f3c945d67a21f7225844ed12), [`7ccd035`](https://github.com/scalar/scalar/commit/7ccd0351de104f78ef9c6e16538753d302c50d47)]:
  - @scalar/workspace-store@0.20.0
  - @scalar/api-client@2.11.0
  - @scalar/api-reference@1.39.3

## 0.5.24

### Patch Changes

- Updated dependencies [[`fddf294`](https://github.com/scalar/scalar/commit/fddf294b00dd8c9eb5c713c338f2ec6e3f62523d), [`d6154a2`](https://github.com/scalar/scalar/commit/d6154a24d97fc28977def486f99b2eeee52d268c), [`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/workspace-store@0.19.0
  - @scalar/api-client@2.10.0
  - @scalar/api-reference@1.39.2

## 0.5.23

### Patch Changes

- Updated dependencies [[`bffef40`](https://github.com/scalar/scalar/commit/bffef4092e40d12052f8538267af71bc99b7172f), [`1d987e9`](https://github.com/scalar/scalar/commit/1d987e9977b145b2657bc5f8d6a67d2add958826), [`eb96d5c`](https://github.com/scalar/scalar/commit/eb96d5c1dfabde0681552ffc6ab77952c47775bb)]:
  - @scalar/workspace-store@0.18.1
  - @scalar/api-reference@1.39.1
  - @scalar/api-client@2.9.1

## 0.5.22

### Patch Changes

- [#7094](https://github.com/scalar/scalar/pull/7094) [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461) Thanks [@geoffgscott](https://github.com/geoffgscott)! - Migrate to workspace store as primary source of truth.

- Updated dependencies [[`3ecf139`](https://github.com/scalar/scalar/commit/3ecf139d1a8e7a4dd49d471fa5f74c572442ae35), [`0319b8a`](https://github.com/scalar/scalar/commit/0319b8a8652a50667776b2e9fd27c3e15b34f765), [`eb022f2`](https://github.com/scalar/scalar/commit/eb022f2c8f93c84a04c0093fefe8a1e05d6ec80d), [`729ad06`](https://github.com/scalar/scalar/commit/729ad06027c91abcc39866f39319f053d286b995), [`6f60b8d`](https://github.com/scalar/scalar/commit/6f60b8dd1cf17185ea56b1f3bcbe811acc14010b), [`23a5628`](https://github.com/scalar/scalar/commit/23a5628e73d43739e3786703c0fe539c19697733), [`913607c`](https://github.com/scalar/scalar/commit/913607c7d67236f08f5369408f304440c6c42b22), [`17817ad`](https://github.com/scalar/scalar/commit/17817addbca916c8d625a03335ae58be3a1c4e4b), [`6aa06b0`](https://github.com/scalar/scalar/commit/6aa06b0f843ae3d8e6771e3c02ac11ee0043a4b1), [`c22fc4e`](https://github.com/scalar/scalar/commit/c22fc4e5acb49d648014a6100c724a5b33c59cde), [`a796162`](https://github.com/scalar/scalar/commit/a79616220d5deb0117c2d6d191b465b36ba6ccd0), [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`d34f31e`](https://github.com/scalar/scalar/commit/d34f31ee9e3ff360869c52f383b14431af520201), [`d9e911a`](https://github.com/scalar/scalar/commit/d9e911aad3a7fe25cc173bfc7865d990f30880c6), [`c162bb6`](https://github.com/scalar/scalar/commit/c162bb64b86e698427c1fce36f6d8a2b789e094a), [`b64265b`](https://github.com/scalar/scalar/commit/b64265b3e8b447a4d1c6dafaca8135ef69545d98), [`6ca835e`](https://github.com/scalar/scalar/commit/6ca835e5afd3e8c603e073e7c83f2cdd961a0f69), [`6aa06b0`](https://github.com/scalar/scalar/commit/6aa06b0f843ae3d8e6771e3c02ac11ee0043a4b1), [`81b0a7a`](https://github.com/scalar/scalar/commit/81b0a7a4245619f03161eae639dc5834b77432b6), [`7cda4c5`](https://github.com/scalar/scalar/commit/7cda4c5ecf237e17193391e223f9503c9f37f574), [`8a5a6a0`](https://github.com/scalar/scalar/commit/8a5a6a052cc05b0902b05052c80cc429ebc5a730), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`704fa30`](https://github.com/scalar/scalar/commit/704fa302b2cdbb17b19ca2d742537ca163d58c1c), [`573c5a6`](https://github.com/scalar/scalar/commit/573c5a6c5d71ecfda262532aa32dad382f9f71e4), [`33edbf2`](https://github.com/scalar/scalar/commit/33edbf2a2648eb72ae49e36dfd289d4d57dc18e0), [`6a090a2`](https://github.com/scalar/scalar/commit/6a090a2e07ef961c56041c85ee9786180437593a), [`4fe1643`](https://github.com/scalar/scalar/commit/4fe1643be51f76a8ebdfd75f5675337b8d43418e), [`0865e66`](https://github.com/scalar/scalar/commit/0865e662092f8521bf69b69d82486ec0cc6030dd), [`75ad74c`](https://github.com/scalar/scalar/commit/75ad74c0eee10103b966ce4707e4823d819456a8), [`7c1e09e`](https://github.com/scalar/scalar/commit/7c1e09e86ce128adeefd209284a2ba49917adf2c), [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461), [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0), [`43bc5e8`](https://github.com/scalar/scalar/commit/43bc5e8b90dc0edf7176d0ddfc64bf3212494458), [`f612140`](https://github.com/scalar/scalar/commit/f612140491d4e5088757ea5a3fef65ccd2785f08), [`d386ae2`](https://github.com/scalar/scalar/commit/d386ae2a7c9288c8e5c4750ab57920ab955cae06)]:
  - @scalar/api-reference@1.39.0
  - @scalar/api-client@2.9.0
  - @scalar/types@0.4.0
  - @scalar/workspace-store@0.18.0
  - @scalar/use-hooks@0.3.0

## 0.5.21

### Patch Changes

- Updated dependencies [577150c]
- Updated dependencies [f3e17d8]
- Updated dependencies [f3e17d8]
- Updated dependencies [8e4c8c0]
- Updated dependencies [ef98f35]
- Updated dependencies [f8efecd]
- Updated dependencies [1335923]
- Updated dependencies [07397c8]
- Updated dependencies [9c65f51]
  - @scalar/api-client@2.8.1
  - @scalar/types@0.3.2
  - @scalar/api-reference@1.38.1
  - @scalar/workspace-store@0.17.1

## 0.5.20

### Patch Changes

- 1e01464: Adds a new ApiReferenceConfigWithSource type and make the base ApiReferenceConfig type agnostic of any document sources.
- Updated dependencies [debdcf6]
- Updated dependencies [63ff417]
- Updated dependencies [5d99cad]
- Updated dependencies [a747da6]
- Updated dependencies [1e01464]
- Updated dependencies [90d54b6]
- Updated dependencies [b998d57]
  - @scalar/api-reference@1.38.0
  - @scalar/api-client@2.8.0
  - @scalar/workspace-store@0.17.0
  - @scalar/types@0.3.1

## 0.5.19

### Patch Changes

- Updated dependencies [008a0f3]
- Updated dependencies [f833196]
  - @scalar/api-reference@1.37.0
  - @scalar/api-client@2.7.0
  - @scalar/types@0.3.0
  - @scalar/workspace-store@0.16.2

## 0.5.18

### Patch Changes

- Updated dependencies [894343a]
- Updated dependencies [9b7f5e4]
- Updated dependencies [8ad6af0]
- Updated dependencies [395e822]
- Updated dependencies [2b98503]
- Updated dependencies [c6736fd]
- Updated dependencies [5e268a4]
- Updated dependencies [e8915c6]
- Updated dependencies [a46a700]
  - @scalar/api-reference@1.36.3
  - @scalar/api-client@2.6.2
  - @scalar/workspace-store@0.16.1

## 0.5.17

### Patch Changes

- Updated dependencies [0b3c6fa]
- Updated dependencies [eadd229]
  - @scalar/api-reference@1.36.2
  - @scalar/api-client@2.6.1

## 0.5.16

### Patch Changes

- Updated dependencies [b858566]
- Updated dependencies [77337d3]
- Updated dependencies [170b890]
- Updated dependencies [db5b649]
  - @scalar/workspace-store@0.16.0
  - @scalar/api-client@2.6.0
  - @scalar/api-reference@1.36.1

## 0.5.15

### Patch Changes

- Updated dependencies [2362df9]
- Updated dependencies [7be091c]
- Updated dependencies [f0f28a9]
- Updated dependencies [003bb98]
- Updated dependencies [dd98fdc]
- Updated dependencies [db966b4]
  - @scalar/api-reference@1.36.0
  - @scalar/workspace-store@0.15.8
  - @scalar/api-client@2.5.35

## 0.5.14

### Patch Changes

- Updated dependencies [6e92423]
- Updated dependencies [005fba9]
- Updated dependencies [724052c]
- Updated dependencies [a1f865c]
- Updated dependencies [6ee88cd]
- Updated dependencies [b5321f1]
- Updated dependencies [dcf50ef]
  - @scalar/api-reference@1.35.7
  - @scalar/types@0.2.16
  - @scalar/workspace-store@0.15.7
  - @scalar/api-client@2.5.34

## 0.5.13

### Patch Changes

- Updated dependencies [b6a59bd]
- Updated dependencies [8f2a2f2]
  - @scalar/api-reference@1.35.6
  - @scalar/api-client@2.5.33
  - @scalar/use-hooks@0.2.5
  - @scalar/workspace-store@0.15.6

## 0.5.12

### Patch Changes

- Updated dependencies [4e7e8a9]
  - @scalar/api-reference@1.35.5
  - @scalar/workspace-store@0.15.5
  - @scalar/api-client@2.5.32

## 0.5.11

### Patch Changes

- Updated dependencies [019a22a]
- Updated dependencies [f8fc81c]
  - @scalar/workspace-store@0.15.4
  - @scalar/api-client@2.5.31
  - @scalar/api-reference@1.35.4

## 0.5.10

### Patch Changes

- Updated dependencies [821717b]
- Updated dependencies [c173063]
- Updated dependencies [c173063]
- Updated dependencies [821717b]
- Updated dependencies [425a954]
  - @scalar/workspace-store@0.15.3
  - @scalar/api-reference@1.35.3
  - @scalar/api-client@2.5.30

## 0.5.9

### Patch Changes

- Updated dependencies [5eedb97]
  - @scalar/api-client@2.5.29
  - @scalar/api-reference@1.35.2
  - @scalar/workspace-store@0.15.2

## 0.5.8

### Patch Changes

- Updated dependencies [c470c60]
- Updated dependencies [abe3842]
- Updated dependencies [5a7d388]
  - @scalar/api-client@2.5.28
  - @scalar/types@0.2.15
  - @scalar/api-reference@1.35.1
  - @scalar/workspace-store@0.15.1

## 0.5.7

### Patch Changes

- 64f0264: fix(nuxt): more CommonJS issues
- Updated dependencies [ba27329]
- Updated dependencies [714b197]
- Updated dependencies [792c937]
- Updated dependencies [f918582]
- Updated dependencies [549eb02]
- Updated dependencies [3473e08]
- Updated dependencies [a6ae22a]
- Updated dependencies [94e4762]
- Updated dependencies [d5c1d0c]
- Updated dependencies [63283aa]
- Updated dependencies [8680da6]
- Updated dependencies [2077f01]
- Updated dependencies [ee605d8]
- Updated dependencies [0e747c7]
- Updated dependencies [697f1d0]
- Updated dependencies [99894bc]
- Updated dependencies [5ad329e]
  - @scalar/workspace-store@0.15.0
  - @scalar/api-reference@1.35.0
  - @scalar/api-client@2.5.27
  - @scalar/types@0.2.14

## 0.5.6

### Patch Changes

- Updated dependencies [443c507]
- Updated dependencies [50032be]
- Updated dependencies [88385b1]
  - @scalar/workspace-store@0.14.2
  - @scalar/api-reference@1.34.6
  - @scalar/types@0.2.13
  - @scalar/api-client@2.5.26

## 0.5.5

### Patch Changes

- Updated dependencies [86d29c1]
- Updated dependencies [b8776fc]
  - @scalar/api-reference@1.34.5
  - @scalar/workspace-store@0.14.1
  - @scalar/api-client@2.5.25

## 0.5.4

### Patch Changes

- Updated dependencies [bbef120]
- Updated dependencies [b93e1fe]
- Updated dependencies [24883ab]
- Updated dependencies [a1429ca]
- Updated dependencies [5208f06]
- Updated dependencies [172e397]
- Updated dependencies [4d509fb]
- Updated dependencies [e499aee]
- Updated dependencies [845e850]
- Updated dependencies [66b18fc]
- Updated dependencies [6eb7c4f]
- Updated dependencies [4e06829]
- Updated dependencies [5f022b5]
- Updated dependencies [0fcd446]
- Updated dependencies [2b89e6f]
- Updated dependencies [6a88108]
- Updated dependencies [c838a3f]
- Updated dependencies [75d84ed]
- Updated dependencies [9be6eec]
- Updated dependencies [c4bf497]
- Updated dependencies [929df42]
- Updated dependencies [d8adbed]
- Updated dependencies [0804cfc]
- Updated dependencies [0c80ef0]
  - @scalar/workspace-store@0.14.0
  - @scalar/api-reference@1.34.4
  - @scalar/api-client@2.5.24
  - @scalar/types@0.2.12
  - @scalar/use-hooks@0.2.4

## 0.5.3

### Patch Changes

- Updated dependencies [b235392]
- Updated dependencies [97f199a]
- Updated dependencies [0d502cb]
- Updated dependencies [3de82ac]
- Updated dependencies [58b9321]
- Updated dependencies [2c74892]
- Updated dependencies [68e4631]
- Updated dependencies [0afc40c]
- Updated dependencies [128af48]
- Updated dependencies [376739d]
  - @scalar/api-client@2.5.23
  - @scalar/api-reference@1.34.3
  - @scalar/workspace-store@0.13.0
  - @scalar/types@0.2.11
  - @scalar/use-hooks@0.2.4

## 0.5.2

### Patch Changes

- Updated dependencies [83625c6]
  - @scalar/api-reference@1.34.2

## 0.5.1

### Patch Changes

- Updated dependencies [4d05839]
  - @scalar/api-reference@1.34.1
  - @scalar/api-client@2.5.22

## 0.5.0

### Minor Changes

- 2888e18: feat(openapi-parser): partial bundle to a depth

### Patch Changes

- 7661d4c: fix: nuxt commonjs issues
- Updated dependencies [f838a47]
- Updated dependencies [94b5d0a]
- Updated dependencies [952bde2]
- Updated dependencies [0f4a784]
- Updated dependencies [5301a80]
- Updated dependencies [c02c1c8]
- Updated dependencies [ae8d1b9]
- Updated dependencies [b551707]
- Updated dependencies [8199955]
- Updated dependencies [dd00357]
- Updated dependencies [8113963]
- Updated dependencies [2888e18]
- Updated dependencies [fb0c254]
  - @scalar/api-reference@1.34.0
  - @scalar/workspace-store@0.12.0
  - @scalar/api-client@2.5.21

## 0.4.35

### Patch Changes

- 555b7d8: fix: nuxt typescript plus passing workspace store
- 94d6d0c: fix: remove old ssr state and update nuxt for workspace store
- Updated dependencies [14a737c]
- Updated dependencies [628d44c]
- Updated dependencies [ccf875a]
- Updated dependencies [fbef7e1]
- Updated dependencies [092626d]
- Updated dependencies [9c157f1]
- Updated dependencies [ce9b7ff]
- Updated dependencies [9924c47]
- Updated dependencies [f65f1fc]
- Updated dependencies [4ea9dab]
- Updated dependencies [8d24b91]
- Updated dependencies [7031d9c]
- Updated dependencies [1913f97]
- Updated dependencies [0f41af6]
- Updated dependencies [2e2f50a]
- Updated dependencies [956a2d1]
- Updated dependencies [7ee81f4]
- Updated dependencies [94d6d0c]
- Updated dependencies [d29c455]
- Updated dependencies [319fb56]
- Updated dependencies [8c731b9]
- Updated dependencies [24c9d4c]
- Updated dependencies [a0c92d9]
- Updated dependencies [8c731b9]
- Updated dependencies [c0d6793]
- Updated dependencies [77e700b]
- Updated dependencies [6953c9f]
- Updated dependencies [72924f6]
- Updated dependencies [6f12d2e]
- Updated dependencies [8795629]
- Updated dependencies [515162c]
- Updated dependencies [f3d0216]
- Updated dependencies [7555e44]
- Updated dependencies [af22451]
- Updated dependencies [a5534e6]
- Updated dependencies [6b6c72c]
  - @scalar/api-reference@1.33.0
  - @scalar/api-client@2.5.20
  - @scalar/types@0.2.11
  - @scalar/workspace-store@0.11.0

## 0.4.34

### Patch Changes

- Updated dependencies [3eb8171]
- Updated dependencies [60c7bef]
- Updated dependencies [716a83a]
- Updated dependencies [e895f86]
- Updated dependencies [9b4417b]
- Updated dependencies [fb62e1b]
- Updated dependencies [cac47ea]
- Updated dependencies [2ace00b]
- Updated dependencies [fb62e1b]
- Updated dependencies [cac47ea]
- Updated dependencies [2ace00b]
  - @scalar/api-reference@1.32.10
  - @scalar/api-client@2.5.19
  - @scalar/types@0.2.10

## 0.4.33

### Patch Changes

- Updated dependencies [8c6f6fe]
  - @scalar/api-reference@1.32.9

## 0.4.32

### Patch Changes

- Updated dependencies [a04cc15]
- Updated dependencies [591562f]
- Updated dependencies [b5bcce7]
- Updated dependencies [97721b5]
- Updated dependencies [9978a16]
- Updated dependencies [8a67f4f]
  - @scalar/api-reference@1.32.8
  - @scalar/api-client@2.5.18
  - @scalar/types@0.2.9

## 0.4.31

### Patch Changes

- Updated dependencies [a85480e]
- Updated dependencies [1a6c0a4]
- Updated dependencies [9be7ca9]
- Updated dependencies [c2ff19e]
- Updated dependencies [7325520]
- Updated dependencies [134c455]
  - @scalar/api-reference@1.32.7
  - @scalar/api-client@2.5.17

## 0.4.30

### Patch Changes

- Updated dependencies [c10e191]
- Updated dependencies [6a7509a]
- Updated dependencies [244edda]
- Updated dependencies [80acf84]
- Updated dependencies [244edda]
- Updated dependencies [9e81b17]
  - @scalar/api-client@2.5.16
  - @scalar/types@0.2.8
  - @scalar/api-reference@1.32.6

## 0.4.29

### Patch Changes

- Updated dependencies [5de7e25]
  - @scalar/api-reference@1.32.5

## 0.4.28

### Patch Changes

- Updated dependencies [b420f18]
- Updated dependencies [a696604]
- Updated dependencies [e8f1856]
- Updated dependencies [cacadd5]
- Updated dependencies [b2862d9]
- Updated dependencies [ad2e3e6]
- Updated dependencies [cacadd5]
- Updated dependencies [495588a]
- Updated dependencies [67d8b9a]
- Updated dependencies [93b1140]
- Updated dependencies [4295067]
- Updated dependencies [8457fde]
- Updated dependencies [2dc9f8d]
- Updated dependencies [cacadd5]
- Updated dependencies [b2862d9]
- Updated dependencies [74fdc0e]
- Updated dependencies [0474f02]
- Updated dependencies [7ea11c1]
- Updated dependencies [bd3b6d4]
- Updated dependencies [3fdc2f2]
- Updated dependencies [972602f]
  - @scalar/api-reference@1.32.4
  - @scalar/api-client@2.5.15
  - @scalar/types@0.2.7

## 0.4.27

### Patch Changes

- Updated dependencies [08e1e84]
  - @scalar/api-reference@1.32.3

## 0.4.26

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [4e0caa1]
- Updated dependencies [4d29320]
- Updated dependencies [2d7f995]
  - @scalar/api-reference@1.32.2
  - @scalar/api-client@2.5.14
  - @scalar/use-hooks@0.2.4
  - @scalar/types@0.2.6

## 0.4.25

### Patch Changes

- Updated dependencies [98ff011]
  - @scalar/api-reference@1.32.1

## 0.4.24

### Patch Changes

- 81b505d: fix(nuxt): set config content after grabbing spec
- Updated dependencies [533469b]
- Updated dependencies [a70bcce]
- Updated dependencies [6ac48c8]
- Updated dependencies [8d8e427]
- Updated dependencies [b7ff99a]
- Updated dependencies [fed71e0]
- Updated dependencies [a983428]
- Updated dependencies [3393c83]
- Updated dependencies [4f47b3c]
  - @scalar/api-reference@1.32.0
  - @scalar/api-client@2.5.13
  - @scalar/types@0.2.5

## 0.4.23

### Patch Changes

- Updated dependencies [c907685]
- Updated dependencies [4bbbb32]
- Updated dependencies [cd7e1b1]
- Updated dependencies [3abe906]
- Updated dependencies [42bc960]
- Updated dependencies [1468280]
  - @scalar/api-reference@1.31.18
  - @scalar/use-hooks@0.2.3
  - @scalar/types@0.2.4
  - @scalar/api-client@2.5.12

## 0.4.22

### Patch Changes

- Updated dependencies [ca18c0b]
  - @scalar/api-reference@1.31.17
  - @scalar/api-client@2.5.11

## 0.4.21

### Patch Changes

- Updated dependencies [699df60]
  - @scalar/api-reference@1.31.16
  - @scalar/api-client@2.5.10

## 0.4.20

### Patch Changes

- 161733e: docs: new README
- Updated dependencies [5f08a45]
- Updated dependencies [287eae4]
- Updated dependencies [161733e]
  - @scalar/api-reference@1.31.15
  - @scalar/api-client@2.5.9

## 0.4.19

### Patch Changes

- Updated dependencies [0a94952]
- Updated dependencies [0e67143]
  - @scalar/api-reference@1.31.14

## 0.4.18

### Patch Changes

- Updated dependencies [482aaf5]
- Updated dependencies [a567796]
  - @scalar/api-reference@1.31.13
  - @scalar/api-client@2.5.8

## 0.4.17

### Patch Changes

- Updated dependencies [796f87f]
  - @scalar/api-reference@1.31.12

## 0.4.16

### Patch Changes

- Updated dependencies [1f005c5]
- Updated dependencies [c2b00e8]
- Updated dependencies [55aadd3]
  - @scalar/api-reference@1.31.11

## 0.4.15

### Patch Changes

- Updated dependencies [a5d010c]
- Updated dependencies [b12cd8e]
- Updated dependencies [38f0989]
- Updated dependencies [85feb90]
  - @scalar/api-client@2.5.7
  - @scalar/api-reference@1.31.10

## 0.4.14

### Patch Changes

- 4156f1d: Expand workspace store integration
- Updated dependencies [282129b]
- Updated dependencies [a5b399d]
- Updated dependencies [221e35f]
- Updated dependencies [8a68bc5]
- Updated dependencies [e611e5f]
- Updated dependencies [4156f1d]
- Updated dependencies [7d97d16]
- Updated dependencies [a05d7fe]
- Updated dependencies [b1ea8f0]
- Updated dependencies [e611e5f]
- Updated dependencies [e611e5f]
- Updated dependencies [a05d7fe]
- Updated dependencies [a37df33]
- Updated dependencies [711b435]
- Updated dependencies [c45fdf2]
  - @scalar/api-client@2.5.6
  - @scalar/api-reference@1.31.9
  - @scalar/types@0.2.3
  - @scalar/use-hooks@0.2.2

## 0.4.13

### Patch Changes

- @scalar/api-client@2.5.5
- @scalar/api-reference@1.31.8

## 0.4.12

### Patch Changes

- Updated dependencies [24cfdfe]
  - @scalar/api-reference@1.31.7

## 0.4.11

### Patch Changes

- Updated dependencies [c584dcd]
  - @scalar/api-reference@1.31.6

## 0.4.10

### Patch Changes

- Updated dependencies [ec97505]
  - @scalar/api-reference@1.31.5
  - @scalar/api-client@2.5.4

## 0.4.9

### Patch Changes

- Updated dependencies [00fc827]
- Updated dependencies [14d1d55]
- Updated dependencies [79975dd]
- Updated dependencies [8165b3b]
- Updated dependencies [8dcab87]
- Updated dependencies [358eb63]
- Updated dependencies [335a25c]
  - @scalar/api-reference@1.31.4
  - @scalar/api-client@2.5.3
  - @scalar/types@0.2.2
  - @scalar/use-hooks@0.2.2

## 0.4.8

### Patch Changes

- Updated dependencies [c06aa6a]
- Updated dependencies [3ad9393]
- Updated dependencies [dc6cd4c]
- Updated dependencies [511bbc0]
- Updated dependencies [b461b62]
- Updated dependencies [a47fa60]
- Updated dependencies [bf2cb82]
- Updated dependencies [7ca47ab]
- Updated dependencies [494f7f0]
  - @scalar/api-client@2.5.2
  - @scalar/api-reference@1.31.3

## 0.4.7

### Patch Changes

- @scalar/api-client@2.5.1
- @scalar/api-reference@1.31.2

## 0.4.6

### Patch Changes

- Updated dependencies [e6c165c]
- Updated dependencies [aeb94f0]
- Updated dependencies [237cb44]
  - @scalar/api-reference@1.31.1

## 0.4.5

### Patch Changes

- Updated dependencies [a9a4f9f]
- Updated dependencies [8529040]
- Updated dependencies [f5413ba]
- Updated dependencies [fea1d52]
- Updated dependencies [785939b]
- Updated dependencies [1e87feb]
- Updated dependencies [0113b84]
- Updated dependencies [cad6277]
- Updated dependencies [3a24cf9]
- Updated dependencies [0dfb39a]
- Updated dependencies [fea1d52]
- Updated dependencies [ffa93fa]
- Updated dependencies [785939b]
- Updated dependencies [f1f9504]
- Updated dependencies [42e73ee]
  - @scalar/api-reference@1.31.0
  - @scalar/api-client@2.5.0
  - @scalar/use-hooks@0.2.2
  - @scalar/types@0.2.1

## 0.4.4

### Patch Changes

- Updated dependencies [151ef09]
- Updated dependencies [5208e7a]
- Updated dependencies [edb5490]
- Updated dependencies [442c0a3]
- Updated dependencies [edb5490]
  - @scalar/api-client@2.4.4
  - @scalar/api-reference@1.30.0

## 0.4.3

### Patch Changes

- Updated dependencies [fbcce50]
- Updated dependencies [0afb11d]
- Updated dependencies [9fd408c]
- Updated dependencies [0afb11d]
- Updated dependencies [fbcce50]
- Updated dependencies [c944864]
- Updated dependencies [9ffba73]
  - @scalar/api-reference@1.29.3
  - @scalar/api-client@2.4.3

## 0.4.2

### Patch Changes

- Updated dependencies [2efdf8e]
  - @scalar/api-reference@1.29.2
  - @scalar/api-client@2.4.2

## 0.4.1

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/types@0.2.1
  - @scalar/api-client@2.4.1
  - @scalar/api-reference@1.29.1
  - @scalar/use-hooks@0.2.1

## 0.4.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- 3113a01: feat(nuxt): ssr-friendly color mode preference implementation
- Updated dependencies [26476ed]
- Updated dependencies [fce282f]
- Updated dependencies [ca403fe]
- Updated dependencies [3af1364]
- Updated dependencies [30bab1d]
- Updated dependencies [5613e40]
- Updated dependencies [b899177]
- Updated dependencies [cf922d4]
- Updated dependencies [483ca93]
- Updated dependencies [0efcab4]
- Updated dependencies [fe696ab]
- Updated dependencies [20cf550]
  - @scalar/api-client@2.4.0
  - @scalar/api-reference@1.29.0
  - @scalar/use-hooks@0.2.0
  - @scalar/types@0.2.0

## 0.3.34

### Patch Changes

- 4e4d329: don't inherit the default layout
- 57ee3af: perf: replace $fetch with useFetch in component setup
- Updated dependencies [73ecfb0]
- Updated dependencies [6b4a3c3]
- Updated dependencies [be8a6ec]
- Updated dependencies [2056005]
- Updated dependencies [9946289]
- Updated dependencies [40bad87]
- Updated dependencies [3a88c94]
- Updated dependencies [96be9bd]
- Updated dependencies [ab0d3a3]
- Updated dependencies [cd0722d]
- Updated dependencies [5129cdc]
- Updated dependencies [be8a6ec]
  - @scalar/api-reference@1.28.34
  - @scalar/api-client@2.3.34
  - @scalar/types@0.1.16

## 0.3.33

### Patch Changes

- Updated dependencies [f711ab5]
- Updated dependencies [ec30edd]
- Updated dependencies [90b773e]
- Updated dependencies [e7f61ce]
- Updated dependencies [52dd8a1]
- Updated dependencies [0222ad4]
- Updated dependencies [cb9428c]
- Updated dependencies [ffe6338]
- Updated dependencies [2dadcfb]
- Updated dependencies [67aa0f4]
- Updated dependencies [ac16fca]
- Updated dependencies [1966c5a]
- Updated dependencies [ac16fca]
  - @scalar/api-reference@1.28.33
  - @scalar/api-client@2.3.33
  - @scalar/types@0.1.15

## 0.3.32

### Patch Changes

- Updated dependencies [e42dfc0]
- Updated dependencies [4483ac4]
- Updated dependencies [902f58b]
- Updated dependencies [4483ac4]
- Updated dependencies [cd6cf24]
  - @scalar/api-client@2.3.32
  - @scalar/api-reference@1.28.32

## 0.3.31

### Patch Changes

- Updated dependencies [8c7bad8]
  - @scalar/api-reference@1.28.31
  - @scalar/api-client@2.3.31
  - @scalar/types@0.1.14

## 0.3.30

### Patch Changes

- Updated dependencies [e8457cb]
  - @scalar/types@0.1.13
  - @scalar/api-client@2.3.30
  - @scalar/api-reference@1.28.30

## 0.3.29

### Patch Changes

- Updated dependencies [d2f27f4]
- Updated dependencies [a4e5a2e]
- Updated dependencies [f039486]
- Updated dependencies [d2f27f4]
- Updated dependencies [701093e]
  - @scalar/api-reference@1.28.29
  - @scalar/api-client@2.3.29

## 0.3.28

### Patch Changes

- Updated dependencies [5d24800]
- Updated dependencies [9eb9623]
- Updated dependencies [539483e]
- Updated dependencies [33d2b37]
  - @scalar/api-client@2.3.28
  - @scalar/api-reference@1.28.28

## 0.3.27

### Patch Changes

- Updated dependencies [1e9f510]
- Updated dependencies [1e9f510]
- Updated dependencies [335da88]
- Updated dependencies [b240f4a]
- Updated dependencies [62c4ce3]
- Updated dependencies [b079da8]
- Updated dependencies [3cf1457]
- Updated dependencies [b079da8]
- Updated dependencies [1e9f510]
- Updated dependencies [950772d]
- Updated dependencies [f2b8732]
- Updated dependencies [b3f599f]
  - @scalar/api-client@2.3.27
  - @scalar/api-reference@1.28.27
  - @scalar/types@0.1.12

## 0.3.26

### Patch Changes

- Updated dependencies [eb4854d]
  - @scalar/types@0.1.11
  - @scalar/api-client@2.3.26
  - @scalar/api-reference@1.28.26

## 0.3.25

### Patch Changes

- Updated dependencies [0ff02e3]
- Updated dependencies [fa8ed84]
- Updated dependencies [119f04c]
- Updated dependencies [98fa8a0]
- Updated dependencies [2109da5]
- Updated dependencies [ad9e626]
- Updated dependencies [0ff02e3]
  - @scalar/api-client@2.3.25
  - @scalar/api-reference@1.28.25
  - @scalar/types@0.1.10

## 0.3.24

### Patch Changes

- Updated dependencies [17e7d02]
- Updated dependencies [17131a7]
- Updated dependencies [3cb857d]
- Updated dependencies [17e7d02]
- Updated dependencies [3cb857d]
  - @scalar/types@0.1.9
  - @scalar/api-reference@1.28.24
  - @scalar/api-client@2.3.24

## 0.3.23

### Patch Changes

- Updated dependencies [363276e]
- Updated dependencies [85163e7]
- Updated dependencies [28f9909]
- Updated dependencies [301cf13]
- Updated dependencies [85163e7]
- Updated dependencies [abad2e9]
  - @scalar/api-reference@1.28.23
  - @scalar/api-client@2.3.23

## 0.3.22

### Patch Changes

- Updated dependencies [e489824]
- Updated dependencies [42ca70e]
  - @scalar/api-client@2.3.22
  - @scalar/api-reference@1.28.22

## 0.3.21

### Patch Changes

- Updated dependencies [c5047ee]
  - @scalar/api-reference@1.28.21
  - @scalar/api-client@2.3.21

## 0.3.20

### Patch Changes

- Updated dependencies [03198df]
- Updated dependencies [d678f21]
- Updated dependencies [e3ed7a2]
- Updated dependencies [71d06d8]
- Updated dependencies [e30339c]
- Updated dependencies [a5e286a]
- Updated dependencies [feaa314]
- Updated dependencies [03198df]
- Updated dependencies [ba8e37e]
- Updated dependencies [0cb87a7]
- Updated dependencies [f4e1402]
- Updated dependencies [d246d70]
- Updated dependencies [e30339c]
- Updated dependencies [4abe4f8]
  - @scalar/api-reference@1.28.20
  - @scalar/api-client@2.3.20
  - @scalar/types@0.1.8

## 0.3.19

### Patch Changes

- Updated dependencies [44413b1]
  - @scalar/api-client@2.3.19
  - @scalar/api-reference@1.28.19

## 0.3.18

### Patch Changes

- Updated dependencies [3745d77]
- Updated dependencies [5b19c90]
- Updated dependencies [9def02e]
- Updated dependencies [3745d77]
  - @scalar/api-reference@1.28.18
  - @scalar/api-client@2.3.18
  - @scalar/types@0.1.7

## 0.3.17

### Patch Changes

- @scalar/api-client@2.3.17
- @scalar/api-reference@1.28.17

## 0.3.16

### Patch Changes

- Updated dependencies [27f1c16]
- Updated dependencies [27f1c16]
- Updated dependencies [d970ff5]
- Updated dependencies [2707c69]
  - @scalar/api-client@2.3.16
  - @scalar/api-reference@1.28.16

## 0.3.15

### Patch Changes

- e3e2cd8: chore: use ApiReferenceConfiguration instead of ReferenceConfiguration
- Updated dependencies [07a5d79]
- Updated dependencies [ce91adc]
- Updated dependencies [61e094b]
- Updated dependencies [e7fb3eb]
- Updated dependencies [de78601]
- Updated dependencies [91cc99c]
  - @scalar/api-reference@1.28.15
  - @scalar/api-client@2.3.15

## 0.3.14

### Patch Changes

- Updated dependencies [abff210]
- Updated dependencies [799845f]
- Updated dependencies [66a5ad5]
- Updated dependencies [73f5553]
  - @scalar/api-client@2.3.14
  - @scalar/api-reference@1.28.14

## 0.3.13

### Patch Changes

- Updated dependencies [bf961b1]
- Updated dependencies [c8169e9]
- Updated dependencies [af650e3]
- Updated dependencies [a176b7e]
- Updated dependencies [a176b7e]
  - @scalar/api-reference@1.28.13
  - @scalar/api-client@2.3.13

## 0.3.12

### Patch Changes

- Updated dependencies [8c1d3fa]
- Updated dependencies [73be3c0]
- Updated dependencies [75667fe]
- Updated dependencies [a571d36]
- Updated dependencies [a571d36]
- Updated dependencies [a571d36]
- Updated dependencies [a097ea1]
- Updated dependencies [97c1293]
- Updated dependencies [97c1293]
- Updated dependencies [5844bd0]
- Updated dependencies [3783345]
  - @scalar/api-reference@1.28.12
  - @scalar/api-client@2.3.12
  - @scalar/types@0.1.6

## 0.3.11

### Patch Changes

- Updated dependencies [b812e9f]
- Updated dependencies [6bb9f38]
- Updated dependencies [d581ac0]
- Updated dependencies [adc6ee4]
- Updated dependencies [e09dab3]
- Updated dependencies [b0a5481]
- Updated dependencies [04e27a1]
  - @scalar/api-reference@1.28.11
  - @scalar/api-client@2.3.11
  - @scalar/types@0.1.5

## 0.3.10

### Patch Changes

- Updated dependencies [0de80ae]
- Updated dependencies [e0517be]
- Updated dependencies [560be28]
  - @scalar/api-client@2.3.10
  - @scalar/api-reference@1.28.10

## 0.3.9

### Patch Changes

- Updated dependencies [8efedf3]
- Updated dependencies [8efedf3]
- Updated dependencies [ab6b166]
- Updated dependencies [82a4ba8]
- Updated dependencies [7e5d385]
- Updated dependencies [57feba6]
  - @scalar/api-reference@1.28.9
  - @scalar/types@0.1.4
  - @scalar/api-client@2.3.9

## 0.3.8

### Patch Changes

- Updated dependencies [f57e9c9]
- Updated dependencies [543a16c]
- Updated dependencies [002a50e]
- Updated dependencies [57e96a0]
- Updated dependencies [c0f6384]
  - @scalar/api-reference@1.28.8
  - @scalar/types@0.1.3
  - @scalar/api-client@2.3.8

## 0.3.7

### Patch Changes

- Updated dependencies [46b40ca]
- Updated dependencies [d9ab0f0]
  - @scalar/api-client@2.3.7
  - @scalar/api-reference@1.28.7

## 0.3.6

### Patch Changes

- Updated dependencies [7a8965c]
- Updated dependencies [0f13162]
- Updated dependencies [8ca4584]
- Updated dependencies [49dffff]
- Updated dependencies [49dffff]
  - @scalar/api-reference@1.28.6
  - @scalar/types@0.1.2
  - @scalar/api-client@2.3.6

## 0.3.5

### Patch Changes

- Updated dependencies [0fb83f2]
  - @scalar/api-client@2.3.5
  - @scalar/api-reference@1.28.5

## 0.3.4

### Patch Changes

- Updated dependencies [ebc29d5]
- Updated dependencies [ed2b1fb]
- Updated dependencies [ebc29d5]
- Updated dependencies [58acdc6]
- Updated dependencies [3af0c08]
  - @scalar/api-reference@1.28.4
  - @scalar/api-client@2.3.4

## 0.3.3

### Patch Changes

- Updated dependencies [cd75eeb]
- Updated dependencies [39c0f47]
- Updated dependencies [4093692]
- Updated dependencies [b4a8f65]
  - @scalar/api-reference@1.28.3
  - @scalar/api-client@2.3.3
  - @scalar/types@0.1.1

## 0.3.2

### Patch Changes

- Updated dependencies [1437882]
- Updated dependencies [22c7445]
- Updated dependencies [060ada9]
- Updated dependencies [3a956c0]
- Updated dependencies [cf58fba]
- Updated dependencies [da6bbc5]
  - @scalar/api-client@2.3.2
  - @scalar/api-reference@1.28.2

## 0.3.1

### Patch Changes

- Updated dependencies [7bc87ef]
  - @scalar/api-client@2.3.1
  - @scalar/api-reference@1.28.1

## 0.3.0

### Minor Changes

- 5f9a8a2: feat!: remove the spec prefix, make content and url top-level attributes

### Patch Changes

- Updated dependencies [5be9418]
- Updated dependencies [5f9a8a2]
  - @scalar/api-client@2.3.0
  - @scalar/api-reference@1.28.0
  - @scalar/types@0.1.0

## 0.2.212

### Patch Changes

- Updated dependencies [00a429f]
- Updated dependencies [eb70f8b]
- Updated dependencies [fc6a45e]
- Updated dependencies [8b343f6]
- Updated dependencies [e373a21]
- Updated dependencies [a0da28e]
  - @scalar/api-client@2.2.63
  - @scalar/api-reference@1.27.0
  - @scalar/types@0.0.41

## 0.2.211

### Patch Changes

- @scalar/api-client@2.2.62
- @scalar/api-reference@1.26.2

## 0.2.210

### Patch Changes

- Updated dependencies [4d03e0f]
- Updated dependencies [2bbbf01]
  - @scalar/api-reference@1.26.1
  - @scalar/api-client@2.2.61
  - @scalar/types@0.0.40

## 0.2.209

### Patch Changes

- Updated dependencies [df4dee8]
- Updated dependencies [0601989]
- Updated dependencies [23bac9d]
  - @scalar/api-client@2.2.60
  - @scalar/api-reference@1.26.0

## 0.2.208

### Patch Changes

- Updated dependencies [bab7990]
- Updated dependencies [2c621d4]
- Updated dependencies [168e609]
- Updated dependencies [46ea036]
- Updated dependencies [a31973c]
- Updated dependencies [bab7990]
  - @scalar/types@0.0.39
  - @scalar/api-reference@1.25.130
  - @scalar/api-client@2.2.59

## 0.2.207

### Patch Changes

- Updated dependencies [4682a6f]
- Updated dependencies [7f1a40e]
  - @scalar/api-client@2.2.58
  - @scalar/types@0.0.38
  - @scalar/api-reference@1.25.129

## 0.2.206

### Patch Changes

- Updated dependencies [89d8b75]
- Updated dependencies [8c0e147]
- Updated dependencies [8a04b8d]
- Updated dependencies [479a2ef]
- Updated dependencies [b93b22f]
- Updated dependencies [73513d3]
- Updated dependencies [89d8b75]
- Updated dependencies [51b7c5c]
- Updated dependencies [8a04b8d]
  - @scalar/api-reference@1.25.128
  - @scalar/api-client@2.2.57
  - @scalar/types@0.0.37

## 0.2.205

### Patch Changes

- Updated dependencies [a5dc41f]
  - @scalar/api-client@2.2.56
  - @scalar/api-reference@1.25.127

## 0.2.204

### Patch Changes

- Updated dependencies [d078633]
- Updated dependencies [0d4520f]
- Updated dependencies [98323b8]
- Updated dependencies [eb3bb7f]
- Updated dependencies [ea19156]
  - @scalar/api-client@2.2.55
  - @scalar/api-reference@1.25.126

## 0.2.203

### Patch Changes

- Updated dependencies [fdd50b2]
  - @scalar/api-client@2.2.54
  - @scalar/api-reference@1.25.125

## 0.2.202

### Patch Changes

- Updated dependencies [4db5161]
  - @scalar/api-reference@1.25.124
  - @scalar/types@0.0.36
  - @scalar/api-client@2.2.53

## 0.2.201

### Patch Changes

- Updated dependencies [7833331]
- Updated dependencies [f61e986]
- Updated dependencies [8173889]
- Updated dependencies [50388ea]
- Updated dependencies [8d9a2c0]
- Updated dependencies [8d9a2c0]
- Updated dependencies [43031e7]
- Updated dependencies [2be8986]
- Updated dependencies [946a5df]
- Updated dependencies [7017639]
- Updated dependencies [b22f554]
- Updated dependencies [143d2a9]
- Updated dependencies [e52ecd2]
- Updated dependencies [c10bbf5]
- Updated dependencies [eed78eb]
- Updated dependencies [0ba190a]
- Updated dependencies [4f7b767]
- Updated dependencies [78f0cdf]
- Updated dependencies [bd70ab6]
- Updated dependencies [577602f]
- Updated dependencies [875ee2c]
- Updated dependencies [4a0e6b7]
- Updated dependencies [cf14cbb]
- Updated dependencies [e55bfd2]
- Updated dependencies [5a46f1c]
- Updated dependencies [a89510b]
- Updated dependencies [48f24c9]
  - @scalar/api-client@2.2.52
  - @scalar/api-reference@1.25.123
  - @scalar/types@0.0.35

## 0.2.200

### Patch Changes

- Updated dependencies [58a8efd]
  - @scalar/api-client@2.2.51
  - @scalar/api-reference@1.25.122

## 0.2.199

### Patch Changes

- Updated dependencies [e350f23]
- Updated dependencies [e47a698]
- Updated dependencies [debcb82]
- Updated dependencies [debcb82]
- Updated dependencies [738d21c]
- Updated dependencies [459ad57]
  - @scalar/api-reference@1.25.121
  - @scalar/api-client@2.2.50
  - @scalar/types@0.0.34

## 0.2.198

### Patch Changes

- Updated dependencies [c62884d]
- Updated dependencies [25209ee]
- Updated dependencies [d2b7ca8]
  - @scalar/api-client@2.2.49
  - @scalar/api-reference@1.25.120

## 0.2.197

### Patch Changes

- 54fdfcb: chore: remove spec wording
- fa6afe8: chore: code formatting
- Updated dependencies [453ed40]
- Updated dependencies [54fdfcb]
- Updated dependencies [fa6afe8]
- Updated dependencies [8671902]
- Updated dependencies [7ce8d4c]
- Updated dependencies [4dedb68]
  - @scalar/api-client@2.2.48
  - @scalar/types@0.0.33
  - @scalar/api-reference@1.25.119

## 0.2.196

### Patch Changes

- Updated dependencies [d028579]
- Updated dependencies [600ce16]
- Updated dependencies [c5e9597]
- Updated dependencies [bdddb12]
- Updated dependencies [f500435]
- Updated dependencies [b5727ef]
- Updated dependencies [c5e9597]
- Updated dependencies [f9a75af]
- Updated dependencies [a515167]
- Updated dependencies [82c8f39]
- Updated dependencies [b2a19ba]
- Updated dependencies [fa59538]
- Updated dependencies [6e077ba]
- Updated dependencies [34e6f52]
- Updated dependencies [305d084]
- Updated dependencies [bdddb12]
- Updated dependencies [d2165a8]
- Updated dependencies [4de3124]
- Updated dependencies [f2b082a]
  - @scalar/api-client@2.2.47
  - @scalar/api-reference@1.25.118
  - @scalar/types@0.0.32

## 0.2.195

### Patch Changes

- Updated dependencies [abc40ce]
- Updated dependencies [0b18abe]
- Updated dependencies [e4f11d8]
- Updated dependencies [2969dd0]
  - @scalar/api-client@2.2.46
  - @scalar/api-reference@1.25.117

## 0.2.194

### Patch Changes

- Updated dependencies [0f5df68]
- Updated dependencies [a30e7cc]
- Updated dependencies [ebde2b6]
- Updated dependencies [227e8e3]
- Updated dependencies [0babd51]
- Updated dependencies [28f23d9]
- Updated dependencies [4df540f]
  - @scalar/api-client@2.2.45
  - @scalar/types@0.0.31
  - @scalar/api-reference@1.25.116

## 0.2.193

### Patch Changes

- @scalar/api-client@2.2.44
- @scalar/api-reference@1.25.115

## 0.2.192

### Patch Changes

- Updated dependencies [a34f834]
- Updated dependencies [2497761]
- Updated dependencies [9c43ed7]
- Updated dependencies [d1325d0]
- Updated dependencies [db3cf68]
- Updated dependencies [ebdf762]
- Updated dependencies [f9bf5f1]
  - @scalar/api-client@2.2.43
  - @scalar/api-reference@1.25.114
  - @scalar/types@0.0.30

## 0.2.191

### Patch Changes

- Updated dependencies [aa6ff86]
  - @scalar/api-client@2.2.42
  - @scalar/api-reference@1.25.113

## 0.2.190

### Patch Changes

- Updated dependencies [be34e7d]
- Updated dependencies [be34e7d]
- Updated dependencies [4e6f0eb]
- Updated dependencies [42d08d7]
- Updated dependencies [2edbab2]
  - @scalar/types@0.0.29
  - @scalar/api-reference@1.25.112
  - @scalar/api-client@2.2.41

## 0.2.189

### Patch Changes

- Updated dependencies [6636051]
  - @scalar/api-client@2.2.40
  - @scalar/api-reference@1.25.111

## 0.2.188

### Patch Changes

- Updated dependencies [8d4ab54]
  - @scalar/api-client@2.2.39
  - @scalar/api-reference@1.25.110

## 0.2.187

### Patch Changes

- Updated dependencies [7a18a2d]
- Updated dependencies [12e7232]
- Updated dependencies [b0d5511]
- Updated dependencies [974234f]
- Updated dependencies [09dee7e]
- Updated dependencies [6400bfc]
- Updated dependencies [702c386]
- Updated dependencies [901970f]
- Updated dependencies [6400bfc]
- Updated dependencies [a4ec7fa]
- Updated dependencies [5ab0663]
- Updated dependencies [917214a]
- Updated dependencies [f1f39b0]
- Updated dependencies [42b58bf]
- Updated dependencies [2ed681b]
  - @scalar/api-client@2.2.38
  - @scalar/api-reference@1.25.109
  - @scalar/types@0.0.28

## 0.2.186

### Patch Changes

- Updated dependencies [9276103]
- Updated dependencies [de6cd98]
  - @scalar/api-client@2.2.37
  - @scalar/api-reference@1.25.108

## 0.2.185

### Patch Changes

- Updated dependencies [ca381b6]
- Updated dependencies [c803e2d]
- Updated dependencies [a871c83]
- Updated dependencies [ca381b6]
  - @scalar/api-client@2.2.36
  - @scalar/api-reference@1.25.107

## 0.2.184

### Patch Changes

- Updated dependencies [5501ee3]
- Updated dependencies [6062a69]
- Updated dependencies [f9668c5]
- Updated dependencies [1bee104]
- Updated dependencies [b552db5]
- Updated dependencies [f9668c5]
- Updated dependencies [b968e0f]
- Updated dependencies [b968e0f]
- Updated dependencies [406eb48]
- Updated dependencies [f1f8de9]
  - @scalar/api-reference@1.25.106
  - @scalar/api-client@2.2.35
  - @scalar/types@0.0.27

## 0.2.183

### Patch Changes

- Updated dependencies [ac86150]
  - @scalar/api-client@2.2.34
  - @scalar/api-reference@1.25.105

## 0.2.182

### Patch Changes

- Updated dependencies [2ad0407]
- Updated dependencies [ace02fe]
- Updated dependencies [60cd6f1]
- Updated dependencies [39df543]
- Updated dependencies [60cd6f1]
- Updated dependencies [e866487]
- Updated dependencies [6d03777]
- Updated dependencies [6d03777]
- Updated dependencies [d2b1525]
- Updated dependencies [08ac264]
- Updated dependencies [aff72f7]
- Updated dependencies [cb09e76]
- Updated dependencies [2ad0407]
  - @scalar/api-client@2.2.33
  - @scalar/api-reference@1.25.104
  - @scalar/types@0.0.26

## 0.2.181

### Patch Changes

- Updated dependencies [d3199be]
- Updated dependencies [f9f5bdb]
  - @scalar/api-client@2.2.32
  - @scalar/api-reference@1.25.103

## 0.2.180

### Patch Changes

- 36ab5b8: fix OpenAPI integration
- Updated dependencies [731b037]
- Updated dependencies [5b26c75]
- Updated dependencies [eb50f99]
- Updated dependencies [b92b160]
- Updated dependencies [9e2e8be]
- Updated dependencies [e77e959]
- Updated dependencies [30ae0df]
- Updated dependencies [273e927]
- Updated dependencies [ff3bdca]
- Updated dependencies [0642732]
- Updated dependencies [197b7e1]
- Updated dependencies [ee22e40]
- Updated dependencies [58d5f6c]
  - @scalar/api-client@2.2.31
  - @scalar/api-reference@1.25.102
  - @scalar/types@0.0.25

## 0.2.179

### Patch Changes

- Updated dependencies [1785304]
  - @scalar/api-client@2.2.30
  - @scalar/api-reference@1.25.101

## 0.2.178

### Patch Changes

- Updated dependencies [4a2b0a4]
- Updated dependencies [b291406]
- Updated dependencies [b291406]
- Updated dependencies [46dce72]
- Updated dependencies [58a2049]
- Updated dependencies [c37fb70]
  - @scalar/api-client@2.2.29
  - @scalar/api-reference@1.25.100

## 0.2.177

### Patch Changes

- Updated dependencies [4f6ebab]
  - @scalar/api-client@2.2.28
  - @scalar/api-reference@1.25.99

## 0.2.176

### Patch Changes

- Updated dependencies [3156ecd]
  - @scalar/api-client@2.2.27
  - @scalar/api-reference@1.25.98

## 0.2.175

### Patch Changes

- @scalar/api-client@2.2.26
- @scalar/api-reference@1.25.97

## 0.2.174

### Patch Changes

- Updated dependencies [00feb3e]
  - @scalar/api-client@2.2.25
  - @scalar/api-reference@1.25.96

## 0.2.173

### Patch Changes

- Updated dependencies [6890d7e]
- Updated dependencies [ca2d98b]
- Updated dependencies [6890d7e]
- Updated dependencies [6890d7e]
- Updated dependencies [bc8f883]
  - @scalar/api-client@2.2.24
  - @scalar/api-reference@1.25.95

## 0.2.172

### Patch Changes

- Updated dependencies [02b4201]
- Updated dependencies [9cf76af]
  - @scalar/api-reference@1.25.94
  - @scalar/api-client@2.2.23

## 0.2.171

### Patch Changes

- Updated dependencies [4619a8c]
  - @scalar/api-client@2.2.22
  - @scalar/api-reference@1.25.93

## 0.2.170

### Patch Changes

- Updated dependencies [9b3a053]
- Updated dependencies [d4b17f5]
- Updated dependencies [fd80d43]
- Updated dependencies [47d1d82]
  - @scalar/api-client@2.2.21
  - @scalar/api-reference@1.25.92

## 0.2.169

### Patch Changes

- @scalar/api-client@2.2.20
- @scalar/api-reference@1.25.91

## 0.2.168

### Patch Changes

- Updated dependencies [53d99b7]
  - @scalar/api-client@2.2.19
  - @scalar/api-reference@1.25.90

## 0.2.167

### Patch Changes

- Updated dependencies [3c7d7dd]
- Updated dependencies [33c8393]
- Updated dependencies [66905d2]
  - @scalar/api-reference@1.25.89
  - @scalar/api-client@2.2.18

## 0.2.166

### Patch Changes

- Updated dependencies [6407b2b]
- Updated dependencies [c65f3fc]
- Updated dependencies [c65f3fc]
- Updated dependencies [c65f3fc]
  - @scalar/api-reference@1.25.88
  - @scalar/api-client@2.2.17

## 0.2.165

### Patch Changes

- Updated dependencies [875a04a]
  - @scalar/api-client@2.2.16
  - @scalar/api-reference@1.25.87

## 0.2.164

### Patch Changes

- Updated dependencies [c263aaf]
- Updated dependencies [c263aaf]
  - @scalar/types@0.0.25
  - @scalar/api-reference@1.25.86
  - @scalar/api-client@2.2.15

## 0.2.163

### Patch Changes

- Updated dependencies [984e394]
- Updated dependencies [40ec239]
  - @scalar/api-client@2.2.14
  - @scalar/api-reference@1.25.85

## 0.2.162

### Patch Changes

- Updated dependencies [23daedd]
  - @scalar/api-client@2.2.13
  - @scalar/api-reference@1.25.84

## 0.2.161

### Patch Changes

- Updated dependencies [7a2b32d]
- Updated dependencies [c78beda]
  - @scalar/api-reference@1.25.83

## 0.2.160

### Patch Changes

- Updated dependencies [bd84466]
  - @scalar/api-reference@1.25.82

## 0.2.159

### Patch Changes

- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
  - @scalar/api-reference@1.25.81
  - @scalar/api-client@2.2.12

## 0.2.158

### Patch Changes

- Updated dependencies [a109244]
  - @scalar/api-reference@1.25.80

## 0.2.157

### Patch Changes

- Updated dependencies [371a105]
- Updated dependencies [cbc70ae]
- Updated dependencies [f2ec4f2]
- Updated dependencies [035d9af]
- Updated dependencies [8687842]
- Updated dependencies [e05c29f]
- Updated dependencies [eea1822]
  - @scalar/api-client@2.2.11
  - @scalar/api-reference@1.25.79

## 0.2.156

### Patch Changes

- Updated dependencies [749ebf1]
- Updated dependencies [02e6a57]
  - @scalar/api-client@2.2.10
  - @scalar/api-reference@1.25.78

## 0.2.155

### Patch Changes

- Updated dependencies [3eb0d11]
- Updated dependencies [b66a85c]
- Updated dependencies [3eb0d11]
- Updated dependencies [62e80cd]
- Updated dependencies [bccfa3a]
- Updated dependencies [66c1573]
- Updated dependencies [b66a85c]
  - @scalar/api-client@2.2.9
  - @scalar/api-reference@1.25.77

## 0.2.154

### Patch Changes

- Updated dependencies [f2ec59d]
  - @scalar/api-client@2.2.8
  - @scalar/api-reference@1.25.76

## 0.2.153

### Patch Changes

- Updated dependencies [a90d827]
- Updated dependencies [f955985]
- Updated dependencies [d0adebf]
- Updated dependencies [c2be791]
- Updated dependencies [3b4a788]
- Updated dependencies [f4440f5]
- Updated dependencies [4c5be96]
  - @scalar/api-client@2.2.7
  - @scalar/api-reference@1.25.75

## 0.2.152

### Patch Changes

- Updated dependencies [b744324]
- Updated dependencies [0804d6b]
- Updated dependencies [0076308]
- Updated dependencies [13432e7]
  - @scalar/api-client@2.2.6
  - @scalar/api-reference@1.25.74

## 0.2.151

### Patch Changes

- Updated dependencies [e199e9b]
- Updated dependencies [f524411]
- Updated dependencies [e199e9b]
- Updated dependencies [10c01b2]
- Updated dependencies [e199e9b]
- Updated dependencies [ab5f0a0]
- Updated dependencies [31cb86b]
- Updated dependencies [c2f5f08]
- Updated dependencies [1f730c6]
- Updated dependencies [ab5f0a0]
- Updated dependencies [8958af0]
  - @scalar/api-reference@1.25.73
  - @scalar/api-client@2.2.5

## 0.2.150

### Patch Changes

- baaad1c: refactor: deprecated the `proxy` configuration attribute, and use `proxyUrl` everywhere
- Updated dependencies [7605d6f]
- Updated dependencies [c9b6873]
- Updated dependencies [d08a7ae]
- Updated dependencies [baaad1c]
- Updated dependencies [642d112]
- Updated dependencies [bae9997]
- Updated dependencies [c984ac8]
  - @scalar/api-reference@1.25.72
  - @scalar/api-client@2.2.4

## 0.2.149

### Patch Changes

- @scalar/api-client@2.2.3
- @scalar/api-reference@1.25.71

## 0.2.148

### Patch Changes

- Updated dependencies [794a50d]
- Updated dependencies [85a9aea]
- Updated dependencies [8004539]
- Updated dependencies [9d23f95]
- Updated dependencies [9002259]
  - @scalar/api-client@2.2.2
  - @scalar/api-reference@1.25.70

## 0.2.147

### Patch Changes

- Updated dependencies [5da67b2]
- Updated dependencies [6b0d817]
- Updated dependencies [6b0d817]
- Updated dependencies [6c843e6]
- Updated dependencies [1b06f64]
- Updated dependencies [8066c8c]
- Updated dependencies [fda0e5c]
  - @scalar/api-client@2.2.1
  - @scalar/api-reference@1.25.69

## 0.2.146

### Patch Changes

- Updated dependencies [daa2663]
- Updated dependencies [f67c3bc]
- Updated dependencies [37abd4f]
  - @scalar/api-reference@1.25.68
  - @scalar/api-client@2.2.0

## 0.2.145

### Patch Changes

- Updated dependencies [cb3e89f]
- Updated dependencies [594a96c]
- Updated dependencies [0adbfd5]
- Updated dependencies [9b4def7]
- Updated dependencies [9b4def7]
- Updated dependencies [44a7100]
- Updated dependencies [1e3214c]
- Updated dependencies [2a6117e]
  - @scalar/api-client@2.1.52
  - @scalar/api-reference@1.25.67

## 0.2.144

### Patch Changes

- @scalar/api-client@2.1.51
- @scalar/api-reference@1.25.66

## 0.2.143

### Patch Changes

- Updated dependencies [bfad6dc]
- Updated dependencies [c8fae11]
- Updated dependencies [c87353e]
- Updated dependencies [6894b7d]
  - @scalar/api-reference@1.25.65
  - @scalar/api-client@2.1.50

## 0.2.142

### Patch Changes

- Updated dependencies [49ccdee]
- Updated dependencies [45342e3]
- Updated dependencies [d0c93f5]
- Updated dependencies [49ccdee]
- Updated dependencies [8b54fac]
  - @scalar/api-reference@1.25.64
  - @scalar/api-client@2.1.49

## 0.2.141

### Patch Changes

- Updated dependencies [b5c1982]
- Updated dependencies [ac55d0f]
- Updated dependencies [0c07766]
- Updated dependencies [ac55d0f]
- Updated dependencies [bdb48b0]
  - @scalar/api-client@2.1.48
  - @scalar/api-reference@1.25.63

## 0.2.140

### Patch Changes

- Updated dependencies [b717102]
- Updated dependencies [8610c74]
- Updated dependencies [ca05270]
- Updated dependencies [af47a3e]
- Updated dependencies [766a1fd]
  - @scalar/api-client@2.1.47
  - @scalar/api-reference@1.25.62

## 0.2.139

### Patch Changes

- Updated dependencies [ecdf18d]
- Updated dependencies [caa45c9]
- Updated dependencies [9eb6650]
- Updated dependencies [4a3c873]
- Updated dependencies [15a47e6]
- Updated dependencies [576e94a]
- Updated dependencies [09a6fba]
- Updated dependencies [be50225]
- Updated dependencies [0a0ca71]
  - @scalar/api-client@2.1.46
  - @scalar/api-reference@1.25.61

## 0.2.138

### Patch Changes

- Updated dependencies [a40999d]
- Updated dependencies [b89da58]
  - @scalar/api-reference@1.25.60
  - @scalar/api-client@2.1.45

## 0.2.137

### Patch Changes

- Updated dependencies [c3e76d9]
- Updated dependencies [f9808d3]
- Updated dependencies [79d33da]
  - @scalar/api-client@2.1.44
  - @scalar/api-reference@1.25.59

## 0.2.136

### Patch Changes

- Updated dependencies [a0421dd]
- Updated dependencies [8c5d767]
- Updated dependencies [132997b]
- Updated dependencies [6a2ec39]
  - @scalar/api-client@2.1.43
  - @scalar/api-reference@1.25.58

## 0.2.135

### Patch Changes

- @scalar/api-client@2.1.42
- @scalar/api-reference@1.25.57

## 0.2.134

### Patch Changes

- Updated dependencies [823c14d]
  - @scalar/api-client@2.1.41
  - @scalar/api-reference@1.25.56

## 0.2.133

### Patch Changes

- Updated dependencies [db4a4b7]
- Updated dependencies [c63ab07]
- Updated dependencies [c929284]
- Updated dependencies [2275977]
- Updated dependencies [e044d78]
- Updated dependencies [5d8c90b]
- Updated dependencies [e461e5b]
- Updated dependencies [f764640]
  - @scalar/api-client@2.1.40
  - @scalar/api-reference@1.25.55

## 0.2.132

### Patch Changes

- Updated dependencies [bd8e253]
- Updated dependencies [b9b42f6]
  - @scalar/api-client@2.1.39
  - @scalar/api-reference@1.25.54

## 0.2.131

### Patch Changes

- Updated dependencies [fb798c8]
- Updated dependencies [cf4e9c4]
- Updated dependencies [6108625]
- Updated dependencies [743474e]
- Updated dependencies [cfe9b85]
- Updated dependencies [0fb3a41]
- Updated dependencies [417e0c7]
- Updated dependencies [6599473]
- Updated dependencies [bb3dc9d]
- Updated dependencies [0e19781]
- Updated dependencies [ac0f8f1]
  - @scalar/api-reference@1.25.53
  - @scalar/api-client@2.1.38

## 0.2.130

### Patch Changes

- @scalar/api-client@2.1.37
- @scalar/api-reference@1.25.52

## 0.2.129

### Patch Changes

- Updated dependencies [369c2c2]
- Updated dependencies [84bd664]
- Updated dependencies [ada8545]
- Updated dependencies [56a48d1]
- Updated dependencies [ada8545]
- Updated dependencies [86104fd]
  - @scalar/api-reference@1.25.51
  - @scalar/api-client@2.1.36

## 0.2.128

### Patch Changes

- Updated dependencies [9f9c5b7]
- Updated dependencies [77256f4]
- Updated dependencies [15b6082]
- Updated dependencies [9affbe3]
- Updated dependencies [277f95c]
- Updated dependencies [197e3ae]
  - @scalar/api-client@2.1.35
  - @scalar/api-reference@1.25.50

## 0.2.127

### Patch Changes

- Updated dependencies [5995f57]
- Updated dependencies [4c1536d]
- Updated dependencies [d7a6c55]
- Updated dependencies [d7a6c55]
- Updated dependencies [a265153]
- Updated dependencies [2456afa]
- Updated dependencies [69bda25]
  - @scalar/api-reference@1.25.49
  - @scalar/api-client@2.1.34

## 0.2.126

### Patch Changes

- @scalar/api-client@2.1.33
- @scalar/api-reference@1.25.48

## 0.2.125

### Patch Changes

- Updated dependencies [4ccbb6b]
- Updated dependencies [70846c1]
- Updated dependencies [85a1815]
- Updated dependencies [a12857f]
- Updated dependencies [b500de2]
- Updated dependencies [294fde8]
- Updated dependencies [0706bc4]
- Updated dependencies [86a3a82]
- Updated dependencies [48afb7c]
- Updated dependencies [3e2b1e1]
  - @scalar/api-client@2.1.32
  - @scalar/api-reference@1.25.47

## 0.2.124

### Patch Changes

- Updated dependencies [b4a93ab]
  - @scalar/api-reference@1.25.46
  - @scalar/api-client@2.1.31

## 0.2.123

### Patch Changes

- Updated dependencies [6ecb7cc]
- Updated dependencies [32ad241]
  - @scalar/api-client@2.1.30
  - @scalar/api-reference@1.25.45

## 0.2.122

### Patch Changes

- Updated dependencies [c658a7a]
- Updated dependencies [d51d303]
  - @scalar/api-client@2.1.29
  - @scalar/api-reference@1.25.44

## 0.2.121

### Patch Changes

- Updated dependencies [dea4f88]
  - @scalar/api-client@2.1.28
  - @scalar/api-reference@1.25.43

## 0.2.120

### Patch Changes

- Updated dependencies [4e50d65]
- Updated dependencies [6bbb815]
- Updated dependencies [4e50d65]
  - @scalar/api-client@2.1.27
  - @scalar/api-reference@1.25.42

## 0.2.119

### Patch Changes

- Updated dependencies [8223e31]
- Updated dependencies [f8b81ee]
- Updated dependencies [9e769df]
- Updated dependencies [a80a931]
  - @scalar/api-client@2.1.26
  - @scalar/api-reference@1.25.41

## 0.2.118

### Patch Changes

- @scalar/api-client@2.1.25
- @scalar/api-reference@1.25.40

## 0.2.117

### Patch Changes

- Updated dependencies [8f4b4a2]
  - @scalar/api-client@2.1.24
  - @scalar/api-reference@1.25.39

## 0.2.116

### Patch Changes

- dbbe38f: feat: add framework identifier for debugging purposes
- Updated dependencies [5cb5cdf]
- Updated dependencies [971c04c]
- Updated dependencies [75f84f8]
- Updated dependencies [3800b54]
- Updated dependencies [dbbe38f]
- Updated dependencies [59d3931]
- Updated dependencies [2173073]
- Updated dependencies [c379e5a]
- Updated dependencies [aebac4e]
- Updated dependencies [4738228]
  - @scalar/api-client@2.1.23
  - @scalar/api-reference@1.25.38

## 0.2.115

### Patch Changes

- Updated dependencies [b8f9a95]
- Updated dependencies [0c34a18]
  - @scalar/api-client@2.1.22
  - @scalar/api-reference@1.25.37

## 0.2.114

### Patch Changes

- @scalar/api-reference@1.25.36

## 0.2.113

### Patch Changes

- @scalar/api-client@2.1.21
- @scalar/api-reference@1.25.35

## 0.2.112

### Patch Changes

- Updated dependencies [e57b9a9]
- Updated dependencies [0ddd4f3]
- Updated dependencies [deb13b9]
- Updated dependencies [b99799e]
  - @scalar/api-reference@1.25.34
  - @scalar/api-client@2.1.20

## 0.2.111

### Patch Changes

- Updated dependencies [0da6063]
- Updated dependencies [e5ee02f]
- Updated dependencies [1d815d4]
- Updated dependencies [3db9355]
- Updated dependencies [8e31ccd]
- Updated dependencies [8da2152]
- Updated dependencies [2a77f7b]
- Updated dependencies [2ff5905]
- Updated dependencies [d02d70c]
- Updated dependencies [e911047]
- Updated dependencies [9a2d5ca]
  - @scalar/api-reference@1.25.33
  - @scalar/api-client@2.1.19

## 0.2.110

### Patch Changes

- Updated dependencies [7c2e291]
- Updated dependencies [46a55ae]
- Updated dependencies [90e4baf]
- Updated dependencies [5d996a8]
- Updated dependencies [b26144c]
  - @scalar/api-client@2.1.18
  - @scalar/api-reference@1.25.32

## 0.2.109

### Patch Changes

- Updated dependencies [8396e92]
- Updated dependencies [6279c59]
- Updated dependencies [5581a28]
  - @scalar/api-client@2.1.17
  - @scalar/api-reference@1.25.31

## 0.2.108

### Patch Changes

- Updated dependencies [c9a0d57]
  - @scalar/api-client@2.1.16
  - @scalar/api-reference@1.25.30

## 0.2.107

### Patch Changes

- Updated dependencies [9dc2ab7]
  - @scalar/api-reference@1.25.29
  - @scalar/api-client@2.1.15

## 0.2.106

### Patch Changes

- Updated dependencies [dea7b57]
- Updated dependencies [008eca4]
- Updated dependencies [9ba2c9f]
  - @scalar/api-client@2.1.14
  - @scalar/api-reference@1.25.28

## 0.2.105

### Patch Changes

- Updated dependencies [cebca7a]
- Updated dependencies [3b12248]
- Updated dependencies [a78b0a6]
  - @scalar/api-client@2.1.13
  - @scalar/api-reference@1.25.27

## 0.2.104

### Patch Changes

- Updated dependencies [3ded00b]
- Updated dependencies [040ca78]
- Updated dependencies [94b8ffd]
- Updated dependencies [aa39741]
- Updated dependencies [07b5439]
- Updated dependencies [513e0ad]
- Updated dependencies [4a78aae]
  - @scalar/api-reference@1.25.26
  - @scalar/api-client@2.1.12

## 0.2.103

### Patch Changes

- Updated dependencies [9b010e6]
- Updated dependencies [d8baf4e]
- Updated dependencies [8554e60]
- Updated dependencies [b4d1e1b]
- Updated dependencies [d9ff13e]
  - @scalar/api-client@2.1.11
  - @scalar/api-reference@1.25.25

## 0.2.102

### Patch Changes

- Updated dependencies [3647181]
- Updated dependencies [e22c6ce]
  - @scalar/api-client@2.1.10
  - @scalar/api-reference@1.25.24

## 0.2.101

### Patch Changes

- Updated dependencies [e4b326e]
- Updated dependencies [963b9cd]
- Updated dependencies [cd8ba1c]
- Updated dependencies [8b6633d]
- Updated dependencies [e4b326e]
- Updated dependencies [fb0d9a3]
  - @scalar/api-reference@1.25.23
  - @scalar/api-client@2.1.9

## 0.2.100

### Patch Changes

- Updated dependencies [dc20180]
- Updated dependencies [70857ed]
  - @scalar/api-client@2.1.8
  - @scalar/api-reference@1.25.22

## 0.2.99

### Patch Changes

- Updated dependencies [ba40c63]
  - @scalar/api-reference@1.25.21

## 0.2.98

### Patch Changes

- @scalar/api-reference@1.25.20

## 0.2.97

### Patch Changes

- @scalar/api-client@2.1.7
- @scalar/api-reference@1.25.19

## 0.2.96

### Patch Changes

- Updated dependencies [ca00556]
- Updated dependencies [2b8ce6c]
- Updated dependencies [3c098f9]
- Updated dependencies [7beeef3]
- Updated dependencies [d22523e]
- Updated dependencies [40850bb]
- Updated dependencies [fdecdb4]
- Updated dependencies [c92cfa0]
- Updated dependencies [cdb8f55]
  - @scalar/api-client@2.1.6
  - @scalar/api-reference@1.25.18

## 0.2.95

### Patch Changes

- @scalar/api-client@2.1.5
- @scalar/api-reference@1.25.17

## 0.2.94

### Patch Changes

- Updated dependencies [b856652]
- Updated dependencies [2bab01a]
  - @scalar/api-client@2.1.4
  - @scalar/api-reference@1.25.16

## 0.2.93

### Patch Changes

- Updated dependencies [ddeaada]
- Updated dependencies [c1d39c5]
- Updated dependencies [71278e1]
  - @scalar/api-client@2.1.3
  - @scalar/api-reference@1.25.15

## 0.2.92

### Patch Changes

- Updated dependencies [feb6960]
  - @scalar/api-client@2.1.2
  - @scalar/api-reference@1.25.14

## 0.2.91

### Patch Changes

- Updated dependencies [9351a90]
- Updated dependencies [9486091]
  - @scalar/api-client@2.1.1
  - @scalar/api-reference@1.25.13

## 0.2.90

### Patch Changes

- Updated dependencies [b8fdc19]
- Updated dependencies [18c58af]
- Updated dependencies [dd06d00]
- Updated dependencies [7e5dfbb]
- Updated dependencies [099233d]
- Updated dependencies [641c1ec]
- Updated dependencies [b8fdc19]
- Updated dependencies [9d88423]
- Updated dependencies [88a4ec3]
- Updated dependencies [86e1f46]
- Updated dependencies [44f3300]
- Updated dependencies [7df5770]
- Updated dependencies [e15b021]
- Updated dependencies [9269f5a]
- Updated dependencies [73f728e]
- Updated dependencies [b8fdc19]
- Updated dependencies [a002783]
- Updated dependencies [c030024]
- Updated dependencies [6fd83dc]
  - @scalar/api-client@2.1.0
  - @scalar/api-reference@1.25.12

## 0.2.89

### Patch Changes

- Updated dependencies [e6cc267]
- Updated dependencies [0fc3460]
- Updated dependencies [dc9aff2]
- Updated dependencies [e9253af]
  - @scalar/api-reference@1.25.11
  - @scalar/api-client@2.0.64

## 0.2.88

### Patch Changes

- Updated dependencies [f8920be]
- Updated dependencies [a07cfc8]
- Updated dependencies [1e41dfe]
- Updated dependencies [7d988b6]
- Updated dependencies [023ca15]
- Updated dependencies [85872b6]
- Updated dependencies [ad89ca3]
  - @scalar/api-reference@1.25.10
  - @scalar/api-client@2.0.63

## 0.2.87

### Patch Changes

- Updated dependencies [f931ac7]
- Updated dependencies [ae421ea]
- Updated dependencies [8ac7d00]
  - @scalar/api-reference@1.25.9
  - @scalar/api-client@2.0.62

## 0.2.86

### Patch Changes

- Updated dependencies [7595fc5]
- Updated dependencies [4b52f29]
- Updated dependencies [294ba08]
- Updated dependencies [18744d4]
- Updated dependencies [e67f5a8]
- Updated dependencies [044fd7d]
- Updated dependencies [725dfa0]
- Updated dependencies [152c016]
- Updated dependencies [fdd6d16]
  - @scalar/api-reference@1.25.8
  - @scalar/api-client@2.0.61

## 0.2.85

### Patch Changes

- 80a3c46: fix(theme): add SSR check to obtrusive scroll check
- Updated dependencies [f8f8787]
- Updated dependencies [c02202c]
  - @scalar/api-reference@1.25.7
  - @scalar/api-client@2.0.60

## 0.2.84

### Patch Changes

- Updated dependencies [5138b03]
- Updated dependencies [bbe5b49]
  - @scalar/api-reference@1.25.6
  - @scalar/api-client@2.0.59

## 0.2.83

### Patch Changes

- 7dadae9: Added dynamic theme configuration, update README
- Updated dependencies [1c3de0e]
- Updated dependencies [857380d]
- Updated dependencies [ab8c4d7]
- Updated dependencies [8d615dc]
- Updated dependencies [9bc0ae7]
- Updated dependencies [8f24069]
  - @scalar/api-client@2.0.58
  - @scalar/api-reference@1.25.5

## 0.2.82

### Patch Changes

- Updated dependencies [6babe66]
- Updated dependencies [abb8ddd]
  - @scalar/api-client@2.0.57
  - @scalar/api-reference@1.25.4

## 0.2.81

### Patch Changes

- Updated dependencies [af75550]
- Updated dependencies [f9c88a9]
- Updated dependencies [5de17ce]
- Updated dependencies [f3b9adf]
  - @scalar/api-client@2.0.56
  - @scalar/api-reference@1.25.3

## 0.2.80

### Patch Changes

- @scalar/api-client@2.0.55
- @scalar/api-reference@1.25.2

## 0.2.79

### Patch Changes

- Updated dependencies [2db9eb8]
  - @scalar/api-client@2.0.54
  - @scalar/api-reference@1.25.1

## 0.2.78

### Patch Changes

- Updated dependencies [78db8f5]
- Updated dependencies [78db8f5]
  - @scalar/api-client@2.0.53
  - @scalar/api-reference@1.25.0

## 0.2.77

### Patch Changes

- Updated dependencies [cff5b1f]
  - @scalar/api-client@2.0.52
  - @scalar/api-reference@1.24.77

## 0.2.76

### Patch Changes

- Updated dependencies [f2b4b3f]
- Updated dependencies [c386d64]
- Updated dependencies [48693d7]
- Updated dependencies [a9f3005]
- Updated dependencies [5c877b8]
- Updated dependencies [1c81549]
  - @scalar/api-client@2.0.51
  - @scalar/api-reference@1.24.76

## 0.2.75

### Patch Changes

- Updated dependencies [c220358]
- Updated dependencies [ee0c360]
  - @scalar/api-reference@1.24.75
  - @scalar/api-client@2.0.50

## 0.2.74

### Patch Changes

- 068d49d: fix(nuxt): do not optimize whole module but only references

## 0.2.73

### Patch Changes

- a9565ff: fix(nuxt): CJS import errors
- Updated dependencies [56be4fe]
- Updated dependencies [476f3e7]
- Updated dependencies [c450bb3]
- Updated dependencies [8411bb1]
- Updated dependencies [75a5a64]
  - @scalar/api-client@2.0.49
  - @scalar/api-reference@1.24.74

## 0.2.72

### Patch Changes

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
  - @scalar/api-reference@1.24.73

## 0.2.71

### Patch Changes

- Updated dependencies [b00e50e]
- Updated dependencies [df7372f]
- Updated dependencies [55a3265]
- Updated dependencies [6f0632e]
- Updated dependencies [3023afe]
- Updated dependencies [711ad03]
- Updated dependencies [14ed31f]
  - @scalar/api-client@2.0.47
  - @scalar/api-reference@1.24.72

## 0.2.70

### Patch Changes

- Updated dependencies [2f6180a]
- Updated dependencies [17e06de]
  - @scalar/api-reference@1.24.71
  - @scalar/api-client@2.0.46

## 0.2.69

### Patch Changes

- Updated dependencies [ee80ee5]
- Updated dependencies [f3fec79]
- Updated dependencies [2301345]
- Updated dependencies [9df93c1]
- Updated dependencies [57f5691]
- Updated dependencies [faf3ed9]
- Updated dependencies [a1c73a0]
  - @scalar/api-client@2.0.45
  - @scalar/api-reference@1.24.70

## 0.2.68

### Patch Changes

- Updated dependencies [d65dbcb]
- Updated dependencies [9cc6311]
  - @scalar/api-client@2.0.44
  - @scalar/api-reference@1.24.69

## 0.2.67

### Patch Changes

- Updated dependencies [425dc83]
- Updated dependencies [9afa9c5]
- Updated dependencies [13b2f6d]
- Updated dependencies [cd028bd]
- Updated dependencies [554df83]
  - @scalar/api-client@2.0.43
  - @scalar/api-reference@1.24.68

## 0.2.66

### Patch Changes

- Updated dependencies [1062ceb]
  - @scalar/api-client@2.0.42
  - @scalar/api-reference@1.24.67

## 0.2.65

### Patch Changes

- Updated dependencies [09d07d1]
  - @scalar/api-client@2.0.41
  - @scalar/api-reference@1.24.66

## 0.2.64

### Patch Changes

- Updated dependencies [3a6effa]
- Updated dependencies [dfa7434]
  - @scalar/api-client@2.0.40
  - @scalar/api-reference@1.24.65

## 0.2.63

### Patch Changes

- Updated dependencies [016ff7d]
- Updated dependencies [e8cf2f5]
- Updated dependencies [c1ada84]
- Updated dependencies [3031929]
- Updated dependencies [c1ada84]
- Updated dependencies [808eafb]
- Updated dependencies [7853b8d]
  - @scalar/api-client@2.0.39
  - @scalar/api-reference@1.24.64

## 0.2.62

### Patch Changes

- Updated dependencies [de25d01]
  - @scalar/api-client@2.0.38
  - @scalar/api-reference@1.24.63

## 0.2.61

### Patch Changes

- Updated dependencies [b21b419]
- Updated dependencies [7b58f10]
- Updated dependencies [3d9e948]
  - @scalar/api-client@2.0.37
  - @scalar/api-reference@1.24.62

## 0.2.60

### Patch Changes

- Updated dependencies [276e506]
  - @scalar/api-client@2.0.36
  - @scalar/api-reference@1.24.61

## 0.2.59

### Patch Changes

- Updated dependencies [bf2895e]
- Updated dependencies [5d2825a]
  - @scalar/api-client@2.0.35
  - @scalar/api-reference@1.24.60

## 0.2.58

### Patch Changes

- Updated dependencies [c0cf4ac]
- Updated dependencies [225e32a]
- Updated dependencies [bb5909f]
- Updated dependencies [9815191]
- Updated dependencies [a7ea3e3]
- Updated dependencies [9243580]
- Updated dependencies [12bd5b8]
  - @scalar/api-client@2.0.34
  - @scalar/api-reference@1.24.59

## 0.2.57

### Patch Changes

- Updated dependencies [81b330e]
- Updated dependencies [ce3f630]
- Updated dependencies [201b661]
- Updated dependencies [d88c403]
- Updated dependencies [0bea5b6]
- Updated dependencies [2c61c21]
- Updated dependencies [19a50de]
  - @scalar/api-reference@1.24.58
  - @scalar/api-client@2.0.33

## 0.2.56

### Patch Changes

- Updated dependencies [6123165]
  - @scalar/api-client@2.0.32
  - @scalar/api-reference@1.24.57

## 0.2.55

### Patch Changes

- Updated dependencies [240a618]
  - @scalar/api-reference@1.24.56
  - @scalar/api-client@2.0.31

## 0.2.54

### Patch Changes

- Updated dependencies [b4199e9]
- Updated dependencies [05c1360]
  - @scalar/api-client@2.0.30
  - @scalar/api-reference@1.24.55

## 0.2.53

### Patch Changes

- Updated dependencies [d5408e8]
  - @scalar/api-client@2.0.29
  - @scalar/api-reference@1.24.54

## 0.2.52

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
  - @scalar/api-reference@1.24.53

## 0.2.51

### Patch Changes

- Updated dependencies [19d8b6a]
- Updated dependencies [c112f24]
- Updated dependencies [5ebcee3]
- Updated dependencies [83fc241]
- Updated dependencies [2e1ef12]
  - @scalar/api-client@2.0.27
  - @scalar/api-reference@1.24.52

## 0.2.50

### Patch Changes

- Updated dependencies [54f7654]
- Updated dependencies [b0b3290]
- Updated dependencies [401446c]
- Updated dependencies [7e01b12]
- Updated dependencies [b7211fb]
  - @scalar/api-client@2.0.26
  - @scalar/api-reference@1.24.51

## 0.2.49

### Patch Changes

- Updated dependencies [591fe24]
- Updated dependencies [7f17fe4]
- Updated dependencies [1dab515]
- Updated dependencies [4d76ff5]
- Updated dependencies [e8cd161]
- Updated dependencies [a431eb0]
- Updated dependencies [ff59399]
- Updated dependencies [ec47287]
- Updated dependencies [747e80e]
- Updated dependencies [9d561b7]
  - @scalar/api-client@2.0.25
  - @scalar/api-reference@1.24.50

## 0.2.48

### Patch Changes

- Updated dependencies [d894fb7]
- Updated dependencies [cf92fab]
  - @scalar/api-reference@1.24.49

## 0.2.47

### Patch Changes

- Updated dependencies [7076725]
- Updated dependencies [1e72b03]
- Updated dependencies [cbe984b]
  - @scalar/api-reference@1.24.48
  - @scalar/api-client@2.0.24

## 0.2.46

### Patch Changes

- Updated dependencies [c144aea]
- Updated dependencies [5271732]
- Updated dependencies [af5b342]
- Updated dependencies [3928ac3]
  - @scalar/api-reference@1.24.47
  - @scalar/api-client@2.0.23

## 0.2.45

### Patch Changes

- Updated dependencies [45b956f]
  - @scalar/api-client@2.0.22
  - @scalar/api-reference@1.24.46

## 0.2.44

### Patch Changes

- Updated dependencies [d48e4ac]
  - @scalar/api-client@2.0.21
  - @scalar/api-reference@1.24.45

## 0.2.43

### Patch Changes

- @scalar/api-client@2.0.20
- @scalar/api-reference@1.24.44

## 0.2.42

### Patch Changes

- Updated dependencies [a0bb23a]
- Updated dependencies [3f579d8]
  - @scalar/api-client@2.0.19
  - @scalar/api-reference@1.24.43

## 0.2.41

### Patch Changes

- Updated dependencies [8654323]
- Updated dependencies [274af41]
  - @scalar/api-client@2.0.18
  - @scalar/api-reference@1.24.42

## 0.2.40

### Patch Changes

- 731b225: fix: build script typo
- Updated dependencies [91b97fa]
- Updated dependencies [05bc858]
- Updated dependencies [05bc858]
  - @scalar/api-client@2.0.17
  - @scalar/api-reference@1.24.41

## 0.2.39

### Patch Changes

- Updated dependencies [a5b295c]
- Updated dependencies [e285a6b]
- Updated dependencies [bff602a]
- Updated dependencies [4023d52]
- Updated dependencies [6f4d20d]
- Updated dependencies [1ba4267]
- Updated dependencies [2f10a39]
- Updated dependencies [c2ac68a]
- Updated dependencies [58da2c6]
- Updated dependencies [9e3348a]
- Updated dependencies [fe16789]
- Updated dependencies [fc096b6]
- Updated dependencies [ebdc9cf]
- Updated dependencies [1961751]
  - @scalar/api-client@2.0.16
  - @scalar/api-reference@1.24.40

## 0.2.38

### Patch Changes

- Updated dependencies [0ac627d]
- Updated dependencies [9840fdd]
  - @scalar/api-reference@1.24.39

## 0.2.37

### Patch Changes

- Updated dependencies [f86a242]
  - @scalar/api-client@2.0.15
  - @scalar/api-reference@1.24.38

## 0.2.36

### Patch Changes

- Updated dependencies [e649da6]
- Updated dependencies [6b32eee]
- Updated dependencies [1a675be]
- Updated dependencies [a1d59de]
  - @scalar/api-reference@1.24.37
  - @scalar/api-client@2.0.14

## 0.2.35

### Patch Changes

- Updated dependencies [618285e]
  - @scalar/api-client@2.0.13
  - @scalar/api-reference@1.24.36

## 0.2.34

### Patch Changes

- Updated dependencies [0a33194]
  - @scalar/api-reference@1.24.35
  - @scalar/api-client@2.0.12

## 0.2.33

### Patch Changes

- Updated dependencies [e8a7f82]
- Updated dependencies [c16413d]
- Updated dependencies [b9a7a4e]
  - @scalar/api-client@2.0.11
  - @scalar/api-reference@1.24.34

## 0.2.32

### Patch Changes

- Updated dependencies [b65d1fa]
- Updated dependencies [b655c7a]
  - @scalar/api-client@2.0.10
  - @scalar/api-reference@1.24.33

## 0.2.31

### Patch Changes

- 9b035b0: chore: remove stale packages
- Updated dependencies [1bb94c7]
- Updated dependencies [f1b5390]
- Updated dependencies [ad7fd7e]
  - @scalar/api-client@2.0.9
  - @scalar/api-reference@1.24.32

## 0.2.30

### Patch Changes

- Updated dependencies [ba3f5cb]
- Updated dependencies [0b6e3aa]
- Updated dependencies [d58841b]
- Updated dependencies [7662097]
- Updated dependencies [f8982ed]
  - @scalar/api-client@2.0.8
  - @scalar/api-reference@1.24.31

## 0.2.29

### Patch Changes

- Updated dependencies [b4d6d4a]
- Updated dependencies [f2e3b0e]
  - @scalar/api-reference@1.24.30
  - @scalar/api-client@2.0.7

## 0.2.28

### Patch Changes

- ebf1ee9: fix: nuxt module export default bug
- Updated dependencies [4385ae2]
- Updated dependencies [ebf1ee9]
- Updated dependencies [632d6f7]
- Updated dependencies [a5aedf5]
- Updated dependencies [a5aedf5]
- Updated dependencies [d6a2a4d]
- Updated dependencies [613def2]
- Updated dependencies [cd5d1a4]
  - @scalar/api-client@2.0.6
  - @scalar/api-reference@1.24.29

## 0.2.27

### Patch Changes

- Updated dependencies [6709507]
- Updated dependencies [8f06fcd]
- Updated dependencies [8f06fcd]
- Updated dependencies [cdfb8c5]
  - @scalar/api-client@2.0.5
  - @scalar/api-reference@1.24.28

## 0.2.26

### Patch Changes

- @scalar/api-client@2.0.4
- @scalar/api-reference@1.24.27

## 0.2.25

### Patch Changes

- Updated dependencies [9f208d5]
  - @scalar/api-client@2.0.3
  - @scalar/api-reference@1.24.26

## 0.2.24

### Patch Changes

- Updated dependencies [209a7e1]
- Updated dependencies [429e928]
- Updated dependencies [3ba80b9]
  - @scalar/api-client@2.0.2
  - @scalar/api-reference@1.24.25

## 0.2.23

### Patch Changes

- Updated dependencies [ec52346]
- Updated dependencies [ded1303]
- Updated dependencies [6aae9fe]
- Updated dependencies [bbbabe6]
  - @scalar/api-client@2.0.1
  - @scalar/api-reference@1.24.24

## 0.2.22

### Patch Changes

- 906ab1f: fix: nuxt build

## 0.2.21

### Patch Changes

- Updated dependencies [b87617c]
- Updated dependencies [975e555]
- Updated dependencies [bd67d8f]
- Updated dependencies [646dab2]
- Updated dependencies [7f4d22e]
- Updated dependencies [a32f137]
  - @scalar/api-reference@1.24.23
  - @scalar/api-client@2.0.0

## 0.2.20

### Patch Changes

- 1444963: fix: add back missing nuxt theme
  - @scalar/api-client@1.3.21
  - @scalar/api-reference@1.24.22

## 0.2.19

### Patch Changes

- Updated dependencies [cefe804]
- Updated dependencies [4861362]
- Updated dependencies [cefe804]
- Updated dependencies [4126c40]
  - @scalar/api-reference@1.24.21
  - @scalar/api-client@1.3.20

## 0.2.18

### Patch Changes

- 94e68ab: chore: upgrade typescript to 5.5
- Updated dependencies [326bd3d]
- Updated dependencies [94e68ab]
  - @scalar/api-client@1.3.19
  - @scalar/api-reference@1.24.20

## 0.2.17

### Patch Changes

- b981770: chore: introduce the new @scalar/api-reference-editor
- Updated dependencies [b981770]
- Updated dependencies [89afbcf]
- Updated dependencies [06471ed]
- Updated dependencies [06471ed]
  - @scalar/api-reference@1.24.19
  - @scalar/api-client@1.3.18

## 0.2.16

### Patch Changes

- @scalar/api-client@1.3.17
- @scalar/api-reference@1.24.18

## 0.2.15

### Patch Changes

- @scalar/api-client@1.3.16
- @scalar/api-reference@1.24.17

## 0.2.14

### Patch Changes

- Updated dependencies [716811f]
- Updated dependencies [5812c2f]
- Updated dependencies [ee5fdee]
  - @scalar/api-reference@1.24.16
  - @scalar/api-client@1.3.15

## 0.2.13

### Patch Changes

- Updated dependencies [d7a011a]
- Updated dependencies [40d7c3d]
  - @scalar/api-reference@1.24.15

## 0.2.12

### Patch Changes

- Updated dependencies [fb9baa5]
- Updated dependencies [b1fd179]
  - @scalar/api-reference@1.24.14
  - @scalar/api-client@1.3.14

## 0.2.11

### Patch Changes

- Updated dependencies [88ae0a5]
- Updated dependencies [5e92eab]
  - @scalar/api-client@1.3.13
  - @scalar/api-reference@1.24.13

## 0.2.10

### Patch Changes

- Updated dependencies [bcbcfc5]
  - @scalar/api-reference@1.24.12

## 0.2.9

### Patch Changes

- Updated dependencies [362d47a]
- Updated dependencies [f03b626]
  - @scalar/api-client@1.3.12
  - @scalar/api-reference@1.24.11

## 0.2.8

### Patch Changes

- Updated dependencies [d982f18]
  - @scalar/api-reference@1.24.10
  - @scalar/api-client@1.3.11

## 0.2.7

### Patch Changes

- Updated dependencies [db89d01]
  - @scalar/api-client@1.3.10
  - @scalar/api-reference@1.24.9

## 0.2.6

### Patch Changes

- @scalar/api-client@1.3.9
- @scalar/api-reference@1.24.8

## 0.2.5

### Patch Changes

- Updated dependencies [43f0d4b]
  - @scalar/api-reference@1.24.7

## 0.2.4

### Patch Changes

- Updated dependencies [a2cb3c3]
  - @scalar/api-reference@1.24.6
  - @scalar/api-client@1.3.8

## 0.2.3

### Patch Changes

- Updated dependencies [ee584b9]
  - @scalar/api-reference@1.24.5

## 0.2.2

### Patch Changes

- @scalar/api-client@1.3.7
- @scalar/api-reference@1.24.4

## 0.2.1

### Patch Changes

- e0fc110: chore: patch bump all package
- f0acc89: chore: upgrade to new @scalar/openapi-parser version
- Updated dependencies [e0fc110]
- Updated dependencies [f0acc89]
  - @scalar/api-reference@1.24.3
  - @scalar/api-client@1.3.6

## 0.2.0

### Minor Changes

- 7f8ef74: chore: remove aliasing

### Patch Changes

- 6aab2f7: chore: added troubleshooting docs to nuxt package
- d54eb42: fix: pathRouting when only using a slash in references and nux
- 8494349: Migrate to highlightjs based syntax highlighting
- 6fbb57e: feat: release all the packages
- Updated dependencies [1de697b]
- Updated dependencies [7f8ef74]
- Updated dependencies [689677a]
- Updated dependencies [326dcfb]
- Updated dependencies [b4db5da]
- Updated dependencies [d54eb42]
- Updated dependencies [68eede9]
- Updated dependencies [96347a1]
- Updated dependencies [8494349]
- Updated dependencies [b38c7ed]
- Updated dependencies [6fbb57e]
- Updated dependencies [6d11a8a]
- Updated dependencies [e63b12d]
  - @scalar/api-client@2.0.0
  - @scalar/api-reference@1.24.0

## 0.1.5

### Patch Changes

- @scalar/api-client@1.3.4
- @scalar/api-reference@1.23.5

## 0.1.4

### Patch Changes

- @scalar/api-client@1.3.3
- @scalar/api-reference@1.23.4

## 0.1.3

### Patch Changes

- Updated dependencies [c951512]
  - @scalar/api-reference@1.23.3
  - @scalar/api-client@1.3.2

## 0.1.2

### Patch Changes

- Updated dependencies [3619881]
  - @scalar/api-reference@1.23.2

## 0.1.1

### Patch Changes

- Updated dependencies [7d21723]
- Updated dependencies [195ca18]
  - @scalar/api-reference@1.23.1
  - @scalar/api-client@1.3.1

## 0.1.0

### Minor Changes

- 7d3bc16: feat: css files must be explicitly imported, check the docs

### Patch Changes

- Updated dependencies [7d3bc16]
- Updated dependencies [7d3bc16]
  - @scalar/api-reference@1.23.0
  - @scalar/api-client@1.3.0

## 0.0.66

### Patch Changes

- Updated dependencies [6c870da]
  - @scalar/api-reference@1.22.56

## 0.0.65

### Patch Changes

- @scalar/api-reference@1.22.55

## 0.0.64

### Patch Changes

- Updated dependencies [cc5402c]
- Updated dependencies [b3a46c7]
  - @scalar/api-reference@1.22.54

## 0.0.63

### Patch Changes

- Updated dependencies [5a9c298]
- Updated dependencies [cad7eef]
  - @scalar/api-reference@1.22.53

## 0.0.62

### Patch Changes

- Updated dependencies [4bc33db]
- Updated dependencies [30953fa]
  - @scalar/api-reference@1.22.52

## 0.0.61

### Patch Changes

- Updated dependencies [6ccdd5c]
- Updated dependencies [4d01a2a]
  - @scalar/api-reference@1.22.51

## 0.0.60

### Patch Changes

- @scalar/api-reference@1.22.50

## 0.0.59

### Patch Changes

- @scalar/api-reference@1.22.49

## 0.0.58

### Patch Changes

- Updated dependencies [37471ee]
  - @scalar/api-reference@1.22.48

## 0.0.57

### Patch Changes

- Updated dependencies [4b78b40]
- Updated dependencies [8865d12]
  - @scalar/api-reference@1.22.47

## 0.0.56

### Patch Changes

- Updated dependencies [594ac4e]
  - @scalar/api-reference@1.22.46

## 0.0.55

### Patch Changes

- 5aa656f: feat: [BREAKING CHANGE] use new HTTP proxy (https://github.com/scalar/scalar/pull/1703)
- Updated dependencies [5aa656f]
  - @scalar/api-reference@1.22.45

## 0.0.54

### Patch Changes

- 6b61765: fix: nuxt transpilation commonjs errors
- Updated dependencies [496bca4]
- Updated dependencies [f677ff5]
- Updated dependencies [28c8dc5]
  - @scalar/api-reference@1.22.44

## 0.0.53

### Patch Changes

- @scalar/api-reference@1.22.43

## 0.0.52

### Patch Changes

- Updated dependencies [a1cbb21]
  - @scalar/api-reference@1.22.42

## 0.0.51

### Patch Changes

- Updated dependencies [1ce9661]
  - @scalar/api-reference@1.22.41

## 0.0.50

### Patch Changes

- @scalar/api-reference@1.22.40

## 0.0.49

### Patch Changes

- Updated dependencies [1305f28]
- Updated dependencies [4ba9fed]
- Updated dependencies [bf35da5]
- Updated dependencies [ab5d017]
- Updated dependencies [484bd33]
- Updated dependencies [bf35da5]
  - @scalar/api-reference@1.22.39

## 0.0.48

### Patch Changes

- Updated dependencies [64cc35f]
  - @scalar/api-reference@1.22.38

## 0.0.47

### Patch Changes

- Updated dependencies [e3a72bb]
  - @scalar/api-reference@1.22.37

## 0.0.46

### Patch Changes

- 79e3caa: chore: replace petstore example with galaxy example
- Updated dependencies [79e3caa]
- Updated dependencies [5d0e06c]
- Updated dependencies [c6ee654]
  - @scalar/api-reference@1.22.36

## 0.0.45

### Patch Changes

- @scalar/api-reference@1.22.35

## 0.0.44

### Patch Changes

- Updated dependencies [15625a2]
  - @scalar/api-reference@1.22.34

## 0.0.43

### Patch Changes

- @scalar/api-reference@1.22.33

## 0.0.42

### Patch Changes

- @scalar/api-reference@1.22.32

## 0.0.41

### Patch Changes

- Updated dependencies [3748dc5]
  - @scalar/api-reference@1.22.31

## 0.0.40

### Patch Changes

- Updated dependencies [36819a2]
  - @scalar/api-reference@1.22.30

## 0.0.39

### Patch Changes

- @scalar/api-reference@1.22.29

## 0.0.38

### Patch Changes

- Updated dependencies [192f348]
  - @scalar/api-reference@1.22.28

## 0.0.37

### Patch Changes

- Updated dependencies [ce44360]
- Updated dependencies [7622134]
  - @scalar/api-reference@1.22.27

## 0.0.36

### Patch Changes

- Updated dependencies [26d9146]
  - @scalar/api-reference@1.22.26

## 0.0.35

### Patch Changes

- Updated dependencies [5b24896]
- Updated dependencies [64024a5]
- Updated dependencies [36e1e66]
- Updated dependencies [2e7b074]
- Updated dependencies [298735f]
  - @scalar/api-reference@1.22.25

## 0.0.34

### Patch Changes

- 45dc04b: fix: can’t release packages
- Updated dependencies [9ba838b]
- Updated dependencies [45dc04b]
  - @scalar/api-reference@1.22.24

## 0.0.33

### Patch Changes

- 05e2e27: chore: add provenance statement
- Updated dependencies [05e2e27]
  - @scalar/api-reference@1.22.23

## 0.0.32

### Patch Changes

- Updated dependencies [f1bf5bc]
- Updated dependencies [085a0c2]
  - @scalar/api-reference@1.22.22

## 0.0.31

### Patch Changes

- 07211ad: chore: added new lint rule for type importing for better perf
- d4fa19b: feat: allow multiple configs for nuxt
- Updated dependencies [07211ad]
- Updated dependencies [801ad65]
- Updated dependencies [d4fa19b]
- Updated dependencies [b234d1d]
  - @scalar/api-reference@1.22.21

## 0.0.30

### Patch Changes

- Updated dependencies [a8c3045]
- Updated dependencies [1324378]
- Updated dependencies [9201802]
  - @scalar/api-reference@1.22.20

## 0.0.29

### Patch Changes

- @scalar/api-reference@1.22.19

## 0.0.28

### Patch Changes

- Updated dependencies [45dccb0]
- Updated dependencies [abff1f4]
  - @scalar/api-reference@1.22.18

## 0.0.27

### Patch Changes

- Updated dependencies [b42479c]
- Updated dependencies [4c38ac1]
  - @scalar/api-reference@1.22.17

## 0.0.26

### Patch Changes

- Updated dependencies [7e1d318]
  - @scalar/api-reference@1.22.16

## 0.0.25

### Patch Changes

- Updated dependencies [fc2c90f]
  - @scalar/api-reference@1.22.15

## 0.0.24

### Patch Changes

- Updated dependencies [b8e3f09]
  - @scalar/api-reference@1.22.14

## 0.0.23

### Patch Changes

- Updated dependencies [c05c90e]
- Updated dependencies [2700c5c]
  - @scalar/api-reference@1.22.13

## 0.0.22

### Patch Changes

- Updated dependencies [55398db]
  - @scalar/api-reference@1.22.12

## 0.0.21

### Patch Changes

- Updated dependencies [b24b455]
- Updated dependencies [43e1217]
  - @scalar/api-reference@1.22.11

## 0.0.20

### Patch Changes

- @scalar/api-reference@1.22.10

## 0.0.19

### Patch Changes

- Updated dependencies [6f68b40]
- Updated dependencies [4d31b19]
  - @scalar/api-reference@1.22.9

## 0.0.18

### Patch Changes

- Updated dependencies [24662c3]
  - @scalar/api-reference@1.22.8

## 0.0.17

### Patch Changes

- Updated dependencies [c408cf5]
  - @scalar/api-reference@1.22.7

## 0.0.16

### Patch Changes

- 7e37c84: add scalar tab to nuxt devtools

## 0.0.15

### Patch Changes

- Updated dependencies [cf12a95]
- Updated dependencies [7b37c63]
  - @scalar/api-reference@1.22.6

## 0.0.14

### Patch Changes

- Updated dependencies [d03ab0f]
  - @scalar/api-reference@1.22.5

## 0.0.13

### Patch Changes

- Updated dependencies [adc0693]
  - @scalar/api-reference@1.22.4

## 0.0.12

### Patch Changes

- @scalar/api-reference@1.22.3

## 0.0.11

### Patch Changes

- ad77186: chore: update scalar nuxt changelog

## 0.0.10

### Patch Changes

- @scalar/api-reference@1.22.2

## 0.0.9

### Patch Changes

- da8a9ca: fix: building nuxt in the ci

## 0.0.8

### Patch Changes

- ac85c04: chore: update readme
- c68e7d9: fix: missing scalar vars in nuxt theme

## 0.0.7

### Patch Changes

- 8dc1640: fix: nuxt client commonJs conversion
- Updated dependencies [8dc1640]
  - @scalar/api-reference@1.22.1

## 0.0.6

### Patch Changes

- 22f2858: chore: ran syncpack to update packages
- Updated dependencies [22f2858]
- Updated dependencies [ced76e5]
- Updated dependencies [0e64a36]
- Updated dependencies [3afec45]
  - @scalar/api-reference@1.22.0

## 0.0.5

### Patch Changes

- Updated dependencies [851017a]
  - @scalar/api-reference@1.21.2

## 0.0.4

### Patch Changes

- Updated dependencies [b4abb34]
  - @scalar/api-reference@1.21.1

## 0.0.3

### Patch Changes

- Updated dependencies [51d4997]
  - @scalar/api-reference@1.20.32

## 0.0.2

### Patch Changes

- 4de0ea4: fix: import isses
- Updated dependencies [b903a2f]
  - @scalar/api-reference@1.20.31

## 0.0.1

### Patch Changes

- deabe4c: feat: added nuxt module for api references
- Updated dependencies [deabe4c]
- Updated dependencies [3ba9774]
- Updated dependencies [a14fc32]
- Updated dependencies [3d4d83e]
  - @scalar/api-reference@1.20.30
