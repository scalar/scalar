# @scalar/java-integration

## 0.14.1

### Bundled API Reference

- @scalar/api-reference@1.90.0

No changes in this release.

## 0.14.0

### Bundled API Reference

- @scalar/api-reference@1.89.0

### Minor Changes

- [#11569](https://github.com/scalar/scalar/pull/11569): Add native configuration for hiding third-party AI links in the API Reference operation menu.

### Patch Changes

- [#11546](https://github.com/scalar/scalar/pull/11546): Run Maven artifact signing only during publishing so local installs and CI smoke tests can build unsigned JARs without resolving signing dependencies.

## 0.13.2

### Bundled API Reference

- @scalar/api-reference@1.88.2

No changes in this release.

## 0.13.1

### Bundled API Reference

- @scalar/api-reference@1.88.1

### Patch Changes

- [#11534](https://github.com/scalar/scalar/pull/11534): Declare the API Reference page language from its configured locale so assistive technology can use it from the initial HTML. Default to English when no usable language is configured.

## 0.13.0

### Bundled API Reference

- @scalar/api-reference@1.88.0

### Minor Changes

- [#11472](https://github.com/scalar/scalar/pull/11472): Add an option to treat double-brace variables as literal text when editing and sending requests.

  Fix a request editor save race so reverting a pending edit restores the original value.

### Patch Changes

- [#11468](https://github.com/scalar/scalar/pull/11468): Add Angular HttpClient request examples. Select `angular/httpclient` to generate an injectable Angular service that sends the request.
  Java integrations can select it with `ScalarTarget.ANGULAR` and `ScalarClient.HTTP_CLIENT`.

## 0.12.4

### Bundled API Reference

- @scalar/api-reference@1.87.1

No changes in this release.

## 0.12.3

### Bundled API Reference

- @scalar/api-reference@1.87.0

No changes in this release.

## 0.12.2

### Bundled API Reference

- @scalar/api-reference@1.86.2

No changes in this release.

## 0.12.1

### Bundled API Reference

- @scalar/api-reference@1.86.1

No changes in this release.

## 0.12.0

### Bundled API Reference

- @scalar/api-reference@1.86.0

### Minor Changes

- [#11272](https://github.com/scalar/scalar/pull/11272): Add `trustedLocalOrigins` so explicitly configured development origins can use HTTP for OAuth authorization and bypass remote proxies for API and OAuth requests.

## 0.11.0

### Bundled API Reference

- @scalar/api-reference@1.85.0

### Minor Changes

- [#11234](https://github.com/scalar/scalar/pull/11234): Configure available API Reference HTTP clients with `httpClients`. Use exact client IDs or target wildcards such as `shell/*`. The `defaultHttpClient` option also accepts a client ID string.

  When all available clients are under **More**, such as with `featuredClients: []`, the Client Libraries block omits the empty tab list.

### Patch Changes

- [#11175](https://github.com/scalar/scalar/pull/11175): Deprecate the `withDefaultFonts` configuration option. Scalar no longer loads web fonts, so the option has no effect. It is still accepted, so existing configurations keep working.

## 0.10.1

### Bundled API Reference

- @scalar/api-reference@1.84.0

### Patch Changes

- [#11163](https://github.com/scalar/scalar/pull/11163): Update .NET and Java dependencies while retaining .NET 10/11 and Java 17 support. Keep OpenAPI and Swashbuckle versions aligned with each .NET target, use the current Aspire and native test tooling, and verify both Spring Boot 3 and 4 integrations. Run the Spring Boot 4-built WebMVC and WebFlux release JARs on Spring Boot 3 before publishing.

  The published .NET packages now require these minimum dependency versions:

  - Scalar.Aspire: Aspire.Hosting 17.0.0 and MessagePack 3.1.12. Consumers using Aspire 13 must upgrade to Aspire 17.
  - Scalar.Aws.Lambda: Microsoft.Extensions.DependencyInjection.Abstractions 11.0.0 and Microsoft.Extensions.Options 11.0.0 on both .NET 10 and .NET 11.
  - Scalar.AspNetCore.Swashbuckle: Swashbuckle.AspNetCore.SwaggerGen 11.0.1 and Microsoft.OpenApi 3.11.1 on .NET 11; .NET 10 uses Swashbuckle.AspNetCore.SwaggerGen 10.3.1 and Microsoft.OpenApi 2.13.1.

## 0.10.0

### Bundled API Reference

- @scalar/api-reference@1.83.0

### Minor Changes

- [#11137](https://github.com/scalar/scalar/pull/11137): Add an opt-in ASP.NET Core form naming mode through the API Reference configuration option `multipartNaming: "indexed-dot"`. The body editor, sent requests, and code samples use indexed dotted names such as `Certificates[0].name` for nested fields in multipart and URL-encoded request bodies.

## 0.9.1

### Bundled API Reference

- @scalar/api-reference@1.82.1

No changes in this release.

## 0.9.0

### Bundled API Reference

- @scalar/api-reference@1.82.0

### Minor Changes

- [#11103](https://github.com/scalar/scalar/pull/11103): Support `x-scalar-token-prefix` on header API keys. Generated code examples and outgoing requests add the configured prefix while stored credentials remain unchanged.

### Patch Changes

- [#11143](https://github.com/scalar/scalar/pull/11143): Expose the `showBadgesInSidebar` option in Java, FastAPI, Django Ninja, and .NET integrations so applications can enable sidebar badges. Badges remain hidden by default.

## 0.8.2

### Bundled API Reference

- @scalar/api-reference@1.81.0

No changes in this release.

## 0.8.1

### Bundled API Reference

- @scalar/api-reference@1.80.0

No changes in this release.

## 0.8.0

### Bundled API Reference

- @scalar/api-reference@1.79.0

### Minor Changes

- [#11036](https://github.com/scalar/scalar/pull/11036): Expose `showDefaultClientsWithSdkInstallation` through the Python, Java, and .NET integrations to show built-in HTTP clients alongside SDK installation tabs.
- [#11033](https://github.com/scalar/scalar/pull/11033): Expose the selected code sample client persistence option in .NET, Java, FastAPI, and Django Ninja. Disable it to avoid reading or writing the selected-client local storage key while keeping page-local selection available.

## 0.7.2

### Bundled API Reference

- @scalar/api-reference@1.78.1

No changes in this release.

## 0.7.1

### Bundled API Reference

- @scalar/api-reference@1.78.0

## 0.7.0

### Bundled API Reference

- @scalar/api-reference@1.77.0

### Minor Changes

- [#10825](https://github.com/scalar/scalar/pull/10825): Expose additional UI, code sample, OAuth redirect, and service URL configuration in the Java integrations.
- [#10825](https://github.com/scalar/scalar/pull/10825): Support inline API descriptions, document titles and slugs, and grouped authentication preferences in the Java integrations.

  Escape HTML page titles and preserve configured source URLs while applying inline-content precedence during rendering.

- [#10821](https://github.com/scalar/scalar/pull/10821): Add Spring Boot localization options for locale, text direction, and custom UI translations in WebMVC and WebFlux.
- [#10827](https://github.com/scalar/scalar/pull/10827): Support path-based API Reference navigation and deep-link reloads in Spring WebMVC and WebFlux.

## 0.6.87

### Bundled API Reference

- @scalar/api-reference@1.76.4

## 0.6.86

### Bundled API Reference

- @scalar/api-reference@1.76.3

## 0.6.85

### Bundled API Reference

- @scalar/api-reference@1.76.2

## 0.6.84

### Bundled API Reference

- @scalar/api-reference@1.76.1

## 0.6.83

### Bundled API Reference

- @scalar/api-reference@1.76.0

## 0.6.82

### Bundled API Reference

- @scalar/api-reference@1.75.1

## 0.6.81

### Bundled API Reference

- @scalar/api-reference@1.75.0

## 0.6.80

### Bundled API Reference

- @scalar/api-reference@1.74.0

## 0.6.79

### Bundled API Reference

- @scalar/api-reference@1.73.1

## 0.6.78

### Bundled API Reference

- @scalar/api-reference@1.73.0

## 0.6.77

### Bundled API Reference

- @scalar/api-reference@1.72.4

## 0.6.76

### Bundled API Reference

- @scalar/api-reference@1.72.3

## 0.6.75

### Bundled API Reference

- @scalar/api-reference@1.72.2

## 0.6.74

### Bundled API Reference

- @scalar/api-reference@1.72.1

## 0.6.73

### Bundled API Reference

- @scalar/api-reference@1.72.0

## 0.6.72

### Bundled API Reference

- @scalar/api-reference@1.71.0

## 0.6.71

### Bundled API Reference

- @scalar/api-reference@1.70.0

## 0.6.70

### Bundled API Reference

- @scalar/api-reference@1.69.2

## 0.6.69

### Bundled API Reference

- @scalar/api-reference@1.69.1

## 0.6.68

## 0.6.67

## 0.6.66

## 0.6.65

## 0.6.64

## 0.6.63

## 0.6.62

## 0.6.61

## 0.6.60

## 0.6.59

## 0.6.58

## 0.6.57

## 0.6.56

## 0.6.55

## 0.6.54

## 0.6.53

## 0.6.52

## 0.6.51

## 0.6.50

### Patch Changes

- [#9606](https://github.com/scalar/scalar/pull/9606): Add support for more configuration options: `modelsSectionLabel`, `expandAllSchemaProperties`, `defaultOpenFirstTag`, and `mcp`.
- [#9605](https://github.com/scalar/scalar/pull/9605): Support both Jackson 2.x and Jackson 3.x. The Java integration now resolves the JSON serialization engine from whichever Jackson Databind the host application provides, so a single artifact works on both Jackson 2 and Jackson 3 (e.g. Spring Boot 3 and 4) without dependency conflicts.

## 0.6.49

## 0.6.48

## 0.6.47

## 0.6.46

## 0.6.45

## 0.6.44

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

## 0.6.23

### Patch Changes

- [#8817](https://github.com/scalar/scalar/pull/8817): feat(snippetz): add a Laravel HTTP client plugin for PHP snippets

  Added a new `php/laravel` client generator in `@scalar/snippetz`, including comprehensive request coverage for headers, cookies, auth, query params, JSON, multipart, form-encoded, binary, and fallback bodies.

  Updated generated client registries and schema wiring so the new client is available across Scalar:
  - `@scalar/types` `GROUPED_CLIENTS` / `AVAILABLE_CLIENTS`
  - `@scalar/workspace-store` reference-config schema
  - generated docs and integration client enums

  Updated api-client expectations for the increased total built-in client count.

## 0.6.22

## 0.6.21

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

- **@scalar/api-reference@1.49.0**
  - [#8443](https://github.com/scalar/scalar/pull/8443): fix hash-prefixed basePath routing
  - [#8467](https://github.com/scalar/scalar/pull/8467): feat(api-reference): improve Ask AI button consistency and a11y
  - [#8409](https://github.com/scalar/scalar/pull/8409): feat: lazy rendering
  - [#8442](https://github.com/scalar/scalar/pull/8442): fix object schema descriptions in parameter rendering

## 0.6.9

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.8**
  - [#8425](https://github.com/scalar/scalar/pull/8425): fix auth default OAuth scope fallback
  - [#8416](https://github.com/scalar/scalar/pull/8416): fix: direct css import breaks build in react, vitepress and others
  - [#8417](https://github.com/scalar/scalar/pull/8417): fix: document not defined in SSR environments

## 0.6.8

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.7**

## 0.6.7

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.6**
  - [#8414](https://github.com/scalar/scalar/pull/8414): fix(api-reference): limit height of example response descriptions

## 0.6.6

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.5**
  - [#8406](https://github.com/scalar/scalar/pull/8406): feat: x-order
  - [#8097](https://github.com/scalar/scalar/pull/8097): fix: lazy load compositions
  - [#8380](https://github.com/scalar/scalar/pull/8380): feat(api-reference): render `<a>` HTML tag for `documentDownloadType: direct`

## 0.6.5

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.4**

## 0.6.4

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.3**
  - [#8257](https://github.com/scalar/scalar/pull/8257): fix: display the referenced name
  - [#8253](https://github.com/scalar/scalar/pull/8253): feat(api-reference): support propertyNames enum for additionalProperties
  - [#8385](https://github.com/scalar/scalar/pull/8385): fix: relative / invalid URLs being passed to open MCP registration flow
  - [#8391](https://github.com/scalar/scalar/pull/8391): Create instant MCP in the dashboard in localhost

## 0.6.3

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.2**
  - [#8381](https://github.com/scalar/scalar/pull/8381): feat: add mcp config support
  - [#8375](https://github.com/scalar/scalar/pull/8375): feat(api-reference): export lazy bus queue helper
  - [#8370](https://github.com/scalar/scalar/pull/8370): fix: hide the authentication panel when test requests are disabled

## 0.6.2

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.1**
  - [#8288](https://github.com/scalar/scalar/pull/8288): fix: add consistent border to schema composition components
  - [#8348](https://github.com/scalar/scalar/pull/8348): fix(api-reference): bump dev tools z index for themes
  - [#8366](https://github.com/scalar/scalar/pull/8366): fix(components): clean up search components and add snapshots

## 0.6.1

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.0**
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

## 0.5.63

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.4**
  - [#8330](https://github.com/scalar/scalar/pull/8330): fix: use ref name only as a fallback

## 0.5.62

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.3**
  - [#8298](https://github.com/scalar/scalar/pull/8298): feat(api-reference): show explicit no-content response tabs for defined response keys
  - [#8313](https://github.com/scalar/scalar/pull/8313): chore: resolve schemas on demand

## 0.5.61

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.2**

## 0.5.60

### Patch Changes

- [#8284](https://github.com/scalar/scalar/pull/8284): feat(java): relative paths for assets in scalar-webmvc

#### Updated Dependencies

- **@scalar/api-reference@1.46.1**
  - [#8294](https://github.com/scalar/scalar/pull/8294): default createAnySecurityScheme to false and fix index clamp issue

## 0.5.59

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.0**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps
  - [#8283](https://github.com/scalar/scalar/pull/8283): fix: scrollToLazy can not find id when the browser is busy

## 0.5.58

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.45.0**
  - [#8255](https://github.com/scalar/scalar/pull/8255): fix: correctly handle circular references when deep resolving references
  - [#8279](https://github.com/scalar/scalar/pull/8279): fix(api-references): css collision on ask ai input
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

## 0.5.57

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.27**
  - [#8274](https://github.com/scalar/scalar/pull/8274): feat(agent): add config to hide search api
  - [#8260](https://github.com/scalar/scalar/pull/8260): feat: update developer tools

## 0.5.56

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.26**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: slugs for headings with nested content
  - [#8248](https://github.com/scalar/scalar/pull/8248): chore: correctly display header in classic layout
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: always show the schema type
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: nest description headings in the sidebar
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: add option to open first tag by default

## 0.5.55

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.25**

## 0.5.54

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.24**

## 0.5.53

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.23**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

## 0.5.52

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.22**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

## 0.5.51

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.21**
  - [#8164](https://github.com/scalar/scalar/pull/8164): fix: remove duplicate examples
  - [#8186](https://github.com/scalar/scalar/pull/8186): feat(api-reference): export new helpers
  - [#8174](https://github.com/scalar/scalar/pull/8174): feat: add `createAnySecurityScheme` config option to control generic auth scheme creation

## 0.5.50

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.20**
  - [#8159](https://github.com/scalar/scalar/pull/8159): fix: do not mutate document after ingress
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

## 0.5.49

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.19**
  - [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering

## 0.5.48

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.18**
  - [#8109](https://github.com/scalar/scalar/pull/8109): feat: keep the sidebar scrolled near the top
  - [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right
  - [#8121](https://github.com/scalar/scalar/pull/8121): chore: moved client plugin types to oas-utils so they can be shared

## 0.5.47

### Patch Changes

- [#8104](https://github.com/scalar/scalar/pull/8104): feat: agent scalar configuration

#### Updated Dependencies

- **@scalar/api-reference@1.44.17**
  - [#8094](https://github.com/scalar/scalar/pull/8094): feat: open client to the correct example name

## 0.5.46

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.16**
  - [#8081](https://github.com/scalar/scalar/pull/8081): feat(components): improve ScalarCodeBlock copy UI
  - [#8098](https://github.com/scalar/scalar/pull/8098): fix(api-reference): revert stacking context for toolbar
  - [#8086](https://github.com/scalar/scalar/pull/8086): fix(api-reference): inconsistent styles throughout api-reference

## 0.5.45

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.15**

## 0.5.44

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.14**
  - [#8025](https://github.com/scalar/scalar/pull/8025): fix: use flex-start instead of start for better browser support
  - [#8056](https://github.com/scalar/scalar/pull/8056): fix: hideModels not applying correctly

## 0.5.43

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.13**

## 0.5.42

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.12**
  - [#8035](https://github.com/scalar/scalar/pull/8035): fix: correctly resolve and validate refs

## 0.5.41

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.11**

## 0.5.40

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.10**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

## 0.5.39

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.9**

## 0.5.38

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.8**
  - [#8018](https://github.com/scalar/scalar/pull/8018): fix(agent): clickout close events

## 0.5.37

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.7**
  - [#8017](https://github.com/scalar/scalar/pull/8017): fix: remove agent tooltip

## 0.5.36

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.6**
  - [#8010](https://github.com/scalar/scalar/pull/8010): fix: use proper computed property

## 0.5.35

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.5**
  - [#8007](https://github.com/scalar/scalar/pull/8007): fix: use correct composition data for oneOf property
  - [#8006](https://github.com/scalar/scalar/pull/8006): fix(agent): safari fieldsizing fallback

## 0.5.34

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

## 0.5.33

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.3**

## 0.5.32

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.2**

## 0.5.31

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.1**
  - [#7961](https://github.com/scalar/scalar/pull/7961): fix(agent): make agent ui responsive
  - [#7967](https://github.com/scalar/scalar/pull/7967): fix(agent): remove ui jump on uploading document

## 0.5.30

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost
  - [#7932](https://github.com/scalar/scalar/pull/7932): feat: use getExample in the references responses
  - [#7931](https://github.com/scalar/scalar/pull/7931): fix(api-reference): account for custom header and sidebar

## 0.5.29

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.17**

## 0.5.28

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.16**
  - [#7901](https://github.com/scalar/scalar/pull/7901): fix(api-reference): don't flex schema enum label

## 0.5.27

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.15**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

## 0.5.26

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.14**

## 0.5.25

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.13**

## 0.5.24

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.12**
  - [#7850](https://github.com/scalar/scalar/pull/7850): fix: remove unused workspace config
  - [#7819](https://github.com/scalar/scalar/pull/7819): feat: hide responses without content

## 0.5.23

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.11**

## 0.5.22

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.10**
  - [#7820](https://github.com/scalar/scalar/pull/7820): fix: correctly restore the auth from persistance
  - [#7814](https://github.com/scalar/scalar/pull/7814): fix: additional properties generate invalid example

## 0.5.21

### Patch Changes

- [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

#### Updated Dependencies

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

## 0.5.20

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.8**

## 0.5.19

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.7**
  - [#7751](https://github.com/scalar/scalar/pull/7751): fix: auth persistence

## 0.5.18

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.6**
  - [#7761](https://github.com/scalar/scalar/pull/7761): fix: update the hooks when the configuration changes

## 0.5.17

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.5**
  - [#7745](https://github.com/scalar/scalar/pull/7745): fix: add nested array support to references
  - [#7752](https://github.com/scalar/scalar/pull/7752): Export Auth component
  - [#7746](https://github.com/scalar/scalar/pull/7746): fix: allow trailing slashes in path
  - [#7742](https://github.com/scalar/scalar/pull/7742): feat: export auth component + proxy fix

## 0.5.16

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.4**
  - [#7678](https://github.com/scalar/scalar/pull/7678): chore: add test for tagSorter
  - [#7693](https://github.com/scalar/scalar/pull/7693): feat: markdown default line height
  - [#7730](https://github.com/scalar/scalar/pull/7730): fix: ensure path params work on the client

## 0.5.15

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.3**

## 0.5.14

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.2**

## 0.5.13

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.1**
  - [#7673](https://github.com/scalar/scalar/pull/7673): fix: pass in reactive auth config to client

## 0.5.12

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.0**
  - [#7661](https://github.com/scalar/scalar/pull/7661): feat: api client v2 integration

## 0.5.11

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.42.0**
  - [#7605](https://github.com/scalar/scalar/pull/7605): feat: api client v2 integration

## 0.5.10

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.41.1**

## 0.5.9

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.41.0**
  - [#7633](https://github.com/scalar/scalar/pull/7633): feat(api-reference): support rendering custom components for paths
  - [#7583](https://github.com/scalar/scalar/pull/7583): feat: show empty schema message for object with no properties
  - [#7597](https://github.com/scalar/scalar/pull/7597): fix: show more button appears even if tags don't have any children

## 0.5.8

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.40.9**

## 0.5.7

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.40.8**
  - [#7577](https://github.com/scalar/scalar/pull/7577): fix(api-reference): add padding to card intro in callbacks
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

## 0.5.6

### Patch Changes

- [#7548](https://github.com/scalar/scalar/pull/7548): FINALLY fixed the maven publish job

#### Updated Dependencies

- **@scalar/api-reference@1.40.7**
  - [#7575](https://github.com/scalar/scalar/pull/7575): feat: add support for object examples + hide body when empty
  - [#7550](https://github.com/scalar/scalar/pull/7550): Fix content width in mobile layout

## 0.5.5

### Patch Changes

- [#7512](https://github.com/scalar/scalar/pull/7512) [`4e188bb`](https://github.com/scalar/scalar/commit/4e188bbeaeb1dbc9f2d0318ab92dddbf69f6400a) Thanks [@xC0dex](https://github.com/xC0dex)! - fix maven publish

- Updated dependencies []:
  - @scalar/api-reference@1.40.6

## 0.5.4

### Patch Changes

- Updated dependencies []:
  - @scalar/api-reference@1.40.5

## 0.5.3

### Patch Changes

- Updated dependencies [[`2b46ee2`](https://github.com/scalar/scalar/commit/2b46ee2773023ca348e8691e1123970ca58090e5)]:
  - @scalar/api-reference@1.40.4

## 0.5.2

### Patch Changes

- Updated dependencies [[`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a)]:
  - @scalar/api-reference@1.40.3

## 0.5.1

### Patch Changes

- [#7480](https://github.com/scalar/scalar/pull/7480) [`5cb78d5`](https://github.com/scalar/scalar/commit/5cb78d535802e8107d970373eb4d78b0d367b8ce) Thanks [@xC0dex](https://github.com/xC0dex)! - fix CI publish

- Updated dependencies [[`08d137a`](https://github.com/scalar/scalar/commit/08d137a1d9172bd51a9a401fb0101ddf90d3b1a8), [`f446bbc`](https://github.com/scalar/scalar/commit/f446bbc0b8aec7fa7314603fd48471f06c1318d5), [`b77fa53`](https://github.com/scalar/scalar/commit/b77fa5356a1ad51766b6dd6b20e10c408924a8ff)]:
  - @scalar/api-reference@1.40.2

## 0.5.0

### Minor Changes

- [#7376](https://github.com/scalar/scalar/pull/7376) [`0b85d74`](https://github.com/scalar/scalar/commit/0b85d7491be2eb7306917adf559983d9ab40d2db) Thanks [@xC0dex](https://github.com/xC0dex)! - feat: separate modules for Spring Boot. Please checkout our new documentation!

### Patch Changes

- Updated dependencies [[`9342adc`](https://github.com/scalar/scalar/commit/9342adcd76e26a8e5eff75c1a2abee2c207b1487), [`62b5210`](https://github.com/scalar/scalar/commit/62b521092bafeb8e83e79222e13378c4a19defc8), [`425d8e1`](https://github.com/scalar/scalar/commit/425d8e1aaac26a6ec9a781431e1076ee4db3d027), [`294f9fc`](https://github.com/scalar/scalar/commit/294f9fc6cfd43cdab110deb1c851883509bc2b84)]:
  - @scalar/api-reference@1.40.1
