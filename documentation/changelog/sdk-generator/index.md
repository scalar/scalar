# Scalar SDK Generator release notes

<!--
  Rendered from the SDK generator's release notes on every release. Edits
  made here will be overwritten - change the release notes at the source
  instead.
-->

Curated release notes for the Scalar SDK Generator. Each entry summarizes what shipped across every target language in that release.

## 0.59.0 (2026-12-19)

### HTTP Digest authentication, spec-aware query array formatting, and Speakeasy config migration

This release adds HTTP Digest (RFC 7616) challenge-response authentication across all targets, a new `querySettings.arrayFormat: "spec"` mode that serialises query lists per each parameter's OpenAPI `style` and `explode`, and a breaking move of the Speakeasy call-site profile from `compatibility` to `options.codeStyle`. Rust now also follows each parameter's style and explode by default.

- All generated SDKs now support HTTP Digest authentication (RFC 7616): the client waits for a `401` challenge before computing and sending credentials, with nonce reuse and MD5/SHA-256 support across all target languages.
- Generated SDKs no longer send HTTP Basic credentials for unrecognised HTTP security scheme keywords; such schemes are excluded from the SDK and reported as `Unsupported/HttpAuthScheme`.
- The new `querySettings.arrayFormat: "spec"` value serialises each query list by its parameter's OpenAPI `style` and `explode`: repeated by default, comma-joined for `explode: false`, and `|` or space for delimited styles.
- Rust SDKs now follow each parameter's `style` and `explode` for query lists even when no `arrayFormat` is set; set `arrayFormat: "repeat"` to keep the previous behaviour.
- Breaking: the Speakeasy call-site profile moved from `targets.<lang>.compatibility` to `targets.<lang>.options.codeStyle`; config files are migrated on load, but `compile()` called directly with the old key will no longer apply the profile.
- Breaking: imported Speakeasy projects now place and name methods from `x-speakeasy-group` and `x-speakeasy-name-override` markers in document order; re-run `transform-config` to pick up the new layout in a committed config.
- Breaking: a starter config derived from an OpenAPI document now names methods from `x-xgen-operation-id-override` when present, renaming methods wherever the config is derived fresh.
- The experimental `targets.csharp.namespace` config key is now active: a config that carries it moves the C# SDK to that exact namespace and package id rather than deriving one from `packageName`.
- The experimental `targets.csharp.options.codeStyle: "speakeasy"` option is now available, making optional C# request members assigned null behave consistently with the other Speakeasy-profile targets.
- Go SDKs now correctly send vendor `+json` media types as `Accept` and `Content-Type`, fixing `406 Not Acceptable` errors from APIs that version through the media type.

## 0.58.1 (2026-12-17)

### Stack overflow fix for self-referencing unions, isolated code sample errors, and Java/Kotlin keyword handling

This release fixes a crash when generating or sampling API descriptions with polymorphic schemas whose variants reference their own parent union through `allOf`. It also makes code sample generation more resilient by isolating per-language failures, and ships several Java, Kotlin, Go, and Python correctness fixes.

- A stack overflow when sampling an array of a self-referencing union (e.g. `Pet = oneOf [Cat, Dog]` where `Cat = allOf [Pet, {…}]`) is now fixed, and every target generates and samples such a document.
- A polymorphic parent whose variants reference it via `allOf` now compiles to plain variant models rather than circular intersection types, resolving TypeScript type errors and generation failures in multiple targets.
- Code sample generation is now isolated per language: a failure in one language leaves that operation's `x-codeSamples` unchanged, writes a warning, and reports failures on `GenerateResult.codeSampleFailures` instead of aborting the entire `generate` run.
- The CLI exits with a non-zero code and skips `--commit-message` when any code sample fails, so a partially augmented OpenAPI document is never mistaken for a clean regeneration.
- `augmentOpenApiDocument` gains an `onCodeSampleError` option, and `mergeTargetCodeSamples` gains an optional error handler, to hook into per-language sample failures programmatically.
- Java SDKs now spell model members named after Kotlin-only keywords (`object`, `in`, `when`, `is`, `fun`, `val`, `var`, `internal`, etc.) without a trailing underscore; Java callers must rename those calls after regenerating. Kotlin SDKs are unchanged.
- Kotlin and Java: a union with 64 or more variants, or with one variant mapped from more than 64 discriminator values, now compiles without hitting the JVM 64 KB method limit or a Kotlin internal error.
- Java SDKs now keep the `addX` adder on a plural list property that sits beside a same-typed list named after a Java keyword.
- Go: a configured union model whose discriminator mapping names a nested union as one arm now declares its request family correctly, fixing a package build failure.
- The Python target now records its resource classes, methods, model declarations, and client class in `generate`'s symbol map; generated output is unchanged.

## 0.58.0 (2026-12-16)

### Symbol maps, token providers, CLI status command, and Speakeasy compatibility across all targets

This release ships a broad set of improvements across TypeScript, Python, Ruby, Java, Kotlin, PHP and CLI targets. Headline additions include a symbol map returned by `generate`, callable token providers for Python and Ruby credentials, a new built-in `status` command in generated CLIs, and `server_url` / `serverURL` aliases unified under the `compatibility: 'speakeasy'` profile.

- `generate` now returns a `GenerateResult.symbols` map per target that records every method, resource, client and model's file and declaration name — the map is versioned (`version: 1`) and never written into the generated SDK.
- Generated Python and Ruby clients now accept a callable (a function or `Proc`) in place of a string for any credential option, so rotating tokens and secret-manager lookups need no new client instance.
- Generated CLIs with a credential store now include a built-in `status` command alongside `login` and `logout`; a code extension that registers its own root `status` command must rename it or set `targets.cli.credentialStore.commandGroup`.
- `targets.cli.credentialStore.commandGroup` lets you move `login`, `logout` and `status` under a named group such as `auth`, registering them as `<bin> auth login` and so on.
- The `compatibility: 'speakeasy'` profile now applies to TypeScript, Python, Java and Ruby targets, adding `serverURL` / `server_url` / `server_url:` as a `base_url` alias on each; `generate --compat speakeasy` sets the profile on every supported target it produces.
- `clientSettings.baseUrlAliases` is removed — configs that still set it load but the key is ignored, and `generate` and `diagnose` report a `Config/RemovedOption` warning pointing to the replacement profile setting.
- Two new diagnostic warnings are reported: `Config/RemovedOption` for stale config keys and `Config/SpeakeasyServerUrlClash` when a client option or security scheme already occupies Speakeasy's base-URL alias name.
- Ruby SDKs whose config sets `clientSettings.defaultClientName` now declare the client class under that name (e.g. `Acme::Widgets.new`); the old `Acme::Client` constant remains as a deprecated alias.
- Generated PHP SDKs now declare every inline enum class a model or service method names, fixing `Class not found` decoding errors for inherited models and inline path-parameter enums.
- Java and Kotlin code samples no longer produce variable names that shadow or redeclare the client or reserved Java keywords, so generated READMEs, `api.md` snippets and smoke tests compile without errors.

## 0.57.0 (2026-12-15)

### Client name clash warnings, CLI code-extension improvements, and language-specific error refinements

This release adds early warnings when a client name clashes with something the generated SDK already declares, extends the CLI code-extension API with global-flag shadowing and exit-code ranges, upgrades Ruby formatting to nishfmt, and ships breaking error-type changes for Go, Kotlin, and Java. The CLI context JSON moves to version 3.

- `scalar diagnose` and `scalar generate` now report a new `Target/ClientNameClash` warning before generation starts when the SDK's client name would clash with a class or type a TypeScript, Python, Kotlin, Java, PHP, or Rust target already declares.
- Client names derived from `organization.name` that clash are automatically renamed (for example `API` becomes `APIClient` in TypeScript); a name set explicitly in `clientSettings.defaultClientName` that clashes instead fails generation with a message naming the conflict.
- The `Target/ClientNameClash` warning can be silenced with a `diagnostics.ignored` entry keyed by the clashing name, or suppressed per target with a `{ target }` entry.
- Generated CLI code extensions can now declare a command option with the same name as a global flag; the option wins on that command and the global flag is accessible under a prefixed fallback spelling such as `--request-timeout` or `--output-format`.
- A new `.exitCodeRange(from, to, description)` extension method lets a CLI command declare a contiguous range of exit statuses in one call; the range appears in `--help`, the man page, README, `SKILL.md`, and the recorded `scalar-sdk.cli-context.json`.
- Breaking: the generated CLI context JSON is now version 3; `parseCliContext` refuses version-2 JSON, and `CliContext`'s `contextVersion` field is typed as `3`.
- Generated Go SDKs now return `*TimeoutError` for SDK-set and transport timeouts; code that checks `err == context.DeadlineExceeded` or uses a direct type assertion on a timed-out call needs updating to use `errors.Is` or `errors.As`.
- Generated Kotlin and Java SDKs now throw `ConflictException` for 409 responses and `<Brand>TimeoutException` for SDK-set timeouts; existing catches of `<Brand>IoException` still cover timeouts.
- Generated PHP SDK configurations with a `targets.php.composerPackageName` that Composer would reject are now reported as `Config/InvalidComposerPackageName` before generation, with a suggestion for a valid name.
- Generated Ruby SDKs are now formatted with nishfmt 0.6.0 at RuboCop 1.92.3 defaults with double-quoted strings; the emitted `.rubocop.yml` reflects these settings so `rake format` reports no changes.

## 0.56.0 (2026-12-11)

### Dart pub.dev publishing now triggers from the release tag push, and Kotlin/Java SDKs fix name-collision build failures

This release changes how generated Dart SDKs publish to pub.dev with OIDC, simplifies the permissions required by the release workflow, and fixes two categories of Kotlin and Java SDK build failures caused by property name collisions.

- Generated Dart SDKs that publish to pub.dev with OIDC now publish from `sdk-release.yml` when the Scalar platform pushes the release tag, rather than being dispatched from `release-please.yml`.
- Because `release-please.yml` no longer dispatches `sdk-release.yml`, it no longer needs `actions: write` permission, and `sdk-release.yml` does not need to be on the repository's default branch to release.
- On your package's pub.dev Admin tab, make sure **Enable publishing from `push` events** is turned on; **Enable publishing from `workflow_dispatch` events** is now only needed to re-run a failed publish by hand.
- Kotlin and Java SDKs now compile when a schema property shares a name with a built-in model member such as `isValid`, `validate`, or `toBuilder`; the generated accessor takes a trailing `_` while the wire name is unchanged.
- Kotlin and Java SDKs now compile when two list properties singularize to the same adder name and parameter type, such as `posts` and `post`; only the plural member keeps the shared `addX` adder.
- The `promotion` config description now correctly states that a `manual` target holds each build at staging until you promote it.
- Hosted SDK builds compile JVM SDKs with Gradle 8.14, a newer 8.x than the generated wrapper's 8.12.
- The `GRADLE_COMPILE_INIT_SCRIPT` documentation now notes that the hosted compile uses the Kotlin 1.9.20 compiler, where a language version warning is logged but does not fail the build.

## 0.55.1 (2026-12-10)

### Smarter CLI authentication docs and overhauled release workflow

This release reshapes how generated CLIs document and handle credentials, introduces new README layout options for authentication content, and overhauls the release pipeline so the Scalar platform cuts releases on your behalf. Several breaking changes affect generated CLIs, default configs, and release workflows.

- Generated CLI READMEs now place the Authentication section directly after Usage, consolidating all credential guidance — `login`, environment variable exports, and per-command flags — into one place with Signing in and Signing out subsections.
- CLI command examples and code samples no longer repeat a credential flag when the CLI can supply it via `login` or an environment variable; only credentials that cannot be sourced automatically keep their flag.
- The `cliCodeSample` and `cliCommandArgs` APIs no longer accept `credentialsFromEnvironment`; pass `loginSuppliesCredentials: false` to keep a flag for a credential that `login` cannot supply.
- The shared README renderer now accepts an `authLayout` option to control where the Authentication section appears and whether it includes a fenced code example or a titled credential-table subsection.
- README sections titled "Flags and environment variables" or "Signing out", or containing headings with those texts, are now reported as `Readme/InvalidSection` and omitted, since the CLI generator owns those headings under Authentication.
- The Scalar platform now cuts each release; generated `release-please.yml` files publish on `release: published` instead of branch push, with reduced permissions, and a comment line tells the platform to manage tag creation.
- Generated release workflows now refuse to publish a stable version for an SDK on a prerelease channel, blocking accidental promotion via a retitled PR, `Release-As` footer, or hand-edited manifest.
- Release environments must be set to "Selected branches and tags" with a `v*` rule, and any leftover release workflows that run on release or tag-push events should be removed to avoid double-publishing.
- The default config now places the webhook `unwrap` helper on the existing `webhooks` resource instead of a numbered `webhooks_2` resource; runs without a stored config change shape on upgrade.
- The default config for new Go SDKs now sets `targets.go.options.codeStyle: "v2"`; existing stored configs are unchanged, but runs without a stored config will switch from `v1` to `v2` on upgrade.

## 0.55.0 (2026-12-10)

### WebSocket support for C++, typed union arms in Rust and C#, and multi-file uploads in CLIs

This release adds WebSocket methods to C++ SDKs, fully types inline union arms in Rust and C# generated code, brings multi-file and chunked-parts upload commands to generated CLIs, improves how out-of-range defaults and examples are handled across all targets, and cuts Kotlin compile times roughly in half on the hosted build.

- C++ SDKs now generate WebSocket methods: `client.pet().connect(id)` returns a move-only `WebSocketConnection<Send, Recv>` that sends typed messages, receives server events, and streams with a range-for loop.
- Rust SDKs now type the inline object arms of declared union components as named structs (e.g. `Step::Variant1(StepVariant1)`) instead of `serde_json::Value` aliases.
- C# SDKs now declare the inline object arms of recursive map components as typed records instead of raw `JsonElement`, narrowing what callers can assign.
- Generated CLIs now support multi-file uploads via a repeatable `--files key=path` flag, and chunked-parts uploads via new `--part-size` and `--part-concurrency` flags.
- A `default` value that does not fit its schema's declared type or format is no longer sent or shown in signatures, doc comments, or code samples; the new `Schema/DefaultOutOfFormat` warning identifies it.
- Large `int64` examples that round-trip cleanly are now used in code samples and README snippets instead of being dropped, fixing Java and Kotlin generation failures over such values.
- Generated Java and Kotlin models now extend shared runtime base classes (`JsonModel`, `JsonShape`, `JsonModelBuilder`), shortening every model file without changing any public signature.
- An operation that declares a `101` upgrade response alongside a `2xx` now generates a plain HTTP method returning the `2xx` body; set `kind: websocket` in config to keep the WebSocket connection.
- PHP and Ruby generated SDKs now restore the array or map container at recursive `$ref` boundaries, so only the element type is opaque rather than the whole value.
- The hosted Kotlin compile stage now uses the K2 frontend, cutting cold compile time from about 132 seconds to about 75 seconds; generated SDKs are still compiled at language version 1.8.

## 0.54.0 (2026-12-08)

### Smarter default model selection, typed recursive types, and wide cross-language fixes

This release makes generated SDKs smaller and more accurate by default. The generator now promotes frequently repeated inline shapes into named models automatically, recursive types are properly typed in Kotlin, Java, and Python, and a broad set of correctness fixes lands across Go, Ruby, Swift, TypeScript, C++, and more.

- Default configs now declare up to 256 additional named models for components that appear three or more times inline, reducing duplicated types in large generated SDKs. Set `DefaultConfigOptions.recommendModels: false` to restore the previous behavior.
- If you run without a pinned config (a remote document or `--no-config`), nested types that were previously inline may now become top-level models on every run. Pin a config before publishing.
- `Model/Recommended` now reports components rendered many times as inline copies. Its fix runs only under `diagnose --apply-fix`, never `diagnose --fix`. Components marked `x-scalar-ignore` or `x-fern-ignore` are no longer reported.
- If your config sets `diagnostics.failOn: "info"`, the new `Model/Recommended` info findings may cause `diagnose` to start failing.
- Kotlin and Java SDKs now type inline objects and union arms inside recursive components as nested classes instead of `JsonValue`. Code that passed or received `JsonValue` for those positions needs to be updated to use the generated class.
- Python SDKs now type inline objects inside recursive schemas as nested model classes and `TypedDict`s instead of `object`. Code that read such fields as dicts (`orbit["planet"]`) now reads attributes (`orbit.planet`).
- A Go resource named `clients` or `fields` no longer replaces the root `client.go` or `field.go` file. It is now named `ClientsService` and reached as `client.Clients`.
- Java and Kotlin SDKs that failed to compile when a union or variant was named `None` now generate correctly. Swift SDKs now backtick a parameter or member named `await` so the package parses and builds.
- Examples that do not match their schema's declared type or format are no longer used as literals in code samples or README snippets. The new `Schema/ExampleOutOfFormat` warning identifies the problem.
- A `$ref` key inside literal example data (a schema `example`, `default`, `const`, or `enum`) is now treated as plain data instead of a reference, fixing spurious `Document/ReferenceError` failures.

## 0.53.0 (2026-12-08)

### Code extensions rename, smarter model naming, and Swift multi-part uploads

This release ships several breaking changes across the generated CLI, Ruby, TypeScript, Swift, Go, Python, Java, and Kotlin SDKs, alongside credential-masking improvements in multiple languages and a fix for duplicate model names in config-free runs.

- The CLI's custom-code feature is now called code extensions: rename `targets.cli.customCode` to `targets.cli.codeExtensions`, move `custom/` to `extensions/`, and update `#custom/*` imports to `#extensions/*` (experimental).
- The scaffold command is now `code-extensions add cli "<command>"` and the flag is `generate --code-extensions <dir>`; the old `--custom-code` flag and deprecated `checkCustomCode` option are removed.
- Config-free runs no longer assign the same name to two models that spell the same key: the second is named after the model that references it (for example `customer_address`), or suffixed with a number if no such model exists.
- Ruby resource classes that would spell a core constant such as `String` or `Hash` are now declared with an `API` suffix (`Resources::StringAPI`); the accessor and file name are unchanged.
- TypeScript resource classes named `Array`, `Record`, or `Omit` are now declared as `<Name>Resource` (for example `RecordResource`); the client accessor is unchanged.
- The Swift SDK now generates multi-file signed uploads (`signedUpload.files`) and sends large files in parts (`signedUpload.parts`); `SignedUploadError` is a reserved name in every Swift SDK from this release.
- Generated CLIs now mask credentials in every URL they print, including login lines, environment lists, and structured error output; a base URL that cannot be parsed is stored under its masked text.
- Generated CLI binary-writing commands (signed-URL downloads and binary responses) now reject `--format`, `--transform`, and `--raw-output` with exit code 2, and treat `--output -` as standard output.
- A target's `prereleaseType` now flows into the generated `release-please-config.json`, adding `"versioning": "prerelease"`, `"prerelease-type"`, and `"prerelease": true` when a channel is set.
- Java and Kotlin SDKs now use fixed `buildSrc` convention plugin ids (`sdk.java`, `sdk.kotlin`, `sdk.publish`) instead of brand-named ones, improving Gradle build-cache reuse across SDKs.

## 0.52.0 (2026-12-05)

### Credential masking across all SDKs, Python recursive type fix, and CLI pipe improvements

This release ships consistent credential masking in printed output for every generated SDK language, two breaking changes to generated Python SDKs around recursive schemas and type alias exports, new Go const-field validation, improved CLI piped-input handling, and broader `Model/TargetReservedName` diagnostic coverage across all targets.

- Every generated SDK now masks credentials in printed URLs — userinfo and common query parameters such as `access_token`, `api_key`, and `X-Amz-*` — using one consistent rule across log lines, error messages, and debug output.
- **Breaking (Python):** a recursive map or array schema of union values that cycles back to an undeclared type is now typed `object`; code that read those nested fields as model attributes must now read them as dictionary keys.
- **Breaking (Python):** `backCompat.typeAliases` entries are now exported from `__all__` and re-exported from every module that re-exports their target; a deprecated alias is kept importable but excluded from `__all__` and re-exports.
- Generated Go SDKs now register a field validator for a `const`-pinned optional request field (plain `string` or `int64`), letting the union decoder distinguish arms by their `kind` the way single-value `enum` fields already did.
- **Breaking (CLI):** a string beginning with `@` in piped JSON or YAML input now reads the named file, matching flag behaviour; a new `--no-stdin-files` switch sends such values as literal text instead.
- **Breaking (CLI):** a nullable list flag now splits a single occurrence that opens with `[` into individual items, so `--tag '[a, b]'` sends `a` and `b` rather than the one item `[a, b]`.
- The `Model/TargetReservedName` diagnostic now covers all supported languages, with `data.renamedTo` naming the exact identifier the generated SDK writes.
- Generated TypeScript SDKs now compile when an operation declares `Accept` or `Content-Type` as a header parameter, resolving a duplicate-key error that previously blocked `tsc`.
- A generated TypeScript SDK with both a root `webhooks` resource and a `Webhooks` helper now compiles; the resource class is emitted as `WebhookResource` to avoid the name collision.
- Generated Kotlin and Java code samples for an untyped (`JsonValue`) multipart member now pass `JsonValue.from(…)` rather than a bare map, fixing a compilation error.

## 0.51.0 (2026-12-04)

### Generated CLIs gain standalone binaries, and SDKs across all languages compile cleanly with reserved names

This release overhauls how generated CLIs are installed and distributed, fixes a wide range of name-collision compilation failures across Go, Rust, TypeScript, Kotlin, Java, Ruby, C#, Python, PHP, and Swift, and tightens several CLI output behaviors that scripts relied on.

- Generated CLIs now default to `publish.binaries: true`, so the release workflow compiles standalone binaries and attaches them to each GitHub Release alongside `install.sh` and `checksums.txt`.
- Generated CLIs gain `upgrade` and `uninstall` commands, and check GitHub Releases for a newer version at most once a day.
- The `npm install -g` install line is no longer shown in the README, `SKILL.md`, or `x-scalar-sdk-installation` unless `targets.cli.publish.npm` is explicitly enabled; set it to keep the line.
- `--format raw` now prints the response body exactly as the server sent it, byte for byte, so integers past 2^53 keep their precision and `1.0` stays `1.0`; it no longer reflects `unwrapResponseFields` or key casing.
- Running a CLI binary or command group with no subcommand now prints help on stdout and exits 0 instead of writing to stderr and exiting 2.
- `--debug` output now goes to stderr instead of appearing on stdout ahead of the result.
- Global flags such as `--format` and `--base-url` typed after a command group but before a subcommand (for example `<binary> widgets --format json list`) are now accepted instead of failing with exit 2.
- Models named after language built-ins or runtime helpers are now automatically renamed in every target language so the generated SDK compiles without manual intervention; the `Model/TargetReservedName` diagnostic reports these.
- Kotlin and Java SDKs no longer declare a class named `Companion`, and no longer declare a class with the same name as a type its own body declares (`Known`, `Value`, `Builder`, etc.), both of which previously failed to compile.
- Generated Rust models now expose `set_<field>` mutating setters alongside the existing `with_<field>` methods, preventing stack overflows when building wide models in debug builds.

## 0.50.0 (2026-12-04)

### Binary CLI downloads, union type renames, nishfmt for Kotlin/Java, and more

This release ships improvements across the generated CLI and several SDK targets. There are breaking changes in the CLI's flag grammar, error format, and type naming conventions, as well as the removal of `scalar-sdk.manifest.json` from all generated SDKs. Upgrade notes for each breaking change are included below.

- Generated CLI commands that return a binary response now write the body as bytes and gain an `--output <path>` flag that streams it to a file via a `.part` temporary, so a failed download leaves nothing truncated.
- Generated CLIs flatten a `oneOf`/`anyOf` union request body into per-property flags (e.g. `--kind square --side 4`) alongside an optional `--body` blob, and now refuse to send when a required discriminator key is missing.
- Nullable array parameters in generated CLIs now use a repeatable singular flag (`--topic a --topic b`) instead of a bracketed list string; some flag names change as a result.
- Generated CLIs print human-readable error text under `--format-error pretty` instead of indented JSON; scripts that parsed that output should switch to `--format-error json`.
- Untitled inline union arms are now named by zero-based position (`UnionMember<n>`) in TypeScript, Python, and Ruby SDKs; code that imports or annotates an arm by its old name must be updated.
- Generated SDKs no longer contain `scalar-sdk.manifest.json`; regenerating leaves any existing copy in place, so delete it by hand if you want it gone.
- The CLI `custom/` folder is now treated as generated output when copied from `targets.cli.customCode.dir`; a `custom/.scalar-copy` marker distinguishes generator-owned copies, and repositories upgraded from 0.49.0 must delete `custom/` once before the next run.
- Kotlin and Java SDKs now format `.kt` and `.kts` files with nishfmt (native ktfmt 0.65) when available via `@amritk/nishfmt` or a `nishfmt` on `PATH`; the WebAssembly formatter remains the fallback and both produce identical bytes.
- Generated PHP SDKs now require PHP 8.2, and properties typed as only `null` are now properly typed as `null` in PHP and Ruby SDKs rather than as untyped values.
- C++ vcpkg and Conan packaging is now opt-in via `targets.cpp.publish`; add `"publish": { "vcpkg": true, "conan": true }` to keep both packaging methods in an existing C++ SDK.

## 0.49.0 (2026-12-02)

### Build metadata, smarter commit messages, and a wave of breaking changes across generated SDKs

This release adds two new generator-level features — build metadata written to `.manifest.json` and a richer `--commit-message` diff powered by `@scalar/sdk-harness` — alongside breaking changes in generated CLIs, Go, PHP, Ruby, and Rust SDKs that improve type safety, credential masking, and naming consistency.

- The new `metadata` option (or `generate --metadata <json>`) writes `{ document: { version, versionHash }, build: { hash } }` to `.manifest.json` at each target's output root; without the option, nothing is written.
- `generate --commit-message` now compares the full previous build with the new one via `@scalar/sdk-harness` (install version 0.3.7 or later separately); without it the flag prints an install hint on stderr and exits 1.
- Generated CLIs now reject flag values that do not fit their declared type — a non-number for a number flag, a bare word for an object flag, an unknown `--format` — as a usage error (exit 2) before any request is sent.
- Generated CLIs expand dotted leaf flags (`--parent.field`) to every object-valued input, not only top-level body properties, covering object query parameters, pagination fields, and arrays of objects.
- Generated CLIs evaluate `--transform` and `--transform-error` as GJSON paths instead of plain dot paths, adding array projections, queries, wildcards, multipaths, pipes, and built-in modifiers.
- Generated CLIs now upload a file for raw-bytes request bodies: `--body <path>` names the file, `--body -` reads stdin, and piped stdin is streamed rather than parsed as JSON.
- Rust SDKs: a binary download's `send()` now returns a `BinaryResponse` with the body unread; call `.bytes().await`, `.bytes_stream()`, or `.write_to(path)` to consume it.
- Go SDKs: shared, unconfigured inline components are now declared once per usage site and named under that site, so a type shared across two operations gets a name per operation rather than reusing the first one.
- PHP SDKs: every model gains `unserializeFromApiPayload(array $data)`, service method names now use method casing for initialism-configured words, and `composer.json` now requires PHP `^8.1`.
- Credential masking improvements land across C#, Dart, Java, Kotlin, PHP, Ruby, and Swift SDKs, keeping base URL user info and query credentials out of logs, dumps, and error messages.

## 0.48.0 (2026-12-01)

### Deprecation markers across all languages, multi-file and multipart uploads for more SDKs

This release lands deprecation annotations in every generated SDK, extends multi-file and multipart signed-upload support to C#, Dart, Kotlin, Java, and Ruby, improves retry control in Python and Rust, sharpens union and type naming across Go, Python, Ruby, and TypeScript, and adds diagnostic documentation links and a richer machine-readable context command to the generated CLI.

- Every generated SDK now surfaces deprecation markers on the declarations the API description marks deprecated — covering schemas, union arms, parameters, enum members, and accessors — without marking the surrounding union or operation as deprecated.
- Generated CLIs now include a `context` command (version 2) that prints machine-readable notes on non-interactive use, authentication flags, error format, and a full exit-code table — breaking compatibility with version-1 `context` JSON.
- Multi-file and multipart signed uploads are now generated for C#, Dart, Kotlin, Java, and Ruby SDKs; both Dart and Ruby SDKs no longer report `Unsupported/SignedMultiFileUpload` or `Unsupported/SignedPartsUpload`.
- Python SDKs now accept a `max_retries` keyword on every request method, and per-operation `maxRetries` now also applies to signed-upload file transfers and signed-URL fetches.
- Rust SDKs now honour a per-operation or per-resource `maxRetries` from `defaultRequestOptions`, and code samples now build named union values so union-argument operations get working examples.
- Rust crates now ship `SKILL.md` at the crate root and under `.claude/skills/<name>/`, matching the agent-skill files the other SDKs already generate; set `settings.agentSkill: false` to opt out.
- Go `v2` SDKs rename several union members, type more union fields as typed carriers instead of `interface{}`, and type required discriminator tags as `constant.X` so the tag is always sent — `v1` output is unchanged.
- Go `v2` union enum arms are now named `Of<Title>` and untitled object arms are named `…Object`; request-side enum arms declare a typed enum constant alongside them.
- TypeScript and Ruby SDKs now type the inline objects inside recursive components, leaving only the back-reference itself as `unknown` or `Internal::Type::Unknown`, where previously the entire value was opaque.
- Every diagnostic rule's `docsUrl` now links to a stable page at `https://scalar.com/products/sdk-generator/diagnostics/<category>/<rule>`, carried by findings from `diagnose --json` and `generate`.

## 0.47.2 (2026-11-30)

### Multi-file and multipart signed uploads for TypeScript and PHP

This release republishes packages that were versioned but never pushed to npm, and includes the full set of changes from that prior release. The headline additions are multi-file and multipart signed upload support in generated TypeScript and PHP SDKs, plus a concurrency fix for interrupted multipart uploads in generated Python SDKs.

- Generated TypeScript SDKs now support `signedUpload.files`, accepting a `Map` or plain object of files sent in key order, with strict validation of the API's URL response before any file is transmitted.
- Generated TypeScript SDKs now support `signedUpload.parts`, uploading large files or streams in concurrent signed parts; a failed part stops the upload, calls the configured abort endpoint, and raises with the failure details.
- Generated TypeScript SDK methods configured with `signedUpload.parts` accept `partSize` and `partConcurrency` alongside their request options, and automatically increase part size when a file would exceed the maximum part count.
- Generated TypeScript SDK READMEs now include a 'File uploads' section describing multi-file and multipart upload behaviour.
- Generated PHP SDKs now support `signedUpload.files`, accepting an `array<string,string|FileParam>` with key-order delivery and full validation of the signed-URL response before any file is sent.
- Generated PHP SDKs now support `signedUpload.parts`, streaming files in concurrent non-blocking parts via `stream_select`, with per-part signing, retry, and abort on failure.
- Generated PHP SDK methods configured with `signedUpload.parts` accept `partSize` and `partConcurrency` per call; parameters sharing those names in the API description receive a `_` suffix to avoid conflicts.
- Generated Python SDK sync clients now correctly wait for all in-flight upload parts to finish before sending an abort request when an upload is interrupted with Ctrl-C on Python 3.12 and older.

## 0.47.1 (2026-11-30)

### Environment variable prefix unification and retry configuration

Generated SDKs now read environment variables under a unified prefix across all languages, and methods can configure their own retry limits. This release also includes type naming improvements for discriminated unions and bug fixes across multiple targets.

- Environment variable prefixes are now consistent across all SDK targets, so configuring one prefix applies to every language. For multi-word SDK names without a configured prefix, Python, Kotlin and Java now read `ACME_DEV_BASE_URL` instead of `ACMEDEV_BASE_URL`.
- Methods can configure their own `defaultRequestOptions.maxRetries`, which applies when the caller does not set one. Supported in TypeScript, CLI, C#, C++, Dart, Kotlin, Java, Go, Python, Ruby and Rust SDKs.
- Discriminated union arms nested under another type are now named after their discriminator value instead of their title in TypeScript, Python, Ruby and Go v2 SDKs. For example, `Project.Done` instead of `Project.FinishedTask`.
- Generated CLI now accepts `--no-input` on every command and group to disable prompting, making it easier to use in scripts.
- CLI agent skill files moved from `.claude/skills/<slug>-cli-sdk/` to `.claude/skills/<binary>-cli/` and now describe operating the command rather than calling an SDK.
- TypeScript and CLI SDKs now retry configured methods the specified number of times. A method with `maxRetries: 0` is never retried.
- Python async client now sends `User-Agent: <Name>Async/Python <version>` to distinguish it from the sync client.
- Kotlin and Java SDKs now send `User-Agent: <Name>/Kotlin <version>` from the sync client and `<Name>Async/Kotlin <version>` from the async client.
- Ruby SDKs gain `client.with_raw_response` for accessing HTTP status, headers and request ID alongside the decoded response.
- Rust SDKs gain `send_with_response()` on request builders to return both the decoded data and the raw HTTP response details.

## 0.47.0 (2026-11-27)

### Irregular plural handling, file streaming, and body options

Generated SDKs now handle irregular plurals consistently across names, stream file uploads from disk in most targets, and send client body options in request payloads.

- Generated SDKs now singularize irregular plurals like `people` and `children` in type names and method signatures.
- TypeScript, Python, Go, C++, Dart, Swift, Kotlin, Java, Ruby, Rust and PHP signed uploads now stream regular files from disk instead of reading them into memory.
- C#, Kotlin, Java, Go, PHP, Swift, Ruby, Rust and TypeScript clients now send `sendAsBodyParam` options as top-level fields in request bodies.
- Generated CLIs can describe custom command groups with `cli.group(path, description)` and limit flag choices with the `choices` option.
- Signed-URL methods that fetch URLs on the API's own host now send the client's headers, query parameters and telemetry as ordinary requests do.
- Generated READMEs include new capability sections for file uploads, environments, enums, raw responses and undocumented requests where targets support them.
- The CLI custom-code gate now exports helpers for callers that build the CLI elsewhere, and refuses custom code that changes the command tree on rebuild.
- Python response models no longer shadow `BaseModel` attributes, and soft keywords `match` and `case` keep their spelling.
- Java and Kotlin workflows now survive Maven Central rate limiting with retry logic.
- An `allOf` that only documents a component reference now types as that component instead of copying its fields.

## 0.46.4 (2026-11-25)

### Credential handling improvements and serialization fixes

This release improves how generated SDKs handle credentials in default headers, fixes serialization of pages and responses to avoid leaking sensitive data, and adds experimental configuration for signed upload transport modes.

- Generated Dart SDKs accept `defaultHeaders` with `null` values to explicitly opt out of credentials on a per-request basis.
- Generated Python SDKs honor `default_headers={"Authorization": Omit()}` to opt out of credentials client-wide, and credential headers now match case-insensitively.
- Generated TypeScript SDKs store the client in a private field on pages and connections, so `JSON.stringify(page)` no longer includes configuration or credentials.
- Generated PHP SDKs no longer print credentials when debugging responses with `var_dump()` or `print_r()`.
- Generated Ruby SDKs define `as_json` on pages to serialize only page data, excluding the client and its credentials.
- Generated Swift SDKs no longer show URLs or base URLs when printing pages, which could expose query-placed credentials.
- Python SDKs with signed uploads in `isolated` mode now respect the client's `proxy`, `verify`, and `cert` settings when uploading files.
- The experimental `signedUploads.transport` configuration option allows choosing between `isolated` and `client` modes for signed upload requests.
- The SDK preview outline now includes `configKey` for each resource, showing its key in the config exactly as written.
- Breaking: Python `WebhookVerificationError` and `EmptyWebhookSecretError` no longer subclass the SDK's base error, so catch them separately around webhook helpers.

## 0.46.3 (2026-11-25)

### Idempotency keys, signed upload routing, and authentication fixes

Generated SDKs now send idempotency keys only on write operations, route signed upload confirmations to their declared servers, and handle authentication headers more precisely. Several targets also gained configurable timeouts and retry counts.

- Idempotency keys are no longer sent on `GET` requests in C#, Go, Java, Kotlin, PHP, Ruby, and TypeScript SDKs. Other methods still receive a generated key that is reused across retries.
- Signed upload confirm requests now route to the operation's own `servers` declaration in Go, PHP, Python, Ruby, Swift, and TypeScript SDKs, instead of always using the client's base URL.
- Go and Python SDKs now honor `clientSettings.defaultTimeout` and `clientSettings.defaultRetries.maxRetries` from the configuration, applying them as client defaults that can be overridden per request.
- TypeScript SDKs now respect `defaultHeaders: { Authorization: null }` to explicitly omit credential headers, and `prepareRequest` runs before authentication validation.
- Python SDKs configured with `signedUploads.transport: "client"` can send uploads through a custom `http_client` transport, with `isolate_signed_uploads=True` available to restore isolated behavior.
- Go, Java, Kotlin, Swift, and TypeScript SDKs configured with `signedUploads.transport: "client"` can send uploads through the SDK client's HTTP transport, with isolation options available when needed.
- C++ webhook helpers now provide a `verify_signature` method that checks delivery signatures without parsing, alongside the existing parse method.
- Rust SDKs with OAuth client-credentials flows now automatically refresh tokens when the API returns a 401, fetching a new token and retrying the request.
- Swift and Rust SDKs now correctly paginate through `Link` header responses, following `rel="next"` links across all pages instead of stopping after the first.
- TypeScript promise rejection handlers now type their error parameter as `any` instead of `unknown`, matching the standard `Promise` interface and fixing compatibility with existing error handling code.

## 0.46.2 (2026-11-23)

### C++ target is stable and signed-URL fetches send SDK headers

The C++ target is now stable with source compatibility guarantees, and signed-URL fetches now send the SDK's own headers when requesting resources from the API's host.

- The C++ target is now stable, with source compatibility promised across minor releases.
- Generated C++ SDKs now support client options sent in request bodies via `sendAsBodyParam`.
- Signed-URL fetches to the API's own host now include SDK headers like `User-Agent` and `X-Scalar-*` headers.
- Signed-URL fetches now write the same request and response logs as other SDK calls.
- The generated CLI now excludes SDK headers from its own signed-URL fetches, since the TypeScript SDK sends them by default.
- Generated C++ READMEs now present known gaps as current SDK limitations rather than experimental features.
- The C++ README compatibility promise now documents when API additions remove methods.

## 0.46.1 (2026-11-21)

### Generated CLIs wrap output and reject missing required inputs

This release ships improvements to generated CLIs, signed upload configuration for callers behind proxies or private CAs, and fixes to webhook verification across multiple targets.

- Generated CLIs wrap pretty output cards to the terminal width, including nested responses and table fallback, while preserving full values in redirected output.
- CLIs now reject missing required inputs before sending requests, and accept whole JSON arrays alongside repeated object items for object-array flags.
- Required request bodies must now be supplied even when every property is optional; scripts that previously sent an empty POST must pipe `{}` or supply body flags.
- C++ SDKs now support proxy and CA certificate configuration through `CurlTransport::Options`, including `proxy`, `no_proxy`, and `ca_bundle` or `ca_path`.
- C# SDKs with signed uploads add `ClientOptions.SignedUploadConnection` for callers who reach the internet only through a proxy or private CA.
- Dart SDKs gain a `connection` option with proxy and TLS settings the client connects with, so callers behind a proxy or private CA can reach the upload host.
- Go SDKs with signed uploads add `option.SignedUploadTransport`, an opt-in marker for custom transports so proxy or TLS setups reach the upload host.
- PHP SDKs with signed uploads gain a `signedUploadConnection` request option for callers who reach the internet only through a proxy or private CA.
- Python and Ruby webhook verifiers now treat malformed `webhook-signature` entries as non-matching rather than raising unrelated errors.
- TypeScript SDKs export `signedUploadTransport(fetch)` to declare that a custom fetch sends requests as handed over, so proxy or TLS setups reach uploads.

## 0.46.0 (2026-11-20)

### Generated branch configuration and per-target config types

This release refines how the generator handles per-target configuration and introduces a new setting to control the branch name for pristine SDK output. The internal configuration structure now gives each target language its own typed view, ensuring targets only carry settings they understand. Generated SDKs work exactly as before, with improvements to CLIs, C++, Go, TypeScript, and Java/Kotlin.

- Generated CLIs now print lists of objects as tables when you pass `--format pretty`.
- C++ models are now organized under `include/<root>/models/` instead of splitting `$shared` types into their own directory.
- C++ requests now have their own types separate from response models, with `readOnly` and `writeOnly` properties correctly split between them.
- C++ SDKs accept `targets.cpp.packageName` to name the library, matching other languages.
- Go unions with an enum arm beside other arms are now typed unions instead of `interface{}`.
- TypeScript packages now provide proper CommonJS declarations for `require` consumers.
- Java and Kotlin SDKs with signed uploads can send the upload through your own `HttpClient` by implementing the new `SignedUploadTransport` marker interface.
- Set `destinations.production.generatedBranch` to name the branch pristine generator output is pushed to, replacing the default `scalar-generated`.
- C++ webhook decode-only methods are now named after `parseUnsafe` by default (`parse_unsafe`) rather than `<method>_unverified`.
- Configuration reference pages now state the minimum language version each target supports, such as Python 3.9 or Go 1.22.

## 0.45.0 (2026-11-18)

### Custom CLI commands and refined model generation

Generated CLIs can now load custom commands from a TypeScript file you provide, with full type safety and hooks into the CLI runtime. Models that only error responses use are no longer generated, and reserved names in Java, Kotlin and Ruby are now handled automatically.

- Custom CLI commands can be added through `targets.cli.customCode`, with a typed builder API for arguments, options and hooks into the CLI runtime.
- Before writing files, the generator installs and runs a staged copy of the CLI to validate custom code and render documentation from the full command tree.
- Models used only in error responses are no longer generated in C++, Dart, Go, Java, Kotlin, Ruby, Rust and Swift, since error bodies are returned as raw JSON.
- Java and Kotlin models no longer take names that shadow `java.lang` or Kotlin implicit imports such as `Error`, `Exception` or `Result`.
- Ruby SDKs no longer alias models at the gem root when the name would shadow constants like `Error`, `Client` or `VERSION`.
- Signed uploads in Java, Kotlin, Go, Python and TypeScript now use the proxy and TLS settings configured on the client.
- The CLI gains a hidden `context` command that prints the full command tree as JSON, including custom commands and their metadata.
- Generated CLIs can register five hooks in custom code: `flagDefaults`, `beforeCommand`, `afterCommand`, `onError` and `clientOptions`.
- ProGuard and R8 keep rules for JVM SDKs are now targeted, allowing most of the SDK to be shrunk and obfuscated in minified builds.
- The in-memory compilation steps now live in browser-safe packages, so hosts can resolve and compile exactly as the CLI does.

## 0.44.0 (2026-11-17)

### Improved typing for wrapped references and AsyncAPI smoke testing

Generated SDKs now name models directly at array elements, map values, and nullable branches instead of declaring per-site wrapper types. AsyncAPI documents with WebSocket channels can be smoke-tested, and gRPC RPCs transcoded to HTTP are also supported.

- Models are now referenced by name at array elements, map values, and nullable branches instead of generating wrapper types like `Holder.List` or `HolderMapItem`.
- AsyncAPI documents with only WebSocket channels can now be smoke-tested without an augmented OpenAPI document.
- Smoke testing now supports gRPC RPCs transcoded to HTTP under `grpc.protocol: transcode`.
- Open enums are now generated from unions of a free string and named constants, with each known value documented.
- CLI flag names with invalid `customCasings` spellings now fall back to derived names and report the `Config/InvalidCliCasing` diagnostic.
- Code sample formatters are only started for the targets being generated, reducing overhead when sampling additional languages.
- Generated CLIs now write underscores in flag names as hyphens to ensure values are passed correctly.
- Invalid casing spellings for CLI names are now rejected with a diagnostic rather than generating unparseable commands.
- The `GenerateResult.irForTarget` method now returns a per-target projection with config methods expanded and unrenderable methods omitted.
- Per-target IR projections now record omitted methods in `SdkIr.omittedMethods` and skipped union variants in `UnionType.targetSkippedVariants`.

## 0.43.1 (2026-11-14)

### Faster Kotlin and Java formatting with code sample improvements

Generated Kotlin and Java SDKs are now formatted with ktfmt 0.65 through a WebAssembly build, making formatting roughly ten times faster. Code samples can now handle OpenAPI examples with hundreds of thousands of array elements or object keys without crashing.

- Generated Kotlin and Java SDKs are formatted with ktfmt 0.65's kotlinlang style, which is roughly ten times faster than the previous formatter and no longer requires Node 24.15.
- Regenerating a Kotlin or Java SDK adds a trailing comma to every argument and parameter list that is split across lines.
- Code samples now handle OpenAPI examples with hundreds of thousands of array elements or object keys by collecting them with loops instead of spreading into function calls.
- The generator no longer runs google-java-format anywhere, and Java code samples in documentation ship without reformatting.
- Generated Kotlin is written in ktfmt 0.65's layout before the formatter runs, making generation faster.
- Without a native `ktrs` executable, the WebAssembly formatter now runs one worker per core (up to four) instead of leaving a core free.
- Formatted PHP output now parses on PHP 8.1 through 8.3 instead of only PHP 8.4.
- A config method written with `endpoint` alone, or with `verb` and `path` alone, now generates the same method as one that writes all three.

## 0.43.0 (2026-11-14)

### Proto smoke testing and code sample formatting improvements

This release brings smoke testing to proto-based Connect SDKs and improves code sample formatting performance by moving layout logic into the builders themselves.

- Smoke testing now works for SDKs generated from protos when every call is a Connect RPC, answering each procedure from the Connect protocol.
- Code sample builders now lay out samples themselves, removing the need for runtime formatters and improving performance.
- Rust SDK formatting is now significantly faster, dropping from about 6.8s to under 0.5s by formatting each file once across parallel processes.
- TypeScript SDKs now distinguish request and response shapes with explicit `<Model>Param` types, preventing accidental submission of read-only fields.
- Generated CLIs no longer create flags for `readOnly` properties nested in object body parameters, since servers ignore those values.
- Java code samples are now formatted at build time rather than runtime, eliminating the need to boot google-java-format.
- New timing and audit APIs let you track formatter choices and code sample performance with `nativeFormatterChoices()` and `codeSampleFormatStats()`.
- Generated SDK CI workflows now pin formatter versions to match the generator, preventing spurious format check failures.
- Config methods can now be written with just `endpoint`, or just `verb` and `path`, and the generator fills in the missing fields.
- Kotlin sources are now formatted with ktfmt until stable, fixing potential format check failures in generated SDKs.

## 0.42.1 (2026-11-13)

### C++ and PHP SDKs generate with standalone binaries again

This patch release fixes an issue where the standalone binary could not generate C++ and PHP SDKs, and improves how you configure methods when using the `endpoint` property alone.

- The standalone `scalar-sdk-generator` binary now generates C++ and PHP SDKs without errors.
- You can now write a method configuration with just `endpoint` (like `{"kind": "http", "endpoint": "get /users"}`), and the generator fills in the missing `verb` and `path` automatically.
- Methods configured with only `verb` and `path` now work the same way as those with all three properties.
- A new `Config/UnresolvedMethodEndpoint` warning reports methods whose `endpoint` cannot be parsed and have no `verb` and `path`.
- A new `Config/MethodEndpointMismatch` warning reports methods where `endpoint` points to a different operation than `verb` and `path`.

## 0.42.0 (2026-11-13)

### Faster code sample generation and improved smoke testing

Code samples are now laid out directly by the builder instead of runtime formatters, reducing generation time and memory usage. Smoke tests handle SDKs with no operations gracefully, and formatting across multiple targets is now parallelized.

- Code samples are now built in their final layout without runtime formatters for C++, C#, Dart, Go, Kotlin, PHP, Python, Ruby, Rust, Swift, and TypeScript.
- Generated C++, C#, Dart, and Swift SDKs now format files in parallel across worker threads when using bundled formatters.
- Ruby SDKs are now formatted with rbcop alone, reducing formatting time from minutes to seconds and removing the syntax_tree dependency.
- The `smoke-test` command now exits successfully when an SDK has no operations to test, instead of failing.
- Generated SDKs with no operations no longer include smoke test files, dependencies, or configuration.
- Generated CLI `upgrade` and `uninstall` commands now start from the user's home directory, avoiding conflicts with project-level package manager configurations.
- Config method objects can now be written with just `endpoint`, or just `verb` and `path`, and will generate correctly.
- Kotlin code samples now spell empty arrays in free-form JSON as `emptyList<Any?>()` so they compile successfully.
- Ruby properties named `1` through `9` are now emitted as `_1_` through `_9_` to avoid conflicts with numbered block parameters.
- Rust crates named after their own root modules now compile examples and tests correctly.

## 0.41.1 (2026-11-12)

### Improved method configuration and User-Agent headers

This release fixes how method configuration works when you write only some of the endpoint fields, and standardizes User-Agent headers across Python, C#, and Ruby SDKs.

- Methods configured with only `endpoint`, or only `verb` and `path`, now generate correctly. The generator fills in missing fields automatically.
- New warnings help catch mismatched endpoint configurations with `Config/UnresolvedMethodEndpoint` and `Config/MethodEndpointMismatch`.
- Python SDKs now send `User-Agent: <Name>/Python <version>` for both sync and async clients, matching the format other languages use.
- C# SDKs now send `User-Agent: <Name>/C# <version>` instead of including the client class name.
- Ruby SDKs now send `User-Agent: <Module>/Ruby <version>` with valid RFC 9110 token characters, fixing issues with strict API gateways.

## 0.41.0 (2026-11-11)

### Native formatters, unified one-arm unions, and smoke tests as framework suites

Generated SDKs now use native formatters when available, handle single-arm unions consistently across languages, and ship smoke tests integrated with each language's test framework rather than standalone scripts.

- Native formatters are now used when the exact pinned version is installed on PATH, falling back to WebAssembly builds otherwise.
- TypeScript, Python, Go, Rust, C++, PHP, Dart, Kotlin, Java, Swift, and C# all detect version-matched native formatters before loading bundled WebAssembly builds.
- The `SCALAR_SDK_FORMATTER` environment variable controls formatter selection: `auto` (default), `wasm`, or `native`.
- One-arm unions now render consistently across all targets, either as the arm type directly or as a named model when configured.
- Swift, Kotlin, Java, and C++ no longer wrap single-arm unions in enums or sealed classes.
- Smoke tests now ship as proper test suites: xUnit for C#, CTest for C++, pytest for Python, JUnit for Kotlin and Java, and framework-native suites for Go, Rust, PHP, Ruby, Dart, and Swift.
- Each smoke suite runs through its language's standard test runner and skips unless `TEST_API_BASE_URL` is set.
- The `smoke-test` command now accepts `--spec` and `--config` to compile operation facts from an OpenAPI document.
- Generated CLIs now ship on Bun 1.4.4, with improved cross-platform macOS signing support.
- Formatters are pinned to Biome 2.6.6, ruff 0.17.4, ktfmt 0.64, google-java-format 1.36.1, swift-format 604.0.0, CSharpier 1.3.0, and rustfmt 1.10.0.

## 0.40.1 (2026-11-10)

### Patch release to complete the previous publish

## 0.40.0 (2026-11-10)

### C# target stable, custom README sections, and signed uploads for more languages

The C# target is now stable and ready for production use. You can now add custom sections to generated READMEs without manual edits between regenerations. Signed upload methods are now generated for C#, C++, Dart, Rust, and Swift SDKs.

- The C# target is now marked as stable in the configuration schema and target catalog.
- Custom README sections can be configured with `readme.sections`, supporting position control and per-target filtering.
- Signed upload methods are now generated for C#, C++, Dart, Rust, and Swift SDKs, with type-safe file handling.
- Generated CLIs published to npm now check for updates against the npm registry and support upgrade commands.
- Webhook verification now honors configured signature algorithms and headers across Python, Go, Ruby, Kotlin, Java, Rust, TypeScript, and Dart targets.

## 0.39.0 (2026-11-06)

### CLI confirmations, improved pluralization, and form encoding

Generated CLIs can now prompt for confirmation before running destructive commands. This release also fixes how names are derived from plurals like 'analyses' and 'aliases', and improves form-encoded request body handling across multiple targets.

- CLI commands can now ask for confirmation before running. Set `cli.confirm` on a method or use `targets.cli.confirm: "delete"` to prompt before every `DELETE` operation.
- Names derived from plurals are now singularized correctly. Words like 'analyses', 'aliases', 'warehouses', and 'quizzes' now generate proper singular forms ('analysis', 'alias', 'warehouse', 'quiz').
- Form-encoded request bodies (`application/x-www-form-urlencoded`) are now properly encoded in C#, Go, Java, Kotlin, and Python SDKs instead of being sent as JSON.
- TypeScript SDKs and CLIs can now build with pnpm, Yarn, or Bun. Set `targets.typescript.packageManager` or `targets.cli.packageManager` to use an alternative package manager in generated workflows.
- Request types now include `readOnly` properties that serve as discriminator tags, so polymorphic requests carry the type information needed for dispatch.

## 0.38.0 (2026-11-04)

### Improved name pluralization and SDK credential handling

This release improves how array elements and model names are derived from plural nouns, and refines security credential selection across multiple targets.

- Array elements named from `-ie` plurals now use the proper singular form: `cookies` generates `Cookie` instead of `Cooky`, and the same applies to `movies`, `zombies`, `ties` and similar words across all naming.
- Generated CLIs with `openapi.operationSecurity` now send only the credentials each command's security requirements select, so conflicting schemes no longer overwrite each other.
- The CLI install script now updates your shell's startup file to put the command on `PATH`, so it works by name after installation without manual configuration.
- SDKs in C++, C#, Go, Kotlin, Java, Python, Ruby, Rust, Swift and TypeScript honor `openapi.operationSecurity`, sending each request only the credentials its operation requires rather than every configured credential.
- Experimental signed-URL methods landed in C++, Go, Rust and Swift SDKs for generating and fetching presigned URLs, with shared signing rules across all targets.

## 0.37.1 (2026-11-01)

### Signed URL methods ship for C++, C#, Dart, Go, Java, Kotlin, PHP, Python, Ruby and TypeScript

Experimental signed URL methods now generate across ten languages. Each target builds, signs and fetches secure URLs following shared byte rules so every SDK signs consistently. TypeScript and Python also render CLI commands for these methods.

- C++, C#, Dart, Go, Java, Kotlin, PHP, Python, Ruby and TypeScript SDKs now render `kind: signedUrl` methods for the `sign → return`, `sign → fetch` and `request → fetch` flows.
- Every SDK follows the same byte rules when signing: declaration-order JSON payload, absent properties left out, RFC 3986 percent-encoding, HMAC-SHA256 keyed with UTF-8 bytes over exactly the bytes in the URL.
- Generated CLIs for TypeScript SDKs now include commands for signed URL methods, calling the embedded SDK to build, sign and fetch URLs with per-param flags.
- New `clientSettings.idempotency` block lets you configure the idempotency key format as `uuid-v4` or time-ordered `uuid-v7`, with optional hyphens and custom prefix.
- CLI `upgrade` command now runs the owning package manager itself instead of printing instructions, and standalone binaries get an `install.sh` script for one-command installation.

## 0.37.0 (2026-10-29)

### PHP signed uploads, backward pagination, and hardened runtimes

This release brings file uploads to PHP SDKs, backward pagination to cursor schemes, and runtime security improvements across all targets.

- PHP SDKs now generate signed upload methods that handle the full upload flow, from initiation through pre-signed URL upload to confirmation.
- Cursor pagination can now step backward when the caller sets a backward parameter, with support landing in TypeScript, Python, CLI, C#, Swift, Dart, C++ and PHP SDKs.
- TypeScript and CLI SDKs gained hardened redirect handling that drops credentials when leaving the API origin, caps response bodies at 64 MiB, and masks secrets in logs.
- Swift SDKs changed scalar typing: `uuid` format is now `String`, `int32` is `Int`, and watchOS is no longer a supported platform.
- Generated package manifests now link homepage, repository, issue tracker, changelog and documentation, and list configured keywords.

## 0.36.11 (2026-10-26)

### PHP SDK enhancements and webhook verification improvements

This release brings significant improvements to generated PHP SDKs, including file downloads, date-time parsing, and webhook signature verification with no external dependencies. It also adds webhook companion methods and signed upload support across multiple targets.

- PHP SDKs now write raw responses to files with `toFile($path)` and parse date-times using configured fallback formats before falling back to PHP's own parser.
- PHP SDKs verify webhook signatures with a built-in verifier and no longer require the standardwebhooks package.
- PHP SDKs expose `getRequestID()` on raw responses and API exceptions, and add client conveniences like `withOptions()` and idempotency key support.
- Webhook helpers now generate `verify_signature` and `parse_unsafe` companion methods alongside the parse method across TypeScript, Python, Go, Java, Kotlin, Ruby and PHP.
- Signed upload methods are now generated for Go, Java, Kotlin, Ruby and the CLI, uploading files to pre-signed URLs returned by the API.

## 0.36.10 (2026-10-23)

### TypeScript webhook verification improvements and C++ SDK updates

This release brings a faster, built-in webhook verifier to TypeScript SDKs and extends signed upload support to TypeScript and Python. The experimental C++ SDK adds comprehensive features including client options, logging, and webhook handling.

- TypeScript SDKs now verify webhook signatures with a built-in verifier that is 2–6× faster than the previous library dependency.
- Signed upload methods are now available in TypeScript and Python SDKs for two-step file upload flows.
- The experimental C++ SDK can now authenticate requests, validate credentials at build time, and log requests at configurable levels.
- Generated Go, Java, Kotlin, and Rust SDKs can parse date-time responses in custom formats through `dateTimeSettings.fallbackFormats`.
- Method aliases can now point to methods on any resource, with independent control over positional parameters.

## 0.36.9 (2026-10-21)

### Configuration handling improvements and code generation refinements

This release improves how the generator handles Scalar configuration files, fixes how CLI samples appear in augmented OpenAPI documents, and refines generated SDK code across multiple languages.

- Configuration files are now converted on every run instead of being cached, so edits to `scalar-sdk.config.yaml` are no longer ignored after the first generation.
- CLI code samples and install instructions in augmented OpenAPI documents now appear under `CLI` instead of `Shell`, and regenerating replaces old entries cleanly.
- Generated C++ clients now send user agent headers, handle idempotency keys correctly, and build unions through explicit factory methods.
- Go SDKs now comma-join array query parameters by default, and v2 SDKs name union arms and enums more clearly based on discriminators or titles.
- Dart SDKs declare models only when they have a public identity, reducing the number of generated classes and improving the package surface.

## 0.36.8 (2026-10-19)

### Improved union handling and refined SDK documentation

This release improves how discriminated unions are generated across all targets and refines generated SDK documentation. Union arms that reference configured models now use those models directly instead of creating copies, and several documentation improvements landed for C# and PHP SDKs.

- Discriminated union arms that reference configured models are no longer copied; the configured models are used directly as union variants.
- C# SDK documentation now shows accurate method signatures in `reference.md` and correctly describes client options in README and `SKILL.md`.
- C# SDKs now mark deprecated required members as `[Obsolete]` and mark records that contain them to allow compilation.
- PHP union arms without their own component are now named more descriptively using `x-stainless-naming`, component names, or `UnionMember<n>` instead of generic `Variant<n>` names.
- Python models declared at the top level now stay importable from `types/` even when they reference subresource models, avoiding import path changes.

## 0.36.7 (2026-10-16)

### Operations can now route to their own server URLs

This release adds support for operations that declare their own server URLs in the OpenAPI document. Generated SDKs now send these operations to their declared hosts instead of the client base URL, while preserving environment selection and proxy support. The C++ target gets async clients, streaming, webhooks, and code samples.

- Operations with their own `servers` configuration now route to those hosts across all targets (TypeScript, C#, Go, Java, Kotlin, PHP, Python, Ruby, Rust, Swift), letting SDKs work with APIs that host different endpoints on different domains.
- C++ SDKs now generate an async client with methods that return futures or accept callbacks, alongside streaming support for Server-Sent Events and JSON Lines responses.
- C++ SDKs verify and decode webhook deliveries with Standard Webhooks signature schemes, plus ship code samples, a smoke harness, and build much faster on large APIs.
- Enum members renamed through `x-stainless-renameMap` or `x-fern-enum` now use those names in C#, Java, Kotlin, PHP and Ruby instead of deriving names from wire values.
- Generated documentation improvements include operation-specific API reference sections, better deprecation messages from `x-stainless-deprecation-message`, and repository links in package READMEs.

## 0.36.6 (2026-10-15)

### Expanded C++ and Dart SDKs, refined authentication and pagination

This release brings substantial progress to the experimental C++ and Dart targets, with generated clients, models and runtime components now available. C# SDKs receive refinements to union naming, credential handling and code samples, while TypeScript SDKs gain server variable options and bigint support for 64-bit integers.

- C++ SDKs now generate a complete client over libcurl with typed models, paginated operations and credential support.
- Dart SDKs now ship a client, models, resources, pagination, webhook helpers and formatted code samples.
- C# union arms that extend a component now take descriptive names such as `ThingNodeWithType` instead of positional ones.
- TypeScript SDKs accept client options for server variables, so a tenant in the host is set with `new Client({ site: 'acme' })` instead of a hand-built `baseURL`.
- Webhook helpers configured with `webhookKeyOpt: false` no longer emit signature verification when no verifying helper shares their events.

## 0.36.5 (2026-10-09)

### OAuth token revocation, resource indicators, and query parameter fixes

This release adds OAuth token revocation when signing out of generated CLIs, introduces resource indicators for requesting API-specific tokens, and fixes query parameter serialization in Java and Kotlin SDKs.

- Generated CLIs now revoke OAuth tokens at the provider when you sign out, using the RFC 7009 endpoint set in `targets.cli.credentialStore.oauth.revocationUrl` or discovered from OpenID Connect metadata.
- Generated CLIs and Rust SDKs can now request OAuth tokens for a specific API, sending `openapi.securitySchemeSettings.<scheme>.resource` and `audience` on every token request.
- Java and Kotlin SDKs now follow OpenAPI `explode` for query parameters when `querySettings.arrayFormat` is not set, repeating keys instead of comma-joining them.
- Ruby SDKs now spell boolean and numeric enum members as their JSON types instead of symbols, so `true`, `false`, integers, and floats are sent correctly.
- Kotlin and Java SDKs publishing to Maven Central now release uploads automatically instead of waiting for manual approval in the Central Portal.

## 0.36.4 (2026-10-09)

### Per-target skip settings now isolate each SDK, and Java, Kotlin, and Ruby are stable

This release applies per-target `only` and `skip` settings to each SDK on its own, so skipping operations or models for one target no longer affects the others. Java, Kotlin, and Ruby are also promoted to stable targets.

- Per-target `only` and `skip` settings now apply to each target independently, so a resource or method skipped for one target does not appear in that SDK even when another target keeps it.
- A resource skipped for a target also drops its methods, subresources, and the models declared under it, for that target only.
- `only` and `skip` on webhook unwrap helpers and streaming overloads are now honored whether you generate one target or several.
- Code samples follow the same per-language settings, and every target now honors document-level per-target skip lists on union variants and object properties.
- Generating several targets at once stays fast, because targets with the same `only` and `skip` settings share a single compile.
- Java, Kotlin, and Ruby are now stable targets: `list-targets` reports them as stable, and their configuration reference pages no longer carry the experimental note.

## 0.36.3 (2026-10-05)

### Python item-cursor pagination types

Python SDKs with item-cursor pagination now declare a protocol for cursor items, so imports and type checking work correctly.

- `from <package>.pagination import CursorPageItem` now resolves to a runtime-checkable `Protocol`, and paging behaves exactly as before.

## 0.36.2 (2026-10-05)

### README type accuracy, Python union fixes, and Go and Ruby naming fixes

This release improves README documentation accuracy across all target languages, fixes several Python SDK bugs related to union types and recursive structures, and corrects Go union routing and Ruby attribute naming.

- README authentication and client options tables now show the exact types each language declares, so they match what you see in your generated SDK.
- Python SDKs no longer silently drop wire aliases and date formatting inside recursive request unions.
- Python union response variants that extend a model now subclass it instead of duplicating all of its fields.
- Go discriminated unions now route by discriminator only when each variant has a unique value, preventing incorrect decoding.
- Ruby attributes that shadow built-in methods now take a trailing underscore to avoid conflicts.

## 0.36.1 (2026-10-02)

### Keychain support for CLI credentials, aliases for renamed types, and Go identifier fixes

This release improves credential management on macOS, adds aliases for renamed types in TypeScript and Python, and fixes Go identifier formatting issues.

- Generated CLIs now store credentials in the macOS Keychain through the system `security` utility, which works for both npm and standalone binary installs.
- TypeScript SDKs now support type aliases through `backCompat.typeAliases`, keeping legacy type names and imports working after types are renamed or nested.
- Python SDKs now support import path aliases, so existing imports keep working when types move or are renamed, with optional deprecation messages.
- Go SDKs now handle nested model types in request parameters correctly and format identifier segments like `sla` as `Sla` instead of `SLA`.
- Python request serialization now resolves forward-referenced union members, fixing runtime errors when sending requests with recursive union types.

## 0.36.0 (2026-09-30)

### Generated code checks, CLI environment selection, and Go pagination pages

This release checks generated Go code before writing it, fixes CLI credential routing across environments, and generates page types for Go pagination. C++ webhook signature verification now works correctly, and several type inference fixes improve Go SDK quality.

- The generator now checks Go code samples before writing them, and a sample that assigns a value of the wrong type to a struct field is withheld and reported as `Target/InvalidGeneratedCode`.
- Generated CLIs now match stored credentials to the selected environment: `login` and `logout` accept `--environment`, and the CLI reads a new `<PREFIX>_ENVIRONMENT` variable.
- Go SDKs now generate page types for page-number and offset pagination, with `GetNextPage` and `AutoPaging` methods that handle totals and empty pages correctly.
- C++ webhook signature verification now implements the Standard Webhooks HMAC scheme correctly, with constant-time comparison and timestamp tolerance checks.
- TypeScript SDKs no longer shadow globals like `Response` or `FormData` in `client.ts`, and Go request enums are typed correctly when fields reference the same component.

## 0.35.2 (2026-09-28)

### Homebrew cask publishing

This release adds support for publishing generated CLIs as Homebrew casks.

- Generated CLIs can now be published to Homebrew as casks with `targets.cli.publish.homebrew.cask: true`, with support for macOS notarization and shell completions.
- `replaceFormula: true` migrates users from a Homebrew formula to the cask automatically, with tap migration support.
- Generated Homebrew packages now pass `brew audit --strict` and `brew style`.
- Install commands for third-party Homebrew taps now use fully qualified names to avoid conflicts with official packages.

## 0.35.1 (2026-09-28)

### macOS binary signing and credential fallback for generated CLIs

This release adds code signing support for macOS CLI binaries and accepts publishing credentials under standard secret names used by other generators, making setup easier for repositories that already have those secrets configured.

- Generated CLIs can now sign macOS binaries with a Developer ID certificate and optionally notarize them, so they run on Apple Silicon without Gatekeeper warnings.
- Release workflows accept publishing credentials under common secret names used by other generators as fallbacks, so repositories with existing PyPI, RubyGems, Homebrew, or Maven Central secrets publish without adding new ones.
- macOS signing runs on Linux release runners, and signing credentials are checked before anything is compiled or published to npm.

## 0.35.0 (2026-09-26)

### Configure your integration branch and control how CLI commands nest

You can now name the branch where generated code is merged with custom work, choose how CLI subresources appear in help text and completions, and migrate a Homebrew tap from a cask to a formula without leaving two copies installed.

- `destinations.production.integrationBranch` sets the branch that receives generated releases and versioning commits (defaults to `scalar-next`).
- `targets.cli.subresourceSeparator` chooses between `colon` (`projects:tasks create`) and `space` (`projects tasks create`) in generated CLIs.
- `publish.homebrew.pullRequest` opens a pull request against protected taps instead of pushing directly.
- `publish.homebrew.replaceCask` migrates users from a cask to a formula automatically when the cask installs the same CLI command.
- Go SDKs now name discriminated union arms and request constructors after their tags, and order response fields consistently.
- Generated Swift SDKs now include a test executable that calls every operation against a mock server and writes a JSON report, as the other targets do.

## 0.34.0 (2026-09-24)

### Fern project detection and SDK variables support

This release reads Fern-annotated documents automatically and adds support for `x-fern-sdk-variables`, which moves common path parameters like workspace or project IDs from method arguments to client constructor options. Generation is also much faster for large APIs, and the augmented OpenAPI document gains Swift code samples.

- Fern-annotated OpenAPI documents are now read the Fern way when no config exists, deriving a starter configuration from `x-fern-*` extensions for grouping, method names, pagination, and more.
- Path parameters marked with `x-fern-sdk-variable` become client constructor options in TypeScript, Python, Java, Kotlin, and CLI targets, simplifying method signatures for multi-tenant APIs.
- Generation of large SDKs is now much faster, especially for C# and Go.
- SDK code samples are now generated for each named example in the request body, linked by example name and content type for the API reference example switcher.
- Swift code samples are now added to the augmented OpenAPI document, with typed arguments, pagination, and streaming operations.

## 0.33.5 (2026-09-23)

### Better error messages and Go SDK improvements

This release improves error messages for unresolvable references, improves Go SDK generation, and lets CLI sign-in pages show your organization's logo.

- Reference resolution errors now explain what went wrong and where, instead of surfacing raw errors.
- Go SDKs now honor per-target skip settings.
- CLI sign-in pages can show a custom organization logo set with `organization.logo`.
- Go SDKs generated with the `v2` code style now place parent path parameters in the params struct instead of taking them positionally.
- The Swift generator was rebuilt from scratch, with improved models, enums, and union handling.

## 0.33.4 (2026-09-22)

### Swift formatting, Go union fixes, Python circular import guards, and CLI environment picker

This release formats Swift SDKs automatically with a WebAssembly build of swift-format, fixes Go union declarations and name collisions, guards Python type re-exports against circular imports, and adds an environment picker to generated CLIs.

- Generated Swift SDKs are now formatted with a pinned WebAssembly build of swift-format, so no Swift toolchain is needed on the host machine.
- Swift SDKs now support macOS 12 and iOS 15, and names that collide after escaping no longer produce duplicate declarations.
- Go SDKs now declare component `oneOf` unions that no resource configures, fixing compilation errors.
- Python type package indexes now defer re-exports that would cause a circular import, and forward references now resolve through the full dotted module path.
- Generated CLIs for APIs with multiple environments now support a global `--environment` flag with shell completions and a new `environments` command.

## 0.33.3 (2026-09-20)

### Credential redaction in TypeScript request logs

This release makes TypeScript request logging safe for APIs whose credentials use their own header or query parameter names.

- TypeScript request logs now redact the credential headers and query parameters your API description names, not only a fixed list of common header names.

## 0.33.2 (2026-09-18)

### Credential stores, OAuth improvements, and multi-scheme authentication

This release stores generated CLI credentials in the operating system's credential store, improves OAuth flows, fixes SDKs for APIs that offer several authentication options, and reports unsupported OpenAPI operations instead of omitting them.

- Generated CLIs now store credentials in your operating system's native credential store (Secret Service on Linux, Credential Manager on Windows), falling back to a permission-restricted file when no store is available.
- OAuth flows gained device authorization support, better refresh token handling, and a styled callback page for browser-based sign-ins.
- Schema metadata such as defaults, examples, extensions, and `readOnly` flags written beside a `$ref` is now preserved.
- Unsupported OpenAPI operations (`QUERY`, `CONNECT`, custom methods) and `querystring` parameters are now reported with their source locations instead of being silently omitted.
- SDKs for APIs that offer several authentication alternatives no longer demand every credential at once.
- Generated workflows now use GitHub Actions versions that run on Node.js 24 and configure Gradle cache settings for private repositories.
- Java and Kotlin code samples now show documented enum defaults instead of always showing the first enum member.

## 0.33.1 (2026-09-17)

### Nullable references preserve metadata and improved CLI reliability

This release fixes how nullable references handle documentation and defaults, resolves CLI command collisions, and validates repository configuration before it reaches generated code.

- Nullable references now preserve property documentation, defaults, and naming metadata while reusing shared models.
- CLI commands no longer send path parameters twice when used positionally.
- Reserved CLI flag names like `--help` are now handled correctly, with `--version` available for body fields.
- Repository configuration is validated before generation, preventing shell injection risks in install commands.
- Client-level options can now be marked overridable, allowing per-request overrides of default values.

## 0.33.0 (2026-09-15)

### Warn when re-derived placement breaks public API

Adding operations can silently move methods to new subresources when the SDK structure is derived from the OpenAPI document. This release warns when public accessors change or disappear.

- Generation now warns when re-deriving resource placement renames or removes public methods, helping you catch breaking changes before you publish.
- CLI error messages no longer mention SDK constructor APIs that command-line users cannot use.
- TypeScript SDKs can now type `format: date-time` fields as JavaScript `Date` objects with `targets.typescript.options.dateTimeType: 'Date'`.
- Documents can now declare pagination schemes, response unwrapping, and client settings directly through extensions like `x-scalar-pagination` and `x-scalar-sdk-settings`.

## 0.32.14 (2026-09-14)

### Improved streaming support and model naming across languages

This release brings clearer streaming implementations across all targets, with dedicated decoders for JSON Lines responses and improved type safety. It also fixes a bug where generated types could shadow language built-in generics and break compilation.

- Models named after language generics (like `Array`, `List`, and `Record`) no longer shadow built-in types and break compilation.
- TypeScript, Python, C#, Go, Ruby, PHP, and Kotlin SDKs now have dedicated JSON Lines stream decoders instead of sharing the SSE handler.
- Go SDKs using the `v2` code style now support response unions that mix scalar and composite types, with flattened struct representations.
- TypeScript non-string header parameters are now stringified, fixing compilation errors for boolean and numeric headers.
- C# SDKs now stream newline-delimited JSON responses through `Core/Jsonl.cs`.

## 0.32.13 (2026-09-11)

### Clearer error class names in TypeScript SDKs

Generated TypeScript SDKs now report distinct error class names for better debugging and log grouping.

- TypeScript error classes now report their actual names instead of a generic `Error`, making debugging and error tracking easier.

## 0.32.12 (2026-09-11)

### Improved package registry linking and target stability in the config schema

This release improves how the SDK generator links to package registries across platforms, fixes PHP package name resolution, and records each target's stability in the config schema.

- Package registry URLs now support platform-specific addressing, including Maven Central artifacts, Go modules, and GitHub release binaries.
- PHP package name resolution now prefers Composer package names over internal namespace identifiers.
- The config schema now records each target's stability: in this release TypeScript, Python, Go, and CLI were marked stable and the other targets experimental.

## 0.32.10 (2026-09-11)

### Improved streaming responses, CLI documentation, and Go SDK generation

This release improves content negotiation for streaming responses across all targets, adds command group descriptions to generated CLI tools, and fixes several Go SDK generation issues, including WebSocket support and response type handling.

- Streaming responses now send the correct `Accept` header based on the API's declared media type instead of a hardcoded value.
- Generated CLI tools now display resource descriptions in command group listings, making help output more informative.
- Long CLI command samples wrap across multiple lines for better readability in documentation and man pages.
- Go SDKs now handle WebSocket channels and non-JSON response bodies like zip archives.

## 0.32.9 (2026-09-10)

### Go SDK v2 code style support and prerelease channel configuration

This release adds support for generating Go SDKs in the newer `v2` code style through `targets.go.options.codeStyle`. It also declares prerelease channels in the configuration schema for every package-publishing target.

- Go SDKs can now be generated in the `v2` code style by setting `targets.go.options.codeStyle` to `"v2"`, which uses `param.Opt` optionals and dedicated union types.
- Prerelease channels are now declared in the configuration schema for all targets that publish packages.
- Go request unions are now supported in the `v2` code style.
- The default Go code style is unchanged, so existing SDKs keep generating identical output.

## 0.32.8 (2026-09-09)

### Improved Go SDK generation

This release improves Go code samples and header handling for both Go code styles.

- Go code samples now match the code style being generated, with full support for `v2` params structs and nullable fields.
- Go header and cookie parameters are now guarded and unwrapped according to the code style, with correct handling of optional and required fields.

## 0.32.7 (2026-09-09)

### Faster SDK generation and improved config handling

This release brings substantial performance improvements to SDK generation across all target languages, with large OpenAPI documents generating noticeably faster. The release also fixes several language-specific issues.

- SDK generation is now significantly faster for all languages, with Go seeing the largest improvement.
- TypeScript generation is faster too, and its output is unchanged.
- C# SDKs now return the raw HTTP response for non-JSON binary content instead of trying to deserialize it as JSON.
- Java and Kotlin SDKs now handle query parameters in path segments and nested class references in code samples correctly.

## 0.32.6 (2026-09-08)

### Ruby gemspec metadata fix

This release fixes Ruby SDK metadata so generated gemspecs link to the repository correctly.

- Generated Ruby gemspecs now strip branch suffixes from repository URLs.

## 0.32.5 (2026-09-08)

### CLI file uploads and Java and Kotlin compilation fixes

This release fixes file uploads in generated CLIs and compilation of generated Java and Kotlin SDKs, and standardizes package install commands in augmented OpenAPI documents.

- Generated CLIs now upload file contents instead of sending path strings, using curl-style syntax like `@file.pdf` or `--document @openapi.json`.
- Generated Java and Kotlin SDKs now compile, fixing conflicts with reserved method names and null handling in builders.
- Package install commands in augmented OpenAPI documents now use standard templates for npm and PyPI.

## 0.32.4 (2026-09-08)

### Publishing configuration improvements and package identifier fixes

This release documents each publishing registry's setup in the configuration schema, adds options for npm package visibility and dist-tags, and fixes several package identifier bugs across Go, Swift, and other languages.

- Setup instructions for each publishing registry are now documented in the configuration schema, with OIDC and token authentication steps.
- TypeScript SDKs can now set npm package visibility with `publish.npm.access` and choose the dist-tag stable releases use with `publish.npm.tag`.
- Go package identifiers now default to the configured client name instead of a long API slug, producing more readable package declarations.
- Swift package identifiers no longer change when you regenerate an existing SDK, so published packages are not accidentally renamed.
- Ruby targets using the legacy `publish.gem` key are migrated to `publish.rubygems` automatically on load, preventing silent publishing failures.

## 0.32.3 (2026-09-06)

### Speakeasy pagination import and unified code samples

This release imports Speakeasy pagination configuration and unifies how code samples are generated across all target languages. SDKs generated from imported Speakeasy projects now include pagination helpers, and code samples show consistent, realistic request data in every language.

- Speakeasy pagination extensions are now mapped to Scalar pagination schemes when importing a `gen.yaml`, so list endpoints in imported projects get typed page helpers.
- Code samples now show the same request data for an operation in every language, with arrays filled and constraints like `minItems` honored consistently.
- C# SDKs now send configured default headers from the client instead of declaring a member for them, so client-wide headers apply to every request.
- Generated CLIs now coerce repeatable flag values by their item schema, so empty strings stay empty and integers parse as numbers instead of becoming `null`.

## 0.32.2 (2026-09-04)

### Improved Fern project support

This release supports more Fern OpenAPI extensions, so projects using Fern's audience filtering, custom naming, and SDK variables generate correctly.

- Fern projects now respect audience filtering through `x-fern-audiences`, converting excluded endpoints and properties to the equivalent Scalar configuration.
- Fern naming extensions (`x-fern-type-name`, `x-fern-property-name`, `x-fern-enum`) are now read alongside `x-scalar-*` markers and behave identically.
- Fern projects declaring both Node and browser TypeScript generators now get one client that runs in both environments.

## 0.32.1 (2026-09-03)

### Better validation, pagination fixes, and improved SDK quality across all targets

This release improves how generated SDKs handle numeric constraints, cursor-based pagination, and request bodies. Code samples now respect bounds declared in your OpenAPI documents, pagination advances on the correct parameters, and several targets gained fixes for text responses, binary uploads, and type retention.

- Code samples now honor numeric bounds like `minimum`, `maximum`, and their exclusive variants, producing realistic values that respect your schema constraints.
- Cursor pagination now advances on the parameter your API declares instead of inventing one, fixing compilation errors in Kotlin and runtime failures in C#.
- Generated C# SDKs can now call operations with binary request bodies and advance `cursor_id` pages from the last row's cursor.
- Python SDK generation is significantly faster on documents with shared request models, and all imported types are now kept.
- Rust SDKs serialize integer-valued numbers without decimal points and parse date-time fields leniently to handle real-world timestamp formats.

## 0.32.0 (2026-08-29)

### Ruby trusted publishing

This release makes trusted publishing the default for Ruby SDKs.

- Ruby SDKs now publish to RubyGems with trusted publishing (OIDC) by default, so destination repositories no longer need to store long-lived API keys.

## 0.31.1 (2026-08-28)

### npm publishing fix for generated CLIs

This release fixes npm publishing for generated CLIs.

- Generated CLIs now include the repository metadata npm needs for provenance-signed releases.

## 0.31.0 (2026-08-28)

### Speakeasy import improvements, faster Go and Ruby generation, and CLI package naming

This release improves importing Speakeasy projects and speeds up Go and Ruby generation for large documents. CLI package naming now uses more readable kebab-case by default.

- Imported Speakeasy projects now read `x-speakeasy-name-override` and `x-speakeasy-globals` automatically.
- CLI packages now use kebab-case names (for example `scalar-galaxy-cli` instead of `scalargalaxy-cli`), which `targets.cli.packageName` can override.
- Go SDK generation is significantly faster for large documents, and Go SDKs now compile correctly with union references.
- Ruby formatting now runs in parallel across worker threads, speeding up generation for large SDKs.

## 0.30.1 (2026-08-27)

### Naming overrides, enum flattening, and type declaration fixes

This release supports vendor naming extensions in more schema positions, merges inline string enum unions into single enums, and fixes several target-specific bugs where declarations were missing or colliding.

- `x-stainless-naming` overrides are now honored on component schemas and parameters, not just properties.
- Inline string enum unions are now flattened into single enums in Go, Rust, Ruby, C#, Java, and Kotlin.
- `x-stainless-param` and `x-stainless-renameMap` are now respected for parameter and enum member names.
- C# SDKs now skip duplicate constructors and name array element types after their component types.
- Go modules now declare every referenced type, so generated code compiles without missing identifiers.

## 0.30.0 (2026-08-25)

### Improved formatting resilience and pagination cursor handling

This release fixes formatting of large Java and Kotlin files, pagination cursor extraction, and parameter name collisions across several languages.

- Kotlin and Java SDKs no longer fail to format when a large file exceeds formatter limits: the SDK is generated in full, and the files left unformatted are reported.
- Pagination now follows cursors nested inside envelope fields, so APIs that return cursors like `links.next` fetch every page in Python and TypeScript.
- Parameters with similar names like `status` and `status[]` no longer conflict in Python, Ruby, Rust, and other languages.
- C# namespaces are now fully qualified when nested resources share names with top-level resources, preventing ambiguous reference errors.
- PHP page metadata fields with object shapes are now declared as models instead of strings, so their nested properties are accessible.

## 0.29.0 (2026-08-24)

### Generated SDK tests now exercise optional parameters

The tests generated with each SDK call every operation against a mock server. Previously they passed only required parameters, leaving optional query parameters, headers, and nested body fields unexercised. Each operation with optional arguments is now called twice: once with required parameters only, and once with every parameter filled.

- Each operation now gets up to two test cases: a minimal call with required parameters, and a full call that fills every optional argument the signature accepts.
- Test reports label each case as `required params` or `all params`, so a failure shows which call broke.
- Go, Python, and Kotlin code samples that fill optional fields now generate valid code.
- Documentation samples (README, docstrings, augmented OpenAPI) keep their minimal shape, so guides stay focused on the simplest working call.
- Go SDKs no longer overflow the stack or loop forever on schemas that reference themselves.

## 0.28.0 (2026-08-21)

### AsyncAPI support and refined example rendering

This release extends imported vendor configurations to AsyncAPI documents and improves how configured examples appear across all generated SDKs.

- Imported Fern and Speakeasy configurations now derive their resource tree from AsyncAPI documents, enabling full WebSocket client generation.
- README examples now respect `readme.exampleRequests` in every target, opening with the operation you specify rather than the first one alphabetically.
- Generated Python, Go, C#, Java, and Kotlin samples now render configured parameter values exactly as written and print the response property you choose.
- Rust SDKs now get properly named sub-clients and request builders without model name collisions, box recursive union variants so they compile, and escape crate names that start with digits.

## 0.27.3 (2026-08-21)

### Code sample formatting and README customization

This release adds formatting for generated Kotlin and Java code samples, makes README configuration take effect in every target, and improves how generated CLIs and SDKs document their usage examples.

- Kotlin and Java code samples are now formatted with ktfmt and google-java-format at generation time, so snippets copied from documentation match the SDK's own code style.
- README headings and generator attribution can now be customized through the `readme` config block in every supported language.
- CLI READMEs now render usage examples from your configured example requests instead of sampling from the OpenAPI document, showing exactly the commands and arguments you choose.
- Generated TypeScript is now formatted with Biome's WebAssembly build instead of the Biome CLI, so formatting no longer depends on the host platform.
- Code sample formatters now start before any sample is built, so formatters that load asynchronously no longer leave samples unformatted.

## 0.27.2 (2026-08-20)

### WebAssembly rustfmt, least-privilege workflows, and security policies

Rust SDK generation no longer needs a Rust toolchain, generated GitHub workflows ask for only the permissions they use, and every SDK ships a security policy.

- Rust SDK generation no longer requires an installed Rust toolchain, using WebAssembly-compiled rustfmt instead.
- Generated GitHub workflows now declare least-privilege token permissions.
- Every target now ships a `SECURITY.md` file that clearly separates SDK and API vulnerability reporting.

## 0.27.1 (2026-08-18)

### Better documentation and improved packaging

This release improves SDK documentation across several targets, including real javadoc jars, dependency coordinates, and resource descriptions.

- Java and Kotlin SDKs now ship real API documentation in their javadoc jars instead of the empty artifacts previously published to Maven Central.
- Java and Kotlin READMEs now include copy-and-paste dependency coordinates for Gradle and Maven, not only build-from-source instructions.
- Generated resources are now documented with the OpenAPI tag descriptions their operations carry, filling in service class documentation that was previously missing.
- Per-operation request timeouts are now respected in Java, Kotlin, TypeScript, and Python SDKs, so endpoints configured as slow no longer time out early.

## 0.27.0 (2026-08-17)

### Connect protocol support and proto diagnostics

This release adds Connect RPC support for unary and server-streaming calls to TypeScript SDKs and improves diagnostics for proto inputs. Connect calls now send the correct protocol headers and decode error envelopes, while server-streaming calls decode frames into the same `Stream` interface as SSE methods. SDKs generated from proto files gain detailed diagnostics for unsupported features and configuration issues, with fixes that point at the declaring `.proto` file.

- TypeScript SDKs generated from proto files now make working Connect calls, with the correct protocol headers, error handling, and server streaming.
- Eight new diagnostics for proto inputs report problems such as query format mismatches and service placement issues, pointing at the `.proto` file and offering safe fixes.
- Generated SDKs now ship a `.gitignore` file that keeps build output out of the repository from the first run.
- Java and Kotlin SDKs gained async pagination, `Optional` returns from core APIs, and corrected enum constant naming.

## 0.26.0 (2026-08-14)

### Generate SDKs from Protocol Buffers

You can now generate typed SDKs from gRPC services defined in Protocol Buffers. Point the generator at a compiled descriptor set or a directory of proto files, and it will produce SDKs with message models and client scaffolding in every language, and RPC methods wherever the target can send them.

- SDKs can now be generated from protobuf inputs, either descriptor sets or proto directories, alongside OpenAPI and AsyncAPI documents.
- RPCs with `google.api.http` annotations become REST endpoints, so they can be called over HTTP without a Connect runtime.
- Proto inputs without a config now derive a starter config from the descriptor set, naming the SDK after the proto package.
- Java and Kotlin SDKs now type `format: byte` fields as `String` instead of `ByteArray`, fixing base64 text handling.
- Python SDKs now model `allOf` compositions as subclasses, import models correctly in union variants, and generate accurate client method signatures.

## 0.25.1 (2026-08-14)

### Improved naming across targets

This release improves naming consistency across Java, Kotlin, Python, and TypeScript SDKs.

- TypeScript, Java, and Kotlin SDKs now require the request body parameter when the payload cannot accept an empty object.
- Java and Kotlin class names now honor custom type names from extensions and keep component titles for union arms.
- Python array element models now use component names instead of numeric suffixes.
- Java and Kotlin SDKs no longer declare unused type aliases for scalar components that produce no class.

## 0.25.0 (2026-08-13)

### AsyncAPI support and new diagnostics rules

This release accepts AsyncAPI 3.x documents alongside OpenAPI, generating SDKs from AsyncAPI channels served over HTTP and WebSocket. Diagnostics now apply only to the document types they are written for, and AsyncAPI findings each get their own rule and documentation page.

- AsyncAPI 3.x documents are now accepted, and channels become streaming methods where the target's runtime supports them.
- AsyncAPI channels served over `http` or `https` become streaming methods with the same framing OpenAPI operations use: `text/event-stream` as SSE and NDJSON as JSON Lines.
- Diagnostics now apply only to the document types they are written for, so OpenAPI-specific diagnostics no longer report findings on AsyncAPI documents.
- Twelve AsyncAPI diagnostics now have dedicated rules and documentation pages, covering protocol support, supported schema formats, and channel configuration issues.
- Generated Python SDKs now install in editable mode with `pip install -e`, fixing a metadata error when working from a cloned repository.

## 0.24.0 (2026-08-12)

### Resilient multi-target builds and improved Kotlin and Java code generation

This release makes multi-target SDK generation more reliable by isolating failures per language, so one broken target no longer blocks the rest. Kotlin and Java SDKs also gain significant improvements to naming, type handling, and composition.

- Multi-target builds now continue when one language fails, reporting errors per target instead of aborting the whole run.
- Kotlin and Java union variants are now named after their backing component instead of their schema title, making names more predictable and collision-free.
- Discriminator tags with a single legal value are now pinned as JSON constants in Kotlin and Java.
- Objects with only `additionalProperties` now generate dedicated holder classes in Kotlin and Java instead of generic maps, with validation and type safety.
- Kotlin and Java models composed with `allOf` now inherit their base's members instead of redeclaring them, significantly reducing generated code size for recursive models.

## 0.23.8 (2026-08-11)

### Fern extensions and TypeScript improvements

This release adds support for Fern's server naming, base path, and global parameter extensions, so Fern-generated OpenAPI documents keep their environments and constructor options. TypeScript SDKs now handle open object schemas and punctuated query parameters.

- Fern's `x-fern-server-name`, `x-fern-default-url`, `x-fern-base-path`, and `x-fern-global-parameters` extensions now map to client environments and constructor options.
- TypeScript SDKs now declare `[k: string]: unknown` index signatures for schemas marked `additionalProperties: true`, so you can access undeclared properties without casting.
- Query parameters with punctuated names like `time_ranges[]` now keep the document's exact spelling instead of an invented camelCase key when `propertyCasing: 'wire'` is set.
- Python discriminated unions no longer cause import errors or broken code samples for union request bodies.

## 0.23.7 (2026-08-11)

### Agent-friendly CLIs and package attribution

Generated CLIs are now agent-friendly with structured output formats and actionable error codes. All generated packages now attribute their publisher organization. Multiple fixes improve TypeScript, Python, and Ruby SDK quality.

- Generated CLIs now offer a token-efficient `toon` output format, classified error codes to branch on, and actionable hints for authentication and permission failures.
- All generated packages now take the publisher name, contact, and documentation URL from `organization` config in TypeScript, Python, Rust, PHP, C#, Java, Kotlin, and Dart.
- Generated CLIs now ship formatted source.
- Python SDK auth validation errors now name the client options to set rather than request headers, and HTTP Basic auth pairs credentials per scheme correctly.
- TypeScript clients now validate required credentials at construction and expose protected auth hooks per security scheme for customization.

## 0.23.6 (2026-08-08)

### Improved Rust type resolution and Ruby documentation quality

This release brings significant improvements to Rust SDK generation, including proper type resolution for wrapped references and cleaner generated code. Ruby SDK documentation is now complete and runnable, with corrected examples and proper installation instructions.

- Rust SDKs now resolve types wrapped in single-member `allOf` correctly, consistent with TypeScript, Go, Python, Java, Kotlin, Ruby, PHP, and C#.
- Generated Rust SDKs no longer export base structs that nothing in the crate refers to, resulting in cleaner public APIs.
- Ruby README examples are now complete and runnable, with client initialization, corrected error handling, and accurate code samples.
- Rust webhook signature verification now implements the Standard Webhooks scheme in full, fixing an issue where genuine deliveries were rejected.

## 0.23.5 (2026-08-08)

### Rust SDK modules and OAuth pagination fix

This release brings modular organization to generated Rust SDKs and resolves an issue preventing Rust OAuth from composing with pagination.

- Rust SDKs now split models into separate modules per resource instead of one flat file, improving navigation in large SDKs.
- Rust SDKs now compile when OAuth token exchange is combined with paginated operations.

## 0.23.4 (2026-08-08)

### TypeScript formatting checks and locked Ruby dependencies

This release fixes the formatting check in generated TypeScript SDK workflows and ships Ruby SDKs with a `Gemfile.lock`.

- The formatting check in generated TypeScript SDK workflows now passes, with Biome upgraded to 2.5.7 and formatting that stays stable across runs.
- Ruby SDKs now ship with `Gemfile.lock`, so contributors use consistent development toolchain versions.

## 0.23.3 (2026-08-08)

### Improved parameter naming and Ruby SDK refinements

This release refines how path parameters are named and ordered across TypeScript, Ruby, and Rust SDKs, with better handling of edge cases like reserved words and name collisions.

- TypeScript path parameters now use camelCase names instead of the raw wire spelling, consistent with the rest of the SDK.
- Ruby params classes now list path parameters first, in URL order.
- TypeScript methods no longer declare the same parameter name twice, which caused parse errors.
- Ruby SDKs no longer declare `writeOnly` properties on response models.
- Rust webhook events now use variant names based on the event type, with typed payloads instead of raw JSON.

## 0.23.2 (2026-08-07)

### Complete C# READMEs and cross-language fixes

This release rewrites README generation for the experimental C# target and fixes bugs across TypeScript, Go, Python, and Ruby SDKs.

- C# SDKs now generate complete READMEs with feature documentation, client options tables, pagination guides, and Agent Skill files, like the other targets.
- Go SDKs now URL-escape string path parameters and reject path traversal attempts, so requests cannot reach the wrong resource.
- TypeScript SDKs now declare property-less object schemas as `Record` types instead of empty interfaces, so free-form JSON bodies are usable.
- Python SDKs now type-check nested properties with reserved keyword names, by splitting them into private `TypedDict` bases.
- Ruby gem metadata now takes author, contact, and documentation links from `organization` config instead of generic branding.

## 0.23.1 (2026-08-07)

### Inheritance fixes and fuller Java and Kotlin client documentation

This release fixes inheritance handling and TypeScript path parameter typing, and documents the complete Kotlin and Java client surface.

- Kotlin and Java clients now document their complete API surface, including lifecycle methods and resource accessors.
- Subclasses now keep the members contributed by composition branches, even when a base class declares identical properties.
- Path parameters typed by models from other resources are now namespace-qualified in TypeScript, fixing compilation errors.

## 0.23.0 (2026-08-07)

### Improved formatting, authentication validation, and removed experimental docs target

This release ships automatic formatting for PHP, Dart, and C++ SDKs, validates authentication at client construction for Kotlin and Java, and removes the experimental docs target in favor of serving the generated OpenAPI document directly.

- The experimental `docs` target is removed, and generated SDKs still write `openapi.augmented.json`, which you can serve with `@scalar/api-reference` directly.
- PHP, Dart, and C++ SDKs are now formatted automatically with WebAssembly-based tooling, and each ships its formatter config so later format runs change nothing.
- Kotlin and Java clients now validate authentication at construction and fail with a helpful message when credentials are missing, instead of sending unauthenticated requests.
- Generated SDK workflows now check formatting for TypeScript, Python, Go, Dart, C++, and Rust, so shipped code stays formatted.

## 0.22.10 (2026-08-06)

### Ruby Sorbet enum fixes and runnable Rust READMEs

Ruby request enums are now spelled correctly for Sorbet users, and Rust READMEs show complete runnable programs.

- Ruby request enum types are now spelled correctly for Sorbet users when a schema is used in both requests and responses.
- Rust README quickstart and `api.md` setup blocks now show complete runnable programs that match the generated code samples.

## 0.22.9 (2026-08-05)

### Generated code samples are now formatted with real language formatters

Code samples generated for Go, Python, PHP, CLI, Rust, and TypeScript are now automatically formatted with each language's real formatter before they ship. Samples appear consistently styled in augmented OpenAPI documents, generated Markdown docs, and source doc comments.

- Generated code samples are now formatted with pinned WebAssembly builds of gofmt, ruff, mago, shfmt, rustfmt, and Biome.
- Formatted samples follow the style config each generated SDK ships, so snippets copied from docs do not change when first formatted in your project.
- Curated code samples from your OpenAPI document are preserved exactly as written.
- Formatters are pinned dependencies, so samples are styled identically on hosts without Go, Python, PHP, or shell tooling installed.
- Samples a formatter rejects ship unformatted instead of failing the run.

## 0.22.8 (2026-08-05)

### Webhook helpers for Java and Kotlin

Java and Kotlin SDKs gain webhook helpers in this release.

- Java and Kotlin SDKs now generate typed webhook helpers with signature verification, event unions, and client accessors.

## 0.22.7 (2026-08-05)

### C# SDK generation rebuilt, formatters move to WebAssembly

This release rebuilds the experimental C# target with JSON-backed models and dual service hierarchies, and moves formatters to WebAssembly so they no longer depend on host toolchains.

- C# SDKs now generate JSON-backed models, dual service hierarchies, pagination wrappers, and async streaming support.
- Go and Python formatters now run as WebAssembly builds, removing the dependency on host toolchains while improving speed and reliability.
- Rust request models now derive `Default` and gain builder constructors, removing verbose `None`-filling boilerplate.
- Ruby enum constants now keep digit-glued acronyms without spurious underscores.

## 0.22.6 (2026-08-05)

### Service interfaces and formatting updates

This release adds positional overloads and documentation to generated Java and Kotlin service interfaces, and formats TypeScript and Python SDKs automatically.

- Java and Kotlin service interfaces now have positional overloads, KDoc documentation, and resource management annotations.
- TypeScript SDKs are now formatted with Biome at generation time, and Python SDKs with ruff.
- Ruby clients now keep the nullability of map value schemas, fixing types for optional values in hash properties.
- Rust clients now send `Accept` headers, with content negotiation for streaming and vendor JSON types.

## 0.22.5 (2026-08-05)

### Code sample polish and Ruby and Rust improvements

This release improves the readability of generated code samples across all languages, names Ruby request body arguments after their models, and adds a runnable `Cargo.toml` to Rust installation snippets.

- Code samples in every language now separate the request from response handling with a blank line.
- Ruby SDKs now expose request body models as named keyword arguments matching their registered model name.
- Rust installation snippets now include a runnable `Cargo.toml` example with the required dependencies.

## 0.22.4 (2026-08-04)

### Java and Kotlin runtime improvements and pagination fixes

This release rebuilds the generated Java and Kotlin runtime core with improved error handling, logging, and client options. It also fixes pagination behavior in Ruby and adds PHP code sample generation.

- Java and Kotlin SDKs now generate operation-specific response classes and wrap every pagination scheme in page wrappers.
- The Java and Kotlin runtime now includes timeout, sleeper, clock, and log level options, plus per-status error exceptions and improved credential handling.
- Ruby auto-pagination no longer stalls after the first page, and query parameters are now comma-joined instead of repeated.
- PHP code samples are now generated and appear in the README, `api.md`, and `SKILL.md` with real argument values.
- In generated SDK repositories, retitling a release pull request to `release: <version>` now reliably releases that version, and the release pull request's version check always runs.

## 0.22.3 (2026-08-04)

### Client option defaults, improved Rust and Kotlin params, and rebuilt PHP SDK generation

This release applies configured client option defaults in every target, improves documentation accuracy in Rust, and rebuilds PHP SDK generation.

- Client options now honor configured default values in every language, applied after environment variables.
- Kotlin and Rust params classes now handle headers properly and resolve name collisions.
- Ruby streaming and pagination now work with custom event handlers and every pagination scheme.
- PHP SDK generation was rewritten, with PSR-4 file placement and params handling.
- Rust documentation now reflects the generated code accurately, with correct method names and type links.

## 0.22.2 (2026-08-03)

### Schema handling improvements and Ruby SDK rewrite

This release fixes schema coercion issues that caused property-less objects to be treated as closed instead of open maps, and ships the complete Ruby SDK rewrite with typed resources, webhook helpers, and repository scaffolding.

- Schemas with `additionalProperties: {}` are now treated as open maps instead of closed objects.
- Ruby SDKs now ship with a fully rewritten architecture, including typed resources, webhook helpers, and pagination support.
- C# SDKs now include repository scaffolding (`.editorconfig`, devcontainer, contribution guidelines).
- Rust SDKs gain a pluggable HTTP transport, the OAuth client-credentials flow, and improved pagination handling.
- Kotlin and Java SDKs now render dedicated enum, union, and model classes.

## 0.22.1 (2026-07-31)

### Improved Kotlin and Java SDK generation with better model placement and type safety

This release refines how Kotlin and Java SDKs are structured, with clearer model placement and package layouts. It also improves documentation accuracy by removing unreachable default values and adds better handling of quoted numeric samples.

- Kotlin and Java models are now placed by ownership, with resource-claimed models in resource directories and shared models at the root.
- Operation type names and package layouts now use camelCase directories and proper prefixes for client methods.
- Field documentation no longer includes unreachable default values on required parameters, preventing misleading assertions about server behavior.
- Quoted numeric samples are now normalized to their declared types, fixing type-check failures in generated code.
- Go SDK generation is faster on large OpenAPI documents.

## 0.22.0 (2026-07-31)

### Diagnostics engine and standalone CLI executables

This release introduces a structured diagnostics system that checks your OpenAPI documents and SDK configs, and ships CLI targets as compiled binaries that run without Node.

- A new diagnostics engine with 23 validation rules, suppressions, and auto-fixable config suggestions checks your OpenAPI document and config before generation.
- Generated CLIs now ship as standalone executables for Linux, macOS, and Windows, so `brew install` or a direct download works without Node.
- Generated CLIs include shell completion scripts for bash, zsh, and fish: run `mycli completion zsh` and eval it for Tab completion on commands and flags.

## 0.21.1 (2026-07-30)

### Reference cycle fixes across targets

This release refines how individual targets render reference cycles, so each one generates compact, compilable code.

- Reference cycles in schemas are now broken where they re-enter, so each declaration is expanded once and generated code stays compact.
- Python SDKs now use trailing imports and quoted forward references for mutually recursive models.
- Go SDKs now add pointers at cyclic named references to avoid invalid recursive types, and merged union roots spell cyclic fields correctly.
- Kotlin and Java models that reference themselves no longer shadow their enclosing class with nested accessor objects.
- Generated `LICENSE` files now name a real copyright holder instead of template placeholders, defaulting to the SDK name and current year.

## 0.21.0 (2026-07-30)

### Support for reference cycles and improved Go module paths

This release brings full support for OpenAPI documents with reference cycles across all target languages, plus new configuration options for Go module paths and improved handling of nullable components.

- SDKs now generate correctly for documents with reference cycles, without combinatorial expansion or running out of memory.
- Go targets now support `goModulePathOverride` to decouple module paths from repository names, with validation that prevents injection.
- Generated TypeScript, Python, and Go clients now default to the first configured environment instead of always choosing production.
- Nullable component references are now reused instead of being inlined at each usage site.
- Generated CLIs now include man pages for their commands, installed automatically through npm.

## 0.20.1 (2026-07-28)

### Performance improvements and configuration fixes

This release speeds up TypeScript SDK generation for large OpenAPI documents and fixes Homebrew formula configuration handling.

- TypeScript SDK generation is now much faster on large schemas.
- Homebrew formulas now respect the configured homepage and description instead of silently ignoring them.
- Go SDKs no longer include unused response structs for request-only models.
- Python webhook event payloads composed with `allOf` now render as subclasses, removing thousands of duplicated lines.

## 0.20.0 (2026-07-28)

### Speakeasy config import and faster compilation for large OpenAPI documents

This release imports Speakeasy `gen.yaml` configuration files and dramatically improves compilation speed for large OpenAPI documents.

- Speakeasy `gen.yaml` files can now be imported to configure package names, module names, and retry settings in every target language.
- Compilation is much faster for large OpenAPI documents.
- OpenAPI documents with many shared components now compile instead of slowing down exponentially and hanging.
- Registry manifests now use one-line summaries instead of multi-paragraph descriptions, fixing PyPI publish rejections.
- Python SDKs now name classes after their usage context and handle complex union variants without shadowing imports.

## 0.19.9 (2026-07-27)

### Better inheritance and cleaner type generation

This release improves how generated SDKs handle OpenAPI inheritance patterns, resulting in cleaner type hierarchies and smaller output bundles.

- TypeScript and Python SDKs now follow inheritance chains through wrapper schemas, reducing extra namespace exports.
- TypeScript SDKs now generate inheritance at nested declaration sites.
- Go SDKs no longer ship an unused JSON runtime package, reducing their size.
- Python SDKs now honor `x-stainless-naming` overrides for properties with special characters.
- Generated release workflows now let you set the version number by editing the release pull request title.

## 0.19.8 (2026-07-25)

### Go webhook parsing, Python ergonomics, and TypeScript param handling

This release improves generated SDKs across multiple languages with enhanced webhook support in Go, improved Python and TypeScript SDK ergonomics, and support for naming overrides through vendor extensions.

- Go SDKs now generate scoped webhook helper services for parsing and verifying webhook events, with clean container accessors.
- Python SDKs now ship the `aiohttp` extra correctly and expose auth headers publicly.
- Python SDKs now handle reserved keywords like `from` as aliased attributes for type-safe construction.
- TypeScript methods now handle params more cleanly, with query pass-through and object shorthand.
- `x-stainless-naming` overrides are now honored for property and type names across languages.

## 0.19.7 (2026-07-24)

### Scoped webhook helpers and improved type naming consistency

This release introduces scoped webhook parse and verify methods in Python and TypeScript SDKs, so you can configure namespace-scoped webhook unwrap methods that get their own dedicated resources and types. Operation type names now join resource and method segments verbatim.

- Python and TypeScript SDKs now support scoped webhook helpers that generate dedicated parse and verify resources under custom namespaces (for example `notifications.webhooks.parse_pet`).
- Operation class and type names in Python and TypeScript now join resource and method segments verbatim instead of de-duplicating shared prefixes.
- Python SDKs now name nested classes for scoped types correctly, preserving acronyms and initialisms inherited from parent types.
- TypeScript declaration files are now rewritten at build time to prevent type-check errors in consumer projects that disable `skipLibCheck`.

## 0.19.6 (2026-07-24)

### Type improvements across TypeScript, Python, Go, and Ruby

This release improves type accuracy across TypeScript, Python, Go, and Ruby SDKs. Generated clients now handle vendor JSON media types, pagination models, and authentication schemes more precisely.

- TypeScript clients now send the correct `Accept` header for vendor JSON media types like `application/vnd.pet.v2+json`.
- Python resource methods now type object and array query parameters instead of collapsing them to generic objects.
- Go array and map element type names now re-case generated names consistently.
- Ruby SDKs no longer break when an operation is named `initialize`, and request params classes are generated once per name.
- Pagination page type aliases are now declared once in their owning module and imported elsewhere, removing duplicate declarations.

## 0.19.5 (2026-07-23)

### Improved type inheritance and naming conventions across all languages

This release brings significant improvements to how SDKs handle inheritance, naming, and type generation across Go, Python, and TypeScript targets.

- Python and TypeScript SDKs now render `allOf` responses that extend a single public model as subclasses, avoiding duplicate field declarations and duplicated nested types.
- Go type naming is improved, with per-operation response families for repeated roots, enums named per usage, and better handling of nested resource params types.
- Python nested helper classes now use their full ancestry path in their names instead of short names with numeric suffixes.
- Webhook helpers are now opt-in through config, so webhook resources and signature verification are generated only when configured.
- `json` and `xml` now render as `Json` and `Xml` by default instead of `JSON` and `XML` in every language.

## 0.19.4 (2026-07-21)

### Code sample fixes and consistent response decoding

This release fixes how generated code samples name client instances, ensures all languages decode the same response body when an API offers multiple content types, and corrects several language-specific type and documentation inconsistencies.

- Code samples now import the configured client class name instead of overwriting it with the example variable name.
- Installation snippets in augmented OpenAPI documents now update when you rename a package, and each language appears only once.
- Kotlin and Java SDKs now return the JSON response body when an operation offers both JSON and text, as other languages do.
- C# SDKs now compile when multiple resources share the same leaf name, by placing service classes in namespaces.
- Generated documentation for C#, Rust, Dart, PHP, C++, and Swift now shows the actual type names those languages generate instead of generic placeholders.

## 0.19.3 (2026-07-21)

### Publishing improvements and Go and Python type fixes

Trusted publishing workflows are more reliable across all language targets.

- Publishing workflows for Python, Kotlin, Ruby, and other targets now use top-level dispatch to support OIDC trusted publishing.
- Go SDKs with object-typed query parameters that reference component schemas now compile.
- Python SDKs now place request-side types under their resource's path and use sibling param modules.

## 0.19.2 (2026-07-21)

### Agent skill files and improved publishing workflows

Generated SDKs now ship with `SKILL.md` files that teach AI coding agents how to install, authenticate, and call your API. Publishing workflows now support OIDC trusted publishing, and Go releases warm the public module proxy for immediate availability.

- Generated SDKs now include `SKILL.md` files for AI agents, covering installation, authentication, API calls, pagination, streaming, WebSockets, and error handling (opt out with `settings.agentSkill: false`).
- Publishing workflows now use OIDC trusted publishing with `workflow_dispatch` triggers instead of reusable workflows.
- Go SDKs now warm the public module proxy after each release, so packages are available on pkg.go.dev immediately.
- README files now use a consistent generic intro sentence and link to the `api.md` operation catalog instead of embedding the OpenAPI description.

## 0.19.1 (2026-07-20)

### Smarter type generation and model ownership improvements

This release refines how models are placed and exported across languages, with significant improvements to Go and TypeScript.

- TypeScript SDKs now export only configured models at the top level, so internal types no longer leak.
- Go SDKs now collapse open enum unions to their enum type instead of boxing them in an interface.
- Client-scoped models now live in the client methods module instead of shared files.
- Go SDKs now share enum declarations between read structs and params types where appropriate.
- Discriminator fields in Go response unions now list every variant value instead of only the first one declared.

## 0.19.0 (2026-07-17)

### Improved release workflow and version management

This release streamlines how generated SDKs are versioned and released. Release pull requests now target the default branch directly, making it easier to see what will ship. SDK versioning is now fully independent of the generator and managed by your own release tooling.

- Release pull requests now target the default branch directly, so they show the full pending release diff.
- Documentation for handling conflicted release pull requests and adopting existing repositories is improved.
- The release workflow now syncs merged releases back to the `scalar-next` integration branch automatically.

## 0.17.0 (2026-07-17)

### Generated SDKs now manage their own versions and releases

This release moves version ownership entirely to generated SDK repositories. Versions are no longer configured in the generator; instead, generated repositories start at 0.1.0 and use release-please to bump versions automatically from conventional commits. The platform manages the branch layout, which needs no secrets, personal access tokens, or workflow-approval settings in destination repositories.

- SDK versions are now managed by the destination repository, not the generator config: every generated package starts at 0.1.0, and release tooling reads the current version at runtime.
- Generated repositories now include release-please configuration: regenerated code lands on `scalar-generated`, merges into `scalar-next` with your custom code, and release pull requests open against `scalar-next` without manual approval.
- Releases are cut automatically on merge, publish through a reusable workflow, and promote to the default branch, all with the default GitHub token and no personal access token or GitHub App token.
- Go SDKs now generate typed union catch-all structs, reuse canonical params types across operations, and place shared models in the correct packages with clean nested type names.
- Breaking change: repositories generated by earlier versions must regenerate to adopt the new branch layout and release-please workflows, and the `versionFiles` field is removed from the manifest.

## 0.16.9 (2026-07-16)

### Improved union handling and pagination fixes across Go and Python SDKs

This release improves union type modeling in Go, pagination in several languages, and parameter handling. Generated SDKs now model complex union types more accurately and page through results correctly.

- Go SDKs now model heterogeneous unions (mixing scalars with objects or arrays) as typed sealed interfaces instead of falling back to `any`.
- Go path parameters now appear in method signatures in URL path order, fixing incorrect resource addressing when an OpenAPI document declares parameters out of order.
- Python cursor pagination now pages backward when a previous-cursor parameter is set.
- Python methods with `oneOf` request bodies now validate required argument groups at runtime before sending the request.
- Go SDKs now advertise non-JSON text response types (like `text/html`) in their `Accept` headers.

## 0.16.8 (2026-07-15)

### Go SDK naming improvements and Python date serialization

This release improves Go SDK type naming, removes duplicate types from Go SDKs, and fixes Python date serialization.

- Go SDKs now embed `allOf` branches backed by components instead of flattening them, removing duplicate types.
- Python SDKs now serialize date fields as ISO 8601 strings, fixing JSON encoding errors that previously stopped requests from being sent.
- Go type naming is now more accurate for response unions, shared components, and request body types.

## 0.16.7 (2026-07-14)

### Rust edition 2024, Go SDK refinements, and improved type safety

This release upgrades generated Rust crates to edition 2024 and brings major improvements to Go SDK generation, including better enum handling, typed union types, and more consistent naming.

- Generated Rust crates now target edition 2024 with `rust-version` 1.85, fixing build issues with older Cargo versions.
- Rust string enums now capture unrecognized values in an `Unknown(String)` variant that preserves the original value on round-trip.
- Go SDKs now generate shared top-level enums for configured models instead of duplicating them per usage.
- Go SDKs now generate typed unions for `oneOf` and `anyOf` response bodies instead of falling back to `map[string]any`.
- Go naming is improved: discriminated `oneOf` request bodies are marked required, enum constants drop a spurious `Value` prefix, and `ttl`, `ui`, and `ip` use consistent initialism casing.

## 0.16.6 (2026-07-11)

### Go binary streaming, Python WebSockets, and union body improvements

This release improves generated Go and Python SDKs with better handling of binary responses, WebSocket connections, and polymorphic request bodies. Shared models and acronym casing are also more consistent across generated SDKs.

- Go SDKs now stream binary responses as `*http.Response` instead of buffering them into memory, as TypeScript and Python SDKs do.
- Python SDKs gained typed WebSocket support with event handlers, pre-connect send queues, and raw receive and send helpers.
- Go SDKs now generate sealed interface unions for `oneOf` and `anyOf` request bodies when every variant is a local type.
- Python SDKs now organize shared models into a dedicated `types/shared/` subpackage and resolve nested response model references correctly.
- Go SDKs now apply initialism casing to acronyms like `SKU` in exported identifiers while keeping wire format tags.

## 0.16.5 (2026-07-10)

### Improved Python and Go SDK generation with multipart uploads and WebSocket support

This release brings significant improvements to Python and Go SDK generation, including proper multipart file upload handling, WebSocket connection support, better type modeling, and refined response handling.

- Go SDKs now serialize `multipart/form-data` request bodies with file uploads using the multipart encoder instead of JSON.
- Python SDKs gained full WebSocket support with typed event handlers, message queues, and raw send and receive helpers.
- Python response models now resolve nested references correctly and organize shared types into a dedicated subpackage.
- Python paginated methods now use proper item types instead of falling back to generic object types.
- Empty-response methods now keep `application/json` `Accept` headers when configured.

## 0.16.4 (2026-07-09)

### Constructor option aliases and backward cursor pagination

Clients can accept constructor option names an existing SDK used, and TypeScript pagination pages backward through previous-cursor fields.

- `clientSettings.baseUrlAliases` lets clients accept constructor option names from other generators, like Speakeasy's `serverURL`.
- TypeScript pagination now preserves backward cursor pagination when using previous-cursor request fields.

## 0.16.3 (2026-07-09)

### Improved response type naming

This release fixes how generated SDKs name response types when you declare models by endpoint reference.

- Response types now use the declared model name when you register a component by endpoint reference, instead of falling back to an operation-derived name.
- Single-use paginated list envelopes get operation-derived names, while shared envelopes keep their configured names.

## 0.16.2 (2026-07-08)

### Python WebSocket improvements and TypeScript union naming refinements

This release improves Python WebSocket methods with better parameter handling and shared connection state, and refines TypeScript union member naming around wire discriminator tags.

- Python WebSocket connect methods now expose path parameters and options as typed arguments, with a shared send queue.
- TypeScript union member interfaces are now named after their wire discriminator tags or owning properties.
- Empty object schemas now generate named empty interfaces instead of generic records, preserving type names across migrations.

## 0.16.1 (2026-07-08)

### Improved Python imports and deprecation hints

This release ships cleaner Python import deduplication and fixes for deprecated method hints across all languages.

- Python resource modules now deduplicate their imports, so a type used by several operations is imported once instead of once per method.
- Deprecated method hints now show the canonical method name in each target language's own casing convention.
- Python request body types are now generated as params-only `TypedDict` files instead of reusing response model optionality.
- TypeScript list-envelope models now declaration-merge with their resource class instead of forcing a rename.

## 0.16.0 (2026-07-08)

### Auto-discovered pagination and improved TypeScript SDK generation

This release brings smart pagination detection for list operations and a new opt-in SDK-style casing mode for TypeScript. Multiple fixes land for generated Python, Go, Kotlin, and TypeScript SDKs.

- List operations now detect pagination schemes automatically when importing configurations, matching request parameters and response fields against configured pagination patterns to generate typed page helpers.
- TypeScript SDKs can now opt into idiomatic camelCase property names with `propertyCasing: 'sdk'`, while still sending and reading the correct wire names through schema-guided request and response mapping.
- Generated TypeScript SDKs now organize shared models in a single `src/resources/shared.ts` module and re-export them from the client namespace for easier migration.
- Code samples now use OpenAPI examples and schema formats when available, producing more realistic samples in every target language.
- Python request types now preserve nested union-of-object shapes instead of collapsing to `object`, and reserved keyword field names are handled through private `TypedDict` bases.

## 0.15.2 (2026-07-07)

### Improved name collision handling and Python SDK enhancements

This release improves how the generator handles name collisions across all language targets, ensuring unique model and method names while keeping the names from your OpenAPI document readable. Python SDKs now generate more idiomatic code with better support for union request bodies, multipart uploads, and binary responses.

- Model and method names are now globally unique, with deterministic collision resolution in every target.
- TypeScript exports now resolve name collisions by keeping the names from your OpenAPI document and renaming the generator's own internal names instead.
- Python SDKs now generate overloaded method signatures for union request bodies and handle multipart file uploads.
- Go and Rust SDKs now use consistent numeric suffixes for name collisions.
- Generated CLI commands now point at renamed root resources correctly when those collide with client member names.

## 0.15.1 (2026-07-04)

### Fixed TypeScript resource class name collisions

This release fixes a naming issue in generated TypeScript SDKs.

- TypeScript SDKs no longer generate colliding resource class names when operation models are configured on parent resources.

## 0.14.0 (2026-07-03)

### Generator version tracking and TypeScript naming improvements

Generated SDKs now include provenance metadata that records which generator version produced them, making it easier to track SDK origins and ensure reproducible builds.

- Every generated SDK now includes a manifest file with a `generatorVersion` field recording the exact generator version that created it.
- TypeScript resource class names no longer collide across unrelated nested resources, reducing numeric suffixes in generated code.
- Generated TypeScript SDKs now expose WebSocket send and receive event aliases through resource index modules and client namespaces.
