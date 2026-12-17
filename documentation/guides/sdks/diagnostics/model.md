---
description: "How schemas become named model types in the generated SDKs."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/model, which is where the links on this page resolve.
-->

# Models

How schemas become named model types in the generated SDKs.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`Model/Detached`](#modeldetached) | `warn` | A configured model does not resolve to a compiled schema. |
| [`Model/DuplicateName`](#modelduplicatename) | `warn` | Two configured models claim the same generated model name. |
| [`Model/Recommended`](#modelrecommended) | `info` | A schema referenced from multiple places is not declared as a model. |
| [`Model/TargetReservedName`](#modeltargetreservedname) | `info` | A target does not give a model its own name, because the target reserves that name. |

## Model/Detached

A configured model does not resolve to a compiled schema.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A configured model does not resolve to any compiled schema, so it detaches from the resource that declared it.

**Changing or silencing it**

Each finding's suppression key is the configured model name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Model/Detached": "info"
    },
    "ignored": {
      "Model/Detached": "<suppression key>"
    }
  }
}
```

## Model/DuplicateName

Two configured models claim the same generated model name.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

Two configured models backed by different schemas claim the same generated name. The first claimant keeps the name and the rest are renamed, so the SDK ships a numbered type nobody chose.

**Changing or silencing it**

Each finding's suppression key is the generated model name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Model/DuplicateName": "info"
    },
    "ignored": {
      "Model/DuplicateName": "<suppression key>"
    }
  }
}
```

## Model/Recommended

A schema referenced from multiple places is not declared as a model.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your SDK configuration (`config`) |

**When it fires**

A component schema is referenced from three or more places, or an object, union or enum component is rendered three or more times inline because it sits inside other repeated undeclared schemas, and is not declared as a model, so the type is re-expanded at every use. Components marked `x-scalar-ignore` or `x-fern-ignore` are never reported. A finding raised by rendered copies alone carries a `copies` count and only an unsafe fix, since declaring the model moves a type a published SDK already generates.

**Changing or silencing it**

Each finding's suppression key is the component name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Model/Recommended": "off"
    },
    "ignored": {
      "Model/Recommended": "<suppression key>"
    }
  }
}
```

## Model/TargetReservedName

A target does not give a model its own name, because the target reserves that name.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your API description (`document`) |

**When it fires**

A target reserves the model's name, so it declares the model under another one: Java, Kotlin, Python, Rust, Swift, Go and C++ rename a model that would clash with a built-in, an implicit import, a macro or a runtime type (`Error` becomes `ErrorModel`), TypeScript and Dart number one (`Array` becomes `Array2`, `List` becomes `List2`), C# moves one named after a runtime type or an inherited member to a name its owner picks (`Task` becomes `PetTask`, `SharedTask` or `Task2`), and Ruby leaves out the gem-root alias for a name such as `Error` or `Client`, or the client class named in `clientSettings.defaultClientName`.

**Changing or silencing it**

Each finding's suppression key is `<target>:<Name>`, such as `kotlin:Error`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Model/TargetReservedName": "off"
    },
    "ignored": {
      "Model/TargetReservedName": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
