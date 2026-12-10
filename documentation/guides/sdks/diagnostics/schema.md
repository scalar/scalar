---
description: "Schemas whose shape gives the generated types less to work with than intended."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/schema, which is where the links on this page resolve.
-->

# Schemas

Schemas whose shape gives the generated types less to work with than intended.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`Schema/DefaultOutOfFormat`](#schemadefaultoutofformat) | `warn` | A default does not fit its schema's declared type or format, so the SDK leaves it out. |
| [`Schema/DeprecatedWithoutMessage`](#schemadeprecatedwithoutmessage) | `info` | A schema is deprecated without any description explaining the replacement. |
| [`Schema/EnumHasOneMember`](#schemaenumhasonemember) | `info` | An enum schema declares exactly one member. |
| [`Schema/ExampleOutOfFormat`](#schemaexampleoutofformat) | `warn` | An example does not fit its schema's declared type or format, so samples do not use it. |
| [`Schema/NonFiniteValue`](#schemanonfinitevalue) | `warn` | A schema lists a non-finite enum or const value, which is dropped. |
| [`Schema/ObjectHasNoProperties`](#schemaobjecthasnoproperties) | `info` | An object schema declares no properties or other shape. |
| [`Schema/RecursiveMustBeModel`](#schemarecursivemustbemodel) | `warn` | A recursive schema has no declared model and renders as an opaque type. |
| [`Schema/UnknownType`](#schemaunknowntype) | `info` | A schema declares an unrecognized type that falls back to string. |

## Schema/DefaultOutOfFormat

A default does not fit its schema's declared type or format, so the SDK leaves it out.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

A property or parameter declares a `default` its scalar type cannot hold: an integer outside the range of its format (32 bits under `int32`, 64 bits under `int64`), a fraction for `type: integer`, a number for `type: string`, and so on, or an integer past 2^53 that no longer reads as the number the document wrote once parsed (`9223372036854776000` for an `int64` maximum) or that lies past the signed 64-bit range typed SDKs spell every 64-bit format with, `uint64` included. The SDK does not show the default in signatures, docs or samples and never sends it, so the server applies its own default when the field is omitted. A parameter's `x-fern-default` that does not fit falls back to the schema's own `default` when that one fits. The declared type and format still decide the generated type. A schema declaring several types is judged only for a number default on the numeric scalar it lowers to.

**Changing or silencing it**

Each finding's suppression key is for a property, the schema name and the property wire name, such as `Job timeoutMs`; for a parameter `<verb> <path> <location> <name>`, such as `get /logs query start`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Schema/DefaultOutOfFormat": "info"
    },
    "ignored": {
      "Schema/DefaultOutOfFormat": "<suppression key>"
    }
  }
}
```

## Schema/DeprecatedWithoutMessage

A schema is deprecated without any description explaining the replacement.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your API description (`document`) |

**When it fires**

A schema is marked `deprecated` with no description, so SDK users see a deprecation with no hint about the replacement.

**Changing or silencing it**

Each finding's suppression key is the schema pointer.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Schema/DeprecatedWithoutMessage": "off"
    },
    "ignored": {
      "Schema/DeprecatedWithoutMessage": "<suppression key>"
    }
  }
}
```

## Schema/EnumHasOneMember

An enum schema declares exactly one member.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your API description (`document`) |

**When it fires**

An enum declares exactly one member — usually a constant, or a member list that lost entries somewhere upstream.

**Changing or silencing it**

Each finding's suppression key is the schema pointer.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Schema/EnumHasOneMember": "off"
    },
    "ignored": {
      "Schema/EnumHasOneMember": "<suppression key>"
    }
  }
}
```

## Schema/ExampleOutOfFormat

An example does not fit its schema's declared type or format, so samples do not use it.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

A scalar schema or a parameter states an example its declared type cannot hold: an integer outside the range of its format (32 bits under `int32`, no negative under `uint32` or `uint64`), a fraction for `type: integer`, a word for `type: number`, a number for `type: string`, and so on. The example is not used in generated code samples, smoke tests or README snippets, which show the next example the schema states that fits (a parameter's own examples fall back the same way in the SDKs whose samples read them: Rust, Swift, Dart and C++), or else the value they synthesize when no example exists. The declared type and format still decide the generated type. Only a schema declaring exactly one type is judged. An integer past 2^53 inside its format's range is kept when its parsed value prints back as the same integer and fits a signed 64-bit integer (`1000000000000000000` under `int64`), though C#, Swift, Dart and C++ samples still show a placeholder for it; otherwise it is dropped from samples without a finding.

**Changing or silencing it**

Each finding's suppression key is the schema name, or for a parameter `<verb> <path> <location> <name>`, such as `get /logs query start`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Schema/ExampleOutOfFormat": "info"
    },
    "ignored": {
      "Schema/ExampleOutOfFormat": "<suppression key>"
    }
  }
}
```

## Schema/NonFiniteValue

A schema lists a non-finite enum or const value, which is dropped.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

A schema lists `Infinity`, `-Infinity` or `NaN` (YAML's `.inf`, `-.inf`, `.nan`) in its `enum` or as its `const`. No SDK can spell them, so they are dropped; an enum left empty, or such a `const`, becomes the schema's declared type, or `number` when it declares none.

**Changing or silencing it**

Each finding's suppression key is the schema name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Schema/NonFiniteValue": "info"
    },
    "ignored": {
      "Schema/NonFiniteValue": "<suppression key>"
    }
  }
}
```

## Schema/ObjectHasNoProperties

An object schema declares no properties or other shape.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your API description (`document`) |

**When it fires**

An object schema declares no `properties` and no other source of shape, so it becomes an untyped value everywhere.

**Changing or silencing it**

Each finding's suppression key is the schema pointer.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Schema/ObjectHasNoProperties": "off"
    },
    "ignored": {
      "Schema/ObjectHasNoProperties": "<suppression key>"
    }
  }
}
```

## Schema/RecursiveMustBeModel

A recursive schema has no declared model and renders as an opaque type.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A schema takes part in a `$ref` cycle but is not declared as a model. Cutting the cycle renders the back-reference opaquely, so a declared model is the only way users get a real type at the recursion point.

**Changing or silencing it**

Each finding's suppression key is the component name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Schema/RecursiveMustBeModel": "info"
    },
    "ignored": {
      "Schema/RecursiveMustBeModel": "<suppression key>"
    }
  }
}
```

## Schema/UnknownType

A schema declares an unrecognized type that falls back to string.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your API description (`document`) |

**When it fires**

A schema states a `type` the generator does not recognize, and the value falls back to a string. An absent `type` is exempt.

**Changing or silencing it**

Each finding's suppression key is the schema name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Schema/UnknownType": "off"
    },
    "ignored": {
      "Schema/UnknownType": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
