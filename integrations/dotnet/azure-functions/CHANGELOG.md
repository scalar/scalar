# @scalar/azure-functions

## 1.6.1

### Bundled API Reference

- @scalar/api-reference@1.90.0

No changes in this release.

## 1.6.0

### Bundled API Reference

- @scalar/api-reference@1.89.0

### Minor Changes

- [#11569](https://github.com/scalar/scalar/pull/11569): Add native configuration for hiding third-party AI links in the API Reference operation menu.

### Patch Changes

- [#11575](https://github.com/scalar/scalar/pull/11575): HTML-encode API reference page titles after inserting the document name in ASP.NET Core, AWS Lambda, and Azure Functions.

## 1.5.2

### Bundled API Reference

- @scalar/api-reference@1.88.2

No changes in this release.

## 1.5.1

### Bundled API Reference

- @scalar/api-reference@1.88.1

### Patch Changes

- [#11534](https://github.com/scalar/scalar/pull/11534): Declare the API Reference page language from its configured locale so assistive technology can use it from the initial HTML. Default to English when no usable language is configured.

## 1.5.0

### Bundled API Reference

- @scalar/api-reference@1.88.0

### Minor Changes

- [#11472](https://github.com/scalar/scalar/pull/11472): Add an option to treat double-brace variables as literal text when editing and sending requests.

  Fix a request editor save race so reverting a pending edit restores the original value.

## 1.4.4

### Bundled API Reference

- @scalar/api-reference@1.87.1

### Patch Changes

- [#11447](https://github.com/scalar/scalar/pull/11447): Expose the Elysia.js, Fastify, and Halloween themes and add properties and fluent methods for the `DefaultOpenFirstTag`, `ModelsSectionLabel`, `SchemaKeyboardNav`, and `DefaultRequestBodyView` options in the .NET integrations.

## 1.4.3

### Bundled API Reference

- @scalar/api-reference@1.87.0

No changes in this release.

## 1.4.2

### Bundled API Reference

- @scalar/api-reference@1.86.2

No changes in this release.

## 1.4.1

### Bundled API Reference

- @scalar/api-reference@1.86.1

No changes in this release.

## 1.4.0

### Bundled API Reference

- @scalar/api-reference@1.86.0

### Minor Changes

- [#11272](https://github.com/scalar/scalar/pull/11272): Add `trustedLocalOrigins` so explicitly configured development origins can use HTTP for OAuth authorization and bypass remote proxies for API and OAuth requests.

## 1.3.0

### Bundled API Reference

- @scalar/api-reference@1.85.0

### Minor Changes

- [#11234](https://github.com/scalar/scalar/pull/11234): Configure available API Reference HTTP clients with `httpClients`. Use exact client IDs or target wildcards such as `shell/*`. The `defaultHttpClient` option also accepts a client ID string.

  When all available clients are under **More**, such as with `featuredClients: []`, the Client Libraries block omits the empty tab list.

### Patch Changes

- [#11175](https://github.com/scalar/scalar/pull/11175): Deprecate the `withDefaultFonts` configuration option. Scalar no longer loads web fonts, so the option has no effect. It is still accepted, so existing configurations keep working.

## 1.2.1

### Bundled API Reference

- @scalar/api-reference@1.84.0

### Patch Changes

- [#11163](https://github.com/scalar/scalar/pull/11163): Update .NET and Java dependencies while retaining .NET 10/11 and Java 17 support. Keep OpenAPI and Swashbuckle versions aligned with each .NET target, use the current Aspire and native test tooling, and verify both Spring Boot 3 and 4 integrations. Run the Spring Boot 4-built WebMVC and WebFlux release JARs on Spring Boot 3 before publishing.

  The published .NET packages now require these minimum dependency versions:

  - Scalar.Aspire: Aspire.Hosting 17.0.0 and MessagePack 3.1.12. Consumers using Aspire 13 must upgrade to Aspire 17.
  - Scalar.Aws.Lambda: Microsoft.Extensions.DependencyInjection.Abstractions 11.0.0 and Microsoft.Extensions.Options 11.0.0 on both .NET 10 and .NET 11.
  - Scalar.AspNetCore.Swashbuckle: Swashbuckle.AspNetCore.SwaggerGen 11.0.1 and Microsoft.OpenApi 3.11.1 on .NET 11; .NET 10 uses Swashbuckle.AspNetCore.SwaggerGen 10.3.1 and Microsoft.OpenApi 2.13.1.

## 1.2.0

### Bundled API Reference

- @scalar/api-reference@1.83.0

### Minor Changes

- [#11137](https://github.com/scalar/scalar/pull/11137): Add an opt-in ASP.NET Core form naming mode through the API Reference configuration option `multipartNaming: "indexed-dot"`. The body editor, sent requests, and code samples use indexed dotted names such as `Certificates[0].name` for nested fields in multipart and URL-encoded request bodies.

## 1.1.1

### Bundled API Reference

- @scalar/api-reference@1.82.1

No changes in this release.

## 1.1.0

### Bundled API Reference

- @scalar/api-reference@1.82.0

### Minor Changes

- [#11103](https://github.com/scalar/scalar/pull/11103): Support `x-scalar-token-prefix` on header API keys. Generated code examples and outgoing requests add the configured prefix while stored credentials remain unchanged.

### Patch Changes

- [#11143](https://github.com/scalar/scalar/pull/11143): Expose the `showBadgesInSidebar` option in Java, FastAPI, Django Ninja, and .NET integrations so applications can enable sidebar badges. Badges remain hidden by default.

## 1.0.2

### Bundled API Reference

- @scalar/api-reference@1.81.0

No changes in this release.

## 1.0.1

### Bundled API Reference

- @scalar/api-reference@1.80.0

No changes in this release.

## 1.0.0

### Bundled API Reference

- @scalar/api-reference@1.79.0

### Major Changes

- [#10975](https://github.com/scalar/scalar/pull/10975): feat!: drop .NET 8 and .NET 9 support (both reached end of support on November 10, 2026); packages now target .NET 10 and later

### Minor Changes

- [#11036](https://github.com/scalar/scalar/pull/11036): Expose `showDefaultClientsWithSdkInstallation` through the Python, Java, and .NET integrations to show built-in HTTP clients alongside SDK installation tabs.
- [#11033](https://github.com/scalar/scalar/pull/11033): Expose the selected code sample client persistence option in .NET, Java, FastAPI, and Django Ninja. Disable it to avoid reading or writing the selected-client local storage key while keeping page-local selection available.

## 0.6.0

### Bundled API Reference

- @scalar/api-reference@1.78.1

### Minor Changes

- [#10974](https://github.com/scalar/scalar/pull/10974): feat: add .NET 11 support (`net11.0` target framework)

## 0.5.0

### Bundled API Reference

- @scalar/api-reference@1.78.0

### Minor Changes

- [#10731](https://github.com/scalar/scalar/pull/10731): Support OpenID Connect flow defaults, including client ID, selected scopes, and PKCE, after discovery. Prefer a sole configured flow while retaining other discovered flows. Add typed OpenID Connect authentication configuration for .NET.

## 0.4.0

### Bundled API Reference

- @scalar/api-reference@1.77.0

### Minor Changes

- [#10728](https://github.com/scalar/scalar/pull/10728): Add per-document authentication overrides merged with global defaults and an optional security scheme allowlist for the authentication UI.

## 0.3.7

### Bundled API Reference

- @scalar/api-reference@1.76.4

## 0.3.6

### Bundled API Reference

- @scalar/api-reference@1.76.3

## 0.3.5

### Bundled API Reference

- @scalar/api-reference@1.76.2

## 0.3.4

### Bundled API Reference

- @scalar/api-reference@1.76.1

## 0.3.3

### Bundled API Reference

- @scalar/api-reference@1.76.0

## 0.3.2

### Bundled API Reference

- @scalar/api-reference@1.75.1

## 0.3.1

### Bundled API Reference

- @scalar/api-reference@1.75.0

## 0.3.0

### Bundled API Reference

- @scalar/api-reference@1.74.0

### Minor Changes

- [#10521](https://github.com/scalar/scalar/pull/10521): Add native configuration and fluent helpers for OAuth2 device authorization flows.
- [#10519](https://github.com/scalar/scalar/pull/10519): Add ShowExtensions and WithShowExtensions to display selected specification extensions from .NET integrations.
- [#10517](https://github.com/scalar/scalar/pull/10517): Add FeaturedClients and WithFeaturedClients to configure which HTTP clients appear as tabs in the Client Libraries block, in order.
- [#10520](https://github.com/scalar/scalar/pull/10520): Add native .NET localization options for locale, text direction, and nested translation overrides in the API Reference and embedded API Client.
- [#10518](https://github.com/scalar/scalar/pull/10518): Expose schema display controls in the shared .NET options: model names, visible request body properties, parameter expansion, and nested schema expansion.

## 0.2.25

### Bundled API Reference

- @scalar/api-reference@1.73.1

## 0.2.24

### Bundled API Reference

- @scalar/api-reference@1.73.0

## 0.2.23

### Bundled API Reference

- @scalar/api-reference@1.72.4

## 0.2.22

### Bundled API Reference

- @scalar/api-reference@1.72.3

## 0.2.21

### Bundled API Reference

- @scalar/api-reference@1.72.2

## 0.2.20

### Bundled API Reference

- @scalar/api-reference@1.72.1

## 0.2.19

### Bundled API Reference

- @scalar/api-reference@1.72.0

## 0.2.18

### Bundled API Reference

- @scalar/api-reference@1.71.0

## 0.2.17

### Bundled API Reference

- @scalar/api-reference@1.70.0

## 0.2.16

### Bundled API Reference

- @scalar/api-reference@1.69.2

## 0.2.15

### Bundled API Reference

- @scalar/api-reference@1.69.1

## 0.2.14

## 0.2.13

## 0.2.12

## 0.2.11

## 0.2.10

## 0.2.9

## 0.2.8

## 0.2.7

## 0.2.6

### Patch Changes

- [#9764](https://github.com/scalar/scalar/pull/9764): feat: add `Scalar.Aws.Lambda` integration to render the Scalar API reference from AWS Lambda functions fronted by Amazon API Gateway HTTP API (payload format 2.0). Supports both a zero-DI static handler factory (`ScalarApiReferenceHandler.Create`) and a DI-registered service (`AddScalarApiReference` / `IScalarApiReference`).

  The hosting-agnostic request processor, render result, and static-asset table that already powered `Scalar.Azure.Functions` were moved into the shared project behind a new `SCALAR_SERVERLESS` constant so `Scalar.Aws.Lambda` can reuse them too. No public API or behavior change for `Scalar.AspNetCore`, `Scalar.Aspire`, or `Scalar.Azure.Functions`.

## 0.2.5

## 0.2.4

## 0.2.3

## 0.2.2

## 0.2.1

## 0.2.0

### Minor Changes

- [#9620](https://github.com/scalar/scalar/pull/9620): feat: add `Scalar.Azure.Functions` integration to render the Scalar API reference from Azure Functions (isolated worker). Supports both the ASP.NET Core integration (`HttpContext`) and the built-in (`HttpRequestData`) HTTP models via `IScalarApiReference`.
