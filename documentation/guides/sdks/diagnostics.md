# Diagnostics

Every build analyzes your API description (an OpenAPI or AsyncAPI document) and your SDK configuration together, and reports everything the generator had to skip, guess, or degrade. Each finding is graded, and you decide which grades fail the build.

A successful build tells you the SDK compiled. It does not tell you the SDK is complete. Generation is forgiving by design: an operation no resource places is simply absent, a schema with no properties becomes an untyped value, a pagination scheme nothing references is dead configuration. Each of those produces a perfectly valid SDK that is quietly missing something you meant to ship, and diagnostics are how you find out.

## How it works

Diagnostics run as part of every build. Almost every check runs after the document and configuration are loaded and compiled, and before any target is generated. One check, `Target/InvalidGeneratedCode`, runs after a target is generated and before its files are written; see [After generation](#after-generation).

<scalar-steps>
  <scalar-step id="diagnostics-load" title="Load">

The document is parsed and its references are resolved, and the configuration is parsed and validated against the schema. Anything that fails here — an unresolvable `$ref`, an invalid configuration — is reported as a finding rather than an opaque crash.

  </scalar-step>

  <scalar-step id="diagnostics-compile" title="Compile">

The document and configuration are compiled into the language-neutral model every language target is generated from. As it compiles, the pipeline records what it could not carry across: an endpoint that no longer exists, a pagination scheme it could not resolve, a schema pointer it had to leave untyped.

  </scalar-step>

  <scalar-step id="diagnostics-analyze" title="Analyze">

Rules read the document, the configuration, and the compiled result together, and add what the pipeline had no reason to notice — operations no resource places, schemas that would be better off as declared models, README examples that no longer match the API.

  </scalar-step>

  <scalar-step id="diagnostics-gate" title="Decide">

The findings are graded, suppressions are applied, and the result is checked against the failure thresholds in your [`diagnostics`](#severity-and-failing-the-build) settings. A build that fails these checks fails before any target is generated or written, so it never publishes a half-correct SDK.

  </scalar-step>
</scalar-steps>

The full report is part of the build output, whether the build passed or failed, so it is there in the build logs to read either way.

Two properties are worth knowing about, because they decide how much a finding can be trusted:

- **Most findings are facts, not guesses.** The loader, the configuration coercion, and the compiler report what they actually did. A `Config/StaleEndpoint` finding is not a second opinion about your configuration — it is the compiler saying that it skipped the method.
- **Rules and generation share one implementation.** Where a rule has to work something out for itself — the name a model would be generated under, whether a response media type can be decoded, which resource a schema belongs to — it calls the same helpers generation calls. A finding cannot drift away from what the generator actually does, because there is only one answer for both of them to read.

A rule that crashes never takes your build down with it. The engine isolates each rule, skips the one that failed, and records it as `Internal/RuleCrash`.

### After generation

`Target/InvalidGeneratedCode` is the generator checking its own output. After a target is generated, and before its files are written, the generator runs any compile check that target has. Today only the Go target has one: it catches a generated sample that assigns a struct field a type its declaration does not have.

A finding is graded and suppressed like any other, and it applies to one target only:

- At its default `error` grade, that target fails. Its files are not written, so it does not ship from this build, and the build is reported as failed. Every other target is still generated and written as usual.
- The finding means the generator produced code that does not compile. No edit to your configuration or your API description is the fix: contact Scalar support with the API description that triggers it. The one exception is a sample you wrote yourself: when a reported site is a `go` fence in a README section you configured (`readme.sections`), fix the type in that section's `body`.
- Suppressing the finding, or grading it below your [`failOn`](#severity-and-failing-the-build) level, lets the target through, and the code that does not compile is written and shipped. Do that only to unblock a release while the generator is fixed, scoped to the one target with a `{ "target": "go", "reason": "…" }` entry.

## Anatomy of a finding

Every finding carries the same fields, whichever rule produced it:

| Field | What it is |
| ----- | ---------- |
| **Code** | A stable `Category/RuleName` identifier, such as `Endpoint/NotConfigured`. Use it to grade, disable, or suppress the rule. Codes are never renamed once shipped. |
| **Severity** | `error`, `warn`, or `info`, after any override you configured. |
| **Location** | Where to look: `Config:63` or `OpenAPI:492` when the line is known, and the JSON pointer to the offending node otherwise. |
| **Message** | What happened and what it cost, in terms of the generated SDK, such as which method lost pagination or which type degraded to an untyped value. |
| **Provenance** | Which file holds the remedy: `config`, `document`, or `internal`. |
| **Suppression key** | The identity of this particular finding — an endpoint, a schema pointer, a scheme name — used to silence one occurrence without disabling the rule. |

Rendered, one finding reads like this:

```text
[WARN] Config/StaleEndpoint  Config:63  Configured endpoint "get /v1/cards/{card_token}" has no matching operation in the document; the method is skipped.
```

## Severity and failing the build

There are three severities. Nine rules default to `error`: `Config/ParseError`, `Config/InvalidGeneratedBranch`, `Config/InvalidIntegrationBranch`, `Config/InvalidSignedUpload`, `Config/InvalidSignedUrl`, `Document/ReferenceError`, `Pagination/UnknownScheme`, `Readme/InvalidSection`, and `Target/InvalidGeneratedCode`. The first eight report input the generator cannot carry out as written: a configuration that does not parse, a generated or integration branch it cannot use, a signed-upload or signed-URL method it cannot generate safely, a reference it cannot resolve, a pagination scheme that does not exist, a README section that would change the document around it. `Target/InvalidGeneratedCode` is `error` for a different reason: the SDK it reports already fails to compile, so shipping it is never a passing outcome. Everything else, including every condition that used to pass silently, starts at `warn` or `info`, so the analysis never turns a healthy build red on its own.

| Severity | What it means |
| -------- | ------------- |
| `error` | Generation could not do what the input asked for, or produced code that does not compile. Fails the build under the default `failOn`. |
| `warn` | The SDK generated, but something was dropped, renamed, or degraded. |
| `info` | An observation worth acting on that costs nothing today, such as a schema that would be clearer as a declared model. |

Which severities fail the build is set in the [`diagnostics`](configuration.md#diagnostics) block of your SDK configuration:

```json
{
  "diagnostics": {
    "failOn": "error",
    "maxWarnings": 20,
    "rules": {
      "Endpoint/NotConfigured": "warn",
      "Schema/EnumHasOneMember": "off"
    }
  }
}
```

- `failOn` is the lowest severity that fails the build, and defaults to `error`. Set it to `warn` to hold the build to a stricter standard, or to `off` to report without ever failing.
- `maxWarnings` and `maxErrors` are checked independently of `failOn`, so you can let warnings through while capping how many of them accumulate. Exceeding either one fails the build.
- `rules` re-grades a rule by code. `off` disables it entirely, so it neither reports nor counts toward failing the build.

Overrides and suppressions are applied before these thresholds are checked, so a rule you graded down or a finding you suppressed cannot fail a build.

## Provenance: whose file holds the fix

Each rule declares which document a finding is a critique of, which is what separates "fix your API description" from "fix your configuration":

| Provenance | Meaning |
| ---------- | ------- |
| `config` | The remedy is an edit to your SDK configuration: place the endpoint, declare the model, bind the security scheme. |
| `document` | The remedy is an edit to your API description: a one-member enum, an undecodable response media type, undeclared root security. |
| `internal` | The generator reporting on itself (`Internal/RuleCrash`, `Target/InvalidGeneratedCode`), which critiques neither of your files, apart from a `go` sample you wrote in a configured README section, which `Target/InvalidGeneratedCode` checks with the generated ones. |

The configuration Scalar generates for you is meant to report **no** `config` findings on its first build: the configuration generator applies the same rules the analyzer checks. Findings with `document` provenance legitimately survive a first build, because no configuration can invent what the description does not say.

## Suppressing a finding

Sometimes a finding is correct and the situation is still intentional — an endpoint that is deliberately not in the SDK, an example that shows a failing request on purpose. Use `diagnostics.ignored` to record that intent, keyed by rule code:

```json
{
  "diagnostics": {
    "ignored": {
      "Schema/EnumHasOneMember": true,
      "Endpoint/NotConfigured": "get /internal/*",
      "Model/Recommended": [
        { "location": "ApiError", "reason": "expanded inline on purpose" },
        { "target": "go", "reason": "not shipped for Go yet" }
      ]
    }
  }
}
```

- `true` suppresses the rule everywhere. Prefer a narrower form when you can, so a new occurrence still gets reported.
- A string matches the finding's suppression key, exactly or with `*` as a wildcard.
- An entry list mixes `location` matches (the same key grammar) with `target` matches, and each entry can carry a `reason` that stays with the suppression.

Suppressing is not the same as disabling. A suppressed finding is still produced and still recorded — it just does not count toward failing the build — whereas `"rules": { "...": "off" }` stops the rule from running at all.

Every rule's section on its category page, listed under [What we check](#what-we-check), describes its suppression key.

## What we check

Every rule belongs to a category, named by the first half of its code. Each category has a page that lists its rules and explains each one: when it fires and what it costs the generated SDK, where the fix lives, its suppression key, and how to re-grade or silence it. A finding's `docsUrl` links straight to its rule's section.

<!-- diagnostics-categories:start -->

| Category | What it covers | Rules |
| -------- | -------------- | ----- |
| [AsyncAPI](diagnostics/async-api.md) | Checks on an AsyncAPI document and the configuration that binds its channels to methods, plus configuration that only applies to OpenAPI input. | 7 |
| [Compiler](diagnostics/compiler.md) | Schemas the compiler could not lower as written, so the generated types are less precise. | 2 |
| [Configuration](diagnostics/config.md) | Problems in the SDK configuration: settings that do not parse, name nothing, or conflict. | 26 |
| [Document](diagnostics/document.md) | References and schema constructs in the API description that cannot be followed as written. | 6 |
| [Endpoints](diagnostics/endpoint.md) | Operations in the API description that no SDK generates. | 1 |
| [Environments](diagnostics/environment.md) | Configured environments that generated clients cannot use as base URLs. | 1 |
| [gRPC](diagnostics/grpc.md) | Checks on an SDK generated from a proto file and its services. | 6 |
| [Internal](diagnostics/internal.md) | The diagnostics engine reporting on itself. | 1 |
| [Methods](diagnostics/method.md) | Generated method signatures whose public names the configuration does not choose. | 1 |
| [Models](diagnostics/model.md) | How schemas become named model types in the generated SDKs. | 4 |
| [Pagination](diagnostics/pagination.md) | Configured pagination schemes and the methods that bind to them. | 3 |
| [README](diagnostics/readme.md) | Configured README examples, checked against the methods actually generated because the README is code that has to compile, and configured sections, checked so they render without disturbing the document around them. | 4 |
| [Responses](diagnostics/response.md) | Response bodies the generated runtimes cannot decode. | 1 |
| [Schemas](diagnostics/schema.md) | Schemas whose shape gives the generated types less to work with than intended. | 6 |
| [Security](diagnostics/security.md) | Security schemes and requirements that generated clients cannot authenticate with. | 2 |
| [Targets](diagnostics/target.md) | Configured target languages, and the code generated for them. | 2 |
| [Unsupported features](diagnostics/unsupported.md) | Features the API description or configuration uses that a target does not generate yet. | 19 |

<!-- diagnostics-categories:end -->

Some rules check a feature that has a guide of its own: see [Webhooks](webhooks.md) for what a webhook helper declares and the companion methods it generates, and [Pagination](pagination.md) for what a pagination scheme declares and how methods bind to one.

The gRPC rules, and the `Unsupported/Grpc*` rules, fire only when the SDK is generated from a proto file.

An AsyncAPI build reports its own rule families — unsupported protocols and schema formats, unconfigured channels, and specification features that are read but not yet generated for — in the AsyncAPI category and as `Unsupported/AsyncApi*` rules. The [AsyncAPI](asyncapi.md#diagnostics) page lists them all, and they are graded and suppressed exactly like every other rule.

Rules that read an OpenAPI shape do not run on an AsyncAPI document, so an AsyncAPI build is quieter than an OpenAPI one about the same underlying problem.

## Next steps

- [Configuration](configuration.md#diagnostics) — the `diagnostics` block reference
- [Managing your SDK](managing.md#building) — where build output and logs live
- [AsyncAPI](asyncapi.md#diagnostics) — the AsyncAPI rule family
