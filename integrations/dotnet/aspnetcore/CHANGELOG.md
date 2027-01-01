# @scalar/aspnetcore

## 3.6.1

### Bundled API Reference

- @scalar/api-reference@1.90.0

No changes in this release.

## 3.6.0

### Bundled API Reference

- @scalar/api-reference@1.89.0

### Minor Changes

- [#11569](https://github.com/scalar/scalar/pull/11569): Add native configuration for hiding third-party AI links in the API Reference operation menu.

### Patch Changes

- [#11575](https://github.com/scalar/scalar/pull/11575): HTML-encode API reference page titles after inserting the document name in ASP.NET Core, AWS Lambda, and Azure Functions.

## 3.5.2

### Bundled API Reference

- @scalar/api-reference@1.88.2

No changes in this release.

## 3.5.1

### Bundled API Reference

- @scalar/api-reference@1.88.1

### Patch Changes

- [#11534](https://github.com/scalar/scalar/pull/11534): Declare the API Reference page language from its configured locale so assistive technology can use it from the initial HTML. Default to English when no usable language is configured.

## 3.5.0

### Bundled API Reference

- @scalar/api-reference@1.88.0

### Minor Changes

- [#11472](https://github.com/scalar/scalar/pull/11472): Add an option to treat double-brace variables as literal text when editing and sending requests.

  Fix a request editor save race so reverting a pending edit restores the original value.

## 3.4.4

### Bundled API Reference

- @scalar/api-reference@1.87.1

### Patch Changes

- [#11447](https://github.com/scalar/scalar/pull/11447): Expose the Elysia.js, Fastify, and Halloween themes and add properties and fluent methods for the `DefaultOpenFirstTag`, `ModelsSectionLabel`, `SchemaKeyboardNav`, and `DefaultRequestBodyView` options in the .NET integrations.

## 3.4.3

### Bundled API Reference

- @scalar/api-reference@1.87.0

No changes in this release.

## 3.4.2

### Bundled API Reference

- @scalar/api-reference@1.86.2

No changes in this release.

## 3.4.1

### Bundled API Reference

- @scalar/api-reference@1.86.1

No changes in this release.

## 3.4.0

### Bundled API Reference

- @scalar/api-reference@1.86.0

### Minor Changes

- [#11272](https://github.com/scalar/scalar/pull/11272): Add `trustedLocalOrigins` so explicitly configured development origins can use HTTP for OAuth authorization and bypass remote proxies for API and OAuth requests.

## 3.3.0

### Bundled API Reference

- @scalar/api-reference@1.85.0

### Minor Changes

- [#11234](https://github.com/scalar/scalar/pull/11234): Configure available API Reference HTTP clients with `httpClients`. Use exact client IDs or target wildcards such as `shell/*`. The `defaultHttpClient` option also accepts a client ID string.

  When all available clients are under **More**, such as with `featuredClients: []`, the Client Libraries block omits the empty tab list.

### Patch Changes

- [#11175](https://github.com/scalar/scalar/pull/11175): Deprecate the `withDefaultFonts` configuration option. Scalar no longer loads web fonts, so the option has no effect. It is still accepted, so existing configurations keep working.

## 3.2.1

### Bundled API Reference

- @scalar/api-reference@1.84.0

### Patch Changes

- [#11163](https://github.com/scalar/scalar/pull/11163): Update .NET and Java dependencies while retaining .NET 10/11 and Java 17 support. Keep OpenAPI and Swashbuckle versions aligned with each .NET target, use the current Aspire and native test tooling, and verify both Spring Boot 3 and 4 integrations. Run the Spring Boot 4-built WebMVC and WebFlux release JARs on Spring Boot 3 before publishing.

  The published .NET packages now require these minimum dependency versions:

  - Scalar.Aspire: Aspire.Hosting 17.0.0 and MessagePack 3.1.12. Consumers using Aspire 13 must upgrade to Aspire 17.
  - Scalar.Aws.Lambda: Microsoft.Extensions.DependencyInjection.Abstractions 11.0.0 and Microsoft.Extensions.Options 11.0.0 on both .NET 10 and .NET 11.
  - Scalar.AspNetCore.Swashbuckle: Swashbuckle.AspNetCore.SwaggerGen 11.0.1 and Microsoft.OpenApi 3.11.1 on .NET 11; .NET 10 uses Swashbuckle.AspNetCore.SwaggerGen 10.3.1 and Microsoft.OpenApi 2.13.1.

## 3.2.0

### Bundled API Reference

- @scalar/api-reference@1.83.0

### Minor Changes

- [#11137](https://github.com/scalar/scalar/pull/11137): Add an opt-in ASP.NET Core form naming mode through the API Reference configuration option `multipartNaming: "indexed-dot"`. The body editor, sent requests, and code samples use indexed dotted names such as `Certificates[0].name` for nested fields in multipart and URL-encoded request bodies.

## 3.1.1

### Bundled API Reference

- @scalar/api-reference@1.82.1

No changes in this release.

## 3.1.0

### Bundled API Reference

- @scalar/api-reference@1.82.0

### Minor Changes

- [#11103](https://github.com/scalar/scalar/pull/11103): Support `x-scalar-token-prefix` on header API keys. Generated code examples and outgoing requests add the configured prefix while stored credentials remain unchanged.

### Patch Changes

- [#11143](https://github.com/scalar/scalar/pull/11143): Expose the `showBadgesInSidebar` option in Java, FastAPI, Django Ninja, and .NET integrations so applications can enable sidebar badges. Badges remain hidden by default.

## 3.0.2

### Bundled API Reference

- @scalar/api-reference@1.81.0

No changes in this release.

## 3.0.1

### Bundled API Reference

- @scalar/api-reference@1.80.0

No changes in this release.

## 3.0.0

### Bundled API Reference

- @scalar/api-reference@1.79.0

### Major Changes

- [#10975](https://github.com/scalar/scalar/pull/10975): feat!: drop .NET 8 and .NET 9 support (both reached end of support on November 10, 2026); packages now target .NET 10 and later

### Minor Changes

- [#11036](https://github.com/scalar/scalar/pull/11036): Expose `showDefaultClientsWithSdkInstallation` through the Python, Java, and .NET integrations to show built-in HTTP clients alongside SDK installation tabs.
- [#11033](https://github.com/scalar/scalar/pull/11033): Expose the selected code sample client persistence option in .NET, Java, FastAPI, and Django Ninja. Disable it to avoid reading or writing the selected-client local storage key while keeping page-local selection available.

## 2.21.0

### Bundled API Reference

- @scalar/api-reference@1.78.1

### Minor Changes

- [#10974](https://github.com/scalar/scalar/pull/10974): feat: add .NET 11 support (`net11.0` target framework)

## 2.20.0

### Bundled API Reference

- @scalar/api-reference@1.78.0

### Minor Changes

- [#10731](https://github.com/scalar/scalar/pull/10731): Support OpenID Connect flow defaults, including client ID, selected scopes, and PKCE, after discovery. Prefer a sole configured flow while retaining other discovered flows. Add typed OpenID Connect authentication configuration for .NET.

## 2.19.0

### Bundled API Reference

- @scalar/api-reference@1.77.0

### Minor Changes

- [#10728](https://github.com/scalar/scalar/pull/10728): Add per-document authentication overrides merged with global defaults and an optional security scheme allowlist for the authentication UI.

## 2.18.7

### Bundled API Reference

- @scalar/api-reference@1.76.4

## 2.18.6

### Bundled API Reference

- @scalar/api-reference@1.76.3

## 2.18.5

### Bundled API Reference

- @scalar/api-reference@1.76.2

## 2.18.4

### Bundled API Reference

- @scalar/api-reference@1.76.1

## 2.18.3

### Bundled API Reference

- @scalar/api-reference@1.76.0

## 2.18.2

### Bundled API Reference

- @scalar/api-reference@1.75.1

## 2.18.1

### Bundled API Reference

- @scalar/api-reference@1.75.0

## 2.18.0

### Bundled API Reference

- @scalar/api-reference@1.74.0

### Minor Changes

- [#10521](https://github.com/scalar/scalar/pull/10521): Add native configuration and fluent helpers for OAuth2 device authorization flows.
- [#10519](https://github.com/scalar/scalar/pull/10519): Add ShowExtensions and WithShowExtensions to display selected specification extensions from .NET integrations.
- [#10517](https://github.com/scalar/scalar/pull/10517): Add FeaturedClients and WithFeaturedClients to configure which HTTP clients appear as tabs in the Client Libraries block, in order.
- [#10520](https://github.com/scalar/scalar/pull/10520): Add native .NET localization options for locale, text direction, and nested translation overrides in the API Reference and embedded API Client.
- [#10518](https://github.com/scalar/scalar/pull/10518): Expose schema display controls in the shared .NET options: model names, visible request body properties, parameter expansion, and nested schema expansion.

## 2.17.15

### Bundled API Reference

- @scalar/api-reference@1.73.1

## 2.17.14

### Bundled API Reference

- @scalar/api-reference@1.73.0

## 2.17.13

### Bundled API Reference

- @scalar/api-reference@1.72.4

## 2.17.12

### Bundled API Reference

- @scalar/api-reference@1.72.3

## 2.17.11

### Bundled API Reference

- @scalar/api-reference@1.72.2

## 2.17.10

### Bundled API Reference

- @scalar/api-reference@1.72.1

## 2.17.9

### Bundled API Reference

- @scalar/api-reference@1.72.0

## 2.17.8

### Bundled API Reference

- @scalar/api-reference@1.71.0

## 2.17.7

### Bundled API Reference

- @scalar/api-reference@1.70.0

## 2.17.6

### Bundled API Reference

- @scalar/api-reference@1.69.2

## 2.17.5

### Bundled API Reference

- @scalar/api-reference@1.69.1

## 2.17.4

## 2.17.3

## 2.17.2

## 2.17.1

## 2.17.0

### Minor Changes

- [#9928](https://github.com/scalar/scalar/pull/9928): Add async parameter overloads to MapScalarApiReference, so async services can be used to configure options.

## 2.16.20

## 2.16.19

## 2.16.18

## 2.16.17

## 2.16.16

## 2.16.15

## 2.16.14

## 2.16.13

## 2.16.12

## 2.16.11

### Patch Changes

- [#9620](https://github.com/scalar/scalar/pull/9620): chore: extract the hosting-agnostic HTML/static-asset rendering core into the shared project so it can be reused across .NET integrations. No public API or behavior change for `Scalar.AspNetCore`.

## 2.16.10

## 2.16.9

## 2.16.8

## 2.16.7

## 2.16.6

## 2.16.5

## 2.16.4

## 2.16.3

## 2.16.2

## 2.16.1

## 2.16.0

### Minor Changes

- [#9413](https://github.com/scalar/scalar/pull/9413): feat(dotnet): add AsyncAPI document support

  Adds `AddAsyncApiDocument`, `AddAsyncApiDocuments`, and `WithAsyncApiRoutePattern` so AsyncAPI documents can be registered alongside OpenAPI documents in the same Scalar API Reference. AsyncAPI documents use a separate default route pattern (`/asyncapi/{documentName}.json`) that is resolved lazily at configuration time.

## 2.15.3

## 2.15.2

## 2.15.1

## 2.15.0

### Minor Changes

- [#9240](https://github.com/scalar/scalar/pull/9240): Support cryptographic nonce for script tags, with automatic per-request generation via the parameterless `WithNonce()` extension.

## 2.14.15

## 2.14.14

## 2.14.13

## 2.14.12

## 2.14.11

## 2.14.10

## 2.14.9

## 2.14.8

## 2.14.7

## 2.14.6

## 2.14.5

## 2.14.4

## 2.14.3

## 2.14.2

## 2.14.1

## 2.14.0

### Minor Changes

- [#8826](https://github.com/scalar/scalar/pull/8826): Support marking endpoints as deprecated via DeprecatedAttribute

### Patch Changes

- [#8817](https://github.com/scalar/scalar/pull/8817): feat(snippetz): add a Laravel HTTP client plugin for PHP snippets

  Added a new `php/laravel` client generator in `@scalar/snippetz`, including comprehensive request coverage for headers, cookies, auth, query params, JSON, multipart, form-encoded, binary, and fallback bodies.

  Updated generated client registries and schema wiring so the new client is available across Scalar:
  - `@scalar/types` `GROUPED_CLIENTS` / `AVAILABLE_CLIENTS`
  - `@scalar/workspace-store` reference-config schema
  - generated docs and integration client enums

  Updated api-client expectations for the increased total built-in client count.

## 2.13.22

## 2.13.21

## 2.13.20

## 2.13.19

### Patch Changes

- [#8640](https://github.com/scalar/scalar/pull/8640): fix(aspire,aspnetcore): support mcp disabled configuration

## 2.13.18

## 2.13.17

## 2.13.16

## 2.13.15

## 2.13.14

## 2.13.13

## 2.13.12

## 2.13.11

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 2.13.10

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.49.0**
  - [#8443](https://github.com/scalar/scalar/pull/8443): fix hash-prefixed basePath routing
  - [#8467](https://github.com/scalar/scalar/pull/8467): feat(api-reference): improve Ask AI button consistency and a11y
  - [#8409](https://github.com/scalar/scalar/pull/8409): feat: lazy rendering
  - [#8442](https://github.com/scalar/scalar/pull/8442): fix object schema descriptions in parameter rendering

## 2.13.9

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.8**
  - [#8425](https://github.com/scalar/scalar/pull/8425): fix auth default OAuth scope fallback
  - [#8416](https://github.com/scalar/scalar/pull/8416): fix: direct css import breaks build in react, vitepress and others
  - [#8417](https://github.com/scalar/scalar/pull/8417): fix: document not defined in SSR environments

## 2.13.8

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.7**

## 2.13.7

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.6**
  - [#8414](https://github.com/scalar/scalar/pull/8414): fix(api-reference): limit height of example response descriptions

- **@scalar/dotnet-shared@0.2.0**

## 2.13.6

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.5**
  - [#8406](https://github.com/scalar/scalar/pull/8406): feat: x-order
  - [#8097](https://github.com/scalar/scalar/pull/8097): fix: lazy load compositions
  - [#8380](https://github.com/scalar/scalar/pull/8380): feat(api-reference): render `<a>` HTML tag for `documentDownloadType: direct`

- **@scalar/dotnet-shared@0.2.0**

## 2.13.5

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.4**

## 2.13.4

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.3**
  - [#8257](https://github.com/scalar/scalar/pull/8257): fix: display the referenced name
  - [#8253](https://github.com/scalar/scalar/pull/8253): feat(api-reference): support propertyNames enum for additionalProperties
  - [#8385](https://github.com/scalar/scalar/pull/8385): fix: relative / invalid URLs being passed to open MCP registration flow
  - [#8391](https://github.com/scalar/scalar/pull/8391): Create instant MCP in the dashboard in localhost

- **@scalar/dotnet-shared@0.2.0**

## 2.13.3

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.2**
  - [#8381](https://github.com/scalar/scalar/pull/8381): feat: add mcp config support
  - [#8375](https://github.com/scalar/scalar/pull/8375): feat(api-reference): export lazy bus queue helper
  - [#8370](https://github.com/scalar/scalar/pull/8370): fix: hide the authentication panel when test requests are disabled

- **@scalar/dotnet-shared@0.2.0**

## 2.13.2

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.1**
  - [#8288](https://github.com/scalar/scalar/pull/8288): fix: add consistent border to schema composition components
  - [#8348](https://github.com/scalar/scalar/pull/8348): fix(api-reference): bump dev tools z index for themes
  - [#8366](https://github.com/scalar/scalar/pull/8366): fix(components): clean up search components and add snapshots

## 2.13.1

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.0**
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

## 2.13.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.47.0**
  - [#8340](https://github.com/scalar/scalar/pull/8340): fix: delay when clicking "show more" button
  - [#8340](https://github.com/scalar/scalar/pull/8340): refactor(api-reference): update AgentScalarDrawer
  - [#8340](https://github.com/scalar/scalar/pull/8340): chore: enable perf logs only for dev environment
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/dotnet-shared@0.2.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 2.12.54

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.4**
  - [#8330](https://github.com/scalar/scalar/pull/8330): fix: use ref name only as a fallback

## 2.12.53

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.3**
  - [#8298](https://github.com/scalar/scalar/pull/8298): feat(api-reference): show explicit no-content response tabs for defined response keys
  - [#8313](https://github.com/scalar/scalar/pull/8313): chore: resolve schemas on demand

- **@scalar/dotnet-shared@0.1.3**

## 2.12.52

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.2**

## 2.12.51

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.1**
  - [#8294](https://github.com/scalar/scalar/pull/8294): default createAnySecurityScheme to false and fix index clamp issue

- **@scalar/dotnet-shared@0.1.3**

## 2.12.50

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.0**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps
  - [#8283](https://github.com/scalar/scalar/pull/8283): fix: scrollToLazy can not find id when the browser is busy

## 2.12.49

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.45.0**
  - [#8255](https://github.com/scalar/scalar/pull/8255): fix: correctly handle circular references when deep resolving references
  - [#8279](https://github.com/scalar/scalar/pull/8279): fix(api-references): css collision on ask ai input
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

## 2.12.48

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.27**
  - [#8274](https://github.com/scalar/scalar/pull/8274): feat(agent): add config to hide search api
  - [#8260](https://github.com/scalar/scalar/pull/8260): feat: update developer tools

- **@scalar/dotnet-shared@0.1.3**

## 2.12.47

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.26**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: slugs for headings with nested content
  - [#8248](https://github.com/scalar/scalar/pull/8248): chore: correctly display header in classic layout
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: always show the schema type
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: nest description headings in the sidebar
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: add option to open first tag by default

- **@scalar/dotnet-shared@0.1.3**

## 2.12.46

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.25**

## 2.12.45

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.24**

## 2.12.44

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.23**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/dotnet-shared@0.1.3**

## 2.12.43

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.22**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/dotnet-shared@0.1.3**

## 2.12.42

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.21**
  - [#8164](https://github.com/scalar/scalar/pull/8164): fix: remove duplicate examples
  - [#8186](https://github.com/scalar/scalar/pull/8186): feat(api-reference): export new helpers
  - [#8174](https://github.com/scalar/scalar/pull/8174): feat: add `createAnySecurityScheme` config option to control generic auth scheme creation

- **@scalar/dotnet-shared@0.1.3**

## 2.12.41

### Patch Changes

- [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

#### Updated Dependencies

- **@scalar/api-reference@1.44.20**
  - [#8159](https://github.com/scalar/scalar/pull/8159): fix: do not mutate document after ingress
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/dotnet-shared@0.1.3**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

## 2.12.40

### Patch Changes

- [#8102](https://github.com/scalar/scalar/pull/8102): feat: agent scalar configuration

#### Updated Dependencies

- **@scalar/dotnet-shared@0.1.2**
  - [#8102](https://github.com/scalar/scalar/pull/8102): feat: agent scalar configuration

- **@scalar/api-reference@1.44.19**
  - [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering

## 2.12.39

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.18**
  - [#8109](https://github.com/scalar/scalar/pull/8109): feat: keep the sidebar scrolled near the top
  - [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right
  - [#8121](https://github.com/scalar/scalar/pull/8121): chore: moved client plugin types to oas-utils so they can be shared

## 2.12.38

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.17**
  - [#8094](https://github.com/scalar/scalar/pull/8094): feat: open client to the correct example name

## 2.12.37

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.16**
  - [#8081](https://github.com/scalar/scalar/pull/8081): feat(components): improve ScalarCodeBlock copy UI
  - [#8098](https://github.com/scalar/scalar/pull/8098): fix(api-reference): revert stacking context for toolbar
  - [#8086](https://github.com/scalar/scalar/pull/8086): fix(api-reference): inconsistent styles throughout api-reference

## 2.12.36

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.15**

## 2.12.35

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.14**
  - [#8025](https://github.com/scalar/scalar/pull/8025): fix: use flex-start instead of start for better browser support
  - [#8056](https://github.com/scalar/scalar/pull/8056): fix: hideModels not applying correctly

## 2.12.34

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.13**

## 2.12.33

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.12**
  - [#8035](https://github.com/scalar/scalar/pull/8035): fix: correctly resolve and validate refs

## 2.12.32

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.11**

## 2.12.31

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.10**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

- **@scalar/dotnet-shared@0.1.1**

## 2.12.30

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.9**

## 2.12.29

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.8**
  - [#8018](https://github.com/scalar/scalar/pull/8018): fix(agent): clickout close events

## 2.12.28

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.7**
  - [#8017](https://github.com/scalar/scalar/pull/8017): fix: remove agent tooltip

## 2.12.27

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.6**
  - [#8010](https://github.com/scalar/scalar/pull/8010): fix: use proper computed property

## 2.12.26

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.5**
  - [#8007](https://github.com/scalar/scalar/pull/8007): fix: use correct composition data for oneOf property
  - [#8006](https://github.com/scalar/scalar/pull/8006): fix(agent): safari fieldsizing fallback

## 2.12.25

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

- **@scalar/dotnet-shared@0.1.1**

## 2.12.24

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.3**

## 2.12.23

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.2**

## 2.12.22

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.1**
  - [#7961](https://github.com/scalar/scalar/pull/7961): fix(agent): make agent ui responsive
  - [#7967](https://github.com/scalar/scalar/pull/7967): fix(agent): remove ui jump on uploading document

## 2.12.21

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost
  - [#7932](https://github.com/scalar/scalar/pull/7932): feat: use getExample in the references responses
  - [#7931](https://github.com/scalar/scalar/pull/7931): fix(api-reference): account for custom header and sidebar

- **@scalar/dotnet-shared@0.1.1**

## 2.12.20

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.17**

## 2.12.19

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.16**
  - [#7901](https://github.com/scalar/scalar/pull/7901): fix(api-reference): don't flex schema enum label

## 2.12.18

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.15**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

- **@scalar/dotnet-shared@0.1.1**

## 2.12.17

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.14**

## 2.12.16

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.13**

- **@scalar/dotnet-shared@0.1.1**

## 2.12.15

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.12**
  - [#7850](https://github.com/scalar/scalar/pull/7850): fix: remove unused workspace config
  - [#7819](https://github.com/scalar/scalar/pull/7819): feat: hide responses without content

## 2.12.14

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.11**

- **@scalar/dotnet-shared@0.1.1**

## 2.12.13

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.10**
  - [#7820](https://github.com/scalar/scalar/pull/7820): fix: correctly restore the auth from persistance
  - [#7814](https://github.com/scalar/scalar/pull/7814): fix: additional properties generate invalid example

## 2.12.12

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

## 2.12.11

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.8**

## 2.12.10

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.7**
  - [#7751](https://github.com/scalar/scalar/pull/7751): fix: auth persistence

- **@scalar/dotnet-shared@0.1.1**

## 2.12.9

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.6**
  - [#7761](https://github.com/scalar/scalar/pull/7761): fix: update the hooks when the configuration changes

## 2.12.8

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.5**
  - [#7745](https://github.com/scalar/scalar/pull/7745): fix: add nested array support to references
  - [#7752](https://github.com/scalar/scalar/pull/7752): Export Auth component
  - [#7746](https://github.com/scalar/scalar/pull/7746): fix: allow trailing slashes in path
  - [#7742](https://github.com/scalar/scalar/pull/7742): feat: export auth component + proxy fix

## 2.12.7

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.4**
  - [#7678](https://github.com/scalar/scalar/pull/7678): chore: add test for tagSorter
  - [#7693](https://github.com/scalar/scalar/pull/7693): feat: markdown default line height
  - [#7730](https://github.com/scalar/scalar/pull/7730): fix: ensure path params work on the client

- **@scalar/dotnet-shared@0.1.1**

## 2.12.6

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.3**

## 2.12.5

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.2**

## 2.12.4

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.1**
  - [#7673](https://github.com/scalar/scalar/pull/7673): fix: pass in reactive auth config to client

## 2.12.3

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.0**
  - [#7661](https://github.com/scalar/scalar/pull/7661): feat: api client v2 integration

- **@scalar/dotnet-shared@0.1.1**

## 2.12.2

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.42.0**
  - [#7605](https://github.com/scalar/scalar/pull/7605): feat: api client v2 integration

- **@scalar/dotnet-shared@0.1.1**

## 2.12.1

### Patch Changes

#### Updated Dependencies

- **@scalar/dotnet-shared@0.1.1**

- **@scalar/api-reference@1.41.1**

## 2.12.0

### Minor Changes

- [#7648](https://github.com/scalar/scalar/pull/7648): remove obsolete `EndpointPathPrefix` property

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.41.0**
  - [#7633](https://github.com/scalar/scalar/pull/7633): feat(api-reference): support rendering custom components for paths
  - [#7583](https://github.com/scalar/scalar/pull/7583): feat: show empty schema message for object with no properties
  - [#7597](https://github.com/scalar/scalar/pull/7597): fix: show more button appears even if tags don't have any children

## 2.11.10

### Patch Changes

- [#7609](https://github.com/scalar/scalar/pull/7609): fix: escape request path

## 2.11.9

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.40.9**

## 2.11.8

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.40.8**
  - [#7577](https://github.com/scalar/scalar/pull/7577): fix(api-reference): add padding to card intro in callbacks
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

- **@scalar/dotnet-shared@0.1.1**

## 2.11.7

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.40.7**
  - [#7575](https://github.com/scalar/scalar/pull/7575): feat: add support for object examples + hide body when empty
  - [#7550](https://github.com/scalar/scalar/pull/7550): Fix content width in mobile layout

## 2.11.6

### Patch Changes

- Updated dependencies []:
  - @scalar/api-reference@1.40.6
  - @scalar/dotnet-shared@0.1.1

## 2.11.5

### Patch Changes

- Updated dependencies []:
  - @scalar/api-reference@1.40.5

## 2.11.4

### Patch Changes

- Updated dependencies [[`2b46ee2`](https://github.com/scalar/scalar/commit/2b46ee2773023ca348e8691e1123970ca58090e5)]:
  - @scalar/api-reference@1.40.4

## 2.11.3

### Patch Changes

- Updated dependencies [[`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a)]:
  - @scalar/api-reference@1.40.3
  - @scalar/dotnet-shared@0.1.1

## 2.11.2

### Patch Changes

- Updated dependencies [[`08d137a`](https://github.com/scalar/scalar/commit/08d137a1d9172bd51a9a401fb0101ddf90d3b1a8), [`f446bbc`](https://github.com/scalar/scalar/commit/f446bbc0b8aec7fa7314603fd48471f06c1318d5), [`b77fa53`](https://github.com/scalar/scalar/commit/b77fa5356a1ad51766b6dd6b20e10c408924a8ff)]:
  - @scalar/api-reference@1.40.2

## 2.11.1

### Patch Changes

- Updated dependencies [[`9342adc`](https://github.com/scalar/scalar/commit/9342adcd76e26a8e5eff75c1a2abee2c207b1487), [`62b5210`](https://github.com/scalar/scalar/commit/62b521092bafeb8e83e79222e13378c4a19defc8), [`425d8e1`](https://github.com/scalar/scalar/commit/425d8e1aaac26a6ec9a781431e1076ee4db3d027), [`294f9fc`](https://github.com/scalar/scalar/commit/294f9fc6cfd43cdab110deb1c851883509bc2b84)]:
  - @scalar/api-reference@1.40.1
  - @scalar/dotnet-shared@0.1.1

## 2.11.0

### Minor Changes

- [#7280](https://github.com/scalar/scalar/pull/7280) [`72aa886`](https://github.com/scalar/scalar/commit/72aa8861e2e6430f58019dcef57dedd3ddce932c) Thanks [@xC0dex](https://github.com/xC0dex)! - feat: full .NET 10 support

### Patch Changes

- [#7313](https://github.com/scalar/scalar/pull/7313) [`64a33a4`](https://github.com/scalar/scalar/commit/64a33a4a08755f48e4839a7e7e20187f14de8ab2) Thanks [@xC0dex](https://github.com/xC0dex)! - feat: add support for showDeveloperTools configuration

- [#7312](https://github.com/scalar/scalar/pull/7312) [`fe58c16`](https://github.com/scalar/scalar/commit/fe58c16460a7ee46aa8bbc4a74211abcfdb66509) Thanks [@xC0dex](https://github.com/xC0dex)! - feat: add telemetry option

- Updated dependencies [[`44aeef0`](https://github.com/scalar/scalar/commit/44aeef01073801165e339163462378b7b62ff68d), [`5a108fc`](https://github.com/scalar/scalar/commit/5a108fcbc52ae7957731c23689896ba353b83d3b), [`cded2d6`](https://github.com/scalar/scalar/commit/cded2d6c087418c3c44731d344d0827a87b78b74), [`64a33a4`](https://github.com/scalar/scalar/commit/64a33a4a08755f48e4839a7e7e20187f14de8ab2), [`3ebff92`](https://github.com/scalar/scalar/commit/3ebff92f29d8d03d626d4000e8323528e794e755), [`fe58c16`](https://github.com/scalar/scalar/commit/fe58c16460a7ee46aa8bbc4a74211abcfdb66509)]:
  - @scalar/api-reference@1.40.0
  - @scalar/dotnet-shared@0.1.1

## 2.10.3

### Patch Changes

- Updated dependencies [[`4bec1ba`](https://github.com/scalar/scalar/commit/4bec1ba332e919c4ee32dcfbfb07bd8ee42c4d74), [`7859105`](https://github.com/scalar/scalar/commit/7859105f857633c8f3c945d67a21f7225844ed12)]:
  - @scalar/api-reference@1.39.3

## 2.10.2

### Patch Changes

- Updated dependencies [[`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/api-reference@1.39.2

## 2.10.1

### Patch Changes

- Updated dependencies [[`1d987e9`](https://github.com/scalar/scalar/commit/1d987e9977b145b2657bc5f8d6a67d2add958826), [`eb96d5c`](https://github.com/scalar/scalar/commit/eb96d5c1dfabde0681552ffc6ab77952c47775bb)]:
  - @scalar/api-reference@1.39.1

## 2.10.0

### Minor Changes

- [#7096](https://github.com/scalar/scalar/pull/7096) [`f754dc1`](https://github.com/scalar/scalar/commit/f754dc1bff8dcbe04748dd103d1ed9763a977503) Thanks [@xC0dex](https://github.com/xC0dex)! - feat: use shared .NET code

### Patch Changes

- Updated dependencies [[`3ecf139`](https://github.com/scalar/scalar/commit/3ecf139d1a8e7a4dd49d471fa5f74c572442ae35), [`eb022f2`](https://github.com/scalar/scalar/commit/eb022f2c8f93c84a04c0093fefe8a1e05d6ec80d), [`6f60b8d`](https://github.com/scalar/scalar/commit/6f60b8dd1cf17185ea56b1f3bcbe811acc14010b), [`23a5628`](https://github.com/scalar/scalar/commit/23a5628e73d43739e3786703c0fe539c19697733), [`6aa06b0`](https://github.com/scalar/scalar/commit/6aa06b0f843ae3d8e6771e3c02ac11ee0043a4b1), [`f754dc1`](https://github.com/scalar/scalar/commit/f754dc1bff8dcbe04748dd103d1ed9763a977503), [`a796162`](https://github.com/scalar/scalar/commit/a79616220d5deb0117c2d6d191b465b36ba6ccd0), [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`d9e911a`](https://github.com/scalar/scalar/commit/d9e911aad3a7fe25cc173bfc7865d990f30880c6), [`81b0a7a`](https://github.com/scalar/scalar/commit/81b0a7a4245619f03161eae639dc5834b77432b6), [`8a5a6a0`](https://github.com/scalar/scalar/commit/8a5a6a052cc05b0902b05052c80cc429ebc5a730), [`33edbf2`](https://github.com/scalar/scalar/commit/33edbf2a2648eb72ae49e36dfd289d4d57dc18e0), [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461), [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0)]:
  - @scalar/api-reference@1.39.0
  - @scalar/dotnet-shared@0.1.0

## 2.9.0

### Minor Changes

- c3ab5cf: feat: all new extension methods for ScalarOptions

### Patch Changes

- Updated dependencies [ef98f35]
- Updated dependencies [f8efecd]
- Updated dependencies [9c65f51]
  - @scalar/api-reference@1.38.1

## 2.8.11

### Patch Changes

- e23ffa7: feat: add F# client
- cde3c0f: feat: support showOperationId configuration
- Updated dependencies [debdcf6]
- Updated dependencies [a747da6]
- Updated dependencies [1e01464]
- Updated dependencies [90d54b6]
  - @scalar/api-reference@1.38.0

## 2.8.10

### Patch Changes

- Updated dependencies [008a0f3]
- Updated dependencies [f833196]
  - @scalar/api-reference@1.37.0

## 2.8.9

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

## 2.8.8

### Patch Changes

- Updated dependencies [0b3c6fa]
  - @scalar/api-reference@1.36.2

## 2.8.7

### Patch Changes

- Updated dependencies [77337d3]
  - @scalar/api-reference@1.36.1

## 2.8.6

### Patch Changes

- Updated dependencies [2362df9]
- Updated dependencies [f0f28a9]
- Updated dependencies [003bb98]
- Updated dependencies [dd98fdc]
  - @scalar/api-reference@1.36.0

## 2.8.5

### Patch Changes

- 5377b1b: feat: add direct download type
- 7b89e17: feat: improve etag header generation
- Updated dependencies [6e92423]
- Updated dependencies [005fba9]
- Updated dependencies [724052c]
- Updated dependencies [a1f865c]
- Updated dependencies [6ee88cd]
- Updated dependencies [b5321f1]
- Updated dependencies [dcf50ef]
  - @scalar/api-reference@1.35.7

## 2.8.4

### Patch Changes

- 422f01d: feat: add SchemaPropertyOrder and OrderRequiredPropertiesFirst configuration support
- Updated dependencies [b6a59bd]
- Updated dependencies [8f2a2f2]
  - @scalar/api-reference@1.35.6

## 2.8.3

### Patch Changes

- Updated dependencies [4e7e8a9]
  - @scalar/api-reference@1.35.5

## 2.8.2

### Patch Changes

- @scalar/api-reference@1.35.4

## 2.8.1

### Patch Changes

- 1fc2bfa: chore: bump dependencies
- Updated dependencies [821717b]
- Updated dependencies [821717b]
- Updated dependencies [425a954]
  - @scalar/api-reference@1.35.3

## 2.8.0

### Minor Changes

- d5e46cf: feat: Use generated ScalarTarget and ScalarClient enums

### Patch Changes

- @scalar/api-reference@1.35.2

## 2.7.4

### Patch Changes

- @scalar/api-reference@1.35.1

## 2.7.3

### Patch Changes

- 7267103: feat: add default favicon
- a3cc390: feat: move to json converters
- 792c937: Configurable option for sidebar to show method path instead of method summary.
- d1c8441: feat: support default OpenAPI document
- 3473e08: fix: performance issues on script load
- Updated dependencies [714b197]
- Updated dependencies [792c937]
- Updated dependencies [f918582]
- Updated dependencies [549eb02]
- Updated dependencies [3473e08]
- Updated dependencies [a6ae22a]
- Updated dependencies [94e4762]
- Updated dependencies [d5c1d0c]
- Updated dependencies [2077f01]
- Updated dependencies [0e747c7]
- Updated dependencies [697f1d0]
- Updated dependencies [5ad329e]
  - @scalar/api-reference@1.35.0

## 2.7.2

### Patch Changes

- Updated dependencies [50032be]
- Updated dependencies [88385b1]
  - @scalar/api-reference@1.34.6

## 2.7.1

### Patch Changes

- 0210cc7: feat: use json converters for enums
- Updated dependencies [86d29c1]
  - @scalar/api-reference@1.34.5

## 2.7.0

### Minor Changes

- bfa1a35: feat: support x-badges extension
- 7f40ada: feat: support .NET 10 for Scalar.AspNetCore and Scalar.AspNetCore.Microsoft

### Patch Changes

- d76633e: chore(Scalar.AspNetCore): downgrade package for better compatibility
- Updated dependencies [bbef120]
- Updated dependencies [24883ab]
- Updated dependencies [a1429ca]
- Updated dependencies [e499aee]
- Updated dependencies [845e850]
- Updated dependencies [66b18fc]
- Updated dependencies [6eb7c4f]
- Updated dependencies [4e06829]
- Updated dependencies [5f022b5]
- Updated dependencies [2b89e6f]
- Updated dependencies [6a88108]
- Updated dependencies [c838a3f]
- Updated dependencies [75d84ed]
- Updated dependencies [929df42]
- Updated dependencies [0804cfc]
  - @scalar/api-reference@1.34.4

## 2.6.9

### Patch Changes

- b023f39: fix: added missing clients and targets
- Updated dependencies [97f199a]
- Updated dependencies [0d502cb]
- Updated dependencies [3de82ac]
- Updated dependencies [58b9321]
- Updated dependencies [2c74892]
  - @scalar/api-reference@1.34.3

## 2.6.8

### Patch Changes

- Updated dependencies [83625c6]
  - @scalar/api-reference@1.34.2

## 2.6.7

### Patch Changes

- Updated dependencies [4d05839]
  - @scalar/api-reference@1.34.1

## 2.6.6

### Patch Changes

- Updated dependencies [f838a47]
- Updated dependencies [94b5d0a]
- Updated dependencies [0f4a784]
- Updated dependencies [5301a80]
- Updated dependencies [8113963]
- Updated dependencies [2888e18]
- Updated dependencies [fb0c254]
  - @scalar/api-reference@1.34.0

## 2.6.5

### Patch Changes

- ccf875a: feat: support x-scalar-credentials-location extension
- Updated dependencies [14a737c]
- Updated dependencies [628d44c]
- Updated dependencies [092626d]
- Updated dependencies [9c157f1]
- Updated dependencies [ce9b7ff]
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
- Updated dependencies [24c9d4c]
- Updated dependencies [c0d6793]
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

## 2.6.4

### Patch Changes

- Updated dependencies [3eb8171]
- Updated dependencies [60c7bef]
- Updated dependencies [716a83a]
- Updated dependencies [9b4417b]
- Updated dependencies [2ace00b]
- Updated dependencies [fb62e1b]
- Updated dependencies [cac47ea]
- Updated dependencies [2ace00b]
  - @scalar/api-reference@1.32.10

## 2.6.3

### Patch Changes

- Updated dependencies [8c6f6fe]
  - @scalar/api-reference@1.32.9

## 2.6.2

### Patch Changes

- 591562f: feat: add support for x-scalar-security-body extension
- Updated dependencies [a04cc15]
- Updated dependencies [b5bcce7]
- Updated dependencies [97721b5]
- Updated dependencies [9978a16]
- Updated dependencies [8a67f4f]
  - @scalar/api-reference@1.32.8

## 2.6.1

### Patch Changes

- Updated dependencies [a85480e]
- Updated dependencies [1a6c0a4]
- Updated dependencies [9be7ca9]
- Updated dependencies [c2ff19e]
- Updated dependencies [7325520]
- Updated dependencies [134c455]
  - @scalar/api-reference@1.32.7

## 2.6.0

### Minor Changes

- 5d9e89d: feat: return scalar endpoint group instead of endpoint

### Patch Changes

- 9daf5da: feat: support x-tokenName extension
- Updated dependencies [6a7509a]
- Updated dependencies [80acf84]
  - @scalar/api-reference@1.32.6

## 2.5.6

### Patch Changes

- Updated dependencies [5de7e25]
  - @scalar/api-reference@1.32.5

## 2.5.5

### Patch Changes

- Updated dependencies [b420f18]
- Updated dependencies [e8f1856]
- Updated dependencies [cacadd5]
- Updated dependencies [ad2e3e6]
- Updated dependencies [cacadd5]
- Updated dependencies [495588a]
- Updated dependencies [67d8b9a]
- Updated dependencies [93b1140]
- Updated dependencies [4295067]
- Updated dependencies [8457fde]
- Updated dependencies [2dc9f8d]
- Updated dependencies [cacadd5]
- Updated dependencies [0474f02]
- Updated dependencies [7ea11c1]
- Updated dependencies [bd3b6d4]
- Updated dependencies [3fdc2f2]
  - @scalar/api-reference@1.32.4

## 2.5.4

### Patch Changes

- Updated dependencies [08e1e84]
  - @scalar/api-reference@1.32.3

## 2.5.3

### Patch Changes

- Updated dependencies [4e0caa1]
- Updated dependencies [4d29320]
- Updated dependencies [2d7f995]
  - @scalar/api-reference@1.32.2

## 2.5.2

### Patch Changes

- Updated dependencies [98ff011]
  - @scalar/api-reference@1.32.1

## 2.5.1

### Patch Changes

- 5938c71: docs: simplified Readme
- Updated dependencies [533469b]
- Updated dependencies [a70bcce]
- Updated dependencies [6ac48c8]
- Updated dependencies [8d8e427]
- Updated dependencies [b7ff99a]
- Updated dependencies [fed71e0]
- Updated dependencies [a983428]
- Updated dependencies [3393c83]
  - @scalar/api-reference@1.32.0

## 2.5.0

### Minor Changes

- ca2e48e: feat: add `DocumentDownloadType` configuration and make `HideDownloadButton` obsolete

### Patch Changes

- Updated dependencies [c907685]
- Updated dependencies [cd7e1b1]
- Updated dependencies [3abe906]
- Updated dependencies [42bc960]
- Updated dependencies [1468280]
  - @scalar/api-reference@1.31.18

## 2.4.22

### Patch Changes

- Updated dependencies [ca18c0b]
  - @scalar/api-reference@1.31.17

## 2.4.21

### Patch Changes

- Updated dependencies [699df60]
  - @scalar/api-reference@1.31.16

## 2.4.20

### Patch Changes

- be9e435: chore: update depdendencies
- Updated dependencies [5f08a45]
- Updated dependencies [287eae4]
- Updated dependencies [161733e]
  - @scalar/api-reference@1.31.15

## 2.4.19

### Patch Changes

- Updated dependencies [0a94952]
- Updated dependencies [0e67143]
  - @scalar/api-reference@1.31.14

## 2.4.18

### Patch Changes

- Updated dependencies [482aaf5]
- Updated dependencies [a567796]
  - @scalar/api-reference@1.31.13

## 2.4.17

### Patch Changes

- Updated dependencies [796f87f]
  - @scalar/api-reference@1.31.12

## 2.4.16

### Patch Changes

- Updated dependencies [1f005c5]
- Updated dependencies [c2b00e8]
- Updated dependencies [55aadd3]
  - @scalar/api-reference@1.31.11

## 2.4.15

### Patch Changes

- Updated dependencies [b12cd8e]
- Updated dependencies [38f0989]
- Updated dependencies [85feb90]
  - @scalar/api-reference@1.31.10

## 2.4.14

### Patch Changes

- 4156f1d: Expand workspace store integration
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
  - @scalar/api-reference@1.31.9

## 2.4.13

### Patch Changes

- @scalar/api-reference@1.31.8

## 2.4.12

### Patch Changes

- ad25353: docs(Scalar.AspNetCore): improve xml comments
- Updated dependencies [24cfdfe]
  - @scalar/api-reference@1.31.7

## 2.4.11

### Patch Changes

- Updated dependencies [c584dcd]
  - @scalar/api-reference@1.31.6

## 2.4.10

### Patch Changes

- Updated dependencies [ec97505]
  - @scalar/api-reference@1.31.5

## 2.4.9

### Patch Changes

- Updated dependencies [00fc827]
- Updated dependencies [14d1d55]
- Updated dependencies [8165b3b]
- Updated dependencies [8dcab87]
- Updated dependencies [358eb63]
- Updated dependencies [335a25c]
  - @scalar/api-reference@1.31.4

## 2.4.8

### Patch Changes

- 1d498e6: feat(Scalar.AspNetCore): add authentication extension methods
- 99c4e8d: feat(Scalar.AspNetCore): improve mapper performance
- Updated dependencies [dc6cd4c]
- Updated dependencies [511bbc0]
- Updated dependencies [bf2cb82]
- Updated dependencies [7ca47ab]
- Updated dependencies [494f7f0]
  - @scalar/api-reference@1.31.3

## 2.4.7

### Patch Changes

- @scalar/api-reference@1.31.2

## 2.4.6

### Patch Changes

- Updated dependencies [e6c165c]
- Updated dependencies [aeb94f0]
- Updated dependencies [237cb44]
  - @scalar/api-reference@1.31.1

## 2.4.5

### Patch Changes

- 28feaf8: feat(Scalar.AspNetCore): add support for code samples
- 7bc99ff: feat(Scalar.AspNetCore): support AdditionalQueryParameters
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

## 2.4.4

### Patch Changes

- Updated dependencies [5208e7a]
- Updated dependencies [edb5490]
- Updated dependencies [442c0a3]
- Updated dependencies [edb5490]
  - @scalar/api-reference@1.30.0

## 2.4.3

### Patch Changes

- 165f80b: chore(Scalar.AspNetCore): remove obsolete license URL property
- Updated dependencies [fbcce50]
- Updated dependencies [0afb11d]
- Updated dependencies [9fd408c]
- Updated dependencies [0afb11d]
- Updated dependencies [c944864]
- Updated dependencies [9ffba73]
  - @scalar/api-reference@1.29.3

## 2.4.2

### Patch Changes

- Updated dependencies [2efdf8e]
  - @scalar/api-reference@1.29.2

## 2.4.1

### Patch Changes

- @scalar/api-reference@1.29.1

## 2.4.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- 15da731: feat(Scalar.AspNetCore): add support for persistent authentication state
- 0ed0415: refactor(Scalar.AspNetCore): Improve Gzip check
- Updated dependencies [fce282f]
- Updated dependencies [ca403fe]
- Updated dependencies [3af1364]
- Updated dependencies [b899177]
- Updated dependencies [cf922d4]
- Updated dependencies [483ca93]
- Updated dependencies [0efcab4]
- Updated dependencies [fe696ab]
  - @scalar/api-reference@1.29.0

## 2.3.1

### Patch Changes

- 85e2a85: feat(Scalar.AspNetCore): Support GZip compression for embedded ressources
- Updated dependencies [73ecfb0]
- Updated dependencies [2056005]
- Updated dependencies [9946289]
- Updated dependencies [40bad87]
- Updated dependencies [3a88c94]
- Updated dependencies [96be9bd]
- Updated dependencies [ab0d3a3]
- Updated dependencies [5129cdc]
- Updated dependencies [be8a6ec]
  - @scalar/api-reference@1.28.34

## 2.3.0

### Minor Changes

- 992f797: feat(Scalar.AspNetCore): support multiple preferred security schemes

### Patch Changes

- f2bee61: feat(Scalar.AspNetCore): support for custom JS configuration module
- Updated dependencies [f711ab5]
- Updated dependencies [90b773e]
- Updated dependencies [52dd8a1]
- Updated dependencies [0222ad4]
- Updated dependencies [ffe6338]
- Updated dependencies [2dadcfb]
  - @scalar/api-reference@1.28.33

## 2.2.7

### Patch Changes

- 55eb589: fix(Scalar.AspNetCore): improve script module loading
- Updated dependencies [902f58b]
- Updated dependencies [cd6cf24]
  - @scalar/api-reference@1.28.32

## 2.2.6

### Patch Changes

- Updated dependencies [8c7bad8]
  - @scalar/api-reference@1.28.31

## 2.2.5

### Patch Changes

- @scalar/api-reference@1.28.30

## 2.2.4

### Patch Changes

- Updated dependencies [d2f27f4]
- Updated dependencies [f039486]
- Updated dependencies [d2f27f4]
  - @scalar/api-reference@1.28.29

## 2.2.3

### Patch Changes

- Updated dependencies [9eb9623]
- Updated dependencies [539483e]
- Updated dependencies [33d2b37]
  - @scalar/api-reference@1.28.28

## 2.2.2

### Patch Changes

- b8a9711: fix: update obsolete messages to include all alternatives
- 7ef25b9: feat: Initial support for Scalar Extensions
- b3f54ba: fix: make Pkce property nullable
- Updated dependencies [62c4ce3]
- Updated dependencies [b079da8]
- Updated dependencies [b079da8]
  - @scalar/api-reference@1.28.27

## 2.2.1

### Patch Changes

- @scalar/api-reference@1.28.26

## 2.2.0

### Minor Changes

- a20fd80: feat: support for new authentication please checkout the [migration guide](https://github.com/scalar/scalar/discussions/5468)

### Patch Changes

- Updated dependencies [fa8ed84]
- Updated dependencies [119f04c]
- Updated dependencies [2109da5]
- Updated dependencies [ad9e626]
  - @scalar/api-reference@1.28.25

## 2.1.18

### Patch Changes

- Updated dependencies [17131a7]
- Updated dependencies [17e7d02]
  - @scalar/api-reference@1.28.24

## 2.1.17

### Patch Changes

- Updated dependencies [363276e]
- Updated dependencies [28f9909]
- Updated dependencies [abad2e9]
  - @scalar/api-reference@1.28.23

## 2.1.16

### Patch Changes

- Updated dependencies [42ca70e]
  - @scalar/api-reference@1.28.22

## 2.1.15

### Patch Changes

- Updated dependencies [c5047ee]
  - @scalar/api-reference@1.28.21

## 2.1.14

### Patch Changes

- Updated dependencies [03198df]
- Updated dependencies [d678f21]
- Updated dependencies [a5e286a]
- Updated dependencies [0cb87a7]
- Updated dependencies [d246d70]
- Updated dependencies [4abe4f8]
  - @scalar/api-reference@1.28.20

## 2.1.13

### Patch Changes

- @scalar/api-reference@1.28.19

## 2.1.12

### Patch Changes

- Updated dependencies [3745d77]
- Updated dependencies [3745d77]
  - @scalar/api-reference@1.28.18

## 2.1.11

### Patch Changes

- @scalar/api-reference@1.28.17

## 2.1.10

### Patch Changes

- Updated dependencies [2707c69]
  - @scalar/api-reference@1.28.16

## 2.1.9

### Patch Changes

- Updated dependencies [07a5d79]
- Updated dependencies [de78601]
- Updated dependencies [91cc99c]
  - @scalar/api-reference@1.28.15

## 2.1.8

### Patch Changes

- Updated dependencies [799845f]
- Updated dependencies [66a5ad5]
- Updated dependencies [73f5553]
  - @scalar/api-reference@1.28.14

## 2.1.7

### Patch Changes

- Updated dependencies [bf961b1]
- Updated dependencies [c8169e9]
- Updated dependencies [af650e3]
- Updated dependencies [a176b7e]
  - @scalar/api-reference@1.28.13

## 2.1.6

### Patch Changes

- Updated dependencies [8c1d3fa]
- Updated dependencies [a571d36]
- Updated dependencies [a571d36]
- Updated dependencies [a571d36]
- Updated dependencies [97c1293]
- Updated dependencies [97c1293]
- Updated dependencies [5844bd0]
  - @scalar/api-reference@1.28.12

## 2.1.5

### Patch Changes

- Updated dependencies [b812e9f]
- Updated dependencies [6bb9f38]
- Updated dependencies [d581ac0]
- Updated dependencies [e09dab3]
  - @scalar/api-reference@1.28.11

## 2.1.4

### Patch Changes

- Updated dependencies [e0517be]
- Updated dependencies [560be28]
  - @scalar/api-reference@1.28.10

## 2.1.3

### Patch Changes

- Updated dependencies [8efedf3]
- Updated dependencies [8efedf3]
- Updated dependencies [7e5d385]
- Updated dependencies [57feba6]
  - @scalar/api-reference@1.28.9

## 2.1.2

### Patch Changes

- bc2769e: feat(Scalar.AspNetCore): Add custom pattern option for each document
- Updated dependencies [f57e9c9]
- Updated dependencies [543a16c]
- Updated dependencies [57e96a0]
- Updated dependencies [c0f6384]
  - @scalar/api-reference@1.28.8

## 2.1.1

### Patch Changes

- 27c7612: feat: Dynamic baseServerUrl
- Updated dependencies [d9ab0f0]
  - @scalar/api-reference@1.28.7

## 2.1.0

### Minor Changes

- 61c7ec8: feat: Support Multiple OpenAPI documents. Please checkout [the related docs](https://github.com/scalar/scalar/blob/main/documentation/integrations/aspnetcore/integration.md#multiple-openapi-documents)!

### Patch Changes

- Updated dependencies [7a8965c]
- Updated dependencies [0f13162]
- Updated dependencies [8ca4584]
- Updated dependencies [49dffff]
  - @scalar/api-reference@1.28.6

## 2.0.36

### Patch Changes

- @scalar/api-reference@1.28.5

## 2.0.35

### Patch Changes

- Updated dependencies [ebc29d5]
- Updated dependencies [3af0c08]
  - @scalar/api-reference@1.28.4

## 2.0.34

### Patch Changes

- Updated dependencies [cd75eeb]
- Updated dependencies [39c0f47]
- Updated dependencies [b4a8f65]
  - @scalar/api-reference@1.28.3

## 2.0.33

### Patch Changes

- cef8100: fix: PNGs line ending broke
- Updated dependencies [22c7445]
- Updated dependencies [3a956c0]
- Updated dependencies [cf58fba]
- Updated dependencies [da6bbc5]
  - @scalar/api-reference@1.28.2

## 2.0.32

### Patch Changes

- @scalar/api-reference@1.28.1

## 2.0.31

### Patch Changes

- Updated dependencies [5f9a8a2]
  - @scalar/api-reference@1.28.0

## 2.0.30

### Patch Changes

- Updated dependencies [eb70f8b]
- Updated dependencies [8b343f6]
- Updated dependencies [e373a21]
  - @scalar/api-reference@1.27.0

## 2.0.29

### Patch Changes

- @scalar/api-reference@1.26.2

## 2.0.28

### Patch Changes

- Updated dependencies [4d03e0f]
  - @scalar/api-reference@1.26.1

## 2.0.27

### Patch Changes

- Updated dependencies [0601989]
  - @scalar/api-reference@1.26.0

## 2.0.26

### Patch Changes

- Updated dependencies [2c621d4]
- Updated dependencies [46ea036]
- Updated dependencies [a31973c]
- Updated dependencies [bab7990]
  - @scalar/api-reference@1.25.130

## 2.0.25

### Patch Changes

- @scalar/api-reference@1.25.129

## 2.0.24

### Patch Changes

- Updated dependencies [89d8b75]
- Updated dependencies [479a2ef]
- Updated dependencies [b93b22f]
- Updated dependencies [89d8b75]
  - @scalar/api-reference@1.25.128

## 2.0.23

### Patch Changes

- @scalar/api-reference@1.25.127

## 2.0.22

### Patch Changes

- @scalar/api-reference@1.25.126

## 2.0.21

### Patch Changes

- 2064f00: fix(Scalar.AspNetCore): rename TagSorter property to TagsSorter
  - @scalar/api-reference@1.25.125

## 2.0.20

### Patch Changes

- Updated dependencies [4db5161]
  - @scalar/api-reference@1.25.124

## 2.0.19

### Patch Changes

- 4db132a: chore: Cleanup and test improvements
- Updated dependencies [50388ea]
- Updated dependencies [43031e7]
- Updated dependencies [946a5df]
- Updated dependencies [b22f554]
- Updated dependencies [c10bbf5]
- Updated dependencies [0ba190a]
- Updated dependencies [4f7b767]
- Updated dependencies [78f0cdf]
- Updated dependencies [bd70ab6]
- Updated dependencies [577602f]
- Updated dependencies [875ee2c]
- Updated dependencies [cf14cbb]
- Updated dependencies [e55bfd2]
  - @scalar/api-reference@1.25.123

## 2.0.18

### Patch Changes

- @scalar/api-reference@1.25.122

## 2.0.17

### Patch Changes

- e350f23: chore: code style
- Updated dependencies [e350f23]
- Updated dependencies [738d21c]
- Updated dependencies [459ad57]
  - @scalar/api-reference@1.25.121

## 2.0.16

### Patch Changes

- Updated dependencies [25209ee]
- Updated dependencies [d2b7ca8]
  - @scalar/api-reference@1.25.120

## 2.0.15

### Patch Changes

- fa6afe8: chore: code formatting
  - @scalar/api-reference@1.25.119

## 2.0.14

### Patch Changes

- 7016bb8: feat(aspnetcore): allow full url for OpenApiRoutePattern
- Updated dependencies [600ce16]
- Updated dependencies [6e077ba]
- Updated dependencies [305d084]
- Updated dependencies [4de3124]
- Updated dependencies [f2b082a]
  - @scalar/api-reference@1.25.118

## 2.0.13

### Patch Changes

- @scalar/api-reference@1.25.117

## 2.0.12

### Patch Changes

- Updated dependencies [28f23d9]
  - @scalar/api-reference@1.25.116

## 2.0.11

### Patch Changes

- @scalar/api-reference@1.25.115

## 2.0.10

### Patch Changes

- Updated dependencies [2497761]
- Updated dependencies [d1325d0]
- Updated dependencies [db3cf68]
- Updated dependencies [f9bf5f1]
  - @scalar/api-reference@1.25.114

## 2.0.9

### Patch Changes

- @scalar/api-reference@1.25.113

## 2.0.8

### Patch Changes

- 3eac1cf: feature: Support {documentName} placeholder in title
- Updated dependencies [be34e7d]
- Updated dependencies [2edbab2]
  - @scalar/api-reference@1.25.112

## 2.0.7

### Patch Changes

- @scalar/api-reference@1.25.111

## 2.0.6

### Patch Changes

- @scalar/api-reference@1.25.110

## 2.0.5

### Patch Changes

- Updated dependencies [09dee7e]
- Updated dependencies [702c386]
- Updated dependencies [a4ec7fa]
  - @scalar/api-reference@1.25.109

## 2.0.4

### Patch Changes

- 77ebe60: fix: HiddenClients behavior and add missing clients and targets
  - @scalar/api-reference@1.25.108

## 2.0.3

### Patch Changes

- d843313: fix: anonymous assets endpoint
- Updated dependencies [a871c83]
  - @scalar/api-reference@1.25.107

## 2.0.2

### Patch Changes

- 5b8975c: fix: Regex in AOT
- Updated dependencies [5501ee3]
- Updated dependencies [6062a69]
- Updated dependencies [1bee104]
- Updated dependencies [b552db5]
  - @scalar/api-reference@1.25.106

## 2.0.1

### Patch Changes

- @scalar/api-reference@1.25.105

## 2.0.0

### Major Changes

- c15cff3: - The `EndpointPathPrefix` property is now obsolete and should no longer be used.
  - Any existing workarounds for sub-path deployment are no longer necessary and should be removed.
  - Introduced a new parameter `endpointPrefix` to replace the obsolete `EndpointPathPrefix` property in ScalarOptions.
  - Automatic handling of sub-path deployments, eliminating the need for manual configurations.
  - Injection of `HttpContext` during options configuration, enabling access to necessary elements from the `HttpContext`.
  - Auto redirect from `/scalar` to `/scalar/` to resolve relative paths correctly.
  - Cache and ETag Header for static assets.
  - More `[StringSyntax]` annotations for a better developer experience.
  - Fixed a typo in `Metadata` to `MetaData`. Now the configuration works as expected.

  For detailed migration steps and further information, please refer to the [migration guide](https://github.com/scalar/scalar/issues/4362).

### Patch Changes

- Updated dependencies [ace02fe]
- Updated dependencies [60cd6f1]
- Updated dependencies [39df543]
- Updated dependencies [e866487]
- Updated dependencies [d2b1525]
  - @scalar/api-reference@1.25.104

## 1.2.76

### Patch Changes

- Updated dependencies [f9f5bdb]
  - @scalar/api-reference@1.25.103

## 1.2.75

### Patch Changes

- Updated dependencies [9e2e8be]
- Updated dependencies [273e927]
- Updated dependencies [0642732]
- Updated dependencies [58d5f6c]
  - @scalar/api-reference@1.25.102

## 1.2.74

### Patch Changes

- @scalar/api-reference@1.25.101

## 1.2.73

### Patch Changes

- Updated dependencies [b291406]
- Updated dependencies [b291406]
- Updated dependencies [c37fb70]
  - @scalar/api-reference@1.25.100

## 1.2.72

### Patch Changes

- @scalar/api-reference@1.25.99

## 1.2.71

### Patch Changes

- @scalar/api-reference@1.25.98

## 1.2.70

### Patch Changes

- @scalar/api-reference@1.25.97

## 1.2.69

### Patch Changes

- @scalar/api-reference@1.25.96

## 1.2.68

### Patch Changes

- Updated dependencies [6890d7e]
- Updated dependencies [bc8f883]
  - @scalar/api-reference@1.25.95

## 1.2.67

### Patch Changes

- Updated dependencies [02b4201]
- Updated dependencies [9cf76af]
  - @scalar/api-reference@1.25.94

## 1.2.66

### Patch Changes

- @scalar/api-reference@1.25.93

## 1.2.65

### Patch Changes

- Updated dependencies [fd80d43]
- Updated dependencies [47d1d82]
  - @scalar/api-reference@1.25.92

## 1.2.64

### Patch Changes

- @scalar/api-reference@1.25.91

## 1.2.63

### Patch Changes

- @scalar/api-reference@1.25.90

## 1.2.62

### Patch Changes

- Updated dependencies [3c7d7dd]
  - @scalar/api-reference@1.25.89

## 1.2.61

### Patch Changes

- Updated dependencies [6407b2b]
- Updated dependencies [c65f3fc]
- Updated dependencies [c65f3fc]
- Updated dependencies [c65f3fc]
  - @scalar/api-reference@1.25.88

## 1.2.60

### Patch Changes

- @scalar/api-reference@1.25.87

## 1.2.59

### Patch Changes

- Updated dependencies [c263aaf]
  - @scalar/api-reference@1.25.86

## 1.2.58

### Patch Changes

- @scalar/api-reference@1.25.85

## 1.2.57

### Patch Changes

- de024a5: fix: Typo in ScalarTarget.JavaScript
  - @scalar/api-reference@1.25.84

## 1.2.56

### Patch Changes

- Updated dependencies [7a2b32d]
- Updated dependencies [c78beda]
  - @scalar/api-reference@1.25.83

## 1.2.55

### Patch Changes

- Updated dependencies [bd84466]
  - @scalar/api-reference@1.25.82

## 1.2.54

### Patch Changes

- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
- Updated dependencies [fbef0c3]
  - @scalar/api-reference@1.25.81

## 1.2.53

### Patch Changes

- Updated dependencies [a109244]
  - @scalar/api-reference@1.25.80

## 1.2.52

### Patch Changes

- Updated dependencies [cbc70ae]
- Updated dependencies [eea1822]
  - @scalar/api-reference@1.25.79

## 1.2.51

### Patch Changes

- 1ae0286: feat: Add Layout option
  - @scalar/api-reference@1.25.78

## 1.2.50

### Patch Changes

- Updated dependencies [3eb0d11]
  - @scalar/api-reference@1.25.77

## 1.2.49

### Patch Changes

- @scalar/api-reference@1.25.76

## 1.2.48

### Patch Changes

- Updated dependencies [f955985]
- Updated dependencies [c2be791]
  - @scalar/api-reference@1.25.75

## 1.2.47

### Patch Changes

- Updated dependencies [13432e7]
  - @scalar/api-reference@1.25.74

## 1.2.46

### Patch Changes

- b8de0e2: feat: Add HideClientButton configuration property
- Updated dependencies [e199e9b]
- Updated dependencies [e199e9b]
- Updated dependencies [ab5f0a0]
- Updated dependencies [c2f5f08]
- Updated dependencies [ab5f0a0]
  - @scalar/api-reference@1.25.73

## 1.2.45

### Patch Changes

- Updated dependencies [7605d6f]
- Updated dependencies [c9b6873]
- Updated dependencies [baaad1c]
- Updated dependencies [c984ac8]
  - @scalar/api-reference@1.25.72

## 1.2.44

### Patch Changes

- @scalar/api-reference@1.25.71

## 1.2.43

### Patch Changes

- Updated dependencies [8004539]
- Updated dependencies [9d23f95]
- Updated dependencies [9002259]
  - @scalar/api-reference@1.25.70

## 1.2.42

### Patch Changes

- Updated dependencies [1b06f64]
- Updated dependencies [fda0e5c]
  - @scalar/api-reference@1.25.69

## 1.2.41

### Patch Changes

- Updated dependencies [daa2663]
- Updated dependencies [f67c3bc]
  - @scalar/api-reference@1.25.68

## 1.2.40

### Patch Changes

- Updated dependencies [594a96c]
- Updated dependencies [0adbfd5]
- Updated dependencies [9b4def7]
- Updated dependencies [2a6117e]
  - @scalar/api-reference@1.25.67

## 1.2.39

### Patch Changes

- @scalar/api-reference@1.25.66

## 1.2.38

### Patch Changes

- Updated dependencies [bfad6dc]
- Updated dependencies [c8fae11]
- Updated dependencies [6894b7d]
  - @scalar/api-reference@1.25.65

## 1.2.37

### Patch Changes

- Updated dependencies [49ccdee]
- Updated dependencies [49ccdee]
  - @scalar/api-reference@1.25.64

## 1.2.36

### Patch Changes

- Updated dependencies [ac55d0f]
  - @scalar/api-reference@1.25.63

## 1.2.35

### Patch Changes

- Updated dependencies [ca05270]
  - @scalar/api-reference@1.25.62

## 1.2.34

### Patch Changes

- baaafe8: fix: Use relative path for assets
  - @scalar/api-reference@1.25.61

## 1.2.33

### Patch Changes

- Updated dependencies [a40999d]
- Updated dependencies [b89da58]
  - @scalar/api-reference@1.25.60

## 1.2.32

### Patch Changes

- Updated dependencies [f9808d3]
  - @scalar/api-reference@1.25.59

## 1.2.31

### Patch Changes

- Updated dependencies [132997b]
  - @scalar/api-reference@1.25.58

## 1.2.30

### Patch Changes

- @scalar/api-reference@1.25.57

## 1.2.29

### Patch Changes

- @scalar/api-reference@1.25.56

## 1.2.28

### Patch Changes

- 764b1c3: feat: Add StringSyntax attribute to urls
- Updated dependencies [5d8c90b]
- Updated dependencies [f764640]
  - @scalar/api-reference@1.25.55

## 1.2.27

### Patch Changes

- @scalar/api-reference@1.25.54

## 1.2.26

### Patch Changes

- Updated dependencies [fb798c8]
- Updated dependencies [cf4e9c4]
- Updated dependencies [6108625]
- Updated dependencies [cfe9b85]
- Updated dependencies [6599473]
- Updated dependencies [bb3dc9d]
- Updated dependencies [0e19781]
- Updated dependencies [ac0f8f1]
  - @scalar/api-reference@1.25.53

## 1.2.25

### Patch Changes

- @scalar/api-reference@1.25.52

## 1.2.24

### Patch Changes

- Updated dependencies [369c2c2]
- Updated dependencies [ada8545]
- Updated dependencies [56a48d1]
- Updated dependencies [ada8545]
  - @scalar/api-reference@1.25.51

## 1.2.23

### Patch Changes

- Updated dependencies [77256f4]
  - @scalar/api-reference@1.25.50

## 1.2.22

### Patch Changes

- Updated dependencies [5995f57]
- Updated dependencies [a265153]
- Updated dependencies [69bda25]
  - @scalar/api-reference@1.25.49

## 1.2.21

### Patch Changes

- @scalar/api-reference@1.25.48

## 1.2.20

### Patch Changes

- a8a051d: feat: Add DotNetFlag configuration property

## 1.2.19

### Patch Changes

- Updated dependencies [70846c1]
- Updated dependencies [3e2b1e1]
  - @scalar/api-reference@1.25.47

## 1.2.18

### Patch Changes

- Updated dependencies [b4a93ab]
  - @scalar/api-reference@1.25.46

## 1.2.17

### Patch Changes

- @scalar/api-reference@1.25.45

## 1.2.16

### Patch Changes

- @scalar/api-reference@1.25.44

## 1.2.15

### Patch Changes

- @scalar/api-reference@1.25.43

## 1.2.14

### Patch Changes

- Updated dependencies [6bbb815]
  - @scalar/api-reference@1.25.42

## 1.2.13

### Patch Changes

- Updated dependencies [a80a931]
  - @scalar/api-reference@1.25.41

## 1.2.12

### Patch Changes

- @scalar/api-reference@1.25.40

## 1.2.11

### Patch Changes

- @scalar/api-reference@1.25.39

## 1.2.10

### Patch Changes

- ec9f654: feat: use a bundled js asset, remove external resource
- dbbe38f: feat: add framework identifier for debugging purposes
- Updated dependencies [dbbe38f]
- Updated dependencies [59d3931]
  - @scalar/api-reference@1.25.38

## 1.2.9

### Patch Changes

- f744812: feat: Add OperationSorter option

## 1.2.8

### Patch Changes

- 8cd95c2: fix: changelog lint issue

## 1.2.7

### Patch Changes

- 3ebe5ee: chore(scalar.aspnetcore): clean up tests and github actions

## 1.2.6

### Patch Changes

- 03511b7: chore: automatic release
