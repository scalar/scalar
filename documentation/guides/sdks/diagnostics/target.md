---
description: "Configured target languages, and the code generated for them."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/target, which is where the links on this page resolve.
-->

# Targets

Configured target languages, and the code generated for them.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`Target/ClientNameClash`](#targetclientnameclash) | `warn` | A client name clashes with a name the generated SDK already uses. |
| [`Target/InvalidGeneratedCode`](#targetinvalidgeneratedcode) | `error` | A generated SDK contains code that cannot compile. |
| [`Target/NotRegistered`](#targetnotregistered) | `warn` | A configured target has no generator. |

## Target/ClientNameClash

A client name clashes with a name the generated SDK already uses.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration or API description (`document`) |

**When it fires**

Reported by the TypeScript, Python, Kotlin, Java, PHP, Ruby and Rust targets: the SDK's client name, or a name built from it such as its base error or root exception, would be the same as a class or type the target's generated SDK already declares, imports or names as a built-in. A name derived from `organization.name` is renamed (`API` becomes the TypeScript client `APIClient`, and a Python base error `APIError` becomes `APIClientError`), so code that imports the expected name does not find it. A client class named in `clientSettings.defaultClientName` (or, for Rust, `targets.rust.options.client_name`) is not renamed: TypeScript, Python and Rust refuse it, and generation fails with an error naming the clash. Ruby instead generates its client as `Client` when the configured name is not a Ruby constant, is the keyword `BEGIN` or `END`, names a constant its SDK already defines at the gem root (such as `Errors`) or a core class it relies on (such as `String`), or is the SDK's own module name, which a class of that name would hide. A model spelled like the configured client name does not change the client's name: the model gives up its gem-root alias instead, reported by `Model/TargetReservedName`. Pick a name that clashes with nothing in the entry the finding points at: [`organization.name`](../configuration.md#organization), [`clientSettings.defaultClientName`](../configuration.md#clientsettings), or the target's own option in [`targets`](../configuration.md#targets), such as `targets.php.packageName` for the PHP root namespace. On a first run the generated configuration copies the name from your API description's title (or its `x-scalar-sdk-client-settings`), so you can also rename it there and regenerate the SDK configuration. `scalar diagnose` reads the configuration alone, so it can report a name that a `generate` run narrowed with `--sample-languages` or `--package-name` never uses.

**Changing or silencing it**

Each finding's suppression key is the name that clashed, as the target spells it, such as `API`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Target/ClientNameClash": "info"
    },
    "ignored": {
      "Target/ClientNameClash": "<suppression key>"
    }
  }
}
```

## Target/InvalidGeneratedCode

A generated SDK contains code that cannot compile.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `error` | The generator (`internal`) |

**When it fires**

A target's generated code fails the compile check that runs after it is generated, so that target fails and its files are not written, while every other target is. Only Go has a check today: a generated sample assigning a struct field a type its declaration does not have. This is a generator bug: contact Scalar support, unless a reported site is a `go` fence in a README section you configured (`readme.sections`), whose `body` you fix. Suppressing it ships code that does not compile. See [After generation](../diagnostics.md#after-generation).

**Changing or silencing it**

Each finding's suppression key is the declaration that fails, such as `CreateParams.Owner`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Target/InvalidGeneratedCode": "warn"
    },
    "ignored": {
      "Target/InvalidGeneratedCode": "<suppression key>"
    }
  }
}
```

## Target/NotRegistered

A configured target has no generator.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

The configuration declares a target that has no generator, so the target is skipped instead of built.

**Changing or silencing it**

Each finding's suppression key is the target id, such as `go`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Target/NotRegistered": "info"
    },
    "ignored": {
      "Target/NotRegistered": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
